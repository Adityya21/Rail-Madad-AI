import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, categories, users, auditLogs, userTrackingEvents } from "@/db/schema";
import { eq, count, desc, and, gte, sql } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { UserTrackingService } from "@/lib/user-tracking";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

// GET /api/admin/analytics - Get analytics data for admin dashboard
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    try {
      const searchParams = authedRequest.nextUrl.searchParams;
      const days = parseInt(searchParams.get("days") || "30");
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Total complaints
      const [totalComplaints] = await db
        .select({ count: count() })
        .from(complaints);

      // Complaints by status
      const complaintsByStatus = await db
        .select({
          status: complaints.status,
          count: count(),
        })
        .from(complaints)
        .groupBy(complaints.status);

      // Complaints by category with category names
      const complaintsByCategory = await db
        .select({
          categoryId: complaints.categoryId,
          categoryName: categories.name,
          count: count(),
        })
        .from(complaints)
        .leftJoin(categories, eq(complaints.categoryId, categories.id))
        .groupBy(complaints.categoryId, categories.name);

      // Complaints by priority
      const complaintsByPriority = await db
        .select({
          priority: complaints.priority,
          count: count(),
        })
        .from(complaints)
        .groupBy(complaints.priority);

      // Recent complaints (last 30 days) - SQLite date string comparison
      const recentComplaints = await db
        .select({ count: count() })
        .from(complaints)
        .where(gte(complaints.createdAt, startDate.toISOString()));

      // Average resolution time (resolved complaints only) - simplified for SQLite
      const avgResolutionTime = await db
        .select({
          avg: sql<number>`AVG(julianday(resolved_at) - julianday(created_at)) * 24`.as('avg')
        })
        .from(complaints)
        .where(eq(complaints.status, 'resolved'));

      // AI classification accuracy (mock data - in production would compare AI vs human classifications)
      const aiAccuracy = {
        accuracy: 87.5,
        totalClassified: totalComplaints.count,
        confidenceAverage: 78.2
      };

      // User statistics
      const userStats = await db
        .select({
          role: users.role,
          count: count(),
        })
        .from(users)
        .where(eq(users.isActive, true))
        .groupBy(users.role);

      // Recent admin actions (audit log) - SQLite date string comparison
      const recentActions = await db
        .select({
          id: auditLogs.id,
          action: auditLogs.action,
          targetType: auditLogs.targetType,
          targetId: auditLogs.targetId,
          createdAt: auditLogs.createdAt,
          actorEmail: users.email,
        })
        .from(auditLogs)
        .leftJoin(users, eq(auditLogs.actorId, users.id))
        .where(gte(auditLogs.createdAt, startDate.toISOString()))
        .orderBy(desc(auditLogs.createdAt))
        .limit(10);

      // Complaint trends (daily counts for chart) - SQLite date functions
      const complaintTrends = await db
        .select({
          date: sql<string>`date(created_at)`.as('date'),
          count: count(),
        })
        .from(complaints)
        .where(gte(complaints.createdAt, startDate.toISOString()))
        .groupBy(sql`date(created_at)`)
        .orderBy(sql`date(created_at)`);

      // Resolution rate
      const resolvedCount = complaintsByStatus.find(s => s.status === 'resolved')?.count || 0;
      const resolutionRate = totalComplaints.count > 0 ? 
        ((resolvedCount / totalComplaints.count) * 100).toFixed(1) : '0';

      // Get user tracking analytics
      const timeframe = days <= 1 ? '24h' : (days <= 7 ? '7d' : '30d');
      const trackingAnalytics = await UserTrackingService.getAnalytics(timeframe);
      const complaintRouteActivity = await UserTrackingService.getComplaintRouteActivity();

      // Get all passengers with complaint counts
      const allPassengers = await db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
          phone: users.phone,
          isActive: users.isActive,
          createdAt: users.createdAt,
          complaintCount: sql<number>`(
            SELECT COUNT(*) FROM ${complaints} 
            WHERE ${complaints.userId} = ${users.id}
          )`
        })
        .from(users)
        .where(eq(users.role, 'passenger'));

      // Get recent complaints with user details for admin dashboard
      const recentComplaintsDetailed = await db
        .select({
          id: complaints.id,
          complaintId: complaints.complaintId,
          title: complaints.title,
          category: complaints.category,
          priority: complaints.priority,
          status: complaints.status,
          createdAt: complaints.createdAt,
          updatedAt: complaints.updatedAt,
          userFirstName: users.firstName,
          userLastName: users.lastName,
          userEmail: users.email,
          userPhone: users.phone
        })
        .from(complaints)
        .leftJoin(users, eq(complaints.userId, users.id))
        .orderBy(desc(complaints.createdAt))
        .limit(50);

      return NextResponse.json({
        overview: {
          totalComplaints: totalComplaints.count,
          recentComplaints: recentComplaints[0]?.count || 0,
          resolutionRate: parseFloat(resolutionRate),
          avgResolutionTime: avgResolutionTime[0]?.avg || 0,
          totalPassengers: allPassengers.length,
          activePassengers: allPassengers.filter(p => p.isActive).length,
          pendingComplaints: totalComplaints.count - resolvedCount,
        },
        complaintsByStatus: complaintsByStatus.map(item => ({
          label: item.status,
          value: item.count,
        })),
        complaintsByCategory: complaintsByCategory.map(item => ({
          label: item.categoryName || 'Unknown',
          value: item.count,
          categoryId: item.categoryId,
        })),
        complaintsByPriority: complaintsByPriority.map(item => ({
          label: item.priority,
          value: item.count,
        })),
        userStats: userStats.map(item => ({
          label: item.role,
          value: item.count,
        })),
        aiAccuracy,
        recentActions: recentActions.map(action => ({
          id: action.id,
          action: action.action,
          target: `${action.targetType} ${action.targetId}`,
          actor: action.actorEmail,
          timestamp: action.createdAt,
        })),
        complaintTrends: complaintTrends.map(trend => ({
          date: trend.date,
          count: trend.count,
        })),
        // Real-time user tracking data
        realTimeActivity: {
          ...complaintRouteActivity,
          userTracking: trackingAnalytics ? {
            totalPageViews: trackingAnalytics.totalPageViews,
            uniqueUsers: trackingAnalytics.uniqueUsers,
            conversionRate: trackingAnalytics.conversionRate,
            averageResponseTime: trackingAnalytics.averageResponseTime,
            popularPages: trackingAnalytics.popularPages
          } : null
        },
        // Passenger data
        passengers: {
          total: allPassengers.length,
          active: allPassengers.filter(p => p.isActive).length,
          withComplaints: allPassengers.filter(p => p.complaintCount > 0).length,
          topComplainants: allPassengers
            .filter(p => p.complaintCount > 0)
            .sort((a, b) => b.complaintCount - a.complaintCount)
            .slice(0, 10)
            .map(p => ({
              name: `${p.firstName} ${p.lastName}`,
              email: p.email,
              phone: p.phone,
              complaintCount: p.complaintCount,
              joinedDate: p.createdAt
            })),
          allPassengers: allPassengers.map(p => ({
            id: p.id,
            name: `${p.firstName} ${p.lastName}`,
            email: p.email,
            phone: p.phone,
            isActive: p.isActive,
            complaintCount: p.complaintCount,
            joinedDate: p.createdAt
          }))
        },
        // Recent complaints with full details
        recentComplaintsDetailed: recentComplaintsDetailed.map(c => ({
          id: c.id,
          complaintId: c.complaintId,
          title: c.title,
          category: c.category,
          priority: c.priority,
          status: c.status,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          passengerName: `${c.userFirstName} ${c.userLastName}`,
          passengerEmail: c.userEmail,
          passengerPhone: c.userPhone,
          daysOld: Math.floor(
            (new Date().getTime() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24)
          )
        })),
        period: {
          days,
          startDate: startDate.toISOString(),
          endDate: new Date().toISOString(),
        }
      });

    } catch (error) {
      console.error("Admin analytics error:", error);
      return NextResponse.json(
        { error: "Failed to fetch analytics data" },
        { status: 500 }
      );
    }
  });
}
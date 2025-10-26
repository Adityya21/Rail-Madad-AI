import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, users, departments, aiFeedback, analyticsEvents } from "@/db/schema";
import { eq, count, sql, desc, and, gte, lte, or } from "drizzle-orm";

// Force dynamic rendering due to request.headers usage
export const dynamic = 'force-dynamic';

// GET /api/analytics - Get system analytics
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get("X-User-Id");
    const userRole = request.headers.get("X-User-Role");

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const timeframe = searchParams.get("timeframe") || "7d"; // 7d, 30d, 90d, 1y

    // Calculate date range
    const now = new Date();
    let fromDate = new Date();
    
    switch (timeframe) {
      case "7d":
        fromDate.setDate(now.getDate() - 7);
        break;
      case "30d":
        fromDate.setDate(now.getDate() - 30);
        break;
      case "90d":
        fromDate.setDate(now.getDate() - 90);
        break;
      case "1y":
        fromDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        fromDate.setDate(now.getDate() - 7);
    }

    if (startDate) fromDate = new Date(startDate);
    if (endDate) now.setTime(new Date(endDate).getTime());

    // Basic stats
    const totalComplaints = await db.select({ count: count() }).from(complaints);
    const totalUsers = await db.select({ count: count() }).from(users);
    
    // Complaints by status
    const complaintsByStatus = await db
      .select({
        status: complaints.status,
        count: count(),
      })
      .from(complaints)
      .where(
        and(
          gte(complaints.createdAt, fromDate.toISOString()),
          lte(complaints.createdAt, now.toISOString())
        )
      )
      .groupBy(complaints.status);

    // Complaints by category
    const complaintsByCategory = await db
      .select({
        category: complaints.category,
        count: count(),
      })
      .from(complaints)
      .where(
        and(
          gte(complaints.createdAt, fromDate.toISOString()),
          lte(complaints.createdAt, now.toISOString())
        )
      )
      .groupBy(complaints.category);

    // Complaints by priority
    const complaintsByPriority = await db
      .select({
        priority: complaints.priority,
        count: count(),
      })
      .from(complaints)
      .where(
        and(
          gte(complaints.createdAt, fromDate.toISOString()),
          lte(complaints.createdAt, now.toISOString())
        )
      )
      .groupBy(complaints.priority);

    // Complaints by sentiment
    const complaintsBySentiment = await db
      .select({
        sentiment: complaints.sentiment,
        count: count(),
      })
      .from(complaints)
      .where(
        and(
          gte(complaints.createdAt, fromDate.toISOString()),
          lte(complaints.createdAt, now.toISOString()),
          sql`${complaints.sentiment} IS NOT NULL`
        )
      )
      .groupBy(complaints.sentiment);

    // Resolution time analysis - SQLite version
    const avgResolutionTime = await db
      .select({
        avg: sql<number>`AVG(julianday(${complaints.resolvedAt}) - julianday(${complaints.createdAt}))`,
      })
      .from(complaints)
      .where(
        and(
          sql`${complaints.resolvedAt} IS NOT NULL`,
          gte(complaints.createdAt, fromDate.toISOString()),
          lte(complaints.createdAt, now.toISOString())
        )
      );

    // Department workload
    const departmentWorkload = await db
      .select({
        departmentId: departments.id,
        departmentName: departments.name,
        totalComplaints: count(complaints.id),
        pendingComplaints: sql<number>`COUNT(CASE WHEN ${complaints.status} IN ('new', 'assigned', 'in_progress') THEN 1 END)`,
        resolvedComplaints: sql<number>`COUNT(CASE WHEN ${complaints.status} = 'resolved' THEN 1 END)`,
      })
      .from(departments)
      .leftJoin(complaints, eq(complaints.departmentId, departments.id))
      .where(
        or(
          sql`${complaints.createdAt} IS NULL`,
          and(
            gte(complaints.createdAt, fromDate.toISOString()),
            lte(complaints.createdAt, now.toISOString())
          )
        )
      )
      .groupBy(departments.id, departments.name);

    // Daily complaint trends - SQLite version
    const dailyTrends = await db
      .select({
        date: sql<string>`date(${complaints.createdAt})`,
        count: count(),
        resolved: sql<number>`COUNT(CASE WHEN ${complaints.status} = 'resolved' THEN 1 END)`,
      })
      .from(complaints)
      .where(
        and(
          gte(complaints.createdAt, fromDate.toISOString()),
          lte(complaints.createdAt, now.toISOString())
        )
      )
      .groupBy(sql`date(${complaints.createdAt})`)
      .orderBy(sql`date(${complaints.createdAt})`);

    // AI accuracy metrics (admin only)
    let aiMetrics = null;
    if (userRole === "admin") {
      const totalAIClassifications = await db
        .select({ count: count() })
        .from(complaints)
        .where(eq(complaints.isAiClassified, true));

      const feedbackCount = await db.select({ count: count() }).from(aiFeedback);

      // Mock AI accuracy calculation (in production, calculate from actual feedback)
      aiMetrics = {
        totalClassifications: totalAIClassifications[0]?.count || 0,
        totalFeedback: feedbackCount[0]?.count || 0,
        accuracy: {
          classification: 89.5 + Math.random() * 5, // Mock data
          sentiment: 92.1 + Math.random() * 3,
          priority: 87.3 + Math.random() * 4,
        },
        improvementTrend: 2.3, // Mock improvement percentage
      };
    }

    // User activity stats
    const userStats = await db
      .select({
        role: users.role,
        count: count(),
        active: sql<number>`COUNT(CASE WHEN ${users.isActive} THEN 1 END)`,
      })
      .from(users)
      .groupBy(users.role);

    const response = {
      period: {
        from: fromDate.toISOString(),
        to: now.toISOString(),
        timeframe,
      },
      overview: {
        totalComplaints: totalComplaints[0]?.count || 0,
        totalUsers: totalUsers[0]?.count || 0,
        averageResolutionTime: Math.round((avgResolutionTime[0]?.avg || 0) * 10) / 10,
        pendingComplaints: complaintsByStatus.find(s => ["new", "assigned", "in_progress"].includes(s.status))?.count || 0,
        resolvedComplaints: complaintsByStatus.find(s => s.status === "resolved")?.count || 0,
      },
      charts: {
        complaintsByStatus: complaintsByStatus.map(item => ({
          label: item.status.replace("_", " ").toUpperCase(),
          value: item.count,
          status: item.status,
        })),
        complaintsByCategory: complaintsByCategory.map(item => ({
          label: item.category.replace("_", " ").toUpperCase(),
          value: item.count,
          category: item.category,
        })),
        complaintsByPriority: complaintsByPriority.map(item => ({
          label: item.priority.toUpperCase(),
          value: item.count,
          priority: item.priority,
        })),
        complaintsBySentiment: complaintsBySentiment.map(item => ({
          label: item.sentiment?.replace("_", " ").toUpperCase() || "UNKNOWN",
          value: item.count,
          sentiment: item.sentiment,
        })),
        dailyTrends: dailyTrends.map(item => ({
          date: item.date,
          complaints: item.count,
          resolved: item.resolved,
        })),
      },
      departments: departmentWorkload.map(dept => ({
        id: dept.departmentId,
        name: dept.departmentName,
        totalComplaints: dept.totalComplaints,
        pendingComplaints: dept.pendingComplaints,
        resolvedComplaints: dept.resolvedComplaints,
        workloadPercentage: Math.round((dept.pendingComplaints / Math.max(dept.totalComplaints, 1)) * 100),
      })),
      users: userStats.map(stat => ({
        role: stat.role,
        total: stat.count,
        active: stat.active,
      })),
      ai: aiMetrics,
    };

    // Log analytics request for tracking
    await db.insert(analyticsEvents).values({
      eventType: "analytics_view",
      eventData: { timeframe, userRole },
      userId,
    });

    return NextResponse.json(response);

  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


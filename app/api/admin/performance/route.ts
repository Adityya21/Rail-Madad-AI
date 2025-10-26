import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, users, departmentStaff, departments, inspectionReports, taskAssignments } from "@/db/schema";
import { eq, and, sql, gte, desc, count } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

// GET /api/admin/performance - Get comprehensive performance metrics
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can access performance metrics
      if (user.role !== "admin") {
        return NextResponse.json(
          { error: "Only administrators can access performance metrics" },
          { status: 403 }
        );
      }

      const searchParams = authedRequest.nextUrl.searchParams;
      const timeRange = searchParams.get("timeRange") || "30"; // Default last 30 days
      const departmentId = searchParams.get("departmentId");

      // Calculate date threshold
      const dateThreshold = new Date();
      dateThreshold.setDate(dateThreshold.getDate() - parseInt(timeRange));
      const thresholdISO = dateThreshold.toISOString();

      // 1. Overall System Metrics
      const overallMetrics = await db.select({
        totalComplaints: sql<number>`cast(count(*) as int)`,
        resolvedComplaints: sql<number>`cast(sum(case when status = 'resolved' then 1 else 0 end) as int)`,
        pendingComplaints: sql<number>`cast(sum(case when status in ('new', 'assigned', 'in_progress') then 1 else 0 end) as int)`,
        avgResolutionHours: sql<number>`cast(avg(case when resolved_at is not null then (julianday(resolved_at) - julianday(created_at)) * 24 else null end) as real)`,
      })
      .from(complaints)
      .where(gte(complaints.createdAt, thresholdISO));

      // 2. Staff Performance Metrics
      const staffPerformanceQuery = db.select({
        staffId: users.id,
        staffName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
        staffEmail: users.email,
        departmentName: departments.name,
        totalAssigned: sql<number>`cast(count(${complaints.id}) as int)`,
        resolved: sql<number>`cast(sum(case when ${complaints.status} = 'resolved' then 1 else 0 end) as int)`,
        inProgress: sql<number>`cast(sum(case when ${complaints.status} = 'in_progress' then 1 else 0 end) as int)`,
        avgResolutionHours: sql<number>`cast(avg(case when ${complaints.resolvedAt} is not null then (julianday(${complaints.resolvedAt}) - julianday(${complaints.createdAt})) * 24 else null end) as real)`,
        inspectionReportsCount: sql<number>`cast(count(distinct ${inspectionReports.id}) as int)`,
      })
      .from(users)
      .leftJoin(complaints, eq(users.id, complaints.assignedUserId))
      .leftJoin(departmentStaff, eq(users.id, departmentStaff.userId))
      .leftJoin(departments, eq(departmentStaff.departmentId, departments.id))
      .leftJoin(inspectionReports, eq(users.id, inspectionReports.inspectorUserId))
      .where(and(
        eq(users.role, "staff"),
        eq(users.isActive, true),
        gte(complaints.createdAt, thresholdISO)
      ))
      .groupBy(users.id, users.firstName, users.lastName, users.email, departments.name);

      const staffPerformance = await staffPerformanceQuery;

      // 3. Department Performance Metrics
      const departmentMetrics = await db.select({
        departmentId: departments.id,
        departmentName: departments.name,
        totalComplaints: sql<number>`cast(count(${complaints.id}) as int)`,
        resolvedComplaints: sql<number>`cast(sum(case when ${complaints.status} = 'resolved' then 1 else 0 end) as int)`,
        avgResolutionHours: sql<number>`cast(avg(case when ${complaints.resolvedAt} is not null then (julianday(${complaints.resolvedAt}) - julianday(${complaints.createdAt})) * 24 else null end) as real)`,
        staffCount: sql<number>`cast(count(distinct ${departmentStaff.userId}) as int)`,
        inspectionReportsCount: sql<number>`cast(count(distinct ${inspectionReports.id}) as int)`,
      })
      .from(departments)
      .leftJoin(complaints, eq(departments.id, complaints.departmentId))
      .leftJoin(departmentStaff, and(
        eq(departments.id, departmentStaff.departmentId),
        eq(departmentStaff.isActive, true)
      ))
      .leftJoin(inspectionReports, eq(complaints.id, inspectionReports.complaintId))
      .where(and(
        eq(departments.isActive, true),
        departmentId ? eq(departments.id, departmentId) : sql`1=1`,
        gte(complaints.createdAt, thresholdISO)
      ))
      .groupBy(departments.id, departments.name);

      // 4. Daily Complaint Trend (last 30 days)
      const dailyTrend = await db.select({
        date: sql<string>`date(${complaints.createdAt})`,
        newComplaints: sql<number>`cast(count(case when ${complaints.status} = 'new' then 1 end) as int)`,
        resolvedComplaints: sql<number>`cast(count(case when ${complaints.status} = 'resolved' then 1 end) as int)`,
        totalComplaints: sql<number>`cast(count(*) as int)`,
      })
      .from(complaints)
      .where(gte(complaints.createdAt, thresholdISO))
      .groupBy(sql`date(${complaints.createdAt})`)
      .orderBy(sql`date(${complaints.createdAt})`);

      // 5. Category Performance
      const categoryMetrics = await db.select({
        category: complaints.category,
        totalComplaints: sql<number>`cast(count(*) as int)`,
        resolvedComplaints: sql<number>`cast(sum(case when ${complaints.status} = 'resolved' then 1 else 0 end) as int)`,
        avgResolutionHours: sql<number>`cast(avg(case when ${complaints.resolvedAt} is not null then (julianday(${complaints.resolvedAt}) - julianday(${complaints.createdAt})) * 24 else null end) as real)`,
        resolutionRate: sql<number>`cast((sum(case when ${complaints.status} = 'resolved' then 1 else 0 end) * 100.0 / count(*)) as real)`,
      })
      .from(complaints)
      .where(gte(complaints.createdAt, thresholdISO))
      .groupBy(complaints.category)
      .orderBy(desc(sql`count(*)`));

      // 6. Priority-based Metrics
      const priorityMetrics = await db.select({
        priority: complaints.priority,
        totalComplaints: sql<number>`cast(count(*) as int)`,
        resolvedComplaints: sql<number>`cast(sum(case when ${complaints.status} = 'resolved' then 1 else 0 end) as int)`,
        avgResolutionHours: sql<number>`cast(avg(case when ${complaints.resolvedAt} is not null then (julianday(${complaints.resolvedAt}) - julianday(${complaints.createdAt})) * 24 else null end) as real)`,
        resolutionRate: sql<number>`cast((sum(case when ${complaints.status} = 'resolved' then 1 else 0 end) * 100.0 / count(*)) as real)`,
      })
      .from(complaints)
      .where(gte(complaints.createdAt, thresholdISO))
      .groupBy(complaints.priority)
      .orderBy(desc(sql`count(*)`));

      // 7. Inspection Quality Metrics
      const inspectionMetrics = await db.select({
        totalReports: sql<number>`cast(count(*) as int)`,
        approvedReports: sql<number>`cast(sum(case when ${inspectionReports.status} = 'approved' then 1 else 0 end) as int)`,
        rejectedReports: sql<number>`cast(sum(case when ${inspectionReports.status} = 'rejected' then 1 else 0 end) as int)`,
        pendingReports: sql<number>`cast(sum(case when ${inspectionReports.status} = 'pending_admin_review' then 1 else 0 end) as int)`,
        avgScore: sql<number>`cast(avg(${inspectionReports.overallScore}) as real)`,
        complaintsResolved: sql<number>`cast(sum(case when ${inspectionReports.isComplaintResolved} = 1 then 1 else 0 end) as int)`,
      })
      .from(inspectionReports)
      .where(gte(inspectionReports.createdAt, thresholdISO));

      // 8. Task Assignment Metrics
      const taskMetrics = await db.select({
        totalTasks: sql<number>`cast(count(*) as int)`,
        completedTasks: sql<number>`cast(sum(case when ${taskAssignments.status} = 'completed' then 1 else 0 end) as int)`,
        inProgressTasks: sql<number>`cast(sum(case when ${taskAssignments.status} = 'in_progress' then 1 else 0 end) as int)`,
        assignedTasks: sql<number>`cast(sum(case when ${taskAssignments.status} = 'assigned' then 1 else 0 end) as int)`,
        avgCompletionHours: sql<number>`cast(avg(case when ${taskAssignments.completedAt} is not null then (julianday(${taskAssignments.completedAt}) - julianday(${taskAssignments.createdAt})) * 24 else null end) as real)`,
      })
      .from(taskAssignments)
      .where(gte(taskAssignments.createdAt, thresholdISO));

      // Calculate resolution rate for overall metrics
      const totalComplaints = overallMetrics[0]?.totalComplaints || 0;
      const resolvedComplaints = overallMetrics[0]?.resolvedComplaints || 0;
      const resolutionRate = totalComplaints > 0 ? (resolvedComplaints / totalComplaints) * 100 : 0;

      // Real-time metrics for dashboard updates
      const realtimeMetrics = {
        totalComplaintsToday: await db.select({ count: sql<number>`cast(count(*) as int)` })
          .from(complaints)
          .where(sql`date(created_at) = date('now')`),
        resolvedToday: await db.select({ count: sql<number>`cast(count(*) as int)` })
          .from(complaints)
          .where(and(
            sql`date(created_at) = date('now')`,
            eq(complaints.status, 'resolved')
          )),
        pendingAssignments: await db.select({ count: sql<number>`cast(count(*) as int)` })
          .from(complaints)
          .where(eq(complaints.status, 'new')),
        activeInspections: await db.select({ count: sql<number>`cast(count(*) as int)` })
          .from(inspectionReports)
          .where(eq(inspectionReports.status, 'pending_admin_review')),
      };

      // Format response
      return NextResponse.json({
        timeRange: parseInt(timeRange),
        overallMetrics: {
          ...overallMetrics[0],
          resolutionRate: Math.round(resolutionRate * 100) / 100,
        },
        realtime: {
          totalComplaintsToday: realtimeMetrics.totalComplaintsToday[0]?.count || 0,
          resolvedToday: realtimeMetrics.resolvedToday[0]?.count || 0,
          pendingAssignments: realtimeMetrics.pendingAssignments[0]?.count || 0,
          activeInspections: realtimeMetrics.activeInspections[0]?.count || 0,
          lastUpdated: new Date().toISOString(),
        },
        staffPerformance: staffPerformance.map(staff => ({
          ...staff,
          resolutionRate: staff.totalAssigned > 0 ? Math.round((staff.resolved / staff.totalAssigned) * 100 * 100) / 100 : 0,
          avgResolutionHours: staff.avgResolutionHours ? Math.round(staff.avgResolutionHours * 100) / 100 : null,
        })),
        departmentMetrics: departmentMetrics.map(dept => ({
          ...dept,
          resolutionRate: dept.totalComplaints > 0 ? Math.round((dept.resolvedComplaints / dept.totalComplaints) * 100 * 100) / 100 : 0,
          avgResolutionHours: dept.avgResolutionHours ? Math.round(dept.avgResolutionHours * 100) / 100 : null,
        })),
        dailyTrend,
        categoryMetrics: categoryMetrics.map(cat => ({
          ...cat,
          avgResolutionHours: cat.avgResolutionHours ? Math.round(cat.avgResolutionHours * 100) / 100 : null,
          resolutionRate: Math.round(cat.resolutionRate * 100) / 100,
        })),
        priorityMetrics: priorityMetrics.map(priority => ({
          ...priority,
          avgResolutionHours: priority.avgResolutionHours ? Math.round(priority.avgResolutionHours * 100) / 100 : null,
          resolutionRate: Math.round(priority.resolutionRate * 100) / 100,
        })),
        inspectionMetrics: {
          ...inspectionMetrics[0],
          avgScore: inspectionMetrics[0]?.avgScore ? Math.round(inspectionMetrics[0].avgScore * 100) / 100 : null,
          approvalRate: inspectionMetrics[0]?.totalReports > 0 
            ? Math.round((inspectionMetrics[0].approvedReports / inspectionMetrics[0].totalReports) * 100 * 100) / 100 
            : 0,
        },
        taskMetrics: {
          ...taskMetrics[0],
          completionRate: taskMetrics[0]?.totalTasks > 0 
            ? Math.round((taskMetrics[0].completedTasks / taskMetrics[0].totalTasks) * 100 * 100) / 100 
            : 0,
          avgCompletionHours: taskMetrics[0]?.avgCompletionHours ? Math.round(taskMetrics[0].avgCompletionHours * 100) / 100 : null,
        },
      });

    } catch (error) {
      console.error("Performance metrics error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}
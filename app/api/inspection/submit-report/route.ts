import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { inspectionReports, inspectionChecklists, complaints, notifications, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

// POST /api/inspection/submit-report - Inspector submits inspection report
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff with inspector role can submit reports
      // For now, we allow any staff to submit inspection reports
      if (user.role !== 'staff' && user.role !== 'admin') {
        return NextResponse.json(
          { error: "Only staff members can submit inspection reports" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const { complaintId, checklistId, inspectionResults, overallScore, inspectorNotes } = body;

      // Validate required fields
      if (!complaintId || !checklistId || !inspectionResults || overallScore === undefined) {
        return NextResponse.json(
          { error: "Missing required fields" },
          { status: 400 }
        );
      }

      // Verify complaint exists and is resolved
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, complaintId))
        .limit(1);

      if (!complaint) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      // Verify checklist exists
      const [checklist] = await db
        .select()
        .from(inspectionChecklists)
        .where(eq(inspectionChecklists.id, checklistId))
        .limit(1);

      if (!checklist) {
        return NextResponse.json(
          { error: "Inspection checklist not found" },
          { status: 404 }
        );
      }

      // Determine if complaint is resolved based on score
      const isResolved = overallScore >= 70; // 70% or above means complaint is resolved

      // Create inspection report
      const [report] = await db
        .insert(inspectionReports)
        .values({
          complaintId,
          checklistId,
          inspectorUserId: user.id,
          inspectionResults: JSON.stringify(inspectionResults),
          overallScore,
          status: 'pending_admin_review',
          inspectorNotes: inspectorNotes || null,
          isComplaintResolved: isResolved,
        })
        .returning();

      // Create notification for admin to review the report
      const [admin] = await db
        .select()
        .from(users)
        .where(eq(users.role, 'admin'))
        .limit(1);

      if (admin) {
        await db.insert(notifications).values({
          userId: admin.id,
          complaintId,
          type: 'inspection_report_submitted',
          title: 'New Inspection Report for Review',
          message: `Inspector ${user.firstName} ${user.lastName} has submitted an inspection report for complaint: ${complaint.title}. Score: ${overallScore}%`,
          isRead: false,
          metadata: {
            inspectorId: user.id,
            inspectorName: `${user.firstName} ${user.lastName}`,
            reportId: report.id,
            overallScore,
            isComplaintResolved: isResolved,
          },
        });
      }

      return NextResponse.json({
        success: true,
        message: "Inspection report submitted successfully",
        report: {
          id: report.id,
          complaintId: report.complaintId,
          overallScore: report.overallScore,
          status: report.status,
          isComplaintResolved: report.isComplaintResolved,
          createdAt: report.createdAt,
        },
      });

    } catch (error) {
      console.error("Submit inspection report error:", error);
      return NextResponse.json(
        { error: "Failed to submit inspection report" },
        { status: 500 }
      );
    }
  });
}

// GET /api/inspection/submit-report - Get inspection reports
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const searchParams = authedRequest.nextUrl.searchParams;
      const complaintId = searchParams.get('complaintId');
      const status = searchParams.get('status');

      // Build where conditions
      const conditions = [];
      
      if (user.role === 'staff') {
        // Staff can only see their own reports
        conditions.push(eq(inspectionReports.inspectorUserId, user.id));
      }

      if (complaintId) {
        conditions.push(eq(inspectionReports.complaintId, complaintId));
      }

      if (status) {
        conditions.push(eq(inspectionReports.status, status as any));
      }

      // Execute query with combined conditions
      const reports = conditions.length > 0
        ? await db.select().from(inspectionReports).where(and(...conditions))
        : await db.select().from(inspectionReports);

      return NextResponse.json({
        reports,
        totalCount: reports.length,
      });

    } catch (error) {
      console.error("Get inspection reports error:", error);
      return NextResponse.json(
        { error: "Failed to fetch inspection reports" },
        { status: 500 }
      );
    }
  });
}

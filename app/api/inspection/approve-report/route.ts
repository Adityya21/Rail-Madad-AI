import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { inspectionReports, complaints, notifications, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

// POST /api/inspection/approve-report - Admin approves or rejects inspection report
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can approve reports
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Only administrators can approve inspection reports" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const { reportId, approved, adminNotes } = body;

      if (!reportId || approved === undefined) {
        return NextResponse.json(
          { error: "Report ID and approval status are required" },
          { status: 400 }
        );
      }

      // Get the inspection report
      const [report] = await db
        .select()
        .from(inspectionReports)
        .where(eq(inspectionReports.id, reportId))
        .limit(1);

      if (!report) {
        return NextResponse.json(
          { error: "Inspection report not found" },
          { status: 404 }
        );
      }

      // Update report status
      const newStatus = approved ? 'approved' : 'rejected';
      await db
        .update(inspectionReports)
        .set({
          status: newStatus,
          adminUserId: user.id,
          adminNotes: adminNotes || null,
          reviewedAt: new Date().toISOString(),
        })
        .where(eq(inspectionReports.id, reportId));

      // If approved and complaint is resolved, update complaint status
      if (approved && report.isComplaintResolved) {
        await db
          .update(complaints)
          .set({
            status: 'closed',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(complaints.id, report.complaintId));
      }

      // Get complaint and inspector info for notifications
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, report.complaintId))
        .limit(1);

      // Notify inspector
      await db.insert(notifications).values({
        userId: report.inspectorUserId,
        complaintId: report.complaintId,
        type: 'inspection_report_reviewed',
        title: approved ? 'Inspection Report Approved' : 'Inspection Report Rejected',
        message: approved 
          ? `Your inspection report for complaint "${complaint?.title}" has been approved by admin.`
          : `Your inspection report for complaint "${complaint?.title}" has been rejected. Please review and resubmit.`,
        isRead: false,
        metadata: {
          reportId,
          approved,
          adminNotes,
          reviewedBy: user.id,
          reviewedByName: `${user.firstName} ${user.lastName}`,
        },
      });

      // If approved and closed, notify the complaint creator
      if (approved && report.isComplaintResolved && complaint) {
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: report.complaintId,
          type: 'complaint_closed',
          title: 'Complaint Verified and Closed',
          message: `Your complaint "${complaint.title}" has been inspected, verified, and officially closed. Thank you for using Rail Madad.`,
          isRead: false,
          metadata: {
            closedBy: user.id,
            inspectionScore: report.overallScore,
          },
        });
      }

      return NextResponse.json({
        success: true,
        message: approved 
          ? "Inspection report approved successfully"
          : "Inspection report rejected",
        report: {
          id: reportId,
          status: newStatus,
          reviewedAt: new Date().toISOString(),
        },
      });

    } catch (error) {
      console.error("Approve inspection report error:", error);
      return NextResponse.json(
        { error: "Failed to process inspection report" },
        { status: 500 }
      );
    }
  });
}

// GET /api/inspection/approve-report - Get pending reports for admin review
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can view pending reports
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 403 }
        );
      }

      // Get all pending reports
      const pendingReports = await db
        .select()
        .from(inspectionReports)
        .where(eq(inspectionReports.status, 'pending_admin_review'));

      return NextResponse.json({
        pendingReports,
        totalCount: pendingReports.length,
      });

    } catch (error) {
      console.error("Get pending reports error:", error);
      return NextResponse.json(
        { error: "Failed to fetch pending reports" },
        { status: 500 }
      );
    }
  });
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, notifications, users } from "@/db/schema";
import { resolutionSubmissions, qualityCheckLogs } from "@/db/schema-quality-check";
import { eq, and, inArray, desc } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const reviewSchema = z.object({
  resolutionId: z.string(),
  decision: z.enum(['approve', 'reject', 'request_rework']),
  adminFeedback: z.string().optional(),
  adminScore: z.number().min(0).max(100).optional(),
});

/**
 * GET /api/admin/review-resolutions
 * Get all resolutions pending manual review
 */
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized. Admin access required." },
          { status: 403 }
        );
      }

      const { searchParams } = new URL(authedRequest.url);
      const status = searchParams.get('status') || 'pending_manual_review';

      // Get resolutions based on status
      let resolutions;
      
      if (status === 'all') {
        resolutions = await db
          .select()
          .from(resolutionSubmissions)
          .orderBy(desc(resolutionSubmissions.createdAt));
      } else {
        resolutions = await db
          .select()
          .from(resolutionSubmissions)
          .where(eq(resolutionSubmissions.status, status as any))
          .orderBy(desc(resolutionSubmissions.createdAt));
      }

      // Get complaint details for each resolution
      const enrichedResolutions = await Promise.all(
        resolutions.map(async (resolution) => {
          const [complaint] = await db
            .select()
            .from(complaints)
            .where(eq(complaints.id, resolution.complaintId))
            .limit(1);

          const [staffMember] = await db
            .select({
              id: users.id,
              firstName: users.firstName,
              lastName: users.lastName,
              email: users.email,
            })
            .from(users)
            .where(eq(users.id, resolution.staffUserId))
            .limit(1);

          const [passenger] = await db
            .select({
              id: users.id,
              firstName: users.firstName,
              lastName: users.lastName,
              email: users.email,
            })
            .from(users)
            .where(eq(users.id, complaint?.userId || ''))
            .limit(1);

          return {
            ...resolution,
            complaint,
            staffMember,
            passenger,
          };
        })
      );

      // Calculate statistics
      const stats = {
        pendingReview: resolutions.filter(r => r.status === 'pending_manual_review').length,
        autoApproved: resolutions.filter(r => r.status === 'auto_approved').length,
        approved: resolutions.filter(r => r.status === 'approved').length,
        rejected: resolutions.filter(r => r.status === 'rejected').length,
        requiresRework: resolutions.filter(r => r.status === 'requires_rework').length,
        averageScore: resolutions.length > 0
          ? Math.round(resolutions.reduce((sum, r) => sum + r.autoScore, 0) / resolutions.length)
          : 0,
      };

      return NextResponse.json({
        success: true,
        resolutions: enrichedResolutions,
        stats,
      });

    } catch (error) {
      console.error("Get resolutions for review error:", error);
      return NextResponse.json(
        { error: "Failed to fetch resolutions" },
        { status: 500 }
      );
    }
  });
}

/**
 * POST /api/admin/review-resolutions
 * Admin reviews and approves/rejects a resolution
 */
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized. Admin access required." },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      
      const validationResult = reviewSchema.safeParse(body);
      if (!validationResult.success) {
        return NextResponse.json(
          { error: "Validation failed", details: validationResult.error.flatten() },
          { status: 400 }
        );
      }

      const { resolutionId, decision, adminFeedback, adminScore } = validationResult.data;

      // Get the resolution submission
      const [resolution] = await db
        .select()
        .from(resolutionSubmissions)
        .where(eq(resolutionSubmissions.id, resolutionId))
        .limit(1);

      if (!resolution) {
        return NextResponse.json(
          { error: "Resolution not found" },
          { status: 404 }
        );
      }

      // Get complaint details
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, resolution.complaintId))
        .limit(1);

      if (!complaint) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      const now = new Date().toISOString();

      // Handle decision
      if (decision === 'approve') {
        // Approve the resolution
        await db
          .update(resolutionSubmissions)
          .set({
            status: 'approved',
            reviewedByAdminId: user.id,
            adminFeedback: adminFeedback || 'Approved by admin',
            adminScore: adminScore || resolution.autoScore,
            reviewedAt: now,
            approvedAt: now,
            updatedAt: now,
          })
          .where(eq(resolutionSubmissions.id, resolutionId));

        // Update complaint status to resolved
        await db
          .update(complaints)
          .set({
            status: 'resolved',
            resolvedAt: now,
            updatedAt: now,
          })
          .where(eq(complaints.id, resolution.complaintId));

        // Log the admin review
        await db.insert(qualityCheckLogs).values({
          resolutionSubmissionId: resolutionId,
          complaintId: resolution.complaintId,
          complaintCategory: complaint.category,
          checkType: 'manual_admin_review',
          scoreBefore: resolution.autoScore,
          scoreAfter: adminScore || resolution.autoScore,
          criteriaChecked: resolution.keywordMatches ? 
            (resolution.keywordMatches as any[]).map((m: any) => m.criteriaType) : [],
          criteriaMatched: [],
          criteriaMissed: [],
          decision: 'approved',
          feedback: adminFeedback || 'Approved by admin',
        });

        // Notify staff member
        await db.insert(notifications).values({
          userId: resolution.staffUserId,
          complaintId: resolution.complaintId,
          type: 'system',
          title: 'Resolution Approved',
          message: `Your resolution for complaint "${complaint.title}" has been approved by admin.${adminFeedback ? '\n\nFeedback: ' + adminFeedback : ''}`,
          metadata: {
            reviewedBy: user.id,
            adminName: `${user.firstName} ${user.lastName}`,
            finalScore: adminScore || resolution.autoScore,
          },
        });

        // Notify passenger
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: resolution.complaintId,
          type: 'complaint_resolved',
          title: 'Complaint Resolved',
          message: `Your complaint "${complaint.title}" has been resolved. Please provide feedback.`,
          metadata: {
            qualityScore: adminScore || resolution.autoScore,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Resolution approved successfully",
          result: {
            resolutionId,
            status: 'approved',
            complaintStatus: 'resolved',
          },
        });

      } else if (decision === 'reject') {
        // Reject the resolution
        await db
          .update(resolutionSubmissions)
          .set({
            status: 'rejected',
            reviewedByAdminId: user.id,
            adminFeedback: adminFeedback || 'Rejected by admin',
            adminScore: adminScore || resolution.autoScore,
            reviewedAt: now,
            updatedAt: now,
          })
          .where(eq(resolutionSubmissions.id, resolutionId));

        // Keep complaint in progress
        await db
          .update(complaints)
          .set({
            status: 'in_progress',
            updatedAt: now,
          })
          .where(eq(complaints.id, resolution.complaintId));

        // Log the admin review
        await db.insert(qualityCheckLogs).values({
          resolutionSubmissionId: resolutionId,
          complaintId: resolution.complaintId,
          complaintCategory: complaint.category,
          checkType: 'manual_admin_review',
          scoreBefore: resolution.autoScore,
          scoreAfter: adminScore || resolution.autoScore,
          criteriaChecked: [],
          criteriaMatched: [],
          criteriaMissed: [],
          decision: 'rejected',
          feedback: adminFeedback || 'Rejected by admin',
        });

        // Notify staff member
        await db.insert(notifications).values({
          userId: resolution.staffUserId,
          complaintId: resolution.complaintId,
          type: 'system',
          title: 'Resolution Rejected',
          message: `Your resolution for complaint "${complaint.title}" has been rejected.${adminFeedback ? '\n\nFeedback: ' + adminFeedback : ''}`,
          metadata: {
            reviewedBy: user.id,
            adminName: `${user.firstName} ${user.lastName}`,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Resolution rejected",
          result: {
            resolutionId,
            status: 'rejected',
          },
        });

      } else if (decision === 'request_rework') {
        // Request rework
        await db
          .update(resolutionSubmissions)
          .set({
            status: 'requires_rework',
            reviewedByAdminId: user.id,
            adminFeedback: adminFeedback || 'Rework requested by admin',
            reviewedAt: now,
            updatedAt: now,
          })
          .where(eq(resolutionSubmissions.id, resolutionId));

        // Log the admin review
        await db.insert(qualityCheckLogs).values({
          resolutionSubmissionId: resolutionId,
          complaintId: resolution.complaintId,
          complaintCategory: complaint.category,
          checkType: 'manual_admin_review',
          scoreBefore: resolution.autoScore,
          scoreAfter: resolution.autoScore,
          criteriaChecked: [],
          criteriaMatched: [],
          criteriaMissed: [],
          decision: 'requires_rework',
          feedback: adminFeedback || 'Rework requested by admin',
        });

        // Notify staff member
        await db.insert(notifications).values({
          userId: resolution.staffUserId,
          complaintId: resolution.complaintId,
          type: 'system',
          title: 'Resolution Needs Improvement',
          message: `Your resolution for complaint "${complaint.title}" needs improvement.${adminFeedback ? '\n\nFeedback: ' + adminFeedback : ''}`,
          metadata: {
            reviewedBy: user.id,
            adminName: `${user.firstName} ${user.lastName}`,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Rework requested",
          result: {
            resolutionId,
            status: 'requires_rework',
          },
        });
      }
      
      // Fallback return (shouldn't reach here)
      return NextResponse.json(
        { error: "Invalid decision" },
        { status: 400 }
      );

    } catch (error) {
      console.error("Review resolution error:", error);
      return NextResponse.json(
        { error: "Failed to review resolution" },
        { status: 500 }
      );
    }
  });
}

/**
 * GET /api/admin/review-resolutions/[resolutionId]
 * Get detailed information about a specific resolution
 */
export async function PATCH(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 403 }
        );
      }

      const { searchParams } = new URL(authedRequest.url);
      const resolutionId = searchParams.get('id');

      if (!resolutionId) {
        return NextResponse.json(
          { error: "Resolution ID is required" },
          { status: 400 }
        );
      }

      // Get resolution with all related data
      const [resolution] = await db
        .select()
        .from(resolutionSubmissions)
        .where(eq(resolutionSubmissions.id, resolutionId))
        .limit(1);

      if (!resolution) {
        return NextResponse.json(
          { error: "Resolution not found" },
          { status: 404 }
        );
      }

      // Get quality check logs
      const logs = await db
        .select()
        .from(qualityCheckLogs)
        .where(eq(qualityCheckLogs.resolutionSubmissionId, resolutionId))
        .orderBy(desc(qualityCheckLogs.createdAt));

      return NextResponse.json({
        success: true,
        resolution,
        logs,
      });

    } catch (error) {
      console.error("Get resolution details error:", error);
      return NextResponse.json(
        { error: "Failed to fetch resolution details" },
        { status: 500 }
      );
    }
  });
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, notifications, users } from "@/db/schema";
import { resolutionSubmissions, qualityCheckLogs } from "@/db/schema-quality-check";
import {
  resolutionWorkEvidence,
  adminApprovalRecords,
  staffFakeResolutionMetrics,
  complaintActivityTimeline,
  resolutionTimeTracking,
  staffChecklistCompletions,
} from "@/db/schema-verification";
import { eq, and, inArray, desc, sql } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { logActivity, trackResolutionTime } from "@/lib/resolution-verification";
import { z } from "zod";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const approvalSchema = z.object({
  complaintId: z.string(),
  decision: z.enum(['approved', 'rejected', 'needs_more_info']),
  adminComments: z.string().optional(),
  qualityRating: z.number().min(1).max(5).optional(), // 1-5 stars
  wasProofAdequate: z.boolean().optional(),
  wasTimeSpentReasonable: z.boolean().optional(),
  suggestedImprovements: z.string().optional(),
});

/**
 * GET /api/admin/approve-resolution
 * Get all complaints pending admin approval with comprehensive verification data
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
      const filterStatus = searchParams.get('status') || 'pending_admin_approval';
      const flaggedOnly = searchParams.get('flaggedOnly') === 'true';

      // Get complaints
      let complaintsQuery;
      
      if (filterStatus === 'all') {
        complaintsQuery = db.select().from(complaints);
      } else {
        complaintsQuery = db
          .select()
          .from(complaints)
          .where(eq(complaints.status, filterStatus as any));
      }
      
      const pendingComplaints = await complaintsQuery;

      // Enrich with verification data
      const enrichedComplaints = await Promise.all(
        pendingComplaints.map(async (complaint) => {
          // Get resolution submission
          const [resolutionSubmission] = await db
            .select()
            .from(resolutionSubmissions)
            .where(eq(resolutionSubmissions.complaintId, complaint.id))
            .orderBy(desc(resolutionSubmissions.createdAt))
            .limit(1);

          // Get work evidence
          const [workEvidence] = await db
            .select()
            .from(resolutionWorkEvidence)
            .where(eq(resolutionWorkEvidence.complaintId, complaint.id))
            .orderBy(desc(resolutionWorkEvidence.createdAt))
            .limit(1);

          // Get staff details
          const [staffMember] = await db
            .select({
              id: users.id,
              firstName: users.firstName,
              lastName: users.lastName,
              email: users.email,
            })
            .from(users)
            .where(eq(users.id, complaint.assignedUserId || ''))
            .limit(1);

          // Get passenger details
          const [passenger] = await db
            .select({
              id: users.id,
              firstName: users.firstName,
              lastName: users.lastName,
              email: users.email,
            })
            .from(users)
            .where(eq(users.id, complaint.userId))
            .limit(1);

          // Get time tracking
          const [timeTracking] = await db
            .select()
            .from(resolutionTimeTracking)
            .where(eq(resolutionTimeTracking.complaintId, complaint.id))
            .limit(1);

          // Get activity timeline
          const activities = await db
            .select()
            .from(complaintActivityTimeline)
            .where(eq(complaintActivityTimeline.complaintId, complaint.id))
            .orderBy(desc(complaintActivityTimeline.timestamp))
            .limit(10);

          // Get checklist completion
          const [checklistCompletion] = await db
            .select()
            .from(staffChecklistCompletions)
            .where(eq(staffChecklistCompletions.complaintId, complaint.id))
            .limit(1);

          // Get staff suspicion metrics
          let staffMetrics = null;
          if (complaint.assignedUserId) {
            [staffMetrics] = await db
              .select()
              .from(staffFakeResolutionMetrics)
              .where(eq(staffFakeResolutionMetrics.staffUserId, complaint.assignedUserId))
              .limit(1);
          }

      // Calculate verification score
      const verificationScore = calculateVerificationScore({
        hasProof: !!workEvidence?.referenceId,
        timeSpent: timeTracking?.activeWorkTime ?? undefined,
        checklistCompletion: checklistCompletion?.completionPercentage,
        descriptionLength: workEvidence?.resolutionDescription.length,
        staffTrustScore: staffMetrics?.trustScore,
      });          return {
            ...complaint,
            resolutionSubmission,
            workEvidence,
            staffMember,
            passenger,
            timeTracking,
            recentActivities: activities,
            checklistCompletion,
            staffMetrics,
            verificationScore,
            needsReview: workEvidence?.isSuspiciouslyFast || staffMetrics?.isFlagged,
          };
        })
      );

      // Filter flagged complaints if requested
      const filteredComplaints = flaggedOnly
        ? enrichedComplaints.filter(c => c.needsReview)
        : enrichedComplaints;

      // Calculate statistics
      const stats = {
        pendingApproval: enrichedComplaints.filter(c => c.status === 'pending_admin_approval').length,
        flaggedResolutions: enrichedComplaints.filter(c => c.needsReview).length,
        highQuality: enrichedComplaints.filter(c => 
          c.resolutionSubmission && c.resolutionSubmission.autoScore >= 90
        ).length,
        needsReview: enrichedComplaints.filter(c => 
          c.resolutionSubmission && c.resolutionSubmission.autoScore < 60
        ).length,
        averageQualityScore: enrichedComplaints.length > 0
          ? Math.round(
              enrichedComplaints.reduce((sum, c) => 
                sum + (c.resolutionSubmission?.autoScore || 0), 0
              ) / enrichedComplaints.length
            )
          : 0,
        averageVerificationScore: enrichedComplaints.length > 0
          ? Math.round(
              enrichedComplaints.reduce((sum, c) => sum + c.verificationScore, 0) / 
              enrichedComplaints.length
            )
          : 0,
      };

      return NextResponse.json({
        success: true,
        complaints: filteredComplaints,
        stats,
      });

    } catch (error) {
      console.error("Get pending approvals error:", error);
      return NextResponse.json(
        { error: "Failed to fetch pending approvals" },
        { status: 500 }
      );
    }
  });
}

/**
 * POST /api/admin/approve-resolution
 * Admin approves or rejects a resolution after verification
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
      
      const validationResult = approvalSchema.safeParse(body);
      if (!validationResult.success) {
        return NextResponse.json(
          { error: "Validation failed", details: validationResult.error.flatten() },
          { status: 400 }
        );
      }

      const data = validationResult.data;
      const reviewStartTime = new Date();

      // Get complaint
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, data.complaintId))
        .limit(1);

      if (!complaint) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      // Get work evidence
      const [workEvidence] = await db
        .select()
        .from(resolutionWorkEvidence)
        .where(eq(resolutionWorkEvidence.complaintId, data.complaintId))
        .orderBy(desc(resolutionWorkEvidence.createdAt))
        .limit(1);

      if (!workEvidence) {
        return NextResponse.json(
          { error: "No work evidence found for this complaint" },
          { status: 404 }
        );
      }

      // Get resolution submission (from quality check system)
      const [resolutionSubmission] = await db
        .select()
        .from(resolutionSubmissions)
        .where(eq(resolutionSubmissions.complaintId, data.complaintId))
        .orderBy(desc(resolutionSubmissions.createdAt))
        .limit(1);

      const now = new Date().toISOString();
      const reviewTimeMinutes = Math.round((new Date().getTime() - reviewStartTime.getTime()) / (1000 * 60));

      // Create admin approval record
      const [approvalRecord] = await db
        .insert(adminApprovalRecords)
        .values({
          complaintId: data.complaintId,
          workEvidenceId: workEvidence.id,
          resolutionSubmissionId: resolutionSubmission?.id,
          adminUserId: user.id,
          decision: data.decision,
          adminComments: data.adminComments,
          reasonForRejection: data.decision === 'rejected' ? data.adminComments : undefined,
          suggestedImprovements: data.suggestedImprovements,
          resolutionQualityRating: data.qualityRating,
          wasProofAdequate: data.wasProofAdequate,
          wasTimeSpentReasonable: data.wasTimeSpentReasonable,
          reviewTimeMinutes,
        })
        .returning();

      // Handle decision
      if (data.decision === 'approved') {
        // APPROVE: Mark complaint as resolved
        await db
          .update(complaints)
          .set({
            status: 'resolved',
            resolvedAt: now,
            updatedAt: now,
          })
          .where(eq(complaints.id, data.complaintId));

        // Update work evidence
        await db
          .update(resolutionWorkEvidence)
          .set({
            isVerified: true,
            verifiedByAdminId: user.id,
            verifiedAt: now,
            updatedAt: now,
          })
          .where(eq(resolutionWorkEvidence.id, workEvidence.id));

        // Update resolution submission if exists
        if (resolutionSubmission) {
          await db
            .update(resolutionSubmissions)
            .set({
              status: 'approved',
              reviewedByAdminId: user.id,
              adminFeedback: data.adminComments || 'Approved by admin',
              adminScore: data.qualityRating ? data.qualityRating * 20 : undefined,
              reviewedAt: now,
              approvedAt: now,
              updatedAt: now,
            })
            .where(eq(resolutionSubmissions.id, resolutionSubmission.id));
        }

        // Update staff metrics - approved resolution
        if (complaint.assignedUserId) {
          await updateStaffMetricsOnApproval(complaint.assignedUserId, true);
        }

        // Track time
        await trackResolutionTime(data.complaintId, complaint.assignedUserId || '', {
          type: "admin_approved",
        });

        // Log activity
        await logActivity({
          complaintId: data.complaintId,
          activityType: "admin_approved",
          actorId: user.id,
          actorRole: "admin",
          description: `Admin ${user.firstName} ${user.lastName} approved the resolution`,
          metadata: {
            approvalRecordId: approvalRecord.id,
            qualityRating: data.qualityRating,
          },
          previousStatus: "pending_admin_approval",
          newStatus: "resolved",
        });

        // Notify staff
        await db.insert(notifications).values({
          userId: complaint.assignedUserId || '',
          complaintId: data.complaintId,
          type: 'system',
          title: '✅ Resolution Approved',
          message: `Your resolution for complaint "${complaint.title}" has been approved by admin.${data.adminComments ? '\n\nFeedback: ' + data.adminComments : ''}`,
          metadata: {
            approvedBy: user.id,
            adminName: `${user.firstName} ${user.lastName}`,
            qualityRating: data.qualityRating,
          },
        });

        // Notify passenger
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: data.complaintId,
          type: 'complaint_resolved',
          title: 'Complaint Resolved',
          message: `Your complaint "${complaint.title}" has been resolved and approved. Please confirm if the issue is fixed.`,
          metadata: {
            approvedByAdmin: true,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Resolution approved successfully",
          result: {
            complaintId: data.complaintId,
            status: 'resolved',
            approvalRecordId: approvalRecord.id,
          },
        });

      } else if (data.decision === 'rejected') {
        // REJECT: Send back to staff
        await db
          .update(complaints)
          .set({
            status: 'in_progress',
            updatedAt: now,
          })
          .where(eq(complaints.id, data.complaintId));

        // Update resolution submission
        if (resolutionSubmission) {
          await db
            .update(resolutionSubmissions)
            .set({
              status: 'rejected',
              reviewedByAdminId: user.id,
              adminFeedback: data.adminComments || 'Rejected by admin',
              reviewedAt: now,
              updatedAt: now,
            })
            .where(eq(resolutionSubmissions.id, resolutionSubmission.id));
        }

        // Update staff metrics - rejected resolution
        if (complaint.assignedUserId) {
          await updateStaffMetricsOnApproval(complaint.assignedUserId, false);
        }

        // Log activity
        await logActivity({
          complaintId: data.complaintId,
          activityType: "admin_rejected",
          actorId: user.id,
          actorRole: "admin",
          description: `Admin ${user.firstName} ${user.lastName} rejected the resolution`,
          metadata: {
            approvalRecordId: approvalRecord.id,
            reason: data.adminComments,
          },
          previousStatus: "pending_admin_approval",
          newStatus: "in_progress",
        });

        // Notify staff
        await db.insert(notifications).values({
          userId: complaint.assignedUserId || '',
          complaintId: data.complaintId,
          type: 'system',
          title: '❌ Resolution Rejected',
          message: `Your resolution for complaint "${complaint.title}" was rejected by admin. Please improve and resubmit.${data.adminComments ? '\n\nReason: ' + data.adminComments : ''}${data.suggestedImprovements ? '\n\nSuggestions: ' + data.suggestedImprovements : ''}`,
          metadata: {
            rejectedBy: user.id,
            adminName: `${user.firstName} ${user.lastName}`,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Resolution rejected and sent back to staff",
          result: {
            complaintId: data.complaintId,
            status: 'in_progress',
            approvalRecordId: approvalRecord.id,
          },
        });

      } else if (data.decision === 'needs_more_info') {
        // NEEDS MORE INFO: Request additional information
        // Complaint stays in pending_admin_approval status

        // Notify staff
        await db.insert(notifications).values({
          userId: complaint.assignedUserId || '',
          complaintId: data.complaintId,
          type: 'system',
          title: 'ℹ️ More Information Needed',
          message: `Admin needs more information about your resolution for complaint "${complaint.title}".${data.adminComments ? '\n\nDetails: ' + data.adminComments : ''}`,
          metadata: {
            requestedBy: user.id,
            adminName: `${user.firstName} ${user.lastName}`,
          },
        });

        // Log activity
        await logActivity({
          complaintId: data.complaintId,
          activityType: "comment_added",
          actorId: user.id,
          actorRole: "admin",
          description: "Admin requested more information",
          metadata: {
            approvalRecordId: approvalRecord.id,
            request: data.adminComments,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Request for more information sent to staff",
          result: {
            complaintId: data.complaintId,
            status: 'pending_admin_approval',
            approvalRecordId: approvalRecord.id,
          },
        });
      }
      
      // Fallback return (shouldn't reach here)
      return NextResponse.json(
        { error: "Invalid decision" },
        { status: 400 }
      );

    } catch (error) {
      console.error("Approve/reject resolution error:", error);
      return NextResponse.json(
        { error: "Failed to process approval" },
        { status: 500 }
      );
    }
  });
}

/**
 * Calculate verification score based on multiple factors
 */
function calculateVerificationScore(factors: {
  hasProof?: boolean;
  timeSpent?: number;
  checklistCompletion?: number;
  descriptionLength?: number;
  staffTrustScore?: number;
}): number {
  let score = 50; // Base score

  // Proof provided (+20)
  if (factors.hasProof) score += 20;

  // Reasonable time spent (+15)
  if (factors.timeSpent && factors.timeSpent >= 5 && factors.timeSpent <= 120) {
    score += 15;
  } else if (factors.timeSpent && factors.timeSpent < 1) {
    score -= 20; // Penalty for suspiciously fast
  }

  // Checklist completion (+15)
  if (factors.checklistCompletion && factors.checklistCompletion >= 80) {
    score += 15;
  } else if (factors.checklistCompletion && factors.checklistCompletion < 50) {
    score -= 10;
  }

  // Description length (+10)
  if (factors.descriptionLength && factors.descriptionLength >= 100) {
    score += 10;
  }

  // Staff trust score (+10 to -10)
  if (factors.staffTrustScore) {
    score += Math.round((factors.staffTrustScore - 50) / 5);
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Update staff metrics when resolution is approved/rejected
 */
async function updateStaffMetricsOnApproval(
  staffUserId: string,
  isApproved: boolean
): Promise<void> {
  const [metrics] = await db
    .select()
    .from(staffFakeResolutionMetrics)
    .where(eq(staffFakeResolutionMetrics.staffUserId, staffUserId))
    .limit(1);

  if (!metrics) return;

  const updates: any = {};

  if (isApproved) {
    updates.adminApprovedCount = metrics.adminApprovedCount + 1;
    // Improve trust score slightly
    updates.trustScore = Math.min(100, metrics.trustScore + 2);
    updates.suspicionScore = Math.max(0, metrics.suspicionScore - 2);
  } else {
    updates.rejectedByAdminCount = metrics.rejectedByAdminCount + 1;
    // Decrease trust score
    updates.trustScore = Math.max(0, metrics.trustScore - 5);
    updates.suspicionScore = Math.min(100, metrics.suspicionScore + 5);
    
    // Flag if rejection rate is high
    const totalResolved = metrics.adminApprovedCount + metrics.rejectedByAdminCount + 1;
    const rejectionRate = ((metrics.rejectedByAdminCount + 1) / totalResolved) * 100;
    
    if (rejectionRate > 30 && !metrics.isFlagged) {
      updates.isFlagged = true;
      updates.flagReason = "High rejection rate by admin";
      updates.flaggedAt = new Date().toISOString();
    }
  }

  updates.updatedAt = new Date().toISOString();

  await db
    .update(staffFakeResolutionMetrics)
    .set(updates)
    .where(eq(staffFakeResolutionMetrics.staffUserId, staffUserId));
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, notifications } from "@/db/schema";
import { resolutionSubmissions } from "@/db/schema-quality-check";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { 
  performQualityCheck, 
  saveQualityCheckLog, 
  updateStaffPerformance 
} from "@/lib/resolution-quality-checker";
import {
  createWorkEvidence,
  trackResolutionTime,
  logActivity,
  detectFakeResolution,
} from "@/lib/resolution-verification";
import { z } from "zod";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Enhanced validation schema with verification fields
const enhancedResolutionSchema = z.object({
  complaintId: z.string(),
  resolutionText: z.string().min(50, "Resolution must be at least 50 characters for verification"),
  
  // Quality check checklist
  qualityChecklist: z.object({
    checkedReason: z.boolean(),
    checkedApology: z.boolean(),
    checkedSolution: z.boolean(),
    checkedFutureSteps: z.boolean(),
    checkedCompensation: z.boolean(),
  }),
  
  // NEW: Verification fields
  actionTaken: z.string().min(20, "Please describe specific action taken (minimum 20 characters)"),
  referenceId: z.string().optional(), // Ticket ID, maintenance ID, etc.
  timeSpentMinutes: z.number().min(1).optional(),
  startedWorkingAt: z.string().optional(),
  
  // NEW: Category-specific checklist
  categoryChecklist: z.object({
    checklistId: z.string(),
    completedItems: z.array(z.string()),
    skippedItems: z.array(z.string()).optional(),
    itemNotes: z.record(z.string()).optional(),
  }).optional(),
});

/**
 * POST /api/staff/submit-resolution-enhanced
 * Enhanced resolution submission with comprehensive verification
 */
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff can submit resolutions
      if (user.role !== 'staff') {
        return NextResponse.json(
          { error: "Unauthorized. Only staff members can submit resolutions." },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      
      // Validate request body
      const validationResult = enhancedResolutionSchema.safeParse(body);
      if (!validationResult.success) {
        return NextResponse.json(
          { 
            error: "Validation failed", 
            details: validationResult.error.flatten().fieldErrors 
          },
          { status: 400 }
        );
      }

      const data = validationResult.data;

      // Verify the complaint exists and is assigned to this staff member
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(and(
          eq(complaints.id, data.complaintId),
          eq(complaints.assignedUserId, user.id)
        ))
        .limit(1);

      if (!complaint) {
        return NextResponse.json(
          { error: "Complaint not found or not assigned to you" },
          { status: 404 }
        );
      }

      // Check if complaint is already resolved or closed
      if (complaint.status === 'resolved' || complaint.status === 'closed') {
        return NextResponse.json(
          { error: "Complaint is already resolved or closed" },
          { status: 400 }
        );
      }

      const startTime = Date.now();

      // STEP 1: Detect fake resolution patterns
      const fakeDetection = detectFakeResolution({
        resolutionDescription: data.resolutionText,
        timeSpentMinutes: data.timeSpentMinutes,
        hasProof: !!data.referenceId,
        checklistCompletionPercentage: data.categoryChecklist 
          ? (data.categoryChecklist.completedItems.length / 
             (data.categoryChecklist.completedItems.length + (data.categoryChecklist.skippedItems?.length || 0))) * 100
          : undefined,
      });

      // If highly suspicious, block submission
      if (fakeDetection.suspicionScore >= 70) {
        return NextResponse.json(
          {
            error: "Resolution submission blocked",
            message: "Your resolution appears incomplete or suspicious. Please review and provide more details.",
            suspicionReasons: fakeDetection.suspicionReasons,
            warnings: [
              "Please provide a detailed description (minimum 50 characters)",
              "Include specific actions you took",
              "Add a reference ID if applicable",
              "Ensure you spent adequate time on the resolution",
            ],
          },
          { status: 400 }
        );
      }

      // STEP 2: Perform quality check
      const qualityCheckResult = await performQualityCheck(
        data.resolutionText,
        complaint.category,
        data.qualityChecklist
      );

      const processingTime = Date.now() - startTime;

      // STEP 3: Create resolution submission record (quality check system)
      const [resolutionSubmission] = await db
        .insert(resolutionSubmissions)
        .values({
          complaintId: data.complaintId,
          staffUserId: user.id,
          resolutionText: data.resolutionText,
          checkedReason: data.qualityChecklist.checkedReason,
          checkedApology: data.qualityChecklist.checkedApology,
          checkedSolution: data.qualityChecklist.checkedSolution,
          checkedFutureSteps: data.qualityChecklist.checkedFutureSteps,
          checkedCompensation: data.qualityChecklist.checkedCompensation,
          autoScore: qualityCheckResult.autoScore,
          qualityGrade: qualityCheckResult.qualityGrade,
          status: qualityCheckResult.status,
          keywordMatches: qualityCheckResult.keywordMatches,
          missedCriteria: qualityCheckResult.missedCriteria,
        })
        .returning();

      // STEP 4: Create work evidence record (verification system)
      const workEvidenceResult = await createWorkEvidence(
        {
          complaintId: data.complaintId,
          staffUserId: user.id,
          resolutionDescription: data.resolutionText,
          actionTaken: data.actionTaken,
          referenceId: data.referenceId,
          timeSpentMinutes: data.timeSpentMinutes,
          startedWorkingAt: data.startedWorkingAt,
          checklistData: data.categoryChecklist,
        },
        resolutionSubmission.id
      );

      // STEP 5: Track resolution time
      await trackResolutionTime(data.complaintId, user.id, {
        type: "submitted_resolution",
      });

      // STEP 6: Save quality check log
      await saveQualityCheckLog(
        resolutionSubmission.id,
        data.complaintId,
        complaint.category,
        qualityCheckResult,
        processingTime
      );

      // STEP 7: Update staff performance metrics
      await updateStaffPerformance(
        user.id,
        qualityCheckResult.autoScore,
        qualityCheckResult.status,
        qualityCheckResult.keywordMatches
      );

      // STEP 8: Decide next action based on quality score AND suspicion level
      const combinedWarnings = [
        ...workEvidenceResult.warnings,
        ...(fakeDetection.isSuspicious ? fakeDetection.suspicionReasons.map(r => `⚠️ ${r}`) : []),
      ];

      // High quality + Low suspicion = Auto-approve
      if (qualityCheckResult.status === 'auto_approved' && !fakeDetection.isSuspicious) {
        // Auto-approve and mark complaint as resolved
        await db
          .update(complaints)
          .set({
            status: 'resolved',
            resolvedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(complaints.id, data.complaintId));

        await db
          .update(resolutionSubmissions)
          .set({
            status: 'approved',
            approvedAt: new Date().toISOString(),
          })
          .where(eq(resolutionSubmissions.id, resolutionSubmission.id));

        // Notify passenger
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: data.complaintId,
          type: 'complaint_resolved',
          title: 'Complaint Resolved',
          message: `Your complaint "${complaint.title}" has been resolved. Please confirm if the issue is fixed.`,
          metadata: {
            resolvedBy: `${user.firstName} ${user.lastName}`,
            qualityScore: qualityCheckResult.autoScore,
            workEvidenceId: workEvidenceResult.workEvidenceId,
          },
        });

        await logActivity({
          complaintId: data.complaintId,
          activityType: "complaint_closed",
          actorId: "system",
          actorRole: "system",
          description: "Complaint auto-approved and resolved",
          previousStatus: "in_progress",
          newStatus: "resolved",
        });

        return NextResponse.json({
          success: true,
          message: "Resolution submitted and auto-approved! ✅",
          result: {
            resolutionId: resolutionSubmission.id,
            workEvidenceId: workEvidenceResult.workEvidenceId,
            status: 'auto_approved',
            autoScore: qualityCheckResult.autoScore,
            qualityGrade: qualityCheckResult.qualityGrade,
            feedback: qualityCheckResult.feedback,
            complaintStatus: 'resolved',
            warnings: combinedWarnings,
          },
        });

      } else {
        // Medium quality OR suspicious = Manual admin approval required
        await db
          .update(complaints)
          .set({
            status: 'pending_admin_approval',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(complaints.id, data.complaintId));

        // Notify admins for review
        const adminUsers = await db
          .select()
          .from(require('@/db/schema').users)
          .where(eq(require('@/db/schema').users.role, 'admin'));

        for (const admin of adminUsers) {
          await db.insert(notifications).values({
            userId: admin.id,
            complaintId: data.complaintId,
            type: 'system',
            title: fakeDetection.isSuspicious 
              ? '⚠️ Suspicious Resolution - Review Required'
              : 'Resolution Requires Admin Approval',
            message: `Resolution for complaint "${complaint.title}" requires approval (Quality: ${qualityCheckResult.autoScore}%, Suspicion: ${fakeDetection.suspicionScore}%)`,
            metadata: {
              resolutionId: resolutionSubmission.id,
              workEvidenceId: workEvidenceResult.workEvidenceId,
              staffId: user.id,
              staffName: `${user.firstName} ${user.lastName}`,
              qualityScore: qualityCheckResult.autoScore,
              suspicionScore: fakeDetection.suspicionScore,
              suspicionReasons: fakeDetection.suspicionReasons,
            },
          });
        }

        await logActivity({
          complaintId: data.complaintId,
          activityType: "admin_reviewing",
          actorId: "system",
          actorRole: "system",
          description: "Resolution submitted and awaiting admin approval",
          previousStatus: "in_progress",
          newStatus: "pending_admin_approval",
        });

        const responseMessage = fakeDetection.isSuspicious
          ? "Resolution submitted but flagged for detailed admin review ⚠️"
          : qualityCheckResult.status === 'pending_manual_review'
          ? "Resolution submitted for admin approval ⚠️"
          : "Resolution requires improvement ❌";

        return NextResponse.json({
          success: qualityCheckResult.status !== 'requires_rework',
          message: responseMessage,
          result: {
            resolutionId: resolutionSubmission.id,
            workEvidenceId: workEvidenceResult.workEvidenceId,
            status: qualityCheckResult.status,
            autoScore: qualityCheckResult.autoScore,
            qualityGrade: qualityCheckResult.qualityGrade,
            feedback: qualityCheckResult.feedback,
            suspicionScore: fakeDetection.suspicionScore,
            suspicionReasons: fakeDetection.suspicionReasons,
            complaintStatus: 'pending_admin_approval',
            warnings: combinedWarnings,
            improvementSuggestions: qualityCheckResult.missedCriteria,
            note: fakeDetection.isSuspicious
              ? "Your resolution has been flagged for admin review due to suspicious patterns. An admin will review it carefully."
              : qualityCheckResult.status === 'requires_rework'
              ? "Please improve your resolution based on the feedback provided. Make sure to include all required elements and provide more details."
              : "Your resolution will be reviewed by an admin before final approval.",
          },
        }, { status: 200 });
      }

    } catch (error) {
      console.error("Enhanced resolution submission error:", error);
      return NextResponse.json(
        { error: "Failed to submit resolution" },
        { status: 500 }
      );
    }
  });
}

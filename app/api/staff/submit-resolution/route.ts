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
import { z } from "zod";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Request validation schema
const resolutionSubmissionSchema = z.object({
  complaintId: z.string(),
  resolutionText: z.string().min(10, "Resolution must be at least 10 characters"),
  checklist: z.object({
    checkedReason: z.boolean(),
    checkedApology: z.boolean(),
    checkedSolution: z.boolean(),
    checkedFutureSteps: z.boolean(),
    checkedCompensation: z.boolean(),
  }),
});

/**
 * POST /api/staff/submit-resolution
 * Staff submits a resolution with quality check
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
      const validationResult = resolutionSubmissionSchema.safeParse(body);
      if (!validationResult.success) {
        return NextResponse.json(
          { 
            error: "Validation failed", 
            details: validationResult.error.flatten() 
          },
          { status: 400 }
        );
      }

      const { complaintId, resolutionText, checklist } = validationResult.data;

      // Verify the complaint exists and is assigned to this staff member
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(and(
          eq(complaints.id, complaintId),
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

      // Perform automated quality check
      const qualityCheckResult = await performQualityCheck(
        resolutionText,
        complaint.category,
        checklist
      );

      const processingTime = Date.now() - startTime;

      // Create resolution submission record
      const [resolutionSubmission] = await db
        .insert(resolutionSubmissions)
        .values({
          complaintId,
          staffUserId: user.id,
          resolutionText,
          checkedReason: checklist.checkedReason,
          checkedApology: checklist.checkedApology,
          checkedSolution: checklist.checkedSolution,
          checkedFutureSteps: checklist.checkedFutureSteps,
          checkedCompensation: checklist.checkedCompensation,
          autoScore: qualityCheckResult.autoScore,
          qualityGrade: qualityCheckResult.qualityGrade,
          status: qualityCheckResult.status,
          keywordMatches: qualityCheckResult.keywordMatches,
          missedCriteria: qualityCheckResult.missedCriteria,
        })
        .returning();

      // Save quality check log
      await saveQualityCheckLog(
        resolutionSubmission.id,
        complaintId,
        complaint.category,
        qualityCheckResult,
        processingTime
      );

      // Update staff performance metrics
      await updateStaffPerformance(
        user.id,
        qualityCheckResult.autoScore,
        qualityCheckResult.status,
        qualityCheckResult.keywordMatches
      );

      // Handle based on quality check status
      if (qualityCheckResult.status === 'auto_approved') {
        // Auto-approve and mark complaint as resolved
        await db
          .update(complaints)
          .set({
            status: 'resolved',
            resolvedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(complaints.id, complaintId));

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
          complaintId,
          type: 'complaint_resolved',
          title: 'Complaint Resolved',
          message: `Your complaint "${complaint.title}" has been resolved. Please provide feedback.`,
          metadata: {
            resolvedBy: `${user.firstName} ${user.lastName}`,
            qualityScore: qualityCheckResult.autoScore,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Resolution submitted and auto-approved! ✅",
          result: {
            resolutionId: resolutionSubmission.id,
            status: 'auto_approved',
            autoScore: qualityCheckResult.autoScore,
            qualityGrade: qualityCheckResult.qualityGrade,
            feedback: qualityCheckResult.feedback,
            complaintStatus: 'resolved',
          },
        });

      } else if (qualityCheckResult.status === 'pending_manual_review') {
        // Mark complaint as in progress (not yet resolved)
        await db
          .update(complaints)
          .set({
            status: 'in_progress',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(complaints.id, complaintId));

        // Notify admin for manual review
        const adminUsers = await db
          .select()
          .from(require('@/db/schema').users)
          .where(eq(require('@/db/schema').users.role, 'admin'));

        for (const admin of adminUsers) {
          await db.insert(notifications).values({
            userId: admin.id,
            complaintId,
            type: 'system',
            title: 'Resolution Requires Review',
            message: `Resolution for complaint "${complaint.title}" requires manual review (Score: ${qualityCheckResult.autoScore}%)`,
            metadata: {
              resolutionId: resolutionSubmission.id,
              staffId: user.id,
              staffName: `${user.firstName} ${user.lastName}`,
              score: qualityCheckResult.autoScore,
            },
          });
        }

        return NextResponse.json({
          success: true,
          message: "Resolution submitted for manual review ⚠️",
          result: {
            resolutionId: resolutionSubmission.id,
            status: 'pending_manual_review',
            autoScore: qualityCheckResult.autoScore,
            qualityGrade: qualityCheckResult.qualityGrade,
            feedback: qualityCheckResult.feedback,
            note: "Your resolution will be reviewed by an admin before approval.",
          },
        });

      } else {
        // Requires rework - don't change complaint status
        return NextResponse.json({
          success: false,
          message: "Resolution needs improvement ❌",
          result: {
            resolutionId: resolutionSubmission.id,
            status: 'requires_rework',
            autoScore: qualityCheckResult.autoScore,
            qualityGrade: qualityCheckResult.qualityGrade,
            feedback: qualityCheckResult.feedback,
            missedCriteria: qualityCheckResult.missedCriteria,
            note: "Please improve your resolution and resubmit.",
          },
        }, { status: 400 });
      }

    } catch (error) {
      console.error("Submit resolution error:", error);
      return NextResponse.json(
        { error: "Failed to submit resolution" },
        { status: 500 }
      );
    }
  });
}

/**
 * GET /api/staff/submit-resolution?complaintId=xxx
 * Get existing resolution submission for a complaint
 */
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      if (user.role !== 'staff') {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 403 }
        );
      }

      const { searchParams } = new URL(authedRequest.url);
      const complaintId = searchParams.get('complaintId');

      if (!complaintId) {
        return NextResponse.json(
          { error: "Complaint ID is required" },
          { status: 400 }
        );
      }

      // Get resolution submission for this complaint
      const [submission] = await db
        .select()
        .from(resolutionSubmissions)
        .where(and(
          eq(resolutionSubmissions.complaintId, complaintId),
          eq(resolutionSubmissions.staffUserId, user.id)
        ))
        .orderBy(resolutionSubmissions.createdAt)
        .limit(1);

      if (!submission) {
        return NextResponse.json(
          { error: "No resolution submission found" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        submission,
      });

    } catch (error) {
      console.error("Get resolution submission error:", error);
      return NextResponse.json(
        { error: "Failed to fetch resolution submission" },
        { status: 500 }
      );
    }
  });
}

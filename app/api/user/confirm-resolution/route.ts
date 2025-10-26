import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, notifications, users } from "@/db/schema";
import { userConfirmations, complaintActivityTimeline } from "@/db/schema-verification";
import { eq, and, desc } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { logActivity, trackResolutionTime } from "@/lib/resolution-verification";
import { z } from "zod";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const confirmationSchema = z.object({
  complaintId: z.string(),
  isSatisfied: z.boolean(),
  satisfactionRating: z.number().min(1).max(5),
  userComments: z.string().optional(),
  issueStillExists: z.boolean().optional(),
  requestReopenReason: z.string().optional(),
});

/**
 * GET /api/user/confirm-resolution
 * Get resolved complaints that need user confirmation
 */
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only passengers can confirm resolutions
      if (user.role !== 'user') {
        return NextResponse.json(
          { error: "Unauthorized. Passenger access only." },
          { status: 403 }
        );
      }

      // Get user's resolved complaints that haven't been confirmed
      const resolvedComplaints = await db
        .select()
        .from(complaints)
        .where(
          and(
            eq(complaints.userId, user.id),
            eq(complaints.status, 'resolved')
          )
        );

      // Get existing confirmations
      const existingConfirmations = await db
        .select()
        .from(userConfirmations)
        .where(eq(userConfirmations.userId, user.id));

      const confirmedComplaintIds = new Set(
        existingConfirmations.map(c => c.complaintId)
      );

      // Filter out already confirmed complaints
      const pendingConfirmation = resolvedComplaints.filter(
        (c: any) => !confirmedComplaintIds.has(c.id)
      );

      // Enrich with staff details
      const enriched = await Promise.all(
        pendingConfirmation.map(async (complaint: any) => {
          let staffMember = null;
          
          if (complaint.assignedUserId) {
            const [staff] = await db
              .select({
                id: users.id,
                firstName: users.firstName,
                lastName: users.lastName,
                role: users.role,
              })
              .from(users)
              .where(eq(users.id, complaint.assignedUserId))
              .limit(1);
            
            staffMember = staff;
          }

          return {
            ...complaint,
            staffMember,
            daysSinceResolved: complaint.resolvedAt
              ? Math.floor((Date.now() - new Date(complaint.resolvedAt).getTime()) / (1000 * 60 * 60 * 24))
              : null,
          };
        })
      );

      return NextResponse.json({
        success: true,
        pendingConfirmations: enriched,
        totalPending: enriched.length,
      });

    } catch (error) {
      console.error("Get confirmations error:", error);
      return NextResponse.json(
        { error: "Failed to fetch confirmations" },
        { status: 500 }
      );
    }
  });
}

/**
 * POST /api/user/confirm-resolution
 * User confirms if resolution fixed their issue
 */
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only passengers can confirm resolutions
      if (user.role !== 'user') {
        return NextResponse.json(
          { error: "Unauthorized. Passenger access only." },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      
      const validationResult = confirmationSchema.safeParse(body);
      if (!validationResult.success) {
        return NextResponse.json(
          { error: "Validation failed", details: validationResult.error.flatten() },
          { status: 400 }
        );
      }

      const data = validationResult.data;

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

      // Verify ownership
      if (complaint.userId !== user.id) {
        return NextResponse.json(
          { error: "Unauthorized. This is not your complaint." },
          { status: 403 }
        );
      }

      // Verify complaint is resolved
      if (complaint.status !== 'resolved') {
        return NextResponse.json(
          { error: "Complaint must be in resolved status to confirm" },
          { status: 400 }
        );
      }

      // Check if already confirmed
      const [existingConfirmation] = await db
        .select()
        .from(userConfirmations)
        .where(eq(userConfirmations.complaintId, data.complaintId))
        .limit(1);

      if (existingConfirmation) {
        return NextResponse.json(
          { error: "This complaint has already been confirmed" },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();

      // Create confirmation record
      const [confirmation] = await db
        .insert(userConfirmations)
        .values({
          complaintId: data.complaintId,
          userId: user.id,
          isResolved: data.isSatisfied,
          satisfactionRating: data.satisfactionRating,
          confirmationComments: data.userComments,
          issuesRemaining: data.issueStillExists ? data.requestReopenReason : undefined,
          confirmationStatus: data.isSatisfied ? 'satisfied' : 'not_satisfied',
          reopenReason: data.requestReopenReason,
          confirmedAt: now,
        })
        .returning();

      // Handle based on satisfaction
      if (data.isSatisfied) {
        // SATISFIED: Close the complaint
        await db
          .update(complaints)
          .set({
            status: 'closed',
            updatedAt: now,
          })
          .where(eq(complaints.id, data.complaintId));

        // Track time
        await trackResolutionTime(
          data.complaintId,
          complaint.assignedUserId || '',
          { type: "user_confirmed" }
        );

        // Log activity
        await logActivity({
          complaintId: data.complaintId,
          activityType: "user_confirmed",
          actorId: user.id,
          actorRole: "passenger",
          description: `User confirmed the resolution was satisfactory${data.satisfactionRating ? ` (${data.satisfactionRating}/5 stars)` : ''}`,
          metadata: {
            confirmationId: confirmation.id,
            satisfactionRating: data.satisfactionRating,
            comments: data.userComments,
          },
          previousStatus: "resolved",
          newStatus: "closed",
        });

        // Notify staff - positive feedback
        if (complaint.assignedUserId) {
          await db.insert(notifications).values({
            userId: complaint.assignedUserId,
            complaintId: data.complaintId,
            type: 'system',
            title: '⭐ Resolution Confirmed',
            message: `Passenger confirmed your resolution for complaint "${complaint.title}" was satisfactory!${data.satisfactionRating ? `\nRating: ${data.satisfactionRating}/5 stars` : ''}${data.userComments ? `\nFeedback: "${data.userComments}"` : ''}`,
            metadata: {
              confirmationId: confirmation.id,
              rating: data.satisfactionRating,
            },
          });
        }

        return NextResponse.json({
          success: true,
          message: "Thank you for confirming! Your complaint is now closed.",
          result: {
            complaintId: data.complaintId,
            status: 'closed',
            confirmationId: confirmation.id,
          },
        });

      } else {
        // NOT SATISFIED: Request reopening
        // Complaint stays in resolved status, admin will review

        // Log activity
        await logActivity({
          complaintId: data.complaintId,
          activityType: "reopen_requested",
          actorId: user.id,
          actorRole: "passenger",
          description: `User requested to reopen - issue not resolved${data.requestReopenReason ? `: ${data.requestReopenReason}` : ''}`,
          metadata: {
            confirmationId: confirmation.id,
            satisfactionRating: data.satisfactionRating,
            reason: data.requestReopenReason,
          },
          isVisibleToStaff: true,
        });

        // Notify staff - needs attention
        if (complaint.assignedUserId) {
          await db.insert(notifications).values({
            userId: complaint.assignedUserId,
            complaintId: data.complaintId,
            type: 'system',
            title: '⚠️ Resolution Not Satisfactory',
            message: `Passenger reported your resolution for complaint "${complaint.title}" did not fix the issue.${data.requestReopenReason ? `\n\nReason: ${data.requestReopenReason}` : ''}${data.userComments ? `\nComments: "${data.userComments}"` : ''}`,
            metadata: {
              confirmationId: confirmation.id,
              rating: data.satisfactionRating,
              needsReopen: true,
            },
          });
        }

        // Notify admin - review needed
        const admins = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.role, 'admin'));

        for (const admin of admins) {
          await db.insert(notifications).values({
            userId: admin.id,
            complaintId: data.complaintId,
            type: 'system',
            title: '🔄 Reopen Request',
            message: `Passenger ${user.firstName} ${user.lastName} requests to reopen complaint "${complaint.title}" - resolution not satisfactory.${data.requestReopenReason ? `\n\nReason: ${data.requestReopenReason}` : ''}`,
            metadata: {
              confirmationId: confirmation.id,
              passengerId: user.id,
              needsAdminReview: true,
            },
          });
        }

        return NextResponse.json({
          success: true,
          message: "We're sorry the issue wasn't resolved. An admin will review your request to reopen this complaint.",
          result: {
            complaintId: data.complaintId,
            status: 'resolved',
            confirmationId: confirmation.id,
            awaitingAdminReview: true,
          },
        });
      }

    } catch (error) {
      console.error("Confirm resolution error:", error);
      return NextResponse.json(
        { error: "Failed to process confirmation" },
        { status: 500 }
      );
    }
  });
}

/**
 * PATCH /api/user/confirm-resolution
 * Admin approves reopening of a complaint
 */
export async function PATCH(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized. Admin access required." },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const { confirmationId, approveReopen, adminNotes } = body;

      if (!confirmationId) {
        return NextResponse.json(
          { error: "Confirmation ID is required" },
          { status: 400 }
        );
      }

      // Get confirmation
      const [confirmation] = await db
        .select()
        .from(userConfirmations)
        .where(eq(userConfirmations.id, confirmationId))
        .limit(1);

      if (!confirmation) {
        return NextResponse.json(
          { error: "Confirmation not found" },
          { status: 404 }
        );
      }

      // Get complaint
      const [complaint] = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, confirmation.complaintId))
        .limit(1);

      if (!complaint) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      const now = new Date().toISOString();

      if (approveReopen) {
        // APPROVE REOPEN: Set back to in_progress
        await db
          .update(complaints)
          .set({
            status: 'in_progress',
            updatedAt: now,
          })
          .where(eq(complaints.id, confirmation.complaintId));

        // Update confirmation
        await db
          .update(userConfirmations)
          .set({
            reopenedAt: now,
            confirmationStatus: 'reopened',
          })
          .where(eq(userConfirmations.id, confirmationId));

        // Log activity
        await logActivity({
          complaintId: confirmation.complaintId,
          activityType: "complaint_reopened",
          actorId: user.id,
          actorRole: "admin",
          description: `Admin ${user.firstName} ${user.lastName} approved reopening the complaint${adminNotes ? `: ${adminNotes}` : ''}`,
          metadata: {
            confirmationId,
            adminNotes,
          },
          previousStatus: "resolved",
          newStatus: "in_progress",
        });

        // Notify passenger
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: confirmation.complaintId,
          type: 'complaint_updated',
          title: 'Complaint Reopened',
          message: `Your complaint "${complaint.title}" has been reopened and reassigned to staff for further investigation.${adminNotes ? `\n\nNotes: ${adminNotes}` : ''}`,
          metadata: {
            reopenedBy: user.id,
          },
        });

        // Notify staff
        if (complaint.assignedUserId) {
          await db.insert(notifications).values({
            userId: complaint.assignedUserId,
            complaintId: confirmation.complaintId,
            type: 'complaint_updated',
            title: 'Complaint Reopened',
            message: `Complaint "${complaint.title}" has been reopened by admin. Please investigate further.${adminNotes ? `\n\nAdmin notes: ${adminNotes}` : ''}`,
            metadata: {
              reopenedBy: user.id,
            },
          });
        }

        return NextResponse.json({
          success: true,
          message: "Complaint reopened successfully",
          result: {
            complaintId: confirmation.complaintId,
            status: 'in_progress',
          },
        });

      } else {
        // DENY REOPEN: Close the complaint anyway
        await db
          .update(complaints)
          .set({
            status: 'closed',
            updatedAt: now,
          })
          .where(eq(complaints.id, confirmation.complaintId));

        // Log activity
        await logActivity({
          complaintId: confirmation.complaintId,
          activityType: "complaint_closed",
          actorId: user.id,
          actorRole: "admin",
          description: `Admin ${user.firstName} ${user.lastName} denied reopening request and closed complaint${adminNotes ? `: ${adminNotes}` : ''}`,
          metadata: {
            confirmationId,
            adminNotes,
          },
          previousStatus: "resolved",
          newStatus: "closed",
        });

        // Notify passenger
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: confirmation.complaintId,
          type: 'complaint_updated',
          title: 'Complaint Closed',
          message: `After review, your complaint "${complaint.title}" has been closed.${adminNotes ? `\n\nReason: ${adminNotes}` : ''} If you still face issues, please file a new complaint.`,
          metadata: {
            closedBy: user.id,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Complaint closed",
          result: {
            complaintId: confirmation.complaintId,
            status: 'closed',
          },
        });
      }

    } catch (error) {
      console.error("Admin reopen decision error:", error);
      return NextResponse.json(
        { error: "Failed to process reopen decision" },
        { status: 500 }
      );
    }
  });
}

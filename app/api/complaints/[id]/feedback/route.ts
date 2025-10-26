import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { complaints, userFeedback, auditLogs } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { withApiAuth } from '@/lib/api-auth';

export const runtime = 'nodejs';

const feedbackSchema = z.object({
  rating: z.number().min(1).max(5, 'Rating must be between 1 and 5'),
  comment: z.string().min(1, 'Comment is required').max(1000, 'Comment too long'),
  category: z.enum(['resolution_quality', 'response_time', 'communication', 'overall']).optional().default('overall'),
});

// POST - Submit feedback for a resolved complaint
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const complaintId = params.id;
      const userId = user.id;
      const userRole = user.role;

      // Only passengers can submit feedback
      if (userRole !== 'passenger') {
        return NextResponse.json(
          { error: 'Only passengers can submit feedback' },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = feedbackSchema.parse(body);

      // Check if complaint exists and belongs to user
      const complaint = await db
        .select()
        .from(complaints)
        .where(and(
          eq(complaints.id, complaintId),
          eq(complaints.userId, userId)
        ))
        .limit(1);

      if (complaint.length === 0) {
        return NextResponse.json(
          { error: 'Complaint not found or access denied' },
          { status: 404 }
        );
      }

      const complaintData = complaint[0];

      // Check if complaint is resolved
      if (complaintData.status !== 'resolved') {
        return NextResponse.json(
          { error: 'Feedback can only be submitted for resolved complaints' },
          { status: 400 }
        );
      }

      // Check if feedback already exists
      const existingFeedback = await db
        .select()
        .from(userFeedback)
        .where(and(
          eq(userFeedback.complaintId, complaintId),
          eq(userFeedback.userId, userId)
        ))
        .limit(1);

      if (existingFeedback.length > 0) {
        return NextResponse.json(
          { error: 'Feedback has already been submitted for this complaint' },
          { status: 400 }
        );
      }

      // Create feedback entry
      const [newFeedback] = await db
        .insert(userFeedback)
        .values({
          userId: userId,
          complaintId: complaintId,
          rating: validatedData.rating,
          comment: validatedData.comment,
          category: validatedData.category,
          metadata: {
            complaintTitle: complaintData.title,
            submittedAt: new Date().toISOString(),
          },
        })
        .returning();

      // Create audit log
      await db.insert(auditLogs).values({
        actorId: userId,
        action: 'feedback_submitted',
        targetType: 'complaint',
        targetId: complaintId,
        data: {
          rating: validatedData.rating,
          category: validatedData.category,
          hasComment: !!validatedData.comment,
        },
        ipAddress: authedRequest.headers.get('x-forwarded-for') || 
                   authedRequest.headers.get('x-real-ip') || 
                   'unknown',
        userAgent: authedRequest.headers.get('user-agent') || 'unknown',
      });

      return NextResponse.json({
        message: 'Feedback submitted successfully',
        feedback: {
          id: newFeedback.id,
          rating: newFeedback.rating,
          category: newFeedback.category,
          submittedAt: newFeedback.createdAt,
        },
      }, { status: 201 });

    } catch (error) {
      console.error('Error submitting feedback:', error);

      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { 
            error: 'Invalid input data', 
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message
            }))
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  });
}

// GET - Check if feedback can be submitted and get existing feedback
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const complaintId = params.id;
      const userId = user.id;

      // Check if complaint exists and belongs to user (for passengers) or accessible (for admin/staff)
      const whereCondition = user.role === 'passenger' 
        ? and(eq(complaints.id, complaintId), eq(complaints.userId, userId))
        : eq(complaints.id, complaintId);

      const complaint = await db
        .select()
        .from(complaints)
        .where(whereCondition)
        .limit(1);

      if (complaint.length === 0) {
        return NextResponse.json(
          { error: 'Complaint not found or access denied' },
          { status: 404 }
        );
      }

      const complaintData = complaint[0];

      // Check for existing feedback
      const existingFeedback = await db
        .select()
        .from(userFeedback)
        .where(and(
          eq(userFeedback.complaintId, complaintId),
          eq(userFeedback.userId, complaintData.userId)
        ))
        .limit(1);

      return NextResponse.json({
        canSubmitFeedback: complaintData.status === 'resolved' && existingFeedback.length === 0,
        hasExistingFeedback: existingFeedback.length > 0,
        complaintStatus: complaintData.status,
        existingFeedback: existingFeedback.length > 0 ? {
          rating: existingFeedback[0].rating,
          comment: existingFeedback[0].comment,
          category: existingFeedback[0].category,
          submittedAt: existingFeedback[0].createdAt,
        } : null,
      });

    } catch (error) {
      console.error('Error checking feedback status:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  });
}
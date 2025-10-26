import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { complaints, auditLogs, users, notifications } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { withApiAuth } from '@/lib/api-auth';

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

const updateComplaintSchema = z.object({
  status: z.enum(['new', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assignedUserId: z.string().optional(), // Can be empty string for unassignment
  reason: z.string().min(1, 'Reason is required'),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const complaintId = params.id;
      const userId = user.id;
      const userRole = user.role;

      // Check permissions
      if (!['admin', 'staff'].includes(userRole)) {
        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = updateComplaintSchema.parse(body);

      // Get existing complaint
      const existingComplaint = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, complaintId))
        .limit(1);

      if (existingComplaint.length === 0) {
        return NextResponse.json(
          { error: 'Complaint not found' },
          { status: 404 }
        );
      }

      const complaint = existingComplaint[0];

      // Check if staff member can update this complaint
      if (userRole === 'staff') {
        if (complaint.assignedUserId && complaint.assignedUserId !== userId) {
          return NextResponse.json(
            { error: 'You can only update complaints assigned to you' },
            { status: 403 }
          );
        }
      }

      // Prepare update data
      const updateData: any = {
        updatedAt: new Date(),
      };

      const changes: any = {};
      let hasChanges = false;

      // Track what's being changed for audit log
      if (validatedData.status && validatedData.status !== complaint.status) {
        changes.status = { from: complaint.status, to: validatedData.status };
        updateData.status = validatedData.status;
        hasChanges = true;

        // Set resolved timestamp when status changes to resolved
        if (validatedData.status === 'resolved') {
          updateData.resolvedAt = new Date().toISOString();
        }
      }

      if (validatedData.priority && validatedData.priority !== complaint.priority) {
        changes.priority = { from: complaint.priority, to: validatedData.priority };
        updateData.priority = validatedData.priority;
        hasChanges = true;
      }

      if (validatedData.assignedUserId !== undefined) {
        const newAssignedId = validatedData.assignedUserId || null;
        if (newAssignedId !== complaint.assignedUserId) {
          changes.assignedUserId = { from: complaint.assignedUserId, to: newAssignedId };
          updateData.assignedUserId = newAssignedId;
          hasChanges = true;

          // Auto-change status to assigned if assigning to someone
          if (newAssignedId && complaint.status === 'new') {
            updateData.status = 'assigned';
            changes.status = { from: complaint.status, to: 'assigned' };
          }
        }
      }

      if (!hasChanges) {
        return NextResponse.json(
          { message: 'No changes to update' },
          { status: 200 }
        );
      }

      // Validate assigned user exists if assigning
      if (updateData.assignedUserId) {
        const assignedUser = await db
          .select({ id: users.id, role: users.role })
          .from(users)
          .where(eq(users.id, updateData.assignedUserId))
          .limit(1);

        if (assignedUser.length === 0) {
          return NextResponse.json(
            { error: 'Assigned user not found' },
            { status: 400 }
          );
        }

        if (!['staff', 'admin'].includes(assignedUser[0].role)) {
          return NextResponse.json(
            { error: 'Can only assign to staff members' },
            { status: 400 }
          );
        }
      }

      // Perform the update
      const updatedComplaint = await db
        .update(complaints)
        .set(updateData)
        .where(eq(complaints.id, complaintId))
        .returning();

      // Create audit log entry
      await db.insert(auditLogs).values({
        actorId: userId,
        action: 'complaint_updated',
        targetType: 'complaint',
        targetId: complaintId,
        data: {
          changes: changes,
          reason: validatedData.reason,
        },
        ipAddress: authedRequest.headers.get('x-forwarded-for') || 
                   authedRequest.headers.get('x-real-ip') || 
                   'unknown',
        userAgent: authedRequest.headers.get('user-agent') || 'unknown',
      });

      // Create notification for passenger when complaint is resolved
      if (validatedData.status === 'resolved' && complaint.status !== 'resolved') {
        await db.insert(notifications).values({
          userId: complaint.userId,
          complaintId: complaintId, // This is the internal ID for linking to complaint details page
          type: 'complaint_resolved',
          title: 'Your Complaint Has Been Resolved',
          message: `Your complaint "${complaint.title}" has been successfully resolved. ${validatedData.reason}`,
          metadata: {
            complaintId: complaint.complaintId, // This is the public complaint ID (RM-YYYY-XXXXXX)
            complaintInternalId: complaintId, // Store both for reference
            resolvedBy: userId,
            resolvedAt: updateData.resolvedAt,
            reason: validatedData.reason
          }
        });
      }

      return NextResponse.json({
        message: 'Complaint updated successfully',
        complaint: updatedComplaint[0],
        changes: changes,
      });

    } catch (error) {
      console.error('Error updating complaint:', error);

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
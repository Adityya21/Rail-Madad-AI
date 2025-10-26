import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { complaints, auditLogs, notifications, departmentStaff } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { withApiAuth } from '@/lib/api-auth';

export const runtime = 'nodejs';

const resolveComplaintSchema = z.object({
  resolution: z.string().min(1, 'Resolution is required'),
  notifyUser: z.boolean().optional().default(true),
  notifyDepartments: z.boolean().optional().default(false),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const complaintId = params.id;
      const userId = user.id;
      const userRole = user.role;

      // Check permissions - only admin and staff can resolve complaints
      if (!['admin', 'staff'].includes(userRole)) {
        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = resolveComplaintSchema.parse(body);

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

      // Check if staff member can resolve this complaint
      if (userRole === 'staff') {
        if (complaint.assignedUserId && complaint.assignedUserId !== userId) {
          return NextResponse.json(
            { error: 'You can only resolve complaints assigned to you' },
            { status: 403 }
          );
        }
      }

      const now = new Date().toISOString();

      // Safely handle existing metadata
      let existingMetadata = {};
      try {
        existingMetadata = typeof complaint.metadata === 'object' && complaint.metadata !== null 
          ? complaint.metadata 
          : {};
      } catch (error) {
        console.warn('Failed to parse existing metadata:', error);
        existingMetadata = {};
      }

      // Update complaint to resolved status with resolution details
      const updatedComplaint = await db
        .update(complaints)
        .set({
          status: 'resolved',
          resolvedAt: now,
          updatedAt: now, // Use string instead of Date object
          metadata: {
            ...existingMetadata,
            resolution: validatedData.resolution,
            resolvedBy: userId,
            resolvedAt: now,
          },
        })
        .where(eq(complaints.id, complaintId))
        .returning();

      // Create audit log entry
      await db.insert(auditLogs).values({
        actorId: userId,
        action: 'complaint_resolved',
        targetType: 'complaint',
        targetId: complaintId,
        data: {
          resolution: validatedData.resolution,
          previousStatus: complaint.status,
          newStatus: 'resolved',
        },
        ipAddress: authedRequest.headers.get('x-forwarded-for') || 
                   authedRequest.headers.get('x-real-ip') || 
                   'unknown',
        userAgent: authedRequest.headers.get('user-agent') || 'unknown',
      });

      // Send notification to user if enabled
      if (validatedData.notifyUser) {
        await db.insert(notifications).values({
          userId: complaint.userId,
          type: 'complaint_resolved',
          title: 'Complaint Resolved',
          message: `Your complaint "${complaint.title}" has been resolved. ${validatedData.resolution}`,
          metadata: {
            complaintId: complaint.id,
            resolution: validatedData.resolution,
            resolvedBy: userRole,
          },
          isRead: false,
        });
      }

      // Send notifications to department staff if enabled
      if (validatedData.notifyDepartments && complaint.departmentId) {
        try {
          // Get department staff members
          const departmentStaffResult = await db
            .select({
              userId: departmentStaff.userId
            })
            .from(departmentStaff)
            .where(eq(departmentStaff.departmentId, complaint.departmentId));
          
          // Create notifications for all department staff
          const staffNotifications = departmentStaffResult.map(staff => ({
            userId: staff.userId,
            type: 'complaint_resolved_dept',
            title: 'Department Complaint Resolved',
            message: `A complaint in your department has been resolved: "${complaint.title}". Resolution: ${validatedData.resolution}`,
            metadata: {
              complaintId: complaint.id,
              resolution: validatedData.resolution,
              resolvedBy: userRole,
              departmentId: complaint.departmentId,
            },
            isRead: false,
          }));

          if (staffNotifications.length > 0) {
            await db.insert(notifications).values(staffNotifications);
          }
        } catch (deptError) {
          console.error('Error sending department notifications:', deptError);
          // Don't fail the entire operation if department notifications fail
        }
      }

      return NextResponse.json({
        message: 'Complaint resolved successfully',
        complaint: updatedComplaint[0],
        resolution: validatedData.resolution,
      });

    } catch (error) {
      console.error('Error resolving complaint:', error);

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
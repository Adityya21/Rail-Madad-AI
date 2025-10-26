import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, taskAssignments, notifications, users, departmentStaff } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

// POST /api/admin/assign-complaint - Admin assigns a complaint to staff
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can assign complaints
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized. Only admins can assign complaints." },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const { complaintId, assignedToUserId, taskDescription, priority, dueDate } = body;

      if (!complaintId || !assignedToUserId) {
        return NextResponse.json(
          { error: "Complaint ID and assigned user ID are required" },
          { status: 400 }
        );
      }

      // Verify the complaint exists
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

      // Verify the assigned user is a staff member
      const [assignedUser] = await db
        .select()
        .from(users)
        .where(and(
          eq(users.id, assignedToUserId),
          eq(users.role, 'staff')
        ))
        .limit(1);

      if (!assignedUser) {
        return NextResponse.json(
          { error: "Assigned user must be a staff member" },
          { status: 400 }
        );
      }

      // Get previous assignment if exists
      const previousAssignedUserId = complaint.assignedUserId;

      // Update complaint status and assignment
      await db
        .update(complaints)
        .set({
          assignedUserId: assignedToUserId,
          status: 'assigned',
          updatedAt: new Date().toISOString(),
        })
        .where(eq(complaints.id, complaintId));

      // Create task assignment record
      const [taskAssignment] = await db
        .insert(taskAssignments)
        .values({
          complaintId,
          assignedByUserId: user.id,
          assignedToUserId,
          previousAssignedUserId: previousAssignedUserId || null,
          taskDescription: taskDescription || complaint.description,
          priority: priority || complaint.priority,
          dueDate: dueDate || null,
          status: 'assigned',
          assignmentNotes: `Assigned by admin ${user.firstName} ${user.lastName}`,
        })
        .returning();

      // Create notification for the assigned staff member
      await db.insert(notifications).values({
        userId: assignedToUserId,
        complaintId,
        type: 'complaint_assigned',
        title: 'New Complaint Assigned',
        message: `You have been assigned complaint: ${complaint.title}`,
        isRead: false,
        metadata: {
          assignedBy: `${user.firstName} ${user.lastName}`,
          priority: priority || complaint.priority,
        },
      });

      // Create notification for the complaint creator (passenger)
      await db.insert(notifications).values({
        userId: complaint.userId,
        complaintId,
        type: 'complaint_status_update',
        title: 'Complaint Assigned',
        message: `Your complaint "${complaint.title}" has been assigned to a staff member for resolution.`,
        isRead: false,
        metadata: {
          newStatus: 'assigned',
          assignedTo: `${assignedUser.firstName} ${assignedUser.lastName}`,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Complaint assigned successfully",
        taskAssignment: {
          id: taskAssignment.id,
          complaintId: taskAssignment.complaintId,
          assignedToUserId: taskAssignment.assignedToUserId,
          status: taskAssignment.status,
          createdAt: taskAssignment.createdAt,
        },
      });

    } catch (error) {
      console.error("Assign complaint error:", error);
      return NextResponse.json(
        { error: "Failed to assign complaint" },
        { status: 500 }
      );
    }
  });
}

// GET /api/admin/assign-complaint - Get assignment history for a complaint
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins and staff can view assignment history
      if (user.role !== 'admin' && user.role !== 'staff') {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 403 }
        );
      }

      const searchParams = authedRequest.nextUrl.searchParams;
      const complaintId = searchParams.get('complaintId');

      if (!complaintId) {
        return NextResponse.json(
          { error: "Complaint ID is required" },
          { status: 400 }
        );
      }

      // Get all task assignments for this complaint
      const assignments = await db
        .select({
          id: taskAssignments.id,
          complaintId: taskAssignments.complaintId,
          assignedByUserId: taskAssignments.assignedByUserId,
          assignedToUserId: taskAssignments.assignedToUserId,
          taskDescription: taskAssignments.taskDescription,
          priority: taskAssignments.priority,
          dueDate: taskAssignments.dueDate,
          status: taskAssignments.status,
          assignmentNotes: taskAssignments.assignmentNotes,
          completionNotes: taskAssignments.completionNotes,
          createdAt: taskAssignments.createdAt,
          updatedAt: taskAssignments.updatedAt,
          completedAt: taskAssignments.completedAt,
          // Join with users to get names
          assignedByFirstName: users.firstName,
          assignedByLastName: users.lastName,
        })
        .from(taskAssignments)
        .leftJoin(users, eq(taskAssignments.assignedByUserId, users.id))
        .where(eq(taskAssignments.complaintId, complaintId));

      return NextResponse.json({
        assignments,
        totalCount: assignments.length,
      });

    } catch (error) {
      console.error("Get assignment history error:", error);
      return NextResponse.json(
        { error: "Failed to fetch assignment history" },
        { status: 500 }
      );
    }
  });
}

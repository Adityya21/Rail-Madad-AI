import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, taskAssignments, users, auditLogs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

const assignTaskSchema = z.object({
  complaintId: z.string().min(1, "Complaint ID is required"),
  assignedToUserId: z.string().min(1, "Staff member ID is required"),
  taskDescription: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  dueDate: z.string().optional(),
  assignmentNotes: z.string().optional(),
});

// POST /api/admin/tasks/assign - Admin assigns task to staff
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can assign tasks
      if (user.role !== "admin") {
        return NextResponse.json(
          { error: "Only administrators can assign tasks" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = assignTaskSchema.parse(body);

      // Verify complaint exists
      const complaint = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, validatedData.complaintId))
        .limit(1);

      if (complaint.length === 0) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      // Verify assigned user exists and is staff
      const assignedUser = await db
        .select()
        .from(users)
        .where(and(
          eq(users.id, validatedData.assignedToUserId),
          eq(users.role, "staff"),
          eq(users.isActive, true)
        ))
        .limit(1);

      if (assignedUser.length === 0) {
        return NextResponse.json(
          { error: "Invalid staff member selected" },
          { status: 400 }
        );
      }

      const currentComplaint = complaint[0];

      // Create task assignment record
      const [newTask] = await db
        .insert(taskAssignments)
        .values({
          complaintId: validatedData.complaintId,
          assignedByUserId: user.id,
          assignedToUserId: validatedData.assignedToUserId,
          previousAssignedUserId: currentComplaint.assignedUserId,
          taskDescription: validatedData.taskDescription,
          priority: validatedData.priority,
          dueDate: validatedData.dueDate,
          assignmentNotes: validatedData.assignmentNotes,
        })
        .returning();

      // Update complaint assignment
      await db
        .update(complaints)
        .set({
          assignedUserId: validatedData.assignedToUserId,
          status: "assigned",
          updatedAt: new Date().toISOString(),
        })
        .where(eq(complaints.id, validatedData.complaintId));

      // Create audit log
      await db.insert(auditLogs).values({
        action: "task_assigned",
        actorId: user.id,
        targetType: "complaint",
        targetId: validatedData.complaintId,
        data: {
          assignedToUserId: validatedData.assignedToUserId,
          previousAssignedUserId: currentComplaint.assignedUserId,
          priority: validatedData.priority,
          taskDescription: validatedData.taskDescription,
        },
      });

      return NextResponse.json({
        message: "Task assigned successfully",
        task: {
          id: newTask.id,
          complaintId: newTask.complaintId,
          assignedToUserId: newTask.assignedToUserId,
          assignedToUser: {
            firstName: assignedUser[0].firstName,
            lastName: assignedUser[0].lastName,
            email: assignedUser[0].email,
          },
          priority: newTask.priority,
          status: newTask.status,
          createdAt: newTask.createdAt,
        },
      });

    } catch (error) {
      console.error("Task assignment error:", error);

      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: "Invalid input data", details: error.errors },
          { status: 400 }
        );
      }

      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// PUT /api/admin/tasks/assign - Admin reassigns task
export async function PUT(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can reassign tasks
      if (user.role !== "admin") {
        return NextResponse.json(
          { error: "Only administrators can reassign tasks" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = assignTaskSchema.extend({
        taskId: z.string().min(1, "Task ID is required"),
      }).parse(body);

      // Verify task exists
      const existingTask = await db
        .select()
        .from(taskAssignments)
        .where(eq(taskAssignments.id, validatedData.taskId))
        .limit(1);

      if (existingTask.length === 0) {
        return NextResponse.json(
          { error: "Task not found" },
          { status: 404 }
        );
      }

      // Verify assigned user exists and is staff
      const assignedUser = await db
        .select()
        .from(users)
        .where(and(
          eq(users.id, validatedData.assignedToUserId),
          eq(users.role, "staff"),
          eq(users.isActive, true)
        ))
        .limit(1);

      if (assignedUser.length === 0) {
        return NextResponse.json(
          { error: "Invalid staff member selected" },
          { status: 400 }
        );
      }

      const currentTask = existingTask[0];

      // Update task assignment
      await db
        .update(taskAssignments)
        .set({
          assignedToUserId: validatedData.assignedToUserId,
          previousAssignedUserId: currentTask.assignedToUserId,
          taskDescription: validatedData.taskDescription,
          priority: validatedData.priority,
          dueDate: validatedData.dueDate,
          assignmentNotes: validatedData.assignmentNotes,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(taskAssignments.id, validatedData.taskId));

      // Update complaint assignment
      await db
        .update(complaints)
        .set({
          assignedUserId: validatedData.assignedToUserId,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(complaints.id, currentTask.complaintId));

      // Create audit log
      await db.insert(auditLogs).values({
        action: "task_reassigned",
        actorId: user.id,
        targetType: "task",
        targetId: validatedData.taskId,
        data: {
          newAssignedUserId: validatedData.assignedToUserId,
          previousAssignedUserId: currentTask.assignedToUserId,
          priority: validatedData.priority,
        },
      });

      return NextResponse.json({
        message: "Task reassigned successfully",
        taskId: validatedData.taskId,
      });

    } catch (error) {
      console.error("Task reassignment error:", error);

      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: "Invalid input data", details: error.errors },
          { status: 400 }
        );
      }

      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}
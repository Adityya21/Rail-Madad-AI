import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, complaintUpdates, auditLogs, taskAssignments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

const updateStatusSchema = z.object({
  complaintId: z.string().min(1, "Complaint ID is required"),
  status: z.enum(["in_progress", "resolved"]),
  message: z.string().optional(),
  resolutionNotes: z.string().optional(),
});

// PUT /api/staff/complaints/resolve - Staff updates complaint status
export async function PUT(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff can update complaint resolution status
      if (user.role !== "staff") {
        return NextResponse.json(
          { error: "Only staff members can update complaint resolution status" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = updateStatusSchema.parse(body);

      // Verify complaint exists and is assigned to this staff member
      const complaint = await db
        .select()
        .from(complaints)
        .where(and(
          eq(complaints.id, validatedData.complaintId),
          eq(complaints.assignedUserId, user.id)
        ))
        .limit(1);

      if (complaint.length === 0) {
        return NextResponse.json(
          { error: "Complaint not found or not assigned to you" },
          { status: 404 }
        );
      }

      const currentComplaint = complaint[0];

      // Check if status transition is valid
      const validTransitions: Record<string, string[]> = {
        "new": ["in_progress"],
        "assigned": ["in_progress"],
        "in_progress": ["resolved"],
        "resolved": [], // No transitions from resolved
        "closed": [], // No transitions from closed
        "rejected": [] // No transitions from rejected
      };

      if (!validTransitions[currentComplaint.status]?.includes(validatedData.status)) {
        return NextResponse.json(
          { error: `Cannot transition from ${currentComplaint.status} to ${validatedData.status}` },
          { status: 400 }
        );
      }

      // Update complaint status
      const updateData: any = {
        status: validatedData.status,
        updatedAt: new Date().toISOString(),
      };

      // If resolving, add resolved timestamp
      if (validatedData.status === "resolved") {
        updateData.resolvedAt = new Date().toISOString();
      }

      await db
        .update(complaints)
        .set(updateData)
        .where(eq(complaints.id, validatedData.complaintId));

      // Create task assignment record if resolving (for admin visibility)
      if (validatedData.status === "resolved") {
        try {
          await db.insert(taskAssignments).values({
            complaintId: validatedData.complaintId,
            assignedByUserId: currentComplaint.assignedUserId || user.id, // If auto-assigned
            assignedToUserId: user.id,
            taskDescription: "Complaint resolution by staff",
            priority: "medium",
            status: "completed",
            completionNotes: validatedData.resolutionNotes,
            completedAt: new Date().toISOString(),
          });
        } catch (taskError) {
          console.warn('Failed to create task assignment record:', taskError);
          // Don't fail the resolution if task record creation fails
        }
      }

      // Add complaint update/comment if message provided
      if (validatedData.message) {
        await db.insert(complaintUpdates).values({
          complaintId: validatedData.complaintId,
          userId: user.id,
          message: validatedData.message,
          isInternal: false, // Visible to the user
        });
      }

      // Add internal resolution notes if provided
      if (validatedData.resolutionNotes) {
        await db.insert(complaintUpdates).values({
          complaintId: validatedData.complaintId,
          userId: user.id,
          message: `Resolution Notes: ${validatedData.resolutionNotes}`,
          isInternal: true, // Internal note, not visible to user
        });
      }

      // Create audit log
      await db.insert(auditLogs).values({
        action: validatedData.status === "resolved" ? "complaint_resolved" : "complaint_status_updated",
        actorId: user.id,
        targetType: "complaint",
        targetId: validatedData.complaintId,
        data: {
          previousStatus: currentComplaint.status,
          newStatus: validatedData.status,
          message: validatedData.message,
          resolutionNotes: validatedData.resolutionNotes,
        },
      });

      return NextResponse.json({
        message: `Complaint ${validatedData.status === "resolved" ? "resolved" : "updated"} successfully`,
        complaintId: validatedData.complaintId,
        status: validatedData.status,
        resolvedAt: validatedData.status === "resolved" ? updateData.resolvedAt : null,
      });

    } catch (error) {
      console.error("Update complaint status error:", error);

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

// GET /api/staff/complaints/resolve - Get complaints assigned to staff for resolution
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff can access this endpoint
      if (user.role !== "staff") {
        return NextResponse.json(
          { error: "Only staff members can access this endpoint" },
          { status: 403 }
        );
      }

      const searchParams = authedRequest.nextUrl.searchParams;
      const status = searchParams.get("status");

      // Build filters
      const filters = [eq(complaints.assignedUserId, user.id)];
      
      if (status) {
        filters.push(eq(complaints.status, status as any));
      }

      // Get complaints assigned to this staff member
      const assignedComplaints = await db.select()
        .from(complaints)
        .where(filters.length > 1 ? and(...filters) : filters[0])
        .orderBy(complaints.createdAt);

      // Format response to include only necessary fields
      const formattedComplaints = assignedComplaints.map(complaint => ({
        id: complaint.id,
        title: complaint.title,
        description: complaint.description,
        category: complaint.category,
        priority: complaint.priority,
        status: complaint.status,
        trainNumber: complaint.trainNumber,
        pnr: complaint.pnr,
        location: complaint.location,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        resolvedAt: complaint.resolvedAt,
      }));

      return NextResponse.json({
        complaints: formattedComplaints,
        totalCount: formattedComplaints.length,
      });

    } catch (error) {
      console.error("Get assigned complaints error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, taskAssignments, notifications } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

// POST /api/staff/resolve-complaint - Staff marks a complaint as resolved
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff can resolve complaints
      if (user.role !== 'staff') {
        return NextResponse.json(
          { error: "Unauthorized. Only staff members can resolve complaints." },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const { complaintId, resolutionNotes } = body;

      if (!complaintId) {
        return NextResponse.json(
          { error: "Complaint ID is required" },
          { status: 400 }
        );
      }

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

      // Check if complaint is already resolved
      if (complaint.status === 'resolved' || complaint.status === 'closed') {
        return NextResponse.json(
          { error: "Complaint is already resolved" },
          { status: 400 }
        );
      }

      // Update complaint status to resolved
      await db
        .update(complaints)
        .set({
          status: 'resolved',
          resolvedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(complaints.id, complaintId));

      // Update task assignment status
      await db
        .update(taskAssignments)
        .set({
          status: 'completed',
          completionNotes: resolutionNotes || 'Complaint resolved by staff',
          completedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .where(and(
          eq(taskAssignments.complaintId, complaintId),
          eq(taskAssignments.assignedToUserId, user.id),
          eq(taskAssignments.status, 'assigned')
        ));

      // Create notification for the complaint creator (passenger)
      await db.insert(notifications).values({
        userId: complaint.userId,
        complaintId,
        type: 'complaint_resolved',
        title: 'Complaint Resolved',
        message: `Your complaint "${complaint.title}" has been resolved. Please provide feedback on the resolution.`,
        isRead: false,
        metadata: {
          resolvedBy: `${user.firstName} ${user.lastName}`,
          resolvedAt: new Date().toISOString(),
          resolutionNotes: resolutionNotes || null,
        },
      });

      // Create notification for admin
      // First, get an admin user
      const [adminUser] = await db
        .select()
        .from(require('@/db/schema').users)
        .where(eq(require('@/db/schema').users.role, 'admin'))
        .limit(1);

      if (adminUser) {
        await db.insert(notifications).values({
          userId: adminUser.id,
          complaintId,
          type: 'complaint_status_update',
          title: 'Complaint Marked as Resolved',
          message: `Staff member ${user.firstName} ${user.lastName} has resolved complaint: ${complaint.title}`,
          isRead: false,
          metadata: {
            resolvedBy: user.id,
            staffName: `${user.firstName} ${user.lastName}`,
          },
        });
      }

      return NextResponse.json({
        success: true,
        message: "Complaint marked as resolved successfully",
        complaint: {
          id: complaint.id,
          title: complaint.title,
          status: 'resolved',
          resolvedAt: new Date().toISOString(),
        },
      });

    } catch (error) {
      console.error("Resolve complaint error:", error);
      return NextResponse.json(
        { error: "Failed to resolve complaint" },
        { status: 500 }
      );
    }
  });
}

// GET /api/staff/resolve-complaint - Get staff's assigned complaints
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff can access this endpoint
      if (user.role !== 'staff') {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 403 }
        );
      }

      // Get all complaints assigned to this staff member
      const assignedComplaints = await db
        .select()
        .from(complaints)
        .where(eq(complaints.assignedUserId, user.id));

      const activeComplaints = assignedComplaints.filter(
        c => c.status !== 'resolved' && c.status !== 'closed'
      );
      const resolvedComplaints = assignedComplaints.filter(
        c => c.status === 'resolved' || c.status === 'closed'
      );

      return NextResponse.json({
        assignedComplaints,
        activeComplaints,
        resolvedComplaints,
        stats: {
          total: assignedComplaints.length,
          active: activeComplaints.length,
          resolved: resolvedComplaints.length,
        },
      });

    } catch (error) {
      console.error("Get assigned complaints error:", error);
      return NextResponse.json(
        { error: "Failed to fetch assigned complaints" },
        { status: 500 }
      );
    }
  });
}

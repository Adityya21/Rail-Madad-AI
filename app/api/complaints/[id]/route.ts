import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, users, departments, complaintAttachments, complaintUpdates, auditLogs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

// Helper function to safely get complaint by ID
async function getComplaintById(complaintId: string) {
  try {
    const result = await db
      .select({
        // Complaint fields
        id: complaints.id,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        priority: complaints.priority,
        status: complaints.status,
        userId: complaints.userId,
        assignedUserId: complaints.assignedUserId,
        departmentId: complaints.departmentId,
        trainNumber: complaints.trainNumber,
        pnr: complaints.pnr,
        journeyDate: complaints.journeyDate,
        location: complaints.location,
        sentiment: complaints.sentiment,
        aiClassification: complaints.aiClassification,
        aiConfidence: complaints.aiConfidence,
        isAiClassified: complaints.isAiClassified,
        metadata: complaints.metadata,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
        resolvedAt: complaints.resolvedAt,
        // User fields
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email,
        // Department fields
        departmentName: departments.name,
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .leftJoin(departments, eq(complaints.departmentId, departments.id))
      .where(eq(complaints.id, complaintId))
      .limit(1);
    
    return result[0] || null;
  } catch (error) {
    console.error('Database error in getComplaintById:', error);
    return null;
  }
}

const updateComplaintSchema = z.object({
  status: z.enum(["new", "assigned", "in_progress", "resolved", "closed", "rejected"]).optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  assignedUserId: z.string().uuid().optional(),
  message: z.string().optional(),
});

// GET /api/complaints/[id] - Get complaint details
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  console.log('🔍 GET /api/complaints/[id] - Request received');
  console.log('📋 Complaint ID:', params.id);
  console.log('🌐 Request URL:', request.url);
  
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userId = user.id;
      const userRole = user.role;
      
      console.log('✅ User authenticated successfully');
      console.log('👤 User details:', { userId, userRole, email: user.email });

    // Get complaint with related data using helper function
    console.log('📊 Fetching complaint from database...');
    const complaint = await getComplaintById(params.id);

    if (!complaint) {
      console.log('❌ Complaint not found in database');
      console.log('🔍 Searched for ID:', params.id);
      return NextResponse.json({ 
        error: "Complaint not found",
        searchedId: params.id,
        timestamp: new Date().toISOString() 
      }, { status: 404 });
    }

    console.log('✅ Complaint found successfully');
    console.log('📋 Complaint details:', {
      id: complaint.id,
      title: complaint.title,
      userId: complaint.userId,
      status: complaint.status,
      createdAt: complaint.createdAt
    });

    // Check access permissions
    if (userRole === "passenger" && complaint.userId !== userId) {
      console.log('🚫 Access denied: User does not own this complaint');
      console.log('👤 Requesting user ID:', userId);
      console.log('📋 Complaint owner ID:', complaint.userId);
      return NextResponse.json({ 
        error: "You can only view your own complaints",
        code: "ACCESS_DENIED" 
      }, { status: 403 });
    }

    console.log('✅ Access granted for user role:', userRole);

    // Get attachments (simplified)
    console.log('📄 Fetching attachments...');
    const attachmentsRaw = await db
      .select()
      .from(complaintAttachments)
      .where(eq(complaintAttachments.complaintId, params.id))
      .catch(() => []);

    // Add public URL for each attachment to be consumed by UI
    const attachments = (attachmentsRaw || []).map((att: any) => ({
      ...att,
      url: `/uploads/complaints/${params.id}/${att.fileName}`,
    }));

    // Get updates/comments (simplified)
    console.log('💬 Fetching updates/comments...');
    const updates = await db
      .select({
        id: complaintUpdates.id,
        message: complaintUpdates.message,
        isInternal: complaintUpdates.isInternal,
        createdAt: complaintUpdates.createdAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userRole: users.role,
      })
      .from(complaintUpdates)
      .leftJoin(users, eq(complaintUpdates.userId, users.id))
      .where(eq(complaintUpdates.complaintId, params.id))
      .orderBy(complaintUpdates.createdAt)
      .catch(() => []);

    // Fetch assigned user details if exists (simplified)
    console.log('👥 Fetching assigned user details...');
    let assignedUser = null;
    if (complaint.assignedUserId) {
      try {
        const assignedUserResult = await db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            role: users.role,
          })
          .from(users)
          .where(eq(users.id, complaint.assignedUserId))
          .limit(1);

        if (assignedUserResult.length > 0) {
          assignedUser = assignedUserResult[0];
        }
      } catch (error) {
        console.log('⚠️ Could not fetch assigned user details:', error);
      }
    }

    // Build response object
    console.log('🔧 Building response object...');
    const result = {
      complaint: {
        ...complaint,
        user: {
          firstName: complaint.userFirstName || 'Unknown',
          lastName: complaint.userLastName || 'User',
          email: complaint.userEmail || 'unknown@example.com',
        },
        assignedUser: assignedUser,
        department: complaint.departmentName ? {
          name: complaint.departmentName,
        } : null,
        attachments: attachments || [],
        updates: updates || [],
      },
      debug: {
        requestedId: params.id,
        foundComplaint: true,
        userRole: userRole,
        timestamp: new Date().toISOString()
      }
    };

    console.log('✅ Successfully returning complaint details');
    console.log('📄 Response includes:', {
      complaintId: result.complaint.id,
      hasAttachments: result.complaint.attachments.length > 0,
      hasUpdates: result.complaint.updates.length > 0,
      hasAssignedUser: !!result.complaint.assignedUser
    });

    return NextResponse.json(result);

    } catch (error) {
      console.error("Error fetching complaint:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// PATCH /api/complaints/[id] - Update complaint (redirect to update endpoint)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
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
        .where(eq(complaints.id, params.id))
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
        updatedAt: new Date().toISOString(), // Use string format for SQLite
      };

      const changes: any = {};
      let hasChanges = false;

      // Track what's being changed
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

      // Perform the update
      const updatedComplaint = await db
        .update(complaints)
        .set(updateData)
        .where(eq(complaints.id, params.id))
        .returning();

      // Create audit log entry
      await db.insert(auditLogs).values({
        actorId: userId,
        action: 'complaint_updated',
        targetType: 'complaint',
        targetId: params.id,
        data: {
          changes: changes,
          reason: validatedData.message || `Status updated to ${validatedData.status}`,
        },
        ipAddress: authedRequest.headers.get('x-forwarded-for') || 
                   authedRequest.headers.get('x-real-ip') || 
                   'unknown',
        userAgent: authedRequest.headers.get('user-agent') || 'unknown',
      });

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

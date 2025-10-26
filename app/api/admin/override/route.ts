import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { complaints, auditLogs, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { withApiAuth } from '@/lib/api-auth';

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

const overrideSchema = z.object({
  complaintId: z.string().uuid("Invalid complaint ID"),
  overrides: z.object({
    priority: z.enum(["low", "medium", "high", "critical"]).optional(),
    aiClassification: z.string().optional(),
    status: z.enum(["new", "assigned", "in_progress", "resolved", "closed", "rejected"]).optional(),
    assignedUserId: z.string().uuid().optional().nullable(),
  }),
  reason: z.string().min(1, "Reason is required for override"),
});

// POST /api/admin/override - Admin override for complaint properties
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    try {
      const body = await authedRequest.json();
      const { complaintId, overrides, reason } = overrideSchema.parse(body);

      // Get current complaint data
      const [existingComplaint] = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, complaintId))
        .limit(1);

      if (!existingComplaint) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      // Prepare update data
      const updateData: any = {
        ...overrides,
        updatedAt: new Date(),
      };

      // If status is being changed to resolved, set resolvedAt
      if (overrides.status === "resolved" && existingComplaint.status !== "resolved") {
        updateData.resolvedAt = new Date();
      }

      // Update complaint
      const [updatedComplaint] = await db
        .update(complaints)
        .set(updateData)
        .where(eq(complaints.id, complaintId))
        .returning();

      // Create audit log entry
      const clientIp = authedRequest.headers.get('x-forwarded-for') || 
                      authedRequest.headers.get('x-real-ip') || 
                      'unknown';
      const userAgent = authedRequest.headers.get('user-agent') || 'unknown';

      await db.insert(auditLogs).values({
        action: "complaint_override",
        actorId: user.id,
        targetType: "complaint",
        targetId: complaintId,
        data: {
          before: {
            priority: existingComplaint.priority,
            aiClassification: existingComplaint.aiClassification,
            status: existingComplaint.status,
            assignedUserId: existingComplaint.assignedUserId,
          },
          after: overrides,
          reason,
        },
        ipAddress: clientIp,
        userAgent,
      });

      return NextResponse.json({
        success: true,
        message: "Complaint override applied successfully",
        complaint: updatedComplaint,
        audit: {
          action: "complaint_override",
          reason,
          timestamp: new Date().toISOString(),
          actor: user.email,
        }
      });

    } catch (error) {
      console.error("Admin override error:", error);

      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: "Invalid request data", details: error.errors },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  });
}
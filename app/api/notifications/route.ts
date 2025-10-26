import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { notifications, users } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { SMSService } from "@/lib/upload";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

// GET /api/notifications - Get user notifications
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userId = user.id;
      const searchParams = authedRequest.nextUrl.searchParams;
      const page = parseInt(searchParams.get("page") || "1");
      const pageSize = parseInt(searchParams.get("pageSize") || "20");
      const unreadOnly = searchParams.get("unreadOnly") === "true";

      let query = db
        .select({
          id: notifications.id,
          type: notifications.type,
          title: notifications.title,
          message: notifications.message,
          isRead: notifications.isRead,
          metadata: notifications.metadata,
          createdAt: notifications.createdAt,
          complaintId: notifications.complaintId,
        })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            unreadOnly ? eq(notifications.isRead, false) : undefined
          )
        )
        .orderBy(desc(notifications.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize);

      const result = await query;
      const unreadCount = await db
        .select()
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.isRead, false)
          )
        );

      return NextResponse.json({
        notifications: result,
        unreadCount: unreadCount.length,
        pagination: {
          page,
          pageSize,
          totalItems: result.length,
          totalPages: Math.ceil(result.length / pageSize),
          hasNextPage: result.length === pageSize,
          hasPreviousPage: page > 1,
        },
      });

    } catch (error) {
      console.error("Get notifications error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// PATCH /api/notifications - Mark notifications as read/unread
export async function PATCH(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userId = user.id;
      const body = await authedRequest.json();
      const { notificationIds, markAsRead = true } = body;

      if (notificationIds && !Array.isArray(notificationIds)) {
        return NextResponse.json(
          { error: 'notificationIds must be an array' },
          { status: 400 }
        );
      }

      // If no specific IDs provided, mark all as read
      if (!notificationIds || notificationIds.length === 0) {
        await db
          .update(notifications)
          .set({ isRead: markAsRead })
          .where(eq(notifications.userId, userId));
      } else {
        // Mark specific notifications as read
        await db
          .update(notifications)
          .set({ isRead: markAsRead })
          .where(
            and(
              eq(notifications.userId, userId),
              // Add proper filtering for specific notification IDs here if needed
            )
          );
      }

      return NextResponse.json({
        message: `Notifications marked as ${markAsRead ? 'read' : 'unread'}`
      });

    } catch (error) {
      console.error('Error updating notifications:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  });
}

// POST /api/notifications - Create notification (admin/staff only)
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userId = user.id;
      const userRole = user.role;

      if (!["staff", "admin"].includes(userRole)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }

      const body = await authedRequest.json();
      const { targetUserId, type, title, message, complaintId, sendSMS } = body;

      // Create notification
      const [notification] = await db
        .insert(notifications)
        .values({
          userId: targetUserId,
          type,
          title,
          message,
          complaintId,
          metadata: body.metadata || {},
        })
        .returning();

      // Send SMS if requested and user has phone number
      if (sendSMS) {
        const [targetUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, targetUserId))
          .limit(1);

        if (targetUser?.phone) {
          try {
            await SMSService.sendComplaintNotification(
              targetUser.phone,
              complaintId || "N/A",
              type,
              title
            );
          } catch (smsError) {
            console.error("SMS sending failed:", smsError);
            // Don't fail the request if SMS fails
          }
        }
      }

      return NextResponse.json(notification, { status: 201 });

    } catch (error) {
      console.error("Create notification error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

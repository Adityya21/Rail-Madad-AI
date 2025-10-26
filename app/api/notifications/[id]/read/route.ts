import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, and } from "drizzle-orm";

// PUT /api/notifications/[id]/read - Mark notification as read
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = request.headers.get("X-User-Id");

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Update notification as read (only if it belongs to the user)
    const [updatedNotification] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.id, params.id),
          eq(notifications.userId, userId)
        )
      )
      .returning();

    if (!updatedNotification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json(updatedNotification);

  } catch (error) {
    console.error("Mark notification as read error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
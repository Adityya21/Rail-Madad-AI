import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, users, complaintUpdates } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { isValidComplaintId } from "@/lib/complaint-id-generator";
import { UserTrackingService } from "@/lib/user-tracking";

// Force this route to be dynamic
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const { searchParams } = new URL(request.url);
    const complaintId = searchParams.get('complaintId');
    const sessionId = searchParams.get('sessionId');
    const userId = searchParams.get('userId');

    if (!complaintId) {
      return NextResponse.json({
        success: false,
        error: "Complaint ID is required"
      }, { status: 400 });
    }

    // Validate complaint ID format
    if (!isValidComplaintId(complaintId)) {
      return NextResponse.json({
        success: false,
        error: "Invalid complaint ID format. Please use format: RM-YYYY-XXXXXX",
        example: "RM-2025-000001"
      }, { status: 400 });
    }

    // Track the lookup attempt
    if (sessionId) {
      await UserTrackingService.trackEvent({
        sessionId,
        userId: userId || undefined,
        eventType: "page_visit",
        routePath: "/api/complaints/lookup",
        metadata: {
          complaintId,
          source: "chatbot_lookup"
        }
      });
    }

    // Fetch complaint details with user information
    const complaintData = await db
      .select({
        id: complaints.id,
        complaintId: complaints.complaintId,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        priority: complaints.priority,
        status: complaints.status,
        trainNumber: complaints.trainNumber,
        pnr: complaints.pnr,
        journeyDate: complaints.journeyDate,
        location: complaints.location,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
        resolvedAt: complaints.resolvedAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .where(eq(complaints.complaintId, complaintId))
      .limit(1);

    if (complaintData.length === 0) {
      const responseTime = Date.now() - startTime;
      await UserTrackingService.trackPerformance({
        route: "/api/complaints/lookup",
        method: "GET",
        responseTime,
        statusCode: 404,
        userId: userId || undefined
      });

      return NextResponse.json({
        success: false,
        error: "Complaint not found",
        message: "No complaint found with the provided ID. Please check the ID and try again."
      }, { status: 404 });
    }

    const complaint = complaintData[0];

    // Fetch complaint updates/comments
    const updates = await db
      .select({
        id: complaintUpdates.id,
        message: complaintUpdates.message,
        isInternal: complaintUpdates.isInternal,
        createdAt: complaintUpdates.createdAt,
        userFirstName: users.firstName,
        userLastName: users.lastName
      })
      .from(complaintUpdates)
      .leftJoin(users, eq(complaintUpdates.userId, users.id))
      .where(eq(complaintUpdates.complaintId, complaint.id))
      .orderBy(desc(complaintUpdates.createdAt));

    // Filter out internal updates for external access
    const publicUpdates = updates.filter(update => !update.isInternal);

    // Calculate status information
    const statusInfo = getStatusInfo(complaint.status);
    const daysOld = Math.floor(
      (new Date().getTime() - new Date(complaint.createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    const response = {
      success: true,
      data: {
        complaintId: complaint.complaintId,
        title: complaint.title,
        description: complaint.description,
        category: complaint.category,
        priority: complaint.priority,
        status: complaint.status,
        statusInfo,
        trainNumber: complaint.trainNumber,
        pnr: complaint.pnr,
        journeyDate: complaint.journeyDate,
        location: complaint.location,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        resolvedAt: complaint.resolvedAt,
        daysOld,
        updates: publicUpdates.map(update => ({
          message: update.message,
          createdAt: update.createdAt,
          updatedBy: `${update.userFirstName} ${update.userLastName}`
        })),
        // Only show user info if it's their own complaint or admin access
        userInfo: userId === complaint.userEmail ? {
          name: `${complaint.userFirstName} ${complaint.userLastName}`,
          email: complaint.userEmail
        } : undefined
      }
    };

    // Track successful lookup
    const responseTime = Date.now() - startTime;
    await UserTrackingService.trackPerformance({
      route: "/api/complaints/lookup",
      method: "GET",
      responseTime,
      statusCode: 200,
      userId: userId || undefined
    });

    return NextResponse.json(response);

  } catch (error) {
    console.error('Complaint lookup error:', error);
    
    const responseTime = Date.now() - startTime;
    await UserTrackingService.trackPerformance({
      route: "/api/complaints/lookup",
      method: "GET",
      responseTime,
      statusCode: 500
    });

    return NextResponse.json({
      success: false,
      error: "Failed to fetch complaint details. Please try again."
    }, { status: 500 });
  }
}

function getStatusInfo(status: string) {
  const statusMap: Record<string, { label: string; description: string; color: string }> = {
    new: {
      label: "New",
      description: "Your complaint has been received and is awaiting review.",
      color: "blue"
    },
    assigned: {
      label: "Assigned",
      description: "Your complaint has been assigned to a staff member for investigation.",
      color: "yellow"
    },
    in_progress: {
      label: "In Progress",
      description: "Your complaint is currently being investigated and worked on.",
      color: "orange"
    },
    resolved: {
      label: "Resolved",
      description: "Your complaint has been resolved. Thank you for your patience.",
      color: "green"
    },
    closed: {
      label: "Closed",
      description: "Your complaint has been closed. No further action is needed.",
      color: "gray"
    },
    rejected: {
      label: "Rejected",
      description: "Your complaint could not be processed. Please contact support for more details.",
      color: "red"
    }
  };

  return statusMap[status] || {
    label: "Unknown",
    description: "Status information not available.",
    color: "gray"
  };
}
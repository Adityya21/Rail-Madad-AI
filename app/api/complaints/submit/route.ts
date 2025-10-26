import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, auditLogs, notifications } from "@/db/schema";
import { generateComplaintId } from "@/lib/complaint-id-generator";
import { UserTrackingService } from "@/lib/user-tracking";
import { RealTimeSyncService } from "@/lib/realtime-sync";
import { z } from "zod";

// Validation schema for complaint submission
const complaintSchema = z.object({
  title: z.string().min(10, "Title must be at least 10 characters").max(200),
  description: z.string().min(20, "Description must be at least 20 characters").max(2000),
  category: z.enum([
    "cleanliness", "food_quality", "staff_behavior", "security", 
    "facilities", "delay", "technical", "booking", "refund", "other"
  ]),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  trainNumber: z.string().optional(),
  pnr: z.string().optional(),
  journeyDate: z.string().optional(),
  location: z.string().optional(),
  coachNumber: z.string().optional(),
  berthNumber: z.string().optional(),
  passengerPhone: z.string().optional(),
  sessionId: z.string(),
  userId: z.string()
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const validatedData = complaintSchema.parse(body);
    
    // Track complaint submission start
    await UserTrackingService.trackComplaintInteraction(
      validatedData.sessionId,
      validatedData.userId,
      "complaint_submit",
      validatedData
    );

    // Generate unique complaint ID
    const complaintId = await generateComplaintId();
    
    // Create complaint record
    const newComplaint = await db.insert(complaints).values({
      complaintId,
      title: validatedData.title,
      description: validatedData.description,
      category: validatedData.category,
      priority: validatedData.priority,
      status: "new",
      userId: validatedData.userId,
      trainNumber: validatedData.trainNumber,
      pnr: validatedData.pnr,
      journeyDate: validatedData.journeyDate,
      location: validatedData.location,
      coachNumber: validatedData.coachNumber,
      berthNumber: validatedData.berthNumber,
      passengerPhone: validatedData.passengerPhone,
      metadata: {
        submissionSource: "web_form",
        userAgent: request.headers.get('user-agent'),
        ipAddress: getClientIP(request),
        sessionId: validatedData.sessionId
      }
    }).returning();

    const complaint = newComplaint[0];

    // Create audit log
    await db.insert(auditLogs).values({
      action: "complaint_created",
      actorId: validatedData.userId,
      targetType: "complaint",
      targetId: complaint.id,
      data: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        priority: complaint.priority
      },
      ipAddress: getClientIP(request),
      userAgent: request.headers.get('user-agent')
    });

    // Create notification for user
    await db.insert(notifications).values({
      userId: validatedData.userId,
      complaintId: complaint.id,
      type: "complaint_submitted",
      title: "Complaint Submitted Successfully",
      message: `Your complaint ${complaint.complaintId} has been submitted and is being reviewed.`,
      metadata: {
        complaintId: complaint.complaintId,
        status: complaint.status
      }
    });

    // Track performance
    const responseTime = Date.now() - startTime;
    await UserTrackingService.trackPerformance({
      route: "/api/complaints/submit",
      method: "POST",
      responseTime,
      statusCode: 201,
      userId: validatedData.userId
    });

    // Broadcast real-time update to admin dashboard
    await RealTimeSyncService.broadcastComplaintCreated(complaint);
    
    // Broadcast user activity
    await RealTimeSyncService.broadcastUserActivity({
      type: 'complaint_submitted',
      userId: validatedData.userId,
      sessionId: validatedData.sessionId,
      details: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        priority: complaint.priority
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        complaintId: complaint.complaintId,
        id: complaint.id,
        status: complaint.status,
        title: complaint.title,
        createdAt: complaint.createdAt,
        message: "Your complaint has been submitted successfully. You will receive updates on its progress."
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Complaint submission error:', error);
    
    // Track performance even for errors
    const responseTime = Date.now() - startTime;
    await UserTrackingService.trackPerformance({
      route: "/api/complaints/submit",
      method: "POST",
      responseTime,
      statusCode: 500
    });

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: "Validation failed",
        details: error.errors
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: "Failed to submit complaint. Please try again."
    }, { status: 500 });
  }
}

// Track page visits to complaint form
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Extract session and user info from query params or headers
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const userId = searchParams.get('userId');

    if (sessionId) {
      await UserTrackingService.trackPageVisit(
        request,
        sessionId,
        userId || undefined,
        { source: 'complaint_form' }
      );
    }

    const responseTime = Date.now() - startTime;
    await UserTrackingService.trackPerformance({
      route: "/api/complaints/submit",
      method: "GET",
      responseTime,
      statusCode: 200,
      userId: userId || undefined
    });

    return NextResponse.json({
      success: true,
      message: "Complaint form tracking recorded"
    });

  } catch (error) {
    console.error('Tracking error:', error);
    return NextResponse.json({
      success: false,
      error: "Tracking failed"
    }, { status: 500 });
  }
}

function getClientIP(request: NextRequest): string | undefined {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  return realIP || undefined;
}
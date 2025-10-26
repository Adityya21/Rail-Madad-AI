import { NextRequest, NextResponse } from "next/server";
import { AIService } from "@/lib/ai";
import { db } from "@/db";
import { aiFeedback } from "@/db/schema";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

const feedbackSchema = z.object({
  complaintId: z.string().uuid("Invalid complaint ID"),
  originalPrediction: z.object({
    category: z.string(),
    priority: z.string(),
    sentiment: z.string(),
    confidence: z.number(),
    reasoning: z.string().optional(),
    suggestedDepartment: z.string().optional(),
  }),
  correctedPrediction: z.object({
    category: z.string().optional(),
    priority: z.string().optional(),
    sentiment: z.string().optional(),
    confidence: z.number().optional(),
    reasoning: z.string().optional(),
    suggestedDepartment: z.string().optional(),
  }),
  feedbackType: z.enum(["classification", "sentiment", "priority"]),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("X-User-Id");
    const userRole = request.headers.get("X-User-Role");

    // Only staff and admin can provide feedback
    if (!userId || !["staff", "admin"].includes(userRole || "")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = feedbackSchema.parse(body);

    // Store feedback in database
    await db.insert(aiFeedback).values({
      complaintId: validatedData.complaintId,
      userId: userId,
      originalPrediction: validatedData.originalPrediction,
      correctedPrediction: validatedData.correctedPrediction,
      feedbackType: validatedData.feedbackType,
      notes: validatedData.notes,
    });

    // Submit feedback to AI service
    const result = await AIService.submitFeedback(
      validatedData.originalPrediction as any,
      validatedData.correctedPrediction as any,
      validatedData.notes
    );

    return NextResponse.json(result);

  } catch (error) {
    console.error("AI Feedback error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input data", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
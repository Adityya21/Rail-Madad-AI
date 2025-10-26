import { NextRequest, NextResponse } from "next/server";
import { AIService } from "@/lib/ai";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

const classifySchema = z.object({
  text: z.string().min(1, "Text is required"),
  category: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("X-User-Id");
    const userRole = request.headers.get("X-User-Role");

    // Only authenticated users can use AI services
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = classifySchema.parse(body);

    // Call AI service
    const classification = await AIService.classifyComplaint(validatedData);

    return NextResponse.json(classification);

  } catch (error) {
    console.error("AI Classification error:", error);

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
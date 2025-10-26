import { NextRequest, NextResponse } from "next/server";
import { AIService } from "@/lib/ai";

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("X-User-Id");
    const userRole = request.headers.get("X-User-Role");

    // Only admin can trigger model retraining
    if (!userId || userRole !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized. Admin access required." },
        { status: 403 }
      );
    }

    // Trigger model retraining
    const result = await AIService.retrainModel();

    return NextResponse.json(result);

  } catch (error) {
    console.error("AI Retraining error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
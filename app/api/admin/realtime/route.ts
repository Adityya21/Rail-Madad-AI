import { NextRequest, NextResponse } from "next/server";
import { RealTimeSyncService } from "@/lib/realtime-sync";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for SSE support
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/realtime - Server-Sent Events endpoint for real-time updates
 */
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    // Only allow admin users to access real-time updates
    if (user.role !== "admin") {
      return NextResponse.json("Unauthorized", { status: 403 });
    }

    // Create SSE handler
    const sseHandler = RealTimeSyncService.createSSEHandler();
    return await sseHandler(authedRequest);
  });
}
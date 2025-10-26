import { NextRequest, NextResponse } from "next/server";

// Use Node.js runtime for cookie management
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    console.log('🧹 Clearing authentication cookies...');
    
    // Create response
    const response = NextResponse.json({ 
      message: "Authentication cleared successfully",
      success: true 
    });
    
    // Clear the auth cookie
    response.cookies.set("auth-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0, // Expire immediately
      path: "/",
    });

    console.log('✅ Auth cookie cleared');
    return response;

  } catch (error) {
    console.error("Clear auth error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  // Allow GET requests for easy testing
  return POST(request);
}
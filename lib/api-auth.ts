import { NextRequest, NextResponse } from "next/server";
import { getAuthToken, getUserFromToken } from "@/lib/auth";

export async function withApiAuth(
  request: NextRequest,
  handler: (request: NextRequest, user: any) => Promise<NextResponse | Response>
) {
  try {
    // Get token from cookie or Authorization header
    let token = getAuthToken(request);
    
    if (!token) {
      const authHeader = request.headers.get("authorization");
      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }
    }
    
    if (!token) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    
    // Get user from token
    const user = await getUserFromToken(token);
    
    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid or inactive user" },
        { status: 401 }
      );
    }
    
    // Pass the original request and user to the handler
    // The handler can access user info directly instead of from headers
    return handler(request, user);
  } catch (error) {
    console.error("API Auth error:", error);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 401 }
    );
  }
}

export function requireApiRole(allowedRoles: string[]) {
  return async (
    request: NextRequest,
    handler: (request: NextRequest, user: any) => Promise<NextResponse | Response>
  ) => {
    return withApiAuth(request, async (req, user) => {
      if (!allowedRoles.includes(user.role)) {
        return NextResponse.json(
          { error: "Insufficient permissions" },
          { status: 403 }
        );
      }
      return handler(req, user);
    });
  };
}
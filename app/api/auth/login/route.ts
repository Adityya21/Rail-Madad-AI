import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createUserToken } from "@/lib/jwt";
import { LoginRequest, LoginResponse, UserProfile } from "@/types";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('🔐 Login API: Request received for email:', body.email);
    
    // Validate input
    const validatedData = loginSchema.parse(body) as LoginRequest;
    console.log('✅ Login API: Input validation passed');
    
    // Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, validatedData.email))
      .limit(1);
    
    console.log('🔍 Login API: Database query result:', user ? 'User found' : 'User not found');

    if (!user) {
      console.log('❌ Login API: User not found for email:', validatedData.email);
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }
    
    console.log('👤 Login API: User found:', {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified
    });

    // Check if user is active
    if (!user.isActive) {
      console.log('❌ Login API: User account is deactivated:', user.email);
      return NextResponse.json(
        { error: "Account is deactivated" },
        { status: 401 }
      );
    }

    // Verify password
    console.log('🔑 Login API: Starting password validation for user:', user.email);
    const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
    console.log('🔐 Login API: Password validation result:', isPasswordValid ? 'VALID' : 'INVALID');
    
    if (!isPasswordValid) {
      console.log('❌ Login API: Invalid password for user:', user.email);
      console.log('🔍 Login API: Password hash in DB:', user.password.substring(0, 20) + '...');
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    console.log('✅ Login API: Password validation successful for user:', user.email);
    
    // Create JWT token
    console.log('💯 Login API: Creating JWT token for user:', user.email);
    const token = createUserToken(user.id, user.email, user.role);
    console.log('✅ Login API: JWT token created successfully');

    // Create user profile (exclude password)
    const userProfile: UserProfile = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    const response: LoginResponse = {
      user: userProfile,
      token,
    };
    
    console.log('🚀 Login API: Login successful for user:', {
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName
    });

    // Create response with cookie
    const nextResponse = NextResponse.json(response);
    
    // Set HTTP-only session cookie (expires when browser closes)
    nextResponse.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      // Remove maxAge to make it a session cookie that expires when browser closes
      path: "/",
    });
    
    console.log('💪 Login API: Response sent with auth cookie set');
    return nextResponse;

  } catch (error) {
    console.error("Login error:", error);
    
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
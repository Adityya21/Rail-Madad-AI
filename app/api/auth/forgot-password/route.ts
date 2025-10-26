import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    // Validate email is provided
    if (!email) {
      return NextResponse.json(
        { error: "Email address is required", type: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address", type: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    // Normalize email (lowercase and trim)
    const normalizedEmail = email.toLowerCase().trim();

    // Check if user exists with the normalized email
    const user = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (user.length === 0) {
      // Show specific error message for unregistered emails as requested
      console.log(`Password reset attempt for unregistered email: ${normalizedEmail}`);
      return NextResponse.json({
        error: "This email is not registered. Please check the email address or register for a new account.",
        type: "EMAIL_NOT_REGISTERED",
        email: normalizedEmail
      }, { status: 404 });
    }

    // Check if user account is active
    if (!user[0].isActive) {
      console.log(`Password reset attempt for inactive account: ${normalizedEmail}`);
      return NextResponse.json({
        error: "This account is inactive. Please contact support for assistance.",
        type: "ACCOUNT_INACTIVE"
      }, { status: 403 });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date();
    resetTokenExpiry.setHours(resetTokenExpiry.getHours() + 1); // Token expires in 1 hour

    // In a real application, you would:
    // 1. Store the reset token in a passwordResets table
    // 2. Send an email with the reset link
    // For now, we'll just log the reset URL for development
    const resetUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}&email=${encodeURIComponent(normalizedEmail)}`;
    console.log('\n=== PASSWORD RESET (DEVELOPMENT) ===');
    console.log('User ID:', user[0].id);
    console.log('User Name:', `${user[0].firstName} ${user[0].lastName}`);
    console.log('Email:', normalizedEmail);
    console.log('Reset URL:', resetUrl);
    console.log('Token expires:', resetTokenExpiry.toISOString());
    console.log('==================================\n');
    
    // TODO: In production, implement:
    // 1. Password reset tokens table
    // 2. Email service integration
    // 3. Token validation and expiry

    return NextResponse.json({
      success: true,
      message: "Password reset instructions have been sent to your email address.",
      email: normalizedEmail,
      // In development only, include the reset URL
      ...(process.env.NODE_ENV === 'development' && { resetUrl })
    });

  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { withApiAuth } from '@/lib/api-auth';

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isActive: user.isActive,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        }
      });
    } catch (error) {
      console.error('Error in /api/auth/me:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  });
}

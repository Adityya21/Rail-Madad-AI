import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { withApiAuth } from '@/lib/api-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    // Allow both admin and staff to access user list
    if (user.role !== 'admin' && user.role !== 'staff') {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    try {
      // Get all users with their basic information
      const allUsers = await db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          phone: users.phone,
          role: users.role,
          isActive: users.isActive,
          emailVerified: users.emailVerified,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt));

      return NextResponse.json({
        success: true,
        users: allUsers,
        total: allUsers.length
      });

    } catch (error) {
      console.error('Error fetching users:', error);
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to fetch users',
          users: [],
          total: 0
        },
        { status: 500 }
      );
    }
  });
}
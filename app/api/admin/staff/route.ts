import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { inArray, eq, sql } from 'drizzle-orm';
import { withApiAuth } from '@/lib/api-auth';

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userRole = user.role;

      // Only admin can fetch staff list
      if (userRole !== 'admin') {
        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }

      // Fetch staff users with workload (assigned open complaints)
      const staffMembers = await db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
          assignedComplaints: sql<number>`(
            SELECT COUNT(*) FROM complaints c
            WHERE c.assigned_user_id = ${users.id}
              AND c.status IN ('new','assigned','in_progress')
          )`
        })
        .from(users)
        .where(
          eq(users.role, 'staff')
        )
        .orderBy(users.firstName, users.lastName);

      // Filter to only active staff members
      const activeStaff = staffMembers.filter(staff => staff.isActive);

      return NextResponse.json(activeStaff);
    } catch (error) {
      console.error('Error fetching staff members:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  });
}

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { complaints, users } from '@/db/schema';
import { eq, sql, and, or } from 'drizzle-orm';
import { withApiAuth } from '@/lib/api-auth';

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Get stats based on user role
      let statsQuery;
      
      if (user.role === 'admin' || user.role === 'staff') {
        // Admin and staff can see all complaints within their permissions
        if (user.role === 'admin') {
          // Admin can see all complaints
          statsQuery = db
            .select({
              status: complaints.status,
              count: sql<number>`cast(count(*) as int)`
            })
            .from(complaints)
            .groupBy(complaints.status);
        } else {
          // Staff can see assigned complaints and new complaints
          statsQuery = db
            .select({
              status: complaints.status,
              count: sql<number>`cast(count(*) as int)`
            })
            .from(complaints)
            .where(
              or(
                eq(complaints.assignedUserId, user.id),
                eq(complaints.status, "new")
              )
            )
            .groupBy(complaints.status);
        }
      } else {
        // Passengers can only see their own complaints
        statsQuery = db
          .select({
            status: complaints.status,
            count: sql<number>`cast(count(*) as int)`
          })
          .from(complaints)
          .where(eq(complaints.userId, user.id))
          .groupBy(complaints.status);
      }

      const statusCounts = await statsQuery;

      // Convert to object format expected by dashboard
      const stats = {
        total: 0,
        new: 0,
        assigned: 0,
        'in_progress': 0,
        resolved: 0,
        closed: 0,
        rejected: 0
      };

      statusCounts.forEach(({ status, count }) => {
        stats[status as keyof typeof stats] = count;
        stats.total += count;
      });

      return NextResponse.json(stats);
    } catch (error) {
      console.error('Error fetching complaint stats:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  });
}

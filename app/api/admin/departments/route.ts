import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { departments, departmentStaff, users, complaints } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      // Fetch departments
      const deptRows = await db
        .select({
          id: departments.id,
          name: departments.name,
          description: departments.description,
          isActive: departments.isActive,
          createdAt: departments.createdAt,
        })
        .from(departments);

      // For each department, fetch staff mappings
      const results = [] as any[];
      for (const dept of deptRows) {
        const staffRows = await db
          .select({
            userId: departmentStaff.userId,
            isActive: departmentStaff.isActive,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            assignedComplaints: sql<number>`(
              SELECT COUNT(*) FROM ${complaints} c
              WHERE c.assigned_user_id = ${users.id}
                AND c.status IN ('new','assigned','in_progress')
            )`
          })
          .from(departmentStaff)
          .leftJoin(users, eq(departmentStaff.userId, users.id))
          .where(eq(departmentStaff.departmentId, dept.id));

        results.push({
          id: dept.id,
          name: dept.name,
          description: dept.description,
          isActive: dept.isActive,
          staff: staffRows.map(s => ({
            id: s.userId,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            isActive: s.isActive,
            assignedComplaints: s.assignedComplaints,
          }))
        });
      }

      return NextResponse.json(results);
    } catch (error) {
      console.error('Error fetching departments:', error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  });
}

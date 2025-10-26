import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { departmentStaff } from "@/db/schema";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";
import { eq } from "drizzle-orm";

export const runtime = 'nodejs';

const schema = z.object({
  departmentId: z.string().min(1),
  userId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      const body = await authedRequest.json();
      const { departmentId, userId } = schema.parse(body);

      // Upsert-like behavior: ensure one mapping
      const existing = await db
        .select()
        .from(departmentStaff)
        .where(eq(departmentStaff.departmentId, departmentId))
        .then(rows => rows.filter(r => r.userId === userId));

      if (existing.length === 0) {
        await db.insert(departmentStaff).values({ departmentId, userId, isActive: true });
      } else {
        await db
          .update(departmentStaff)
          .set({ isActive: true, updatedAt: new Date().toISOString() })
          .where(eq(departmentStaff.departmentId, departmentId));
      }

      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Assign staff error:', error);
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: 'Invalid data', details: error.errors }, { status: 400 });
      }
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  });
}

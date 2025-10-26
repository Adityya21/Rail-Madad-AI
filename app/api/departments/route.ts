import { NextResponse } from "next/server";
import { db } from "@/db";
import { departments } from "@/db/schema";

export async function GET() {
  try {
    const result = await db
      .select({ id: departments.id, name: departments.name, description: departments.description })
      .from(departments);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Get departments error:', error);
    return NextResponse.json({ error: 'Failed to fetch departments' }, { status: 500 });
  }
}

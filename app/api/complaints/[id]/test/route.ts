import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, users } from "@/db/schema";
import { eq } from "drizzle-orm";

// Use Node.js runtime 
export const runtime = 'nodejs';

// Test endpoint without authentication to debug the issue
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('TEST ENDPOINT - Complaint ID received:', params.id);
    
    // Simple query without joins first to test basic functionality
    const complaint = await db
      .select()
      .from(complaints)
      .where(eq(complaints.id, params.id))
      .limit(1);

    console.log('TEST ENDPOINT - Database result:', complaint);
    
    if (complaint.length === 0) {
      return NextResponse.json({ 
        error: "Complaint not found",
        searchedId: params.id,
        timestamp: new Date().toISOString()
      }, { status: 404 });
    }

    return NextResponse.json({
      complaint: complaint[0],
      debug: {
        searchedId: params.id,
        found: true,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error("TEST ENDPOINT - Error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : 'Unknown error',
      searchedId: params.id
    }, { status: 500 });
  }
}
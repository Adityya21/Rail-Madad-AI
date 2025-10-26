import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { inspectionReports, inspectionChecklists, complaints, users, auditLogs, taskAssignments } from "@/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

const inspectionWorkflowSchema = z.object({
  complaintId: z.string().min(1, "Complaint ID is required"),
  inspectionResults: z.array(z.object({
    criterionId: z.string(),
    value: z.union([z.boolean(), z.number(), z.string()]),
    notes: z.string().optional(),
    solved: z.boolean(), // Whether this criterion is solved or not
  })).min(1, "At least one inspection result is required"),
  overallSolved: z.boolean(), // Whether the overall complaint is solved
  inspectorNotes: z.string().optional(),
});

// GET /api/inspection/workflow - Get complaints ready for inspection
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only inspector or admin can access this workflow
      if (user.role !== "admin" && user.email !== "inspector@railmadad.com") {
        return NextResponse.json(
          { error: "Only administrators or designated inspector can access inspection workflow" },
          { status: 403 }
        );
      }

      const searchParams = authedRequest.nextUrl.searchParams;
      const status = searchParams.get("status") || "in_progress"; // Default to complaints in progress

      // Get complaints that are ready for inspection (resolved by staff but not yet inspected)
      const complaintsForInspection = await db
        .select({
          id: complaints.id,
          title: complaints.title,
          description: complaints.description,
          category: complaints.category,
          priority: complaints.priority,
          status: complaints.status,
          departmentId: complaints.departmentId,
          assignedUserId: complaints.assignedUserId,
          trainNumber: complaints.trainNumber,
          location: complaints.location,
          createdAt: complaints.createdAt,
          resolvedAt: complaints.resolvedAt,
          // Staff member who resolved it
          staffFirstName: users.firstName,
          staffLastName: users.lastName,
          staffEmail: users.email,
        })
        .from(complaints)
        .leftJoin(users, eq(complaints.assignedUserId, users.id))
        .where(and(
          eq(complaints.status, status as any),
          sql`${complaints.id} NOT IN (SELECT complaint_id FROM inspection_reports WHERE status = 'approved')`
        ))
        .orderBy(desc(complaints.resolvedAt));

      // Get available checklists for each complaint
      const complaintsWithChecklists = await Promise.all(
        complaintsForInspection.map(async (complaint) => {
          let applicableChecklist = null;
          
          if (complaint.departmentId) {
            const checklists = await db
              .select()
              .from(inspectionChecklists)
              .where(and(
                eq(inspectionChecklists.departmentId, complaint.departmentId),
                eq(inspectionChecklists.category, complaint.category as any),
                eq(inspectionChecklists.isActive, true)
              ))
              .limit(1);
              
            if (checklists.length > 0) {
              applicableChecklist = {
                ...checklists[0],
                checklistItems: JSON.parse(checklists[0].checklistItems as string),
              };
            }
          }

          // Check if already inspected
          const existingInspection = await db
            .select()
            .from(inspectionReports)
            .where(eq(inspectionReports.complaintId, complaint.id))
            .limit(1);

          return {
            ...complaint,
            applicableChecklist,
            hasExistingInspection: existingInspection.length > 0,
            inspectionStatus: existingInspection[0]?.status || null,
            staff: {
              firstName: complaint.staffFirstName,
              lastName: complaint.staffLastName,
              email: complaint.staffEmail,
            },
          };
        })
      );

      return NextResponse.json({
        complaints: complaintsWithChecklists,
        totalCount: complaintsWithChecklists.length,
      });

    } catch (error) {
      console.error("Get inspection workflow error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// POST /api/inspection/workflow - Submit inspection report for complaint
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only designated inspector can submit inspections
      if (user.email !== "inspector@railmadad.com") {
        return NextResponse.json(
          { error: "Only designated inspector can submit inspection reports" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = inspectionWorkflowSchema.parse(body);

      // Verify complaint exists and is resolved
      const complaint = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, validatedData.complaintId))
        .limit(1);

      if (complaint.length === 0) {
        return NextResponse.json(
          { error: "Complaint not found" },
          { status: 404 }
        );
      }

      const currentComplaint = complaint[0];

      if (currentComplaint.status !== "resolved") {
        return NextResponse.json(
          { error: "Only resolved complaints can be inspected" },
          { status: 400 }
        );
      }

      // Find appropriate checklist
      let checklist = null;
      if (currentComplaint.departmentId) {
        const checklists = await db
          .select()
          .from(inspectionChecklists)
          .where(and(
            eq(inspectionChecklists.departmentId, currentComplaint.departmentId),
            eq(inspectionChecklists.category, currentComplaint.category as any),
            eq(inspectionChecklists.isActive, true)
          ))
          .limit(1);
          
        if (checklists.length > 0) {
          checklist = checklists[0];
        }
      }

      if (!checklist) {
        return NextResponse.json(
          { error: "No applicable inspection checklist found for this complaint" },
          { status: 400 }
        );
      }

      // Calculate overall score based on solved criteria
      const checklistItems = JSON.parse(checklist.checklistItems as string);
      let totalWeight = 0;
      let solvedWeight = 0;

      for (const item of checklistItems) {
        const result = validatedData.inspectionResults.find(r => r.criterionId === item.id);
        if (result) {
          totalWeight += item.weight;
          if (result.solved) {
            solvedWeight += item.weight;
          }
        }
      }

      const overallScore = totalWeight > 0 ? Math.round((solvedWeight / totalWeight) * 100) : 0;

      // Create inspection report
      const [newReport] = await db
        .insert(inspectionReports)
        .values({
          complaintId: validatedData.complaintId,
          checklistId: checklist.id,
          inspectorUserId: user.id,
          inspectionResults: JSON.stringify(validatedData.inspectionResults),
          overallScore,
          inspectorNotes: validatedData.inspectorNotes,
          isComplaintResolved: validatedData.overallSolved && overallScore >= 80, // Auto-resolve if 80%+ and marked as solved
        })
        .returning();

      // If complaint is deemed fully resolved by inspector, update complaint status
      if (validatedData.overallSolved && overallScore >= 80) {
        // Keep complaint as resolved but mark it as inspection-approved
        const existingMetadata = currentComplaint.metadata 
          ? (typeof currentComplaint.metadata === 'string' 
              ? JSON.parse(currentComplaint.metadata) 
              : currentComplaint.metadata)
          : {};
        
        await db
          .update(complaints)
          .set({
            status: "resolved",
            updatedAt: new Date().toISOString(),
            metadata: JSON.stringify({
              ...existingMetadata,
              inspectionApproved: true,
              inspectionScore: overallScore,
              inspectionDate: new Date().toISOString(),
            }),
          })
          .where(eq(complaints.id, validatedData.complaintId));
      }

      // Create audit log
      await db.insert(auditLogs).values({
        action: "inspection_completed",
        actorId: user.id,
        targetType: "complaint",
        targetId: validatedData.complaintId,
        data: {
          reportId: newReport.id,
          overallScore,
          overallSolved: validatedData.overallSolved,
          checklistId: checklist.id,
        },
      });

      return NextResponse.json({
        message: "Inspection report submitted successfully",
        report: {
          ...newReport,
          inspectionResults: JSON.parse(newReport.inspectionResults as string),
        },
        complaintStatus: validatedData.overallSolved && overallScore >= 80 ? "fully_resolved" : "pending_reinspection",
      }, { status: 201 });

    } catch (error) {
      console.error("Submit inspection workflow error:", error);

      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: "Invalid input data", details: error.errors },
          { status: 400 }
        );
      }

      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}
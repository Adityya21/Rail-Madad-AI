import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { inspectionReports, inspectionChecklists, complaints, users, auditLogs } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

const createReportSchema = z.object({
  complaintId: z.string().min(1, "Complaint ID is required"),
  checklistId: z.string().min(1, "Checklist ID is required"),
  inspectionResults: z.array(z.object({
    criterionId: z.string(),
    value: z.union([z.boolean(), z.number(), z.string()]),
    notes: z.string().optional(),
  })).min(1, "At least one inspection result is required"),
  inspectorNotes: z.string().optional(),
});

const reviewReportSchema = z.object({
  reportId: z.string().min(1, "Report ID is required"),
  status: z.enum(["approved", "rejected", "requires_reinspection"]),
  adminNotes: z.string().optional(),
  isComplaintResolved: z.boolean().default(false),
});

// GET /api/inspection/reports - Get inspection reports
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const searchParams = authedRequest.nextUrl.searchParams;
      const complaintId = searchParams.get("complaintId");
      const status = searchParams.get("status");
      const pendingReview = searchParams.get("pendingReview") === "true";

      let query = db.select({
        id: inspectionReports.id,
        complaintId: inspectionReports.complaintId,
        checklistId: inspectionReports.checklistId,
        inspectorUserId: inspectionReports.inspectorUserId,
        inspectionResults: inspectionReports.inspectionResults,
        overallScore: inspectionReports.overallScore,
        status: inspectionReports.status,
        inspectorNotes: inspectionReports.inspectorNotes,
        adminNotes: inspectionReports.adminNotes,
        adminUserId: inspectionReports.adminUserId,
        isComplaintResolved: inspectionReports.isComplaintResolved,
        createdAt: inspectionReports.createdAt,
        reviewedAt: inspectionReports.reviewedAt,
        // Inspector details
        inspectorFirstName: users.firstName,
        inspectorLastName: users.lastName,
        inspectorEmail: users.email,
        // Checklist details
        checklistName: inspectionChecklists.name,
        checklistCategory: inspectionChecklists.category,
        // Complaint details
        complaintTitle: complaints.title,
        complaintStatus: complaints.status,
      })
      .from(inspectionReports)
      .leftJoin(users, eq(inspectionReports.inspectorUserId, users.id))
      .leftJoin(inspectionChecklists, eq(inspectionReports.checklistId, inspectionChecklists.id))
      .leftJoin(complaints, eq(inspectionReports.complaintId, complaints.id));

      // Apply filters
      const filters = [];
      
      // Role-based filtering
      if (user.role === "staff") {
        // Staff can only see their own inspection reports
        filters.push(eq(inspectionReports.inspectorUserId, user.id));
      }
      // Admin can see all reports (no filter)
      
      if (complaintId) {
        filters.push(eq(inspectionReports.complaintId, complaintId));
      }
      
      if (status) {
        filters.push(eq(inspectionReports.status, status as any));
      }
      
      if (pendingReview) {
        filters.push(eq(inspectionReports.status, "pending_admin_review"));
      }

      const finalQuery = filters.length > 0 
        ? query.where(and(...filters))
        : query;

      const reports = await finalQuery.orderBy(desc(inspectionReports.createdAt));

      return NextResponse.json({
        reports: reports.map(report => ({
          ...report,
          inspectionResults: JSON.parse(report.inspectionResults as string),
          inspector: {
            firstName: report.inspectorFirstName,
            lastName: report.inspectorLastName,
            email: report.inspectorEmail,
          },
        })),
      });

    } catch (error) {
      console.error("Get inspection reports error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// POST /api/inspection/reports - Create inspection report (Staff and Inspector only)
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only staff or designated inspector can create inspection reports
      if (user.role !== "staff" && user.email !== "inspector@railmadad.com") {
        return NextResponse.json(
          { error: "Only staff members or designated inspector can create inspection reports" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = createReportSchema.parse(body);

      // Verify complaint exists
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

      // Verify checklist exists
      const checklist = await db
        .select()
        .from(inspectionChecklists)
        .where(eq(inspectionChecklists.id, validatedData.checklistId))
        .limit(1);

      if (checklist.length === 0) {
        return NextResponse.json(
          { error: "Inspection checklist not found" },
          { status: 404 }
        );
      }

      // Calculate overall score based on inspection results
      const checklistItems = JSON.parse(checklist[0].checklistItems as string);
      let totalWeight = 0;
      let achievedScore = 0;

      for (const item of checklistItems) {
        const result = validatedData.inspectionResults.find(r => r.criterionId === item.id);
        if (result) {
          totalWeight += item.weight;
          
          if (item.evaluationType === "boolean") {
            achievedScore += result.value === true ? item.weight : 0;
          } else if (item.evaluationType === "scale") {
            const percentage = ((result.value as number) - item.scaleMin) / (item.scaleMax - item.scaleMin);
            achievedScore += percentage * item.weight;
          }
          // For text evaluations, we don't include in scoring
        }
      }

      const overallScore = totalWeight > 0 ? Math.round((achievedScore / totalWeight) * 100) : 0;

      // Create inspection report
      const [newReport] = await db
        .insert(inspectionReports)
        .values({
          complaintId: validatedData.complaintId,
          checklistId: validatedData.checklistId,
          inspectorUserId: user.id,
          inspectionResults: JSON.stringify(validatedData.inspectionResults),
          overallScore,
          inspectorNotes: validatedData.inspectorNotes,
        })
        .returning();

      // Create audit log
      await db.insert(auditLogs).values({
        action: "inspection_report_created",
        actorId: user.id,
        targetType: "complaint",
        targetId: validatedData.complaintId,
        data: {
          reportId: newReport.id,
          overallScore,
          checklistId: validatedData.checklistId,
        },
      });

      return NextResponse.json({
        message: "Inspection report created successfully",
        report: {
          ...newReport,
          inspectionResults: JSON.parse(newReport.inspectionResults as string),
        },
      }, { status: 201 });

    } catch (error) {
      console.error("Create inspection report error:", error);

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

// PUT /api/inspection/reports - Admin reviews and approves/rejects inspection report
export async function PUT(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can review inspection reports
      if (user.role !== "admin") {
        return NextResponse.json(
          { error: "Only administrators can review inspection reports" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = reviewReportSchema.parse(body);

      // Verify report exists and is pending review
      const report = await db
        .select()
        .from(inspectionReports)
        .where(eq(inspectionReports.id, validatedData.reportId))
        .limit(1);

      if (report.length === 0) {
        return NextResponse.json(
          { error: "Inspection report not found" },
          { status: 404 }
        );
      }

      const currentReport = report[0];

      if (currentReport.status !== "pending_admin_review") {
        return NextResponse.json(
          { error: "Report has already been reviewed" },
          { status: 400 }
        );
      }

      // Update inspection report
      await db
        .update(inspectionReports)
        .set({
          status: validatedData.status,
          adminNotes: validatedData.adminNotes,
          adminUserId: user.id,
          isComplaintResolved: validatedData.isComplaintResolved,
          reviewedAt: new Date().toISOString(),
        })
        .where(eq(inspectionReports.id, validatedData.reportId));

      // If complaint is resolved, update complaint status
      if (validatedData.isComplaintResolved && validatedData.status === "approved") {
        await db
          .update(complaints)
          .set({
            status: "resolved",
            resolvedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(complaints.id, currentReport.complaintId));
      }

      // Create audit log
      await db.insert(auditLogs).values({
        action: "inspection_report_reviewed",
        actorId: user.id,
        targetType: "inspection_report",
        targetId: validatedData.reportId,
        data: {
          reviewStatus: validatedData.status,
          complaintId: currentReport.complaintId,
          isComplaintResolved: validatedData.isComplaintResolved,
          adminNotes: validatedData.adminNotes,
        },
      });

      return NextResponse.json({
        message: `Inspection report ${validatedData.status} successfully`,
        reportId: validatedData.reportId,
        complaintResolved: validatedData.isComplaintResolved,
      });

    } catch (error) {
      console.error("Review inspection report error:", error);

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
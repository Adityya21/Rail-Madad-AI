import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { inspectionChecklists, departments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { z } from "zod";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

const createChecklistSchema = z.object({
  departmentId: z.string().min(1, "Department ID is required"),
  name: z.string().min(1, "Checklist name is required"),
  description: z.string().optional(),
  category: z.enum(["cleanliness", "food_quality", "staff_behavior", "security", "facilities", "delay", "technical", "booking", "refund", "other"]),
  checklistItems: z.array(z.object({
    id: z.string(),
    criterion: z.string().min(1, "Criterion is required"),
    description: z.string().optional(),
    weight: z.number().min(1).max(10).default(1), // Importance weight (1-10)
    evaluationType: z.enum(["boolean", "scale", "text"]).default("boolean"),
    scaleMin: z.number().optional(),
    scaleMax: z.number().optional(),
    required: z.boolean().default(true),
  })).min(1, "At least one checklist item is required"),
});

// GET /api/inspection/checklists - Get checklists (filtered by department)
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const searchParams = authedRequest.nextUrl.searchParams;
      const departmentId = searchParams.get("departmentId");
      const category = searchParams.get("category");

      // Build filters
      const filters = [eq(inspectionChecklists.isActive, true)];
      
      if (departmentId) {
        filters.push(eq(inspectionChecklists.departmentId, departmentId));
      }
      
      if (category) {
        filters.push(eq(inspectionChecklists.category, category as any));
      }

      // Build query with filters
      const checklists = await db.select({
        id: inspectionChecklists.id,
        departmentId: inspectionChecklists.departmentId,
        name: inspectionChecklists.name,
        description: inspectionChecklists.description,
        category: inspectionChecklists.category,
        checklistItems: inspectionChecklists.checklistItems,
        isActive: inspectionChecklists.isActive,
        createdAt: inspectionChecklists.createdAt,
        updatedAt: inspectionChecklists.updatedAt,
        // Department details
        departmentName: departments.name,
      })
      .from(inspectionChecklists)
      .leftJoin(departments, eq(inspectionChecklists.departmentId, departments.id))
      .where(filters.length > 1 ? and(...filters) : filters[0]);

      return NextResponse.json({
        checklists: checklists.map(checklist => ({
          ...checklist,
          checklistItems: JSON.parse(checklist.checklistItems as string),
        })),
      });

    } catch (error) {
      console.error("Get checklists error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// POST /api/inspection/checklists - Create new checklist (Admin only)
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      // Only admins can create checklists
      if (user.role !== "admin") {
        return NextResponse.json(
          { error: "Only administrators can create inspection checklists" },
          { status: 403 }
        );
      }

      const body = await authedRequest.json();
      const validatedData = createChecklistSchema.parse(body);

      // Verify department exists
      const department = await db
        .select()
        .from(departments)
        .where(and(
          eq(departments.id, validatedData.departmentId),
          eq(departments.isActive, true)
        ))
        .limit(1);

      if (department.length === 0) {
        return NextResponse.json(
          { error: "Invalid department selected" },
          { status: 400 }
        );
      }

      // Create checklist
      const [newChecklist] = await db
        .insert(inspectionChecklists)
        .values({
          departmentId: validatedData.departmentId,
          name: validatedData.name,
          description: validatedData.description,
          category: validatedData.category,
          checklistItems: JSON.stringify(validatedData.checklistItems),
        })
        .returning();

      return NextResponse.json({
        message: "Inspection checklist created successfully",
        checklist: {
          ...newChecklist,
          checklistItems: JSON.parse(newChecklist.checklistItems as string),
          departmentName: department[0].name,
        },
      }, { status: 201 });

    } catch (error) {
      console.error("Create checklist error:", error);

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

// Default predefined checklists for different departments (not exported to avoid Next.js API route conflict)
const defaultChecklists = {
  cleanliness: [
    {
      id: "clean_1",
      criterion: "Overall cleanliness of the area",
      description: "Check if the area is properly cleaned and maintained",
      weight: 8,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "clean_2", 
      criterion: "Restroom cleanliness and supplies",
      description: "Check restroom cleanliness and availability of supplies",
      weight: 9,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "clean_3",
      criterion: "Garbage disposal and waste management",
      description: "Proper waste disposal and cleanliness of garbage areas",
      weight: 7,
      evaluationType: "boolean" as const,
      required: true,
    },
  ],
  food_quality: [
    {
      id: "food_1",
      criterion: "Food hygiene and safety standards",
      description: "Check food preparation hygiene and safety protocols",
      weight: 10,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "food_2",
      criterion: "Food temperature and freshness",
      description: "Verify proper food storage temperature and freshness",
      weight: 9,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "food_3",
      criterion: "Staff food handling practices",
      description: "Check if staff follow proper food handling procedures",
      weight: 8,
      evaluationType: "boolean" as const,
      required: true,
    },
  ],
  staff_behavior: [
    {
      id: "staff_1",
      criterion: "Staff professionalism and courtesy",
      description: "Evaluate staff behavior and customer service quality",
      weight: 9,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "staff_2",
      criterion: "Response time to passenger queries",
      description: "Check how quickly staff respond to passenger needs",
      weight: 7,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "staff_3",
      criterion: "Uniform and appearance standards",
      description: "Verify staff uniform compliance and professional appearance",
      weight: 5,
      evaluationType: "boolean" as const,
      required: true,
    },
  ],
  security: [
    {
      id: "sec_1",
      criterion: "Security personnel presence",
      description: "Check adequate security personnel deployment",
      weight: 10,
      evaluationType: "boolean" as const,
      required: true,
    },
    {
      id: "sec_2",
      criterion: "Security equipment functionality",
      description: "Verify CCTV, alarms, and other security systems are working",
      weight: 8,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "sec_3",
      criterion: "Emergency response readiness",
      description: "Check emergency procedures and response capability",
      weight: 9,
      evaluationType: "boolean" as const,
      required: true,
    },
  ],
  facilities: [
    {
      id: "fac_1",
      criterion: "Infrastructure condition and maintenance",
      description: "Check condition of platforms, seating, and infrastructure",
      weight: 8,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "fac_2",
      criterion: "Accessibility features",
      description: "Verify accessibility for disabled passengers",
      weight: 7,
      evaluationType: "boolean" as const,
      required: true,
    },
    {
      id: "fac_3",
      criterion: "Information display systems",
      description: "Check functionality of announcement systems and displays",
      weight: 6,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
  ],
  technical: [
    {
      id: "tech_1",
      criterion: "Equipment functionality",
      description: "Check all technical equipment is working properly",
      weight: 10,
      evaluationType: "scale" as const,
      scaleMin: 1,
      scaleMax: 5,
      required: true,
    },
    {
      id: "tech_2",
      criterion: "Safety systems operational",
      description: "Verify all safety systems are operational",
      weight: 10,
      evaluationType: "boolean" as const,
      required: true,
    },
    {
      id: "tech_3",
      criterion: "Maintenance schedules compliance",
      description: "Check if maintenance schedules are being followed",
      weight: 8,
      evaluationType: "boolean" as const,
      required: true,
    },
  ],
};
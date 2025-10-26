import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, complaintAttachments, departments, categories, auditLogs, aiLogs, users, departmentStaff } from "@/db/schema";
import { eq, desc, and, or, like, inArray, sql } from "drizzle-orm";
import { AIService } from "@/lib/ai";
import { z } from "zod";
import { ComplaintFilters } from "@/types";
import { withApiAuth } from "@/lib/api-auth";
import { generateComplaintId } from "@/lib/complaint-id-generator";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

const createComplaintSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  categoryId: z.number().int().positive("Category is required"),
  trainNumber: z.string().optional(),
  pnr: z.string().optional(),
  journeyDate: z.string().optional(),
  location: z.string().optional(),
  coachNumber: z.string().optional(),
  berthNumber: z.string().optional(),
  passengerPhone: z.string().optional(),
});

// GET /api/complaints - List complaints with filtering
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userId = user.id;
      const userRole = user.role;

      const searchParams = authedRequest.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "10");
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const priority = searchParams.get("priority");
    const search = searchParams.get("search");

    // Build query with proper typing
    const baseQuery = db.select({
      id: complaints.id,
      title: complaints.title,
      description: complaints.description,
      category: complaints.category,
      priority: complaints.priority,
      status: complaints.status,
      userId: complaints.userId,
      assignedUserId: complaints.assignedUserId,
      departmentId: complaints.departmentId,
      trainNumber: complaints.trainNumber,
      pnr: complaints.pnr,
      journeyDate: complaints.journeyDate,
      location: complaints.location,
      sentiment: complaints.sentiment,
      aiClassification: complaints.aiClassification,
      aiConfidence: complaints.aiConfidence,
      isAiClassified: complaints.isAiClassified,
      createdAt: complaints.createdAt,
      updatedAt: complaints.updatedAt,
      resolvedAt: complaints.resolvedAt,
      // User information
      userFirstName: users.firstName,
      userLastName: users.lastName,
      userEmail: users.email,
    }).from(complaints).leftJoin(users, eq(complaints.userId, users.id));

    // Apply all filters including role-based filtering
    const allFilters = [];
    
    // Role-based filtering
    if (userRole === "passenger") {
      allFilters.push(eq(complaints.userId, userId));
    } else if (userRole === "staff") {
      // Staff can only see complaints assigned to them
      allFilters.push(eq(complaints.assignedUserId, userId));
    }
    // Admin can see all complaints (no role filter)

    // Apply other filters
    if (status) allFilters.push(eq(complaints.status, status as any));
    if (category) allFilters.push(eq(complaints.category, category as any));
    if (priority) allFilters.push(eq(complaints.priority, priority as any));
    if (search) {
      allFilters.push(
        or(
          like(complaints.title, `%${search}%`),
          like(complaints.description, `%${search}%`),
          like(complaints.trainNumber, `%${search}%`),
          like(complaints.pnr, `%${search}%`)
        )
      );
    }

    // Apply where clause conditionally without reassigning the query variable
    const query = allFilters.length > 0 
      ? baseQuery.where(and(...allFilters))
      : baseQuery;

    // Get total count for pagination
    // Build count query with proper typing
    const baseCountQuery = db.select({ count: sql<number>`cast(count(*) as int)` })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id));

    // Apply same filters to count query
    const countFilters = [];
    
    // Role-based filtering
    if (userRole === "passenger") {
      countFilters.push(eq(complaints.userId, userId));
    } else if (userRole === "staff") {
      // Staff can only see complaints assigned to them
      countFilters.push(eq(complaints.assignedUserId, userId));
    }
    // Admin can see all complaints (no role filter)
    
    // Apply other filters
    if (status) countFilters.push(eq(complaints.status, status as any));
    if (category) countFilters.push(eq(complaints.category, category as any));
    if (priority) countFilters.push(eq(complaints.priority, priority as any));
    if (search) {
      countFilters.push(
        or(
          like(complaints.title, `%${search}%`),
          like(complaints.description, `%${search}%`),
          like(complaints.trainNumber, `%${search}%`),
          like(complaints.pnr, `%${search}%`)
        )
      );
    }

    // Apply where clause conditionally without reassigning the query variable
    const countQuery = countFilters.length > 0 
      ? baseCountQuery.where(and(...countFilters))
      : baseCountQuery;

    const [{ count: totalItems }] = await countQuery;

    const result = await query
      .orderBy(desc(complaints.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    // Get attachments for all complaints in batch
    const complaintIds = result.map(c => c.id);
    let attachmentsMap: Record<string, any[]> = {};
    
    if (complaintIds.length > 0) {
      try {
        const attachments = await db
          .select({
            id: complaintAttachments.id,
            complaintId: complaintAttachments.complaintId,
            fileName: complaintAttachments.fileName,
            originalName: complaintAttachments.originalName,
            mimeType: complaintAttachments.mimeType,
            fileSize: complaintAttachments.fileSize,
            createdAt: complaintAttachments.createdAt,
          })
          .from(complaintAttachments)
          .where(inArray(complaintAttachments.complaintId, complaintIds))
          .catch(() => []);
          
        // Group attachments by complaint ID
        attachments.forEach(att => {
          if (!attachmentsMap[att.complaintId]) {
            attachmentsMap[att.complaintId] = [];
          }
          attachmentsMap[att.complaintId].push({
            ...att,
            url: `/uploads/complaints/${att.complaintId}/${att.fileName}`,
          });
        });
      } catch (error) {
        console.warn('Failed to fetch attachments:', error);
      }
    }

    // Format data to match dashboard expectations
    const formattedComplaints = result.map(complaint => ({
      id: complaint.id,
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      priority: complaint.priority,
      status: complaint.status,
      userId: complaint.userId,
      assignedUserId: complaint.assignedUserId,
      departmentId: complaint.departmentId,
      trainNumber: complaint.trainNumber,
      pnr: complaint.pnr,
      journeyDate: complaint.journeyDate,
      location: complaint.location,
      sentiment: complaint.sentiment,
      aiClassification: complaint.aiClassification,
      aiConfidence: complaint.aiConfidence,
      isAiClassified: complaint.isAiClassified,
      createdAt: complaint.createdAt,
      updatedAt: complaint.updatedAt,
      resolvedAt: complaint.resolvedAt,
      attachments: attachmentsMap[complaint.id] || [],
      user: {
        id: complaint.userId,
        firstName: complaint.userFirstName || 'Unknown',
        lastName: complaint.userLastName || 'User',
        email: complaint.userEmail || 'unknown@example.com',
      },
    }));

    const totalPages = Math.ceil(totalItems / pageSize);

    return NextResponse.json({
      complaints: formattedComplaints,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });

    } catch (error) {
      console.error("Get complaints error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

// POST /api/complaints - Create new complaint
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const userId = user.id;
      const userRole = user.role;
      console.log(`Complaint submission started for user: ${userId}, role: ${userRole}`);

      // ✅ BLOCK STAFF AND ADMIN FROM SUBMITTING COMPLAINTS
      if (userRole === 'staff' || userRole === 'admin') {
        console.log(`Complaint submission blocked for ${userRole}: ${userId}`);
        return NextResponse.json(
          { 
            error: `${userRole === 'staff' ? 'Staff members' : 'Administrators'} cannot submit complaints. Only passengers can submit complaints.`,
            code: 'FORBIDDEN_ROLE'
          },
          { status: 403 }
        );
      }

      // Parse and validate JSON body
      let body;
      try {
        body = await authedRequest.json();
      } catch (parseError) {
        console.error('Failed to parse request body:', parseError);
        return NextResponse.json(
          { error: "Invalid JSON in request body" },
          { status: 400 }
        );
      }
      
      const validatedData = createComplaintSchema.parse(body);
      console.log(`Validated complaint data:`, { title: validatedData.title, category: validatedData.categoryId });

      // Verify category exists
      const categoryExists = await db
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(eq(categories.id, validatedData.categoryId))
        .limit(1);

      if (categoryExists.length === 0) {
        return NextResponse.json(
          { error: "Invalid category selected" },
          { status: 400 }
        );
      }

      const selectedCategory = categoryExists[0];
      const startTime = Date.now();

      // Get AI classification
      let aiClassification;
      try {
        aiClassification = await AIService.classifyComplaint({
          text: `${validatedData.title} ${validatedData.description}`,
        });
        
        // Log AI request/response
        await db.insert(aiLogs).values({
          requestType: 'classification',
          requestPayload: {
            text: `${validatedData.title} ${validatedData.description}`,
            categoryId: validatedData.categoryId,
          },
          responsePayload: aiClassification,
          status: 'success',
          processingTimeMs: Date.now() - startTime,
        });
      } catch (error) {
        console.error('AI classification failed:', error);
        
        // Log AI error
        await db.insert(aiLogs).values({
          requestType: 'classification',
          requestPayload: {
            text: `${validatedData.title} ${validatedData.description}`,
            categoryId: validatedData.categoryId,
          },
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          processingTimeMs: Date.now() - startTime,
        });
        
        // Use fallback classification
        aiClassification = {
          category: selectedCategory.name.toLowerCase().replace(' ', '_'),
          priority: 'medium' as const,
          sentiment: 'neutral' as const,
          confidence: 50,
          reasoning: 'Fallback classification due to AI service failure',
          suggestedDepartment: 'Customer Service'
        };
      }

    // Find appropriate department based on AI suggestion with improved routing logic
    let suggestedDepartment = null;
    try {
      // First try exact department name match
      let departments_result = await db
        .select()
        .from(departments)
        .where(eq(departments.isActive, true));
      
      // Find best matching department based on AI suggestion and complaint category
      const departmentMapping: Record<string, string[]> = {
        'cleanliness': ['Cleanliness', 'Customer Service'],
        'food_quality': ['Food & Catering', 'Customer Service'],
        'staff_behavior': ['Customer Service'],
        'security': ['Security', 'Customer Service'],
        'facilities': ['Technical', 'Customer Service'],
        'delay': ['Operations', 'Customer Service'],
        'technical': ['Technical', 'Customer Service'],
        'booking': ['Customer Service'],
        'refund': ['Customer Service'],
        'other': ['Customer Service']
      };
      
      const possibleDepartments = departmentMapping[aiClassification.category] || ['Customer Service'];
      
      // Find the first available department from the mapping (prioritizing specific departments)
      for (const deptName of possibleDepartments) {
        const dept = departments_result.find(d => d.name === deptName);
        if (dept) {
          suggestedDepartment = dept;
          break;
        }
      }
      
      // If no specific department found, default to Customer Service as absolute fallback
      if (!suggestedDepartment) {
        suggestedDepartment = departments_result.find(dept => dept.name === 'Customer Service') || departments_result[0];
      }
      
      console.log(`Department routing: ${aiClassification.category} -> ${suggestedDepartment?.name || 'None found'}`);
    } catch (error) {
      console.warn("Department lookup failed:", error);
    }

      // Generate unique complaint ID
      const complaintId = await generateComplaintId();

      // Determine auto-assignment to staff within suggested department
      let assignedUserId: string | null = null;
      if (suggestedDepartment) {
        try {
          // Get active staff in the department
          const deptStaff = await db
            .select({ userId: departmentStaff.userId })
            .from(departmentStaff)
            .where(and(eq(departmentStaff.departmentId, suggestedDepartment.id), eq(departmentStaff.isActive, true)));

          if (deptStaff.length > 0) {
            // Compute workload for each staff (open complaints)
            const workloads: { userId: string; count: number }[] = [];
            for (const s of deptStaff) {
              const [{ count }] = await db
                .select({ count: sql<number>`cast(count(*) as int)` })
                .from(complaints)
                .where(and(eq(complaints.assignedUserId, s.userId), sql`status IN ('new','assigned','in_progress')`));
              workloads.push({ userId: s.userId, count: count || 0 });
            }
            // Pick least busy staff (tie-breaker by userId lexicographically)
            workloads.sort((a, b) => a.count - b.count || a.userId.localeCompare(b.userId));
            assignedUserId = workloads[0].userId;
          }
        } catch (e) {
          console.warn('Auto-assignment failed, proceeding without assignment:', e);
        }
      }

      // Create complaint
      const [newComplaint] = await db
        .insert(complaints)
        .values({
          complaintId,
          title: validatedData.title,
          description: validatedData.description,
          category: selectedCategory.name.toLowerCase().replace(' ', '_') as any,
          categoryId: validatedData.categoryId,
          priority: aiClassification.priority,
          userId: userId,
          departmentId: suggestedDepartment?.id,
          assignedUserId: assignedUserId || null,
          status: assignedUserId ? 'assigned' : 'new',
          trainNumber: validatedData.trainNumber,
          pnr: validatedData.pnr,
          journeyDate: validatedData.journeyDate ? new Date(validatedData.journeyDate).toISOString() : null,
          location: validatedData.location,
          coachNumber: validatedData.coachNumber,
          berthNumber: validatedData.berthNumber,
          passengerPhone: validatedData.passengerPhone,
          sentiment: aiClassification.sentiment,
          aiClassification: aiClassification.category,
          aiConfidence: aiClassification.confidence,
          isAiClassified: true,
          metadata: {
            aiReasoning: aiClassification.reasoning,
            originalCategoryName: selectedCategory.name,
            classificationTimestamp: new Date().toISOString(),
            autoAssigned: !!assignedUserId,
          },
        })
        .returning();

      // Update AI log with complaint ID (only if AI logging was used)
      try {
        if (aiClassification.confidence > 60) { // Only update if AI was actually used
          await db.update(aiLogs)
            .set({ complaintId: newComplaint.id })
            .where(eq(aiLogs.requestType, 'classification'))
            .limit(1);
        }
      } catch (logError) {
        console.warn('Failed to update AI log:', logError);
        // Don't fail the complaint creation if logging fails
      }

      // Format response with department info
      const response = {
        id: newComplaint.id,
        title: newComplaint.title,
        description: newComplaint.description,
        category: newComplaint.category,
        categoryName: selectedCategory.name,
        priority: newComplaint.priority,
        status: newComplaint.status,
        userId: newComplaint.userId,
        departmentId: newComplaint.departmentId,
        departmentName: suggestedDepartment?.name || 'Customer Service',
        aiClassification: {
          category: aiClassification.category,
          priority: aiClassification.priority,
          sentiment: aiClassification.sentiment,
          confidence: aiClassification.confidence,
          reasoning: aiClassification.reasoning,
          suggestedDepartment: aiClassification.suggestedDepartment
        },
        createdAt: newComplaint.createdAt,
        updatedAt: newComplaint.updatedAt
      };

      console.log(`Complaint created successfully: ${newComplaint.id} -> ${suggestedDepartment?.name}`);
      return NextResponse.json(response, { status: 201 });


    } catch (error) {
      console.error("Create complaint error:", error);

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

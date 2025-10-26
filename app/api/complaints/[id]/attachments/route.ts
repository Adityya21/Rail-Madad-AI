import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, complaintAttachments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { FileUploadService } from "@/lib/upload";

// POST /api/complaints/[id]/attachments - Upload attachments to existing complaint
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = request.headers.get("X-User-Id");
    const userRole = request.headers.get("X-User-Role");

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if complaint exists and user has access
    const [complaint] = await db
      .select()
      .from(complaints)
      .where(eq(complaints.id, params.id))
      .limit(1);

    if (!complaint) {
      return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    }

    // Passengers can only upload to their own complaints
    if (userRole === "passenger" && complaint.userId !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Process form data
    const { files } = await FileUploadService.processFormData(request);

    if (!files.length) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    // Upload files
    const uploadResults = await FileUploadService.uploadFiles(files, `complaints/${params.id}`);

    // Save attachment records to database
    const attachmentRecords = uploadResults.map(result => ({
      complaintId: params.id,
      fileName: result.fileName,
      originalName: result.originalName,
      mimeType: result.mimeType,
      fileSize: result.fileSize,
      filePath: result.filePath,
    }));

    const savedAttachments = await db
      .insert(complaintAttachments)
      .values(attachmentRecords)
      .returning();

    return NextResponse.json({
      message: "Files uploaded successfully",
      attachments: savedAttachments,
    });

  } catch (error) {
    console.error("File upload error:", error);
    
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/complaints/[id]/attachments - Get complaint attachments
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = request.headers.get("X-User-Id");
    const userRole = request.headers.get("X-User-Role");

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if complaint exists and user has access
    const [complaint] = await db
      .select()
      .from(complaints)
      .where(eq(complaints.id, params.id))
      .limit(1);

    if (!complaint) {
      return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    }

    // Passengers can only view attachments of their own complaints
    if (userRole === "passenger" && complaint.userId !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const attachments = await db
      .select()
      .from(complaintAttachments)
      .where(eq(complaintAttachments.complaintId, params.id));

    return NextResponse.json(attachments);

  } catch (error) {
    console.error("Get attachments error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
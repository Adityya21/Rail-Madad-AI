import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaintAttachments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import crypto from "crypto";

// Use Node.js runtime for file operations
export const runtime = 'nodejs';
// Force dynamic rendering due to request body
export const dynamic = 'force-dynamic';

// Maximum file size (5MB)
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Allowed file types
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg', 
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

// POST /api/complaints/upload - Upload files for complaint
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const formData = await authedRequest.formData();
      const complaintId = formData.get('complaintId') as string;
      
      if (!complaintId) {
        return NextResponse.json(
          { error: "Complaint ID is required" },
          { status: 400 }
        );
      }

      // Get all uploaded files
      const files = formData.getAll('files') as File[];
      
      if (!files || files.length === 0) {
        return NextResponse.json(
          { error: "No files provided" },
          { status: 400 }
        );
      }

      const uploadedFiles = [];
      const uploadDir = join(process.cwd(), 'public', 'uploads', 'complaints', complaintId);

      // Create upload directory if it doesn't exist
      if (!existsSync(uploadDir)) {
        await mkdir(uploadDir, { recursive: true });
      }

      for (const file of files) {
        // Validate file type
        if (!ALLOWED_MIME_TYPES.includes(file.type)) {
          return NextResponse.json(
            { error: `File type ${file.type} is not allowed` },
            { status: 400 }
          );
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
          return NextResponse.json(
            { error: `File ${file.name} exceeds maximum size of 5MB` },
            { status: 400 }
          );
        }

        // Generate unique filename
        const fileExtension = file.name.split('.').pop() || 'bin';
        const uniqueFileName = `${crypto.randomUUID()}.${fileExtension}`;
        const filePath = join(uploadDir, uniqueFileName);

        // Convert file to buffer and save
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(filePath, buffer);

        // Save attachment record to database
        const [attachment] = await db
          .insert(complaintAttachments)
          .values({
            complaintId: complaintId,
            fileName: uniqueFileName,
            originalName: file.name,
            mimeType: file.type,
            fileSize: file.size,
            filePath: filePath,
          })
          .returning();

        uploadedFiles.push({
          id: attachment.id,
          fileName: uniqueFileName,
          originalName: file.name,
          mimeType: file.type,
          fileSize: file.size,
          url: `/uploads/complaints/${complaintId}/${uniqueFileName}`,
          createdAt: attachment.createdAt,
        });
      }

      return NextResponse.json({
        message: `${uploadedFiles.length} file(s) uploaded successfully`,
        files: uploadedFiles,
      });

    } catch (error) {
      console.error("File upload error:", error);
      return NextResponse.json(
        { error: "Failed to upload files" },
        { status: 500 }
      );
    }
  });
}

// GET /api/complaints/upload - Get uploaded files for a complaint
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const searchParams = authedRequest.nextUrl.searchParams;
      const complaintId = searchParams.get('complaintId');

      if (!complaintId) {
        return NextResponse.json(
          { error: "Complaint ID is required" },
          { status: 400 }
        );
      }

      // Get attachments from database
      const attachments = await db
        .select()
        .from(complaintAttachments)
        .where(eq(complaintAttachments.complaintId, complaintId));

      // Add public URLs to attachments
      const formattedAttachments = attachments.map(attachment => ({
        id: attachment.id,
        fileName: attachment.fileName,
        originalName: attachment.originalName,
        mimeType: attachment.mimeType,
        fileSize: attachment.fileSize,
        url: `/uploads/complaints/${complaintId}/${attachment.fileName}`,
        createdAt: attachment.createdAt,
      }));

      return NextResponse.json({
        files: formattedAttachments,
        totalCount: formattedAttachments.length,
      });

    } catch (error) {
      console.error("Get attachments error:", error);
      return NextResponse.json(
        { error: "Failed to fetch attachments" },
        { status: 500 }
      );
    }
  });
}

// DELETE /api/complaints/upload - Delete an uploaded file
export async function DELETE(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const body = await authedRequest.json();
      const { attachmentId } = body;

      if (!attachmentId) {
        return NextResponse.json(
          { error: "Attachment ID is required" },
          { status: 400 }
        );
      }

      // Get attachment from database
      const attachment = await db
        .select()
        .from(complaintAttachments)
        .where(eq(complaintAttachments.id, attachmentId))
        .limit(1);

      if (attachment.length === 0) {
        return NextResponse.json(
          { error: "Attachment not found" },
          { status: 404 }
        );
      }

      // Delete file from filesystem
      try {
        const fs = await import('fs/promises');
        if (existsSync(attachment[0].filePath)) {
          await fs.unlink(attachment[0].filePath);
        }
      } catch (fileError) {
        console.warn("Failed to delete physical file:", fileError);
        // Continue with database deletion even if file deletion fails
      }

      // Delete attachment record from database
      await db
        .delete(complaintAttachments)
        .where(eq(complaintAttachments.id, attachmentId));

      return NextResponse.json({
        message: "File deleted successfully",
        deletedAttachmentId: attachmentId,
      });

    } catch (error) {
      console.error("Delete attachment error:", error);
      return NextResponse.json(
        { error: "Failed to delete attachment" },
        { status: 500 }
      );
    }
  });
}
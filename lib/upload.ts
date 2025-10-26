import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { NextRequest } from "next/server";

export interface UploadResult {
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  filePath: string;
  url: string;
}

export class FileUploadService {
  private static readonly UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
  private static readonly MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || "10485760"); // 10MB
  private static readonly ALLOWED_TYPES = [
    "image/jpeg",
    "image/png", 
    "image/webp",
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ];

  /**
   * Upload a single file
   */
  static async uploadFile(file: File, subfolder?: string): Promise<UploadResult> {
    // Validate file
    this.validateFile(file);

    // Create upload directory if it doesn't exist
    const uploadPath = subfolder 
      ? path.join(this.UPLOAD_DIR, subfolder)
      : this.UPLOAD_DIR;
      
    if (!existsSync(uploadPath)) {
      await mkdir(uploadPath, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const extension = path.extname(file.name);
    const fileName = `${timestamp}-${randomSuffix}${extension}`;
    const filePath = path.join(uploadPath, fileName);

    // Convert file to buffer and write
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    return {
      fileName,
      originalName: file.name,
      mimeType: file.type,
      fileSize: file.size,
      filePath: filePath,
      url: `/uploads/${subfolder ? subfolder + "/" : ""}${fileName}`,
    };
  }

  /**
   * Upload multiple files
   */
  static async uploadFiles(files: File[], subfolder?: string): Promise<UploadResult[]> {
    const results: UploadResult[] = [];
    
    for (const file of files) {
      const result = await this.uploadFile(file, subfolder);
      results.push(result);
    }
    
    return results;
  }

  /**
   * Process multipart form data from NextRequest
   */
  static async processFormData(request: NextRequest): Promise<{
    files: File[];
    fields: Record<string, string>;
  }> {
    const formData = await request.formData();
    const files: File[] = [];
    const fields: Record<string, string> = {};

    // Convert FormData entries to array for ES5 compatibility
    const entries = Array.from(formData.entries());
    
    for (const [key, value] of entries) {
      if (value instanceof File) {
        files.push(value);
      } else {
        fields[key] = value;
      }
    }

    return { files, fields };
  }

  /**
   * Validate file before upload
   */
  private static validateFile(file: File): void {
    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      throw new Error(`File size exceeds maximum allowed size of ${this.formatFileSize(this.MAX_FILE_SIZE)}`);
    }

    // Check file type
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      throw new Error(`File type ${file.type} is not allowed. Allowed types: ${this.ALLOWED_TYPES.join(", ")}`);
    }

    // Check filename
    if (!file.name || file.name.trim() === "") {
      throw new Error("File name is required");
    }

    // Check for potentially dangerous file extensions
    const dangerousExtensions = [".exe", ".bat", ".cmd", ".scr", ".vbs", ".js"];
    const fileExtension = path.extname(file.name).toLowerCase();
    if (dangerousExtensions.includes(fileExtension)) {
      throw new Error(`File extension ${fileExtension} is not allowed for security reasons`);
    }
  }

  /**
   * Format file size for human reading
   */
  private static formatFileSize(bytes: number): string {
    if (bytes === 0) return "0 Bytes";
    
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}

/**
 * Stub SMS service for notifications
 */
export class SMSService {
  private static readonly SMS_API_URL = process.env.SMS_API_URL;
  private static readonly SMS_API_KEY = process.env.SMS_API_KEY;

  /**
   * Send SMS notification (Stub Implementation)
   */
  static async sendSMS(phoneNumber: string, message: string): Promise<{ success: boolean; messageId?: string }> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    // In production, this would call actual SMS service
    console.log(`SMS Stub: Sending to ${phoneNumber}: ${message}`);

    // Simulate occasional failures for realism
    const success = Math.random() > 0.05; // 95% success rate

    if (success) {
      return {
        success: true,
        messageId: `sms_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      };
    } else {
      throw new Error("SMS delivery failed - please try again");
    }
  }

  /**
   * Send complaint notification SMS
   */
  static async sendComplaintNotification(
    phoneNumber: string,
    complaintId: string,
    status: string,
    title: string
  ): Promise<{ success: boolean; messageId?: string }> {
    const message = `Rail Madad: Your complaint "${title}" (ID: ${complaintId}) status updated to: ${status.toUpperCase()}. Check your dashboard for details.`;
    
    return this.sendSMS(phoneNumber, message);
  }

  /**
   * Send welcome SMS to new users
   */
  static async sendWelcomeSMS(phoneNumber: string, firstName: string): Promise<{ success: boolean; messageId?: string }> {
    const message = `Welcome to Rail Madad AI, ${firstName}! Your account has been created successfully. Submit complaints easily through our AI-powered system.`;
    
    return this.sendSMS(phoneNumber, message);
  }
}
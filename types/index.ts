import { 
  users, 
  complaints, 
  departments, 
  complaintAttachments,
  complaintUpdates,
  notifications,
  aiFeedback,
  analyticsEvents
} from "@/db/schema";
import type { InferSelectModel, InferInsertModel } from "drizzle-orm";

// Database model types
export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;

export type Complaint = InferSelectModel<typeof complaints>;
export type NewComplaint = InferInsertModel<typeof complaints>;

export type Department = InferSelectModel<typeof departments>;
export type NewDepartment = InferInsertModel<typeof departments>;

export type ComplaintAttachment = InferSelectModel<typeof complaintAttachments>;
export type NewComplaintAttachment = InferInsertModel<typeof complaintAttachments>;

export type ComplaintUpdate = InferSelectModel<typeof complaintUpdates>;
export type NewComplaintUpdate = InferInsertModel<typeof complaintUpdates>;

export type Notification = InferSelectModel<typeof notifications>;
export type NewNotification = InferInsertModel<typeof notifications>;

export type AiFeedback = InferSelectModel<typeof aiFeedback>;
export type NewAiFeedback = InferInsertModel<typeof aiFeedback>;

export type AnalyticsEvent = InferSelectModel<typeof analyticsEvents>;
export type NewAnalyticsEvent = InferInsertModel<typeof analyticsEvents>;

// Enum types
export type UserRole = "passenger" | "staff" | "admin";
export type ComplaintStatus = "new" | "assigned" | "in_progress" | "pending_admin_approval" | "resolved" | "closed" | "rejected";
export type ComplaintPriority = "low" | "medium" | "high" | "critical";
export type ComplaintCategory = 
  | "cleanliness" 
  | "food_quality" 
  | "staff_behavior"
  | "security" 
  | "facilities" 
  | "delay" 
  | "technical" 
  | "booking" 
  | "refund" 
  | "other";
export type NotificationType = "complaint_update" | "assignment" | "resolution" | "system";
export type Sentiment = "positive" | "neutral" | "negative" | "very_negative";

// Extended types with relationships
export interface ComplaintWithDetails extends Complaint {
  user: Pick<User, "id" | "firstName" | "lastName" | "email">;
  assignedUser?: Pick<User, "id" | "firstName" | "lastName" | "email">;
  department?: Pick<Department, "id" | "name">;
  attachments: ComplaintAttachment[];
  updates: (ComplaintUpdate & {
    user: Pick<User, "id" | "firstName" | "lastName">;
  })[];
}

export interface UserProfile extends Omit<User, "password"> {
  departmentNames?: string[];
}

// API request/response types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: UserProfile;
  token: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface ComplaintSubmissionRequest {
  title: string;
  description: string;
  category: ComplaintCategory;
  trainNumber?: string;
  pnr?: string;
  journeyDate?: string;
  location?: string;
  files?: File[];
}

export interface ComplaintUpdateRequest {
  message: string;
  isInternal?: boolean;
}

export interface AssignComplaintRequest {
  assignedUserId: string;
  departmentId: string;
}

export interface UpdateComplaintStatusRequest {
  status: ComplaintStatus;
  message?: string;
}

// AI integration types
export interface AIClassificationRequest {
  text: string;
  category?: string;
  metadata?: Record<string, any>;
}

export interface AIClassificationResponse {
  category: ComplaintCategory;
  priority: ComplaintPriority;
  sentiment: Sentiment;
  confidence: number;
  reasoning?: string;
  suggestedDepartment?: string;
}

export interface AISentimentAnalysisResponse {
  sentiment: Sentiment;
  confidence: number;
  keywords: string[];
  emotional_indicators: string[];
}

export interface AIFeedbackRequest {
  complaintId: string;
  originalPrediction: AIClassificationResponse;
  correctedPrediction: Partial<AIClassificationResponse>;
  feedbackType: "classification" | "sentiment" | "priority";
  notes?: string;
}

// Analytics types
export interface DashboardStats {
  totalComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
  averageResolutionTime: number;
  complaintsByCategory: Record<ComplaintCategory, number>;
  complaintsByPriority: Record<ComplaintPriority, number>;
  complaintsByStatus: Record<ComplaintStatus, number>;
  recentComplaints: ComplaintWithDetails[];
}

export interface AdminStats extends DashboardStats {
  totalUsers: number;
  activeStaff: number;
  departmentWorkload: Array<{
    departmentId: string;
    departmentName: string;
    pendingComplaints: number;
    totalComplaints: number;
  }>;
  aiAccuracy: {
    classification: number;
    sentiment: number;
    priority: number;
  };
}

export interface AnalyticsTimeRange {
  startDate: Date;
  endDate: Date;
}

export interface ComplaintTrend {
  date: string;
  count: number;
  resolved: number;
  category?: ComplaintCategory;
}

// Form types
export interface ComplaintFormData {
  title: string;
  description: string;
  category: ComplaintCategory;
  trainNumber?: string;
  pnr?: string;
  journeyDate?: Date;
  location?: string;
  attachments: File[];
}

export interface UserFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: UserRole;
  departmentIds?: string[];
}

// Filter and search types
export interface ComplaintFilters {
  status?: ComplaintStatus[];
  category?: ComplaintCategory[];
  priority?: ComplaintPriority[];
  dateRange?: {
    from: Date;
    to: Date;
  };
  assignedUserId?: string;
  departmentId?: string;
  search?: string;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

// Notification types
export interface NotificationData {
  complaintId?: string;
  complaintTitle?: string;
  actionUrl?: string;
  priority?: ComplaintPriority;
}

// File upload types
export interface FileUploadResponse {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  url: string;
}

// Error types
export interface APIError {
  message: string;
  code?: string;
  details?: Record<string, any>;
}

export interface ValidationError {
  field: string;
  message: string;
}

// JWT payload type
export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}
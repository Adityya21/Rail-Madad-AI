import { relations } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  blob,
  real
} from "drizzle-orm/sqlite-core";

// Users table
export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  role: text("role", { enum: ["passenger", "staff", "admin"] }).notNull().default("passenger"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Categories table
export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Departments table

export const departments = sqliteTable('departments', {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Department-Staff mapping table
export const departmentStaff = sqliteTable("department_staff", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  departmentId: text("department_id").notNull(),
  userId: text("user_id").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Complaints table
export const complaints = sqliteTable("complaints", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category", { enum: [
    "cleanliness", "food_quality", "staff_behavior", "security", 
    "facilities", "delay", "technical", "booking", "refund", "other"
  ] }).notNull(),
  categoryId: integer("category_id"),
  priority: text("priority", { enum: ["low", "medium", "high", "critical"] }).notNull().default("medium"),
  status: text("status", { enum: ["new", "assigned", "in_progress", "pending_admin_approval", "resolved", "closed", "rejected"] }).notNull().default("new"),
  userId: text("user_id").notNull(),
  assignedUserId: text("assigned_user_id"),
  departmentId: text("department_id"),
  trainNumber: text("train_number"),
  pnr: text("pnr"),
  journeyDate: text("journey_date"),
  location: text("location"),
  coachNumber: text("coach_number"),
  berthNumber: text("berth_number"),
  passengerPhone: text("passenger_phone"),
  sentiment: text("sentiment", { enum: ["positive", "neutral", "negative", "very_negative"] }),
  aiClassification: text("ai_classification"),
  aiConfidence: integer("ai_confidence"),
  isAiClassified: integer("is_ai_classified", { mode: "boolean" }).notNull().default(false),
  metadata: text("metadata", { mode: "json" }),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
  resolvedAt: text("resolved_at"),
});

// Audit logs table
export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  action: text("action").notNull(),
  actorId: text("actor_id").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  data: text("data", { mode: "json" }),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// AI logs table
export const aiLogs = sqliteTable("ai_logs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id"),
  requestType: text("request_type").notNull(),
  requestPayload: text("request_payload", { mode: "json" }).notNull(),
  responsePayload: text("response_payload", { mode: "json" }),
  status: text("status").notNull().default("success"),
  errorMessage: text("error_message"),
  processingTimeMs: integer("processing_time_ms"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Notifications table
export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull(),
  complaintId: text("complaint_id"),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  metadata: text("metadata", { mode: "json" }),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Complaint attachments table
export const complaintAttachments = sqliteTable("complaint_attachments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Complaint updates/comments table
export const complaintUpdates = sqliteTable("complaint_updates", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  userId: text("user_id").notNull(),
  message: text("message").notNull(),
  isInternal: integer("is_internal", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// AI feedback table
export const aiFeedback = sqliteTable("ai_feedback", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  userId: text("user_id").notNull(),
  originalPrediction: text("original_prediction", { mode: "json" }).notNull(),
  correctedPrediction: text("corrected_prediction", { mode: "json" }).notNull(),
  feedbackType: text("feedback_type").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Analytics events table
export const analyticsEvents = sqliteTable("analytics_events", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  eventType: text("event_type").notNull(),
  eventData: text("event_data", { mode: "json" }).notNull(),
  userId: text("user_id"),
  complaintId: text("complaint_id"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// User tracking table for /complaint/new route analytics
export const userTrackingEvents = sqliteTable("user_tracking_events", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  sessionId: text("session_id").notNull(),
  userId: text("user_id"),
  eventType: text("event_type", { 
    enum: ["page_visit", "complaint_start", "complaint_submit", "form_abandon", "field_focus", "field_blur"]
  }).notNull(),
  routePath: text("route_path").notNull(),
  userAgent: text("user_agent"),
  ipAddress: text("ip_address"),
  referrer: text("referrer"),
  metadata: text("metadata", { mode: "json" }),
  timestamp: text("timestamp").notNull().$defaultFn(() => new Date().toISOString()),
});

// Chat interactions table for Gemini chatbot
export const chatInteractions = sqliteTable("chat_interactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  sessionId: text("session_id").notNull(),
  userId: text("user_id"),
  complaintId: text("complaint_id"),
  messageType: text("message_type", { enum: ["user", "bot"] }).notNull(),
  message: text("message").notNull(),
  intent: text("intent"),
  confidence: real("confidence"),
  responseTime: integer("response_time_ms"),
  geminiTokensUsed: integer("gemini_tokens_used"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Performance metrics table
export const performanceMetrics = sqliteTable("performance_metrics", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  route: text("route").notNull(),
  method: text("method").notNull(),
  responseTime: integer("response_time_ms").notNull(),
  statusCode: integer("status_code").notNull(),
  userId: text("user_id"),
  timestamp: text("timestamp").notNull().$defaultFn(() => new Date().toISOString()),
});

// Inspection checklists table - predefined inspection criteria for departments
export const inspectionChecklists = sqliteTable("inspection_checklists", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  departmentId: text("department_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category", {
    enum: ["cleanliness", "food_quality", "staff_behavior", "security", "facilities", "delay", "technical", "booking", "refund", "other"]
  }).notNull(),
  checklistItems: text("checklist_items", { mode: "json" }).notNull(), // Array of inspection criteria
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Inspection reports table - generated when staff performs inspection
export const inspectionReports = sqliteTable("inspection_reports", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  checklistId: text("checklist_id").notNull(),
  inspectorUserId: text("inspector_user_id").notNull(), // Staff member who did the inspection
  inspectionResults: text("inspection_results", { mode: "json" }).notNull(), // Results for each checklist item
  overallScore: integer("overall_score").notNull(), // Percentage score (0-100)
  status: text("status", { enum: ["pending_admin_review", "approved", "rejected", "requires_reinspection"] }).notNull().default("pending_admin_review"),
  inspectorNotes: text("inspector_notes"),
  adminNotes: text("admin_notes"),
  adminUserId: text("admin_user_id"), // Admin who reviewed the report
  isComplaintResolved: integer("is_complaint_resolved", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  reviewedAt: text("reviewed_at"),
});

// Task assignments table - to track admin-only task assignments
export const taskAssignments = sqliteTable("task_assignments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  assignedByUserId: text("assigned_by_user_id").notNull(), // Admin who assigned the task
  assignedToUserId: text("assigned_to_user_id").notNull(), // Staff member assigned to the task
  previousAssignedUserId: text("previous_assigned_user_id"), // For tracking reassignments
  taskDescription: text("task_description"),
  priority: text("priority", { enum: ["low", "medium", "high", "critical"] }).notNull().default("medium"),
  dueDate: text("due_date"),
  status: text("status", { enum: ["assigned", "in_progress", "completed", "cancelled"] }).notNull().default("assigned"),
  assignmentNotes: text("assignment_notes"),
  completionNotes: text("completion_notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
  completedAt: text("completed_at"),
});

// User feedback table for complaint resolution feedback
export const userFeedback = sqliteTable("user_feedback", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull(),
  complaintId: text("complaint_id").notNull(),
  rating: integer("rating").notNull(), // 1-5 star rating
  comment: text("comment").notNull(),
  category: text("category", { 
    enum: ["resolution_quality", "response_time", "communication", "overall"] 
  }).notNull().default("overall"),
  metadata: text("metadata", { mode: "json" }),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Resolution checklists table for staff verification
export const resolutionChecklists = sqliteTable("resolutionChecklists", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  category: text("category", {
    enum: ["cleanliness", "food_quality", "staff_behavior", "security", "facilities", "delay", "technical", "booking", "refund", "other"]
  }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  items: text("items").notNull(), // JSON array of checklist items
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints, { relationName: 'UserComplaints' }),
  assignedComplaints: many(complaints, { relationName: 'AssignedComplaints' }),
  auditLogs: many(auditLogs),
  userFeedback: many(userFeedback),
}));

export const complaintsRelations = relations(complaints, ({ one, many }) => ({
  user: one(users, {
    fields: [complaints.userId],
    references: [users.id],
    relationName: 'UserComplaints',
  }),
  assignedUser: one(users, {
    fields: [complaints.assignedUserId],
    references: [users.id],
    relationName: 'AssignedComplaints',
  }),
  category: one(categories, {
    fields: [complaints.categoryId],
    references: [categories.id],
  }),
  department: one(departments, {
    fields: [complaints.departmentId],
    references: [departments.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  complaints: many(complaints),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, {
    fields: [auditLogs.actorId],
    references: [users.id],
  }),
}));

export const aiLogsRelations = relations(aiLogs, ({ one }) => ({
  complaint: one(complaints, {
    fields: [aiLogs.complaintId],
    references: [complaints.id],
  }),
}));

export const userFeedbackRelations = relations(userFeedback, ({ one }) => ({
  user: one(users, {
    fields: [userFeedback.userId],
    references: [users.id],
  }),
  complaint: one(complaints, {
    fields: [userFeedback.complaintId],
    references: [complaints.id],
  }),
}));

export const inspectionChecklistsRelations = relations(inspectionChecklists, ({ one, many }) => ({
  department: one(departments, {
    fields: [inspectionChecklists.departmentId],
    references: [departments.id],
  }),
  inspectionReports: many(inspectionReports),
}));

export const inspectionReportsRelations = relations(inspectionReports, ({ one }) => ({
  complaint: one(complaints, {
    fields: [inspectionReports.complaintId],
    references: [complaints.id],
  }),
  checklist: one(inspectionChecklists, {
    fields: [inspectionReports.checklistId],
    references: [inspectionChecklists.id],
  }),
  inspector: one(users, {
    fields: [inspectionReports.inspectorUserId],
    references: [users.id],
    relationName: 'InspectorReports',
  }),
  admin: one(users, {
    fields: [inspectionReports.adminUserId],
    references: [users.id],
    relationName: 'AdminReviews',
  }),
}));

export const taskAssignmentsRelations = relations(taskAssignments, ({ one }) => ({
  complaint: one(complaints, {
    fields: [taskAssignments.complaintId],
    references: [complaints.id],
  }),
  assignedBy: one(users, {
    fields: [taskAssignments.assignedByUserId],
    references: [users.id],
    relationName: 'AssignedByTasks',
  }),
  assignedTo: one(users, {
    fields: [taskAssignments.assignedToUserId],
    references: [users.id],
    relationName: 'AssignedToTasks',
  }),
}));

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Complaint = typeof complaints.$inferSelect;
export type NewComplaint = typeof complaints.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type UserFeedback = typeof userFeedback.$inferSelect;
export type NewUserFeedback = typeof userFeedback.$inferInsert;
export type InspectionChecklist = typeof inspectionChecklists.$inferSelect;
export type NewInspectionChecklist = typeof inspectionChecklists.$inferInsert;
export type InspectionReport = typeof inspectionReports.$inferSelect;
export type NewInspectionReport = typeof inspectionReports.$inferInsert;
export type TaskAssignment = typeof taskAssignments.$inferSelect;
export type NewTaskAssignment = typeof taskAssignments.$inferInsert;
export type Department = typeof departments.$inferSelect;
export type NewDepartment = typeof departments.$inferInsert;
export type ResolutionChecklist = typeof resolutionChecklists.$inferSelect;
export type NewResolutionChecklist = typeof resolutionChecklists.$inferInsert;

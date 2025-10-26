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
export const departments = sqliteTable("departments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Complaints table
export const complaints = sqliteTable("complaints", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category", { enum: [
    "cleanliness", "food_quality", "staff_behavior", "security", 
    "facilities", "delay", "technical", "booking", "refund", "other"
  ] }).notNull(),
  categoryId: integer("category_id"),
  priority: text("priority", { enum: ["low", "medium", "high", "critical"] }).notNull().default("medium"),
  status: text("status", { enum: ["new", "assigned", "in_progress", "resolved", "closed", "rejected"] }).notNull().default("new"),
  userId: text("user_id").notNull(),
  assignedUserId: text("assigned_user_id"),
  departmentId: text("department_id"),
  trainNumber: text("train_number"),
  pnr: text("pnr"),
  journeyDate: text("journey_date"),
  location: text("location"),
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
  data: text("data", { mode: "json" }),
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

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints, { relationName: 'UserComplaints' }),
  assignedComplaints: many(complaints, { relationName: 'AssignedComplaints' }),
  auditLogs: many(auditLogs),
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

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Complaint = typeof complaints.$inferSelect;
export type NewComplaint = typeof complaints.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  integer,
  boolean,
  pgEnum,
  serial,
  jsonb,
} from "drizzle-orm/pg-core";

// Enums
export const userRoleEnum = pgEnum("user_role", ["passenger", "staff", "admin"]);
export const complaintStatusEnum = pgEnum("complaint_status", [
  "new",
  "assigned",
  "in_progress", 
  "resolved",
  "closed",
  "rejected"
]);
export const complaintPriorityEnum = pgEnum("complaint_priority", [
  "low",
  "medium", 
  "high",
  "critical"
]);
export const complaintCategoryEnum = pgEnum("complaint_category", [
  "cleanliness",
  "food_quality",
  "staff_behavior", 
  "security",
  "facilities",
  "delay",
  "technical",
  "booking",
  "refund",
  "other"
]);
export const notificationTypeEnum = pgEnum("notification_type", [
  "complaint_update",
  "assignment",
  "resolution",
  "system"
]);
export const sentimentEnum = pgEnum("sentiment", [
  "positive",
  "neutral", 
  "negative",
  "very_negative"
]);

// Users table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  role: userRoleEnum("role").notNull().default("passenger"),
  isActive: boolean("is_active").notNull().default(true),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Departments table
export const departments = pgTable("departments", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Staff assignments to departments
export const staffDepartments = pgTable("staff_departments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  departmentId: uuid("department_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Complaints table
export const complaints = pgTable("complaints", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  category: complaintCategoryEnum("category").notNull(),
  categoryId: integer("category_id"), // Reference to categories table
  priority: complaintPriorityEnum("priority").notNull().default("medium"),
  status: complaintStatusEnum("status").notNull().default("new"),
  userId: uuid("user_id").notNull(),
  assignedUserId: uuid("assigned_user_id"),
  departmentId: uuid("department_id"),
  trainNumber: varchar("train_number", { length: 10 }),
  pnr: varchar("pnr", { length: 20 }),
  journeyDate: timestamp("journey_date"),
  location: varchar("location", { length: 255 }),
  
  // AI-generated fields
  sentiment: sentimentEnum("sentiment"),
  aiClassification: varchar("ai_classification", { length: 100 }),
  aiConfidence: integer("ai_confidence"), // 0-100
  
  // Metadata
  isAiClassified: boolean("is_ai_classified").notNull().default(false),
  metadata: jsonb("metadata"), // Additional flexible data
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

// Complaint attachments
export const complaintAttachments = pgTable("complaint_attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id").notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: varchar("file_path", { length: 500 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Complaint updates/comments
export const complaintUpdates = pgTable("complaint_updates", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id").notNull(),
  userId: uuid("user_id").notNull(),
  message: text("message").notNull(),
  isInternal: boolean("is_internal").notNull().default(false), // Staff-only notes
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  complaintId: uuid("complaint_id"),
  type: notificationTypeEnum("type").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  data: jsonb("data"), // Additional notification data
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// AI feedback for model improvement
export const aiFeedback = pgTable("ai_feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id").notNull(),
  userId: uuid("user_id").notNull(), // Who provided feedback
  originalPrediction: jsonb("original_prediction").notNull(), // AI's prediction
  correctedPrediction: jsonb("corrected_prediction").notNull(), // Human correction
  feedbackType: varchar("feedback_type", { length: 50 }).notNull(), // 'classification', 'sentiment', 'priority'
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Analytics and reporting
export const analyticsEvents = pgTable("analytics_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  eventData: jsonb("event_data").notNull(),
  userId: uuid("user_id"),
  complaintId: uuid("complaint_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Categories table (new)
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Audit logs table (new)
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  action: varchar("action", { length: 100 }).notNull(),
  actorId: uuid("actor_id").notNull(),
  targetType: varchar("target_type", { length: 50 }).notNull(),
  targetId: varchar("target_id", { length: 100 }).notNull(),
  data: jsonb("data"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// AI logs table (new)
export const aiLogs = pgTable("ai_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id"),
  requestType: varchar("request_type", { length: 50 }).notNull(),
  requestPayload: jsonb("request_payload").notNull(),
  responsePayload: jsonb("response_payload"),
  status: varchar("status", { length: 20 }).notNull().default("success"),
  errorMessage: text("error_message"),
  processingTimeMs: integer("processing_time_ms"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});


// Define relationships
export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints, { relationName: 'UserComplaints' }),
  assignedComplaints: many(complaints, { relationName: 'AssignedComplaints' }),
  staffDepartments: many(staffDepartments),
  complaintUpdates: many(complaintUpdates),
  notifications: many(notifications),
  aiFeedback: many(aiFeedback),
}));

export const departmentsRelations = relations(departments, ({ many }) => ({
  staffDepartments: many(staffDepartments),
  complaints: many(complaints),
}));

export const staffDepartmentsRelations = relations(staffDepartments, ({ one }) => ({
  user: one(users, {
    fields: [staffDepartments.userId],
    references: [users.id],
  }),
  department: one(departments, {
    fields: [staffDepartments.departmentId],
    references: [departments.id],
  }),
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
  department: one(departments, {
    fields: [complaints.departmentId],
    references: [departments.id],
  }),
  category: one(categories, {
    fields: [complaints.categoryId],
    references: [categories.id],
  }),
  attachments: many(complaintAttachments),
  updates: many(complaintUpdates),
  notifications: many(notifications),
  aiFeedback: many(aiFeedback),
}));

export const complaintAttachmentsRelations = relations(complaintAttachments, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintAttachments.complaintId],
    references: [complaints.id],
  }),
}));

export const complaintUpdatesRelations = relations(complaintUpdates, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintUpdates.complaintId],
    references: [complaints.id],
  }),
  user: one(users, {
    fields: [complaintUpdates.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  complaint: one(complaints, {
    fields: [notifications.complaintId],
    references: [complaints.id],
  }),
}));

export const aiFeedbackRelations = relations(aiFeedback, ({ one }) => ({
  complaint: one(complaints, {
    fields: [aiFeedback.complaintId],
    references: [complaints.id],
  }),
  user: one(users, {
    fields: [aiFeedback.userId],
    references: [users.id],
  }),
}));

// New table relations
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

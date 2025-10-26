/**
 * Resolution Verification System - Extended Schema
 * 
 * Adds comprehensive verification features including:
 * - Mandatory resolution checklists
 * - Proof of work uploads
 * - Time tracking metrics
 * - User confirmations
 * - Activity audit logs
 */

import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// Enhanced Complaint Status - Add "pending_admin_approval" state
// Update this in main schema.ts: 
// "new" | "assigned" | "in_progress" | "pending_admin_approval" | "resolved" | "closed" | "rejected"

// Resolution Work Evidence - Proof that staff actually worked on the complaint
export const resolutionWorkEvidence = sqliteTable("resolution_work_evidence", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  resolutionSubmissionId: text("resolution_submission_id"), // Links to quality check system
  staffUserId: text("staff_user_id").notNull(),
  
  // Mandatory resolution description
  resolutionDescription: text("resolution_description").notNull(), // Min 50 characters
  actionTaken: text("action_taken").notNull(), // Specific action description
  
  // Proof of work
  referenceId: text("reference_id"), // External reference (ticket ID, maintenance ID, etc.)
  proofFiles: text("proof_files", { mode: "json" }), // Array of uploaded file paths
  
  // Time tracking
  timeSpentMinutes: integer("time_spent_minutes"), // Actual time spent on resolution
  startedWorkingAt: text("started_working_at"), // When staff started working
  submittedAt: text("submitted_at").notNull(), // When resolution was submitted
  
  // Verification status
  isVerified: integer("is_verified", { mode: "boolean" }).notNull().default(false),
  verifiedByAdminId: text("verified_by_admin_id"),
  verifiedAt: text("verified_at"),
  
  // Quality indicators
  hasProof: integer("has_proof", { mode: "boolean" }).notNull().default(false),
  isSuspiciouslyFast: integer("is_suspiciously_fast", { mode: "boolean" }).notNull().default(false),
  completedChecklist: integer("completed_checklist", { mode: "boolean" }).notNull().default(false),
  
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Category-specific Resolution Checklists
export const resolutionChecklists = sqliteTable("resolution_checklists", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintCategory: text("complaint_category", {
    enum: ["cleanliness", "food_quality", "staff_behavior", "security", "facilities", "delay", "technical", "booking", "refund", "other"]
  }).notNull(),
  checklistName: text("checklist_name").notNull(),
  checklistItems: text("checklist_items", { mode: "json" }).notNull(), // Array of required steps
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Staff Checklist Completion - Track which items staff actually completed
export const staffChecklistCompletions = sqliteTable("staff_checklist_completions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  workEvidenceId: text("work_evidence_id").notNull(),
  checklistId: text("checklist_id").notNull(),
  staffUserId: text("staff_user_id").notNull(),
  
  // Completion data
  completedItems: text("completed_items", { mode: "json" }).notNull(), // Array of completed item IDs
  skippedItems: text("skipped_items", { mode: "json" }), // Items that were marked N/A
  itemNotes: text("item_notes", { mode: "json" }), // Notes for each item
  
  // Completion metrics
  totalItems: integer("total_items").notNull(),
  completedCount: integer("completed_count").notNull(),
  completionPercentage: integer("completion_percentage").notNull(),
  
  completedAt: text("completed_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Admin Approval Records - Track admin review decisions
export const adminApprovalRecords = sqliteTable("admin_approval_records", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  workEvidenceId: text("work_evidence_id").notNull(),
  resolutionSubmissionId: text("resolution_submission_id"), // From quality check system
  adminUserId: text("admin_user_id").notNull(),
  
  // Decision
  decision: text("decision", {
    enum: ["approved", "rejected", "needs_more_info", "escalated"]
  }).notNull(),
  
  // Feedback
  adminComments: text("admin_comments"),
  reasonForRejection: text("reason_for_rejection"),
  suggestedImprovements: text("suggested_improvements"),
  
  // Quality assessment
  resolutionQualityRating: integer("resolution_quality_rating"), // 1-5 stars
  wasProofAdequate: integer("was_proof_adequate", { mode: "boolean" }),
  wasTimeSpentReasonable: integer("was_time_spent_reasonable", { mode: "boolean" }),
  
  // Metrics
  reviewTimeMinutes: integer("review_time_minutes"),
  reviewedAt: text("reviewed_at").notNull().$defaultFn(() => new Date().toISOString()),
  
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// User Confirmation - Passengers confirm if resolution actually worked
export const userConfirmations = sqliteTable("user_confirmations", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  userId: text("user_id").notNull(), // Passenger who filed the complaint
  
  // Confirmation details
  isResolved: integer("is_resolved", { mode: "boolean" }).notNull(), // Did it actually get resolved?
  satisfactionRating: integer("satisfaction_rating").notNull(), // 1-5 stars
  
  // Feedback
  confirmationComments: text("confirmation_comments"),
  issuesRemaining: text("issues_remaining"), // If not fully resolved
  
  // Actions
  wouldRecommend: integer("would_recommend", { mode: "boolean" }),
  needsFollowup: integer("needs_followup", { mode: "boolean" }).notNull().default(false),
  
  // Status tracking
  confirmationStatus: text("confirmation_status", {
    enum: ["satisfied", "partially_satisfied", "not_satisfied", "reopened"]
  }).notNull(),
  
  // If reopened
  reopenedAt: text("reopened_at"),
  reopenReason: text("reopen_reason"),
  
  confirmedAt: text("confirmed_at").notNull().$defaultFn(() => new Date().toISOString()),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Complaint Activity Timeline - Complete audit trail
export const complaintActivityTimeline = sqliteTable("complaint_activity_timeline", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  
  // Activity details
  activityType: text("activity_type", {
    enum: [
      "complaint_submitted",
      "complaint_assigned",
      "staff_started_work",
      "resolution_submitted",
      "admin_reviewing",
      "admin_approved",
      "admin_rejected",
      "user_confirmed",
      "complaint_reopened",
      "complaint_closed",
      "comment_added",
      "file_uploaded",
      "status_changed"
    ]
  }).notNull(),
  
  actorId: text("actor_id").notNull(), // User who performed the action
  actorRole: text("actor_role", {
    enum: ["passenger", "staff", "admin", "system"]
  }).notNull(),
  
  // Action details
  description: text("description").notNull(),
  metadata: text("metadata", { mode: "json" }), // Additional context
  
  // Previous and new states
  previousStatus: text("previous_status"),
  newStatus: text("new_status"),
  
  // Timing
  timestamp: text("timestamp").notNull().$defaultFn(() => new Date().toISOString()),
  
  // For display
  isVisibleToUser: integer("is_visible_to_user", { mode: "boolean" }).notNull().default(true),
  isVisibleToStaff: integer("is_visible_to_staff", { mode: "boolean" }).notNull().default(true),
  isVisibleToAdmin: integer("is_visible_to_admin", { mode: "boolean" }).notNull().default(true),
});

// Resolution Time Tracking - Detailed time metrics
export const resolutionTimeTracking = sqliteTable("resolution_time_tracking", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  staffUserId: text("staff_user_id").notNull(),
  
  // Time milestones
  assignedAt: text("assigned_at").notNull(),
  firstViewedAt: text("first_viewed_at"),
  startedWorkAt: text("started_work_at"),
  submittedResolutionAt: text("submitted_resolution_at"),
  adminReviewStartedAt: text("admin_review_started_at"),
  adminApprovedAt: text("admin_approved_at"),
  userConfirmedAt: text("user_confirmed_at"),
  finalClosedAt: text("final_closed_at"),
  
  // Calculated durations (in minutes)
  timeToFirstView: integer("time_to_first_view"),
  timeToStartWork: integer("time_to_start_work"),
  activeWorkTime: integer("active_work_time"),
  timeToSubmission: integer("time_to_submission"),
  totalResolutionTime: integer("total_resolution_time"),
  adminReviewTime: integer("admin_review_time"),
  
  // Quality indicators
  isWithinSLA: integer("is_within_sla", { mode: "boolean" }),
  isSuspiciouslyFast: integer("is_suspiciously_fast", { mode: "boolean" }).notNull().default(false),
  isSuspiciouslySlow: integer("is_suspiciously_slow", { mode: "boolean" }).notNull().default(false),
  
  // Benchmarks (in minutes)
  expectedResolutionTime: integer("expected_resolution_time"),
  averageCategoryTime: integer("average_category_time"),
  
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Staff Fake Resolution Detection - Metrics to detect suspicious behavior
export const staffFakeResolutionMetrics = sqliteTable("staff_fake_resolution_metrics", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  staffUserId: text("staff_user_id").notNull().unique(),
  
  // Suspicious patterns
  averageResolutionTime: integer("average_resolution_time"), // In seconds
  suspiciouslyFastCount: integer("suspiciously_fast_count").notNull().default(0), // < 30 seconds
  genericResponseCount: integer("generic_response_count").notNull().default(0),
  missingProofCount: integer("missing_proof_count").notNull().default(0),
  rejectedByAdminCount: integer("rejected_by_admin_count").notNull().default(0),
  userComplaintReopenedCount: integer("user_complaint_reopened_count").notNull().default(0),
  
  // Quality indicators
  totalResolutions: integer("total_resolutions").notNull().default(0),
  adminApprovedCount: integer("admin_approved_count").notNull().default(0),
  userConfirmedCount: integer("user_confirmed_count").notNull().default(0),
  
  // Calculated scores
  suspicionScore: integer("suspicion_score").notNull().default(0), // 0-100, higher = more suspicious
  trustScore: integer("trust_score").notNull().default(100), // 0-100, lower = less trustworthy
  
  // Flags
  isFlagged: integer("is_flagged", { mode: "boolean" }).notNull().default(false),
  flagReason: text("flag_reason"),
  flaggedAt: text("flagged_at"),
  
  // Last review
  lastReviewedByAdminId: text("last_reviewed_by_admin_id"),
  lastReviewedAt: text("last_reviewed_at"),
  
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Proof of Work Files - Store uploaded proof files
export const proofOfWorkFiles = sqliteTable("proof_of_work_files", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  workEvidenceId: text("work_evidence_id").notNull(),
  complaintId: text("complaint_id").notNull(),
  staffUserId: text("staff_user_id").notNull(),
  
  // File details
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  fileType: text("file_type", {
    enum: ["image", "document", "pdf", "video", "other"]
  }).notNull(),
  mimeType: text("mime_type").notNull(),
  fileSize: integer("file_size").notNull(), // In bytes
  filePath: text("file_path").notNull(),
  
  // File metadata
  description: text("description"),
  captureDate: text("capture_date"),
  geoLocation: text("geo_location"), // Optional GPS coordinates
  
  // Verification
  isVerified: integer("is_verified", { mode: "boolean" }).notNull().default(false),
  verificationNotes: text("verification_notes"),
  
  uploadedAt: text("uploaded_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Type exports
export type ResolutionWorkEvidence = typeof resolutionWorkEvidence.$inferSelect;
export type NewResolutionWorkEvidence = typeof resolutionWorkEvidence.$inferInsert;

export type ResolutionChecklist = typeof resolutionChecklists.$inferSelect;
export type NewResolutionChecklist = typeof resolutionChecklists.$inferInsert;

export type StaffChecklistCompletion = typeof staffChecklistCompletions.$inferSelect;
export type NewStaffChecklistCompletion = typeof staffChecklistCompletions.$inferInsert;

export type AdminApprovalRecord = typeof adminApprovalRecords.$inferSelect;
export type NewAdminApprovalRecord = typeof adminApprovalRecords.$inferInsert;

export type UserConfirmation = typeof userConfirmations.$inferSelect;
export type NewUserConfirmation = typeof userConfirmations.$inferInsert;

export type ComplaintActivityTimeline = typeof complaintActivityTimeline.$inferSelect;
export type NewComplaintActivityTimeline = typeof complaintActivityTimeline.$inferInsert;

export type ResolutionTimeTracking = typeof resolutionTimeTracking.$inferSelect;
export type NewResolutionTimeTracking = typeof resolutionTimeTracking.$inferInsert;

export type StaffFakeResolutionMetrics = typeof staffFakeResolutionMetrics.$inferSelect;
export type NewStaffFakeResolutionMetrics = typeof staffFakeResolutionMetrics.$inferInsert;

export type ProofOfWorkFile = typeof proofOfWorkFiles.$inferSelect;
export type NewProofOfWorkFile = typeof proofOfWorkFiles.$inferInsert;

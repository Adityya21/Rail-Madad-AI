import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

/**
 * Quality Check System Schema Extensions
 * 
 * This file contains the database schema for the Automated Quality Check System
 * that evaluates complaint resolutions submitted by staff members.
 */

// Resolution Quality Criteria - Defines what makes a good resolution for each complaint type
export const resolutionQualityCriteria = sqliteTable("resolution_quality_criteria", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintCategory: text("complaint_category", {
    enum: ["cleanliness", "food_quality", "staff_behavior", "security", "facilities", "delay", "technical", "booking", "refund", "other"]
  }).notNull(),
  criteriaType: text("criteria_type", {
    enum: ["reason", "apology", "solution", "compensation", "future_assurance", "acknowledgment"]
  }).notNull(),
  keywords: text("keywords", { mode: "json" }).notNull(), // Array of keywords/phrases
  description: text("description").notNull(),
  weight: integer("weight").notNull().default(1), // Importance weight (1-5)
  isRequired: integer("is_required", { mode: "boolean" }).notNull().default(true),
  exampleText: text("example_text"), // Example of good resolution text
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Resolution Submission - Staff's resolution with checklist
export const resolutionSubmissions = sqliteTable("resolution_submissions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  complaintId: text("complaint_id").notNull(),
  staffUserId: text("staff_user_id").notNull(),
  resolutionText: text("resolution_text").notNull(),
  
  // Checklist - Staff explicitly checks these
  checkedReason: integer("checked_reason", { mode: "boolean" }).notNull().default(false),
  checkedApology: integer("checked_apology", { mode: "boolean" }).notNull().default(false),
  checkedSolution: integer("checked_solution", { mode: "boolean" }).notNull().default(false),
  checkedFutureSteps: integer("checked_future_steps", { mode: "boolean" }).notNull().default(false),
  checkedCompensation: integer("checked_compensation", { mode: "boolean" }).notNull().default(false),
  
  // Auto-generated quality score
  autoScore: integer("auto_score").notNull().default(0), // Percentage 0-100
  qualityGrade: text("quality_grade", { 
    enum: ["excellent", "good", "needs_improvement", "poor"] 
  }),
  
  // Keyword analysis results (JSON)
  keywordMatches: text("keyword_matches", { mode: "json" }),
  missedCriteria: text("missed_criteria", { mode: "json" }),
  
  // Status workflow
  status: text("status", {
    enum: ["pending_auto_check", "auto_approved", "pending_manual_review", "approved", "rejected", "requires_rework"]
  }).notNull().default("pending_auto_check"),
  
  // Admin review
  reviewedByAdminId: text("reviewed_by_admin_id"),
  adminFeedback: text("admin_feedback"),
  adminScore: integer("admin_score"), // Admin can override the score
  reviewedAt: text("reviewed_at"),
  
  // Timestamps
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
  approvedAt: text("approved_at"),
});

// Staff Quality Performance - Aggregate performance metrics per staff member
export const staffQualityPerformance = sqliteTable("staff_quality_performance", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  staffUserId: text("staff_user_id").notNull().unique(),
  
  // Overall statistics
  totalResolutions: integer("total_resolutions").notNull().default(0),
  autoApprovedCount: integer("auto_approved_count").notNull().default(0),
  manualReviewCount: integer("manual_review_count").notNull().default(0),
  rejectedCount: integer("rejected_count").notNull().default(0),
  reworkCount: integer("rework_count").notNull().default(0),
  
  // Quality scores
  averageAutoScore: integer("average_auto_score").notNull().default(0),
  averageAdminScore: integer("average_admin_score").notNull().default(0),
  highestScore: integer("highest_score").notNull().default(0),
  lowestScore: integer("lowest_score").notNull().default(0),
  
  // Performance ratings
  performanceRating: text("performance_rating", {
    enum: ["outstanding", "excellent", "good", "needs_improvement", "poor"]
  }),
  
  // Criteria-specific performance
  reasonScore: integer("reason_score").notNull().default(0),
  apologyScore: integer("apology_score").notNull().default(0),
  solutionScore: integer("solution_score").notNull().default(0),
  compensationScore: integer("compensation_score").notNull().default(0),
  futureAssuranceScore: integer("future_assurance_score").notNull().default(0),
  
  // Trends
  lastMonthScore: integer("last_month_score"),
  scoreImprovement: integer("score_improvement"), // Positive or negative
  
  // Training recommendations
  suggestedTraining: text("suggested_training", { mode: "json" }), // Array of training topics
  
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Quality Check Logs - Detailed logs of each quality check performed
export const qualityCheckLogs = sqliteTable("quality_check_logs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  resolutionSubmissionId: text("resolution_submission_id").notNull(),
  complaintId: text("complaint_id").notNull(),
  complaintCategory: text("complaint_category").notNull(),
  
  // Check details
  checkType: text("check_type", { 
    enum: ["automated", "manual_admin_review", "manual_override"] 
  }).notNull(),
  scoreBefore: integer("score_before"),
  scoreAfter: integer("score_after").notNull(),
  
  // Detailed analysis
  criteriaChecked: text("criteria_checked", { mode: "json" }).notNull(), // Array of criteria IDs checked
  criteriaMatched: text("criteria_matched", { mode: "json" }).notNull(), // Which criteria were met
  criteriaMissed: text("criteria_missed", { mode: "json" }).notNull(), // Which criteria were missed
  
  // Keyword analysis details
  keywordsFound: text("keywords_found", { mode: "json" }), // Keywords that were detected
  keywordsMissing: text("keywords_missing", { mode: "json" }), // Expected keywords not found
  
  // Decision and feedback
  decision: text("decision", {
    enum: ["auto_approved", "requires_manual_review", "requires_rework", "approved", "rejected"]
  }).notNull(),
  feedback: text("feedback"),
  
  // Metadata
  processingTimeMs: integer("processing_time_ms"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Quality Check Feedback - Staff and admin can provide feedback on the quality check system
export const qualityCheckFeedback = sqliteTable("quality_check_feedback", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  resolutionSubmissionId: text("resolution_submission_id").notNull(),
  userId: text("user_id").notNull(),
  userRole: text("user_role", { enum: ["staff", "admin"] }).notNull(),
  
  // Feedback on the automated check
  wasScoreAccurate: integer("was_score_accurate", { mode: "boolean" }),
  suggestedScore: integer("suggested_score"),
  feedbackText: text("feedback_text").notNull(),
  
  // What was wrong with the check?
  issueType: text("issue_type", {
    enum: ["false_positive", "false_negative", "incorrect_keyword", "missing_criteria", "too_strict", "too_lenient", "other"]
  }),
  
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Type exports for TypeScript
export type ResolutionQualityCriteria = typeof resolutionQualityCriteria.$inferSelect;
export type NewResolutionQualityCriteria = typeof resolutionQualityCriteria.$inferInsert;

export type ResolutionSubmission = typeof resolutionSubmissions.$inferSelect;
export type NewResolutionSubmission = typeof resolutionSubmissions.$inferInsert;

export type StaffQualityPerformance = typeof staffQualityPerformance.$inferSelect;
export type NewStaffQualityPerformance = typeof staffQualityPerformance.$inferInsert;

export type QualityCheckLog = typeof qualityCheckLogs.$inferSelect;
export type NewQualityCheckLog = typeof qualityCheckLogs.$inferInsert;

export type QualityCheckFeedback = typeof qualityCheckFeedback.$inferSelect;
export type NewQualityCheckFeedback = typeof qualityCheckFeedback.$inferInsert;

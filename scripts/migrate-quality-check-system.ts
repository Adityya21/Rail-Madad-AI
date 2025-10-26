/**
 * Migration Script: Add Quality Check System Tables
 * 
 * This script creates the necessary tables for the Automated Quality Check System
 */

import Database from 'better-sqlite3';
import * as path from 'path';

const dbPath = path.join(process.cwd(), 'demo.db');
const db = new Database(dbPath);

console.log("🔄 Running Quality Check System Migration...\n");

try {
  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Create resolution_quality_criteria table
  console.log("📋 Creating resolution_quality_criteria table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolution_quality_criteria (
      id TEXT PRIMARY KEY,
      complaint_category TEXT NOT NULL,
      criteria_type TEXT NOT NULL,
      keywords TEXT NOT NULL,
      description TEXT NOT NULL,
      weight INTEGER NOT NULL DEFAULT 1,
      is_required INTEGER NOT NULL DEFAULT 1,
      example_text TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK(complaint_category IN ('cleanliness', 'food_quality', 'staff_behavior', 'security', 'facilities', 'delay', 'technical', 'booking', 'refund', 'other')),
      CHECK(criteria_type IN ('reason', 'apology', 'solution', 'compensation', 'future_assurance', 'acknowledgment'))
    );
  `);
  console.log("✅ resolution_quality_criteria table created\n");

  // Create resolution_submissions table
  console.log("📋 Creating resolution_submissions table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolution_submissions (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      staff_user_id TEXT NOT NULL,
      resolution_text TEXT NOT NULL,
      checked_reason INTEGER NOT NULL DEFAULT 0,
      checked_apology INTEGER NOT NULL DEFAULT 0,
      checked_solution INTEGER NOT NULL DEFAULT 0,
      checked_future_steps INTEGER NOT NULL DEFAULT 0,
      checked_compensation INTEGER NOT NULL DEFAULT 0,
      auto_score INTEGER NOT NULL DEFAULT 0,
      quality_grade TEXT,
      keyword_matches TEXT,
      missed_criteria TEXT,
      status TEXT NOT NULL DEFAULT 'pending_auto_check',
      reviewed_by_admin_id TEXT,
      admin_feedback TEXT,
      admin_score INTEGER,
      reviewed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      approved_at TEXT,
      FOREIGN KEY(complaint_id) REFERENCES complaints(id),
      FOREIGN KEY(staff_user_id) REFERENCES users(id),
      FOREIGN KEY(reviewed_by_admin_id) REFERENCES users(id),
      CHECK(quality_grade IN ('excellent', 'good', 'needs_improvement', 'poor')),
      CHECK(status IN ('pending_auto_check', 'auto_approved', 'pending_manual_review', 'approved', 'rejected', 'requires_rework'))
    );
  `);
  console.log("✅ resolution_submissions table created\n");

  // Create indexes for resolution_submissions
  console.log("📋 Creating indexes for resolution_submissions...");
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_resolution_submissions_complaint_id ON resolution_submissions(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_resolution_submissions_staff_user_id ON resolution_submissions(staff_user_id);
    CREATE INDEX IF NOT EXISTS idx_resolution_submissions_status ON resolution_submissions(status);
    CREATE INDEX IF NOT EXISTS idx_resolution_submissions_auto_score ON resolution_submissions(auto_score);
  `);
  console.log("✅ Indexes created\n");

  // Create staff_quality_performance table
  console.log("📋 Creating staff_quality_performance table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS staff_quality_performance (
      id TEXT PRIMARY KEY,
      staff_user_id TEXT NOT NULL UNIQUE,
      total_resolutions INTEGER NOT NULL DEFAULT 0,
      auto_approved_count INTEGER NOT NULL DEFAULT 0,
      manual_review_count INTEGER NOT NULL DEFAULT 0,
      rejected_count INTEGER NOT NULL DEFAULT 0,
      rework_count INTEGER NOT NULL DEFAULT 0,
      average_auto_score INTEGER NOT NULL DEFAULT 0,
      average_admin_score INTEGER NOT NULL DEFAULT 0,
      highest_score INTEGER NOT NULL DEFAULT 0,
      lowest_score INTEGER NOT NULL DEFAULT 0,
      performance_rating TEXT,
      reason_score INTEGER NOT NULL DEFAULT 0,
      apology_score INTEGER NOT NULL DEFAULT 0,
      solution_score INTEGER NOT NULL DEFAULT 0,
      compensation_score INTEGER NOT NULL DEFAULT 0,
      future_assurance_score INTEGER NOT NULL DEFAULT 0,
      last_month_score INTEGER,
      score_improvement INTEGER,
      suggested_training TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(staff_user_id) REFERENCES users(id),
      CHECK(performance_rating IN ('outstanding', 'excellent', 'good', 'needs_improvement', 'poor'))
    );
  `);
  console.log("✅ staff_quality_performance table created\n");

  // Create quality_check_logs table
  console.log("📋 Creating quality_check_logs table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS quality_check_logs (
      id TEXT PRIMARY KEY,
      resolution_submission_id TEXT NOT NULL,
      complaint_id TEXT NOT NULL,
      complaint_category TEXT NOT NULL,
      check_type TEXT NOT NULL,
      score_before INTEGER,
      score_after INTEGER NOT NULL,
      criteria_checked TEXT NOT NULL,
      criteria_matched TEXT NOT NULL,
      criteria_missed TEXT NOT NULL,
      keywords_found TEXT,
      keywords_missing TEXT,
      decision TEXT NOT NULL,
      feedback TEXT,
      processing_time_ms INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY(resolution_submission_id) REFERENCES resolution_submissions(id),
      FOREIGN KEY(complaint_id) REFERENCES complaints(id),
      CHECK(check_type IN ('automated', 'manual_admin_review', 'manual_override')),
      CHECK(decision IN ('auto_approved', 'requires_manual_review', 'requires_rework', 'approved', 'rejected'))
    );
  `);
  console.log("✅ quality_check_logs table created\n");

  // Create indexes for quality_check_logs
  console.log("📋 Creating indexes for quality_check_logs...");
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_quality_check_logs_resolution_submission_id ON quality_check_logs(resolution_submission_id);
    CREATE INDEX IF NOT EXISTS idx_quality_check_logs_complaint_id ON quality_check_logs(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_quality_check_logs_check_type ON quality_check_logs(check_type);
  `);
  console.log("✅ Indexes created\n");

  // Create quality_check_feedback table
  console.log("📋 Creating quality_check_feedback table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS quality_check_feedback (
      id TEXT PRIMARY KEY,
      resolution_submission_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_role TEXT NOT NULL,
      was_score_accurate INTEGER,
      suggested_score INTEGER,
      feedback_text TEXT NOT NULL,
      issue_type TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(resolution_submission_id) REFERENCES resolution_submissions(id),
      FOREIGN KEY(user_id) REFERENCES users(id),
      CHECK(user_role IN ('staff', 'admin')),
      CHECK(issue_type IN ('false_positive', 'false_negative', 'incorrect_keyword', 'missing_criteria', 'too_strict', 'too_lenient', 'other'))
    );
  `);
  console.log("✅ quality_check_feedback table created\n");

  console.log("✨ Migration completed successfully!");
  console.log("\n📊 New tables created:");
  console.log("   • resolution_quality_criteria");
  console.log("   • resolution_submissions");
  console.log("   • staff_quality_performance");
  console.log("   • quality_check_logs");
  console.log("   • quality_check_feedback");
  
  console.log("\n🎯 Next steps:");
  console.log("   1. Run: npm run db:seed-quality-criteria");
  console.log("   2. Start using the Quality Check System!");

} catch (error) {
  console.error("❌ Migration failed:", error);
  throw error;
} finally {
  db.close();
}

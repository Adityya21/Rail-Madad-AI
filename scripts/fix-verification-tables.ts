import Database from "better-sqlite3";
import path from "path";

/**
 * This script creates the verification system tables in demo.db
 * These tables are needed for enhanced resolution submission
 */

const dbPath = path.join(process.cwd(), "demo.db");
console.log("📁 Database path:", dbPath);

const db = new Database(dbPath);

try {
  console.log("\n🔨 Creating verification system tables...");
  
  // 1. Resolution Work Evidence table
  console.log("  Creating resolution_work_evidence...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolution_work_evidence (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      resolution_submission_id TEXT,
      staff_user_id TEXT NOT NULL,
      resolution_description TEXT NOT NULL,
      action_taken TEXT NOT NULL,
      reference_id TEXT,
      proof_files TEXT,
      time_spent_minutes INTEGER,
      started_working_at TEXT,
      submitted_at TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      verified_by_admin_id TEXT,
      verified_at TEXT,
      has_proof INTEGER NOT NULL DEFAULT 0,
      is_suspiciously_fast INTEGER NOT NULL DEFAULT 0,
      completed_checklist INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  
  // 2. Resolution Time Tracking table
  console.log("  Creating resolution_time_tracking...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolution_time_tracking (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      staff_user_id TEXT NOT NULL,
      assigned_at TEXT NOT NULL,
      first_viewed_at TEXT,
      started_work_at TEXT,
      submitted_resolution_at TEXT,
      admin_review_started_at TEXT,
      admin_approved_at TEXT,
      user_confirmed_at TEXT,
      final_closed_at TEXT,
      time_to_first_view INTEGER,
      time_to_start_work INTEGER,
      active_work_time INTEGER,
      time_to_submission INTEGER,
      total_resolution_time INTEGER,
      admin_review_time INTEGER,
      is_within_sla INTEGER,
      is_suspiciously_fast INTEGER NOT NULL DEFAULT 0,
      is_suspiciously_slow INTEGER NOT NULL DEFAULT 0,
      expected_resolution_time INTEGER,
      average_category_time INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  
  // 3. Complaint Activity Timeline table
  console.log("  Creating complaint_activity_timeline...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS complaint_activity_timeline (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      description TEXT NOT NULL,
      metadata TEXT,
      previous_status TEXT,
      new_status TEXT,
      timestamp TEXT NOT NULL,
      is_visible_to_user INTEGER NOT NULL DEFAULT 1,
      is_visible_to_staff INTEGER NOT NULL DEFAULT 1,
      is_visible_to_admin INTEGER NOT NULL DEFAULT 1
    );
  `);
  
  // 4. Staff Checklist Completions table
  console.log("  Creating staff_checklist_completions...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS staff_checklist_completions (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      work_evidence_id TEXT NOT NULL,
      checklist_id TEXT NOT NULL,
      staff_user_id TEXT NOT NULL,
      completed_items TEXT NOT NULL,
      skipped_items TEXT,
      item_notes TEXT,
      total_items INTEGER NOT NULL,
      completed_count INTEGER NOT NULL,
      completion_percentage INTEGER NOT NULL,
      completed_at TEXT NOT NULL
    );
  `);
  
  // 5. Admin Approval Records table
  console.log("  Creating admin_approval_records...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_approval_records (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      work_evidence_id TEXT NOT NULL,
      resolution_submission_id TEXT,
      admin_user_id TEXT NOT NULL,
      decision TEXT NOT NULL,
      admin_comments TEXT,
      reason_for_rejection TEXT,
      suggested_improvements TEXT,
      resolution_quality_rating INTEGER,
      was_proof_adequate INTEGER,
      was_time_spent_reasonable INTEGER,
      review_time_minutes INTEGER,
      reviewed_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  
  // 6. User Confirmations table
  console.log("  Creating user_confirmations...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_confirmations (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      is_resolved INTEGER NOT NULL,
      satisfaction_rating INTEGER NOT NULL,
      confirmation_comments TEXT,
      issues_remaining TEXT,
      would_recommend INTEGER,
      needs_followup INTEGER NOT NULL DEFAULT 0,
      confirmation_status TEXT NOT NULL,
      reopened_at TEXT,
      reopen_reason TEXT,
      confirmed_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  
  // 7. Staff Fake Resolution Metrics table
  console.log("  Creating staff_fake_resolution_metrics...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS staff_fake_resolution_metrics (
      id TEXT PRIMARY KEY,
      staff_user_id TEXT NOT NULL UNIQUE,
      average_resolution_time INTEGER,
      suspiciously_fast_count INTEGER NOT NULL DEFAULT 0,
      generic_response_count INTEGER NOT NULL DEFAULT 0,
      missing_proof_count INTEGER NOT NULL DEFAULT 0,
      rejected_by_admin_count INTEGER NOT NULL DEFAULT 0,
      user_complaint_reopened_count INTEGER NOT NULL DEFAULT 0,
      total_resolutions INTEGER NOT NULL DEFAULT 0,
      admin_approved_count INTEGER NOT NULL DEFAULT 0,
      user_confirmed_count INTEGER NOT NULL DEFAULT 0,
      suspicion_score INTEGER NOT NULL DEFAULT 0,
      trust_score INTEGER NOT NULL DEFAULT 100,
      is_flagged INTEGER NOT NULL DEFAULT 0,
      flag_reason TEXT,
      flagged_at TEXT,
      last_reviewed_by_admin_id TEXT,
      last_reviewed_at TEXT,
      updated_at TEXT NOT NULL
    );
  `);
  
  // 8. Proof of Work Files table
  console.log("  Creating proof_of_work_files...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS proof_of_work_files (
      id TEXT PRIMARY KEY,
      work_evidence_id TEXT NOT NULL,
      complaint_id TEXT NOT NULL,
      staff_user_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      description TEXT,
      capture_date TEXT,
      geo_location TEXT,
      is_verified INTEGER NOT NULL DEFAULT 0,
      verification_notes TEXT,
      uploaded_at TEXT NOT NULL
    );
  `);
  
  console.log("✅ All verification tables created successfully");
  
  // Verify the tables
  console.log("\n📊 Verification:");
  const tables = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    AND name LIKE '%resolution%' OR name LIKE '%checklist%' OR name LIKE '%timeline%'
    ORDER BY name
  `).all();
  
  console.log(`   Total verification-related tables: ${tables.length}`);
  tables.forEach((row: any) => {
    console.log(`   - ${row.name}`);
  });
  
  console.log("\n🎉 Verification system tables are ready!");
  console.log("   You can now submit enhanced resolutions with full tracking.");
  
} catch (error) {
  console.error("\n❌ Error:", error);
  process.exit(1);
} finally {
  db.close();
}

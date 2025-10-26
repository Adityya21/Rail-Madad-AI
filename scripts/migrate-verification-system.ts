import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "sqlite.db");
const db = new Database(dbPath);

console.log("🔄 Starting Verification System Migration...");

try {
  // Enable foreign keys
  db.exec("PRAGMA foreign_keys = ON;");

  // 1. Create resolutionWorkEvidence table
  console.log("📋 Creating resolutionWorkEvidence table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolutionWorkEvidence (
      id TEXT PRIMARY KEY NOT NULL,
      complaintId TEXT NOT NULL,
      staffUserId TEXT NOT NULL,
      resolutionDescription TEXT NOT NULL,
      actionTaken TEXT NOT NULL,
      referenceId TEXT,
      hasProof INTEGER DEFAULT 0 NOT NULL,
      timeSpentMinutes INTEGER NOT NULL,
      categoryChecklist TEXT,
      checklistItemsChecked TEXT,
      isSuspiciouslyFast INTEGER DEFAULT 0 NOT NULL,
      suspicionScore INTEGER DEFAULT 0 NOT NULL,
      suspicionReasons TEXT,
      isVerified INTEGER DEFAULT 0 NOT NULL,
      verifiedByAdminId TEXT,
      verifiedAt TEXT,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (staffUserId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (verifiedByAdminId) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // 2. Create resolutionChecklists table
  console.log("📋 Creating resolutionChecklists table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolutionChecklists (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT NOT NULL,
      checklistName TEXT NOT NULL,
      description TEXT,
      items TEXT NOT NULL,
      isActive INTEGER DEFAULT 1 NOT NULL,
      displayOrder INTEGER DEFAULT 0 NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL
    );
  `);

  // 3. Create staffChecklistCompletions table
  console.log("📋 Creating staffChecklistCompletions table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS staffChecklistCompletions (
      id TEXT PRIMARY KEY NOT NULL,
      complaintId TEXT NOT NULL,
      staffUserId TEXT NOT NULL,
      checklistId TEXT NOT NULL,
      completedItems TEXT NOT NULL,
      totalItems INTEGER NOT NULL,
      completionPercentage INTEGER DEFAULT 0 NOT NULL,
      notes TEXT,
      completedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (staffUserId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (checklistId) REFERENCES resolutionChecklists(id) ON DELETE CASCADE
    );
  `);

  // 4. Create adminApprovalRecords table
  console.log("📋 Creating adminApprovalRecords table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS adminApprovalRecords (
      id TEXT PRIMARY KEY NOT NULL,
      complaintId TEXT NOT NULL,
      workEvidenceId TEXT,
      resolutionSubmissionId TEXT,
      adminUserId TEXT NOT NULL,
      decision TEXT NOT NULL,
      adminComments TEXT,
      reasonForRejection TEXT,
      suggestedImprovements TEXT,
      resolutionQualityRating INTEGER,
      wasProofAdequate INTEGER,
      wasTimeSpentReasonable INTEGER,
      reviewTimeMinutes INTEGER,
      decisionAt TEXT DEFAULT (datetime('now')) NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (workEvidenceId) REFERENCES resolutionWorkEvidence(id) ON DELETE SET NULL,
      FOREIGN KEY (resolutionSubmissionId) REFERENCES resolutionSubmissions(id) ON DELETE SET NULL,
      FOREIGN KEY (adminUserId) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 5. Create userConfirmations table
  console.log("📋 Creating userConfirmations table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS userConfirmations (
      id TEXT PRIMARY KEY NOT NULL,
      complaintId TEXT NOT NULL,
      userId TEXT NOT NULL,
      isSatisfied INTEGER NOT NULL,
      satisfactionRating INTEGER,
      userComments TEXT,
      issueStillExists INTEGER DEFAULT 0 NOT NULL,
      requestReopenReason TEXT,
      reopenedByAdmin INTEGER DEFAULT 0 NOT NULL,
      confirmedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 6. Create complaintActivityTimeline table
  console.log("📋 Creating complaintActivityTimeline table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS complaintActivityTimeline (
      id TEXT PRIMARY KEY NOT NULL,
      complaintId TEXT NOT NULL,
      activityType TEXT NOT NULL,
      actorId TEXT NOT NULL,
      actorRole TEXT NOT NULL,
      description TEXT NOT NULL,
      metadata TEXT,
      previousStatus TEXT,
      newStatus TEXT,
      isVisibleToPassenger INTEGER DEFAULT 1 NOT NULL,
      isVisibleToStaff INTEGER DEFAULT 1 NOT NULL,
      timestamp TEXT DEFAULT (datetime('now')) NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (actorId) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 7. Create resolutionTimeTracking table
  console.log("📋 Creating resolutionTimeTracking table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolutionTimeTracking (
      id TEXT PRIMARY KEY NOT NULL,
      complaintId TEXT NOT NULL,
      staffUserId TEXT NOT NULL,
      assignedAt TEXT,
      firstViewedAt TEXT,
      startedWorkAt TEXT,
      resolutionSubmittedAt TEXT,
      adminReviewStartedAt TEXT,
      adminApprovedAt TEXT,
      userConfirmedAt TEXT,
      closedAt TEXT,
      responseTime INTEGER,
      activeWorkTime INTEGER,
      reviewTime INTEGER,
      totalResolutionTime INTEGER,
      slaBreached INTEGER DEFAULT 0 NOT NULL,
      slaBreachReason TEXT,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (staffUserId) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 8. Create staffFakeResolutionMetrics table
  console.log("📋 Creating staffFakeResolutionMetrics table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS staffFakeResolutionMetrics (
      id TEXT PRIMARY KEY NOT NULL,
      staffUserId TEXT NOT NULL UNIQUE,
      totalResolutions INTEGER DEFAULT 0 NOT NULL,
      suspiciousFastCount INTEGER DEFAULT 0 NOT NULL,
      genericResponseCount INTEGER DEFAULT 0 NOT NULL,
      missingProofCount INTEGER DEFAULT 0 NOT NULL,
      rejectedByAdminCount INTEGER DEFAULT 0 NOT NULL,
      adminApprovedCount INTEGER DEFAULT 0 NOT NULL,
      averageSuspicionScore INTEGER DEFAULT 0 NOT NULL,
      trustScore INTEGER DEFAULT 50 NOT NULL,
      suspicionScore INTEGER DEFAULT 0 NOT NULL,
      isFlagged INTEGER DEFAULT 0 NOT NULL,
      flagReason TEXT,
      flaggedAt TEXT,
      lastFlagReviewedAt TEXT,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (staffUserId) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 9. Create proofOfWorkFiles table
  console.log("📋 Creating proofOfWorkFiles table...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS proofOfWorkFiles (
      id TEXT PRIMARY KEY NOT NULL,
      workEvidenceId TEXT NOT NULL,
      complaintId TEXT NOT NULL,
      uploadedByUserId TEXT NOT NULL,
      fileName TEXT NOT NULL,
      fileType TEXT NOT NULL,
      fileSize INTEGER NOT NULL,
      fileUrl TEXT NOT NULL,
      description TEXT,
      isVerified INTEGER DEFAULT 0 NOT NULL,
      verifiedByAdminId TEXT,
      verifiedAt TEXT,
      uploadedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')) NOT NULL,
      updatedAt TEXT DEFAULT (datetime('now')) NOT NULL,
      FOREIGN KEY (workEvidenceId) REFERENCES resolutionWorkEvidence(id) ON DELETE CASCADE,
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE,
      FOREIGN KEY (uploadedByUserId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (verifiedByAdminId) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Create indexes for performance
  console.log("🔍 Creating indexes...");

  // resolutionWorkEvidence indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_work_evidence_complaint ON resolutionWorkEvidence(complaintId);
    CREATE INDEX IF NOT EXISTS idx_work_evidence_staff ON resolutionWorkEvidence(staffUserId);
    CREATE INDEX IF NOT EXISTS idx_work_evidence_suspicious ON resolutionWorkEvidence(isSuspiciouslyFast);
    CREATE INDEX IF NOT EXISTS idx_work_evidence_verified ON resolutionWorkEvidence(isVerified);
  `);

  // resolutionChecklists indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_checklist_category ON resolutionChecklists(category);
    CREATE INDEX IF NOT EXISTS idx_checklist_active ON resolutionChecklists(isActive);
  `);

  // staffChecklistCompletions indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_checklist_completion_complaint ON staffChecklistCompletions(complaintId);
    CREATE INDEX IF NOT EXISTS idx_checklist_completion_staff ON staffChecklistCompletions(staffUserId);
  `);

  // adminApprovalRecords indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_approval_complaint ON adminApprovalRecords(complaintId);
    CREATE INDEX IF NOT EXISTS idx_approval_admin ON adminApprovalRecords(adminUserId);
    CREATE INDEX IF NOT EXISTS idx_approval_decision ON adminApprovalRecords(decision);
  `);

  // userConfirmations indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_confirmation_complaint ON userConfirmations(complaintId);
    CREATE INDEX IF NOT EXISTS idx_confirmation_user ON userConfirmations(userId);
    CREATE INDEX IF NOT EXISTS idx_confirmation_satisfied ON userConfirmations(isSatisfied);
  `);

  // complaintActivityTimeline indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_activity_complaint ON complaintActivityTimeline(complaintId);
    CREATE INDEX IF NOT EXISTS idx_activity_actor ON complaintActivityTimeline(actorId);
    CREATE INDEX IF NOT EXISTS idx_activity_type ON complaintActivityTimeline(activityType);
    CREATE INDEX IF NOT EXISTS idx_activity_timestamp ON complaintActivityTimeline(timestamp DESC);
  `);

  // resolutionTimeTracking indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_time_tracking_complaint ON resolutionTimeTracking(complaintId);
    CREATE INDEX IF NOT EXISTS idx_time_tracking_staff ON resolutionTimeTracking(staffUserId);
    CREATE INDEX IF NOT EXISTS idx_time_tracking_sla ON resolutionTimeTracking(slaBreached);
  `);

  // staffFakeResolutionMetrics indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_fake_metrics_staff ON staffFakeResolutionMetrics(staffUserId);
    CREATE INDEX IF NOT EXISTS idx_fake_metrics_flagged ON staffFakeResolutionMetrics(isFlagged);
    CREATE INDEX IF NOT EXISTS idx_fake_metrics_trust ON staffFakeResolutionMetrics(trustScore);
  `);

  // proofOfWorkFiles indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_proof_work_evidence ON proofOfWorkFiles(workEvidenceId);
    CREATE INDEX IF NOT EXISTS idx_proof_complaint ON proofOfWorkFiles(complaintId);
    CREATE INDEX IF NOT EXISTS idx_proof_uploader ON proofOfWorkFiles(uploadedByUserId);
  `);

  console.log("✅ Verification System Migration completed successfully!");
  console.log("\n📊 Tables created:");
  console.log("   1. resolutionWorkEvidence - Stores proof of work");
  console.log("   2. resolutionChecklists - Category-specific checklists");
  console.log("   3. staffChecklistCompletions - Checklist completion tracking");
  console.log("   4. adminApprovalRecords - Admin review decisions");
  console.log("   5. userConfirmations - Passenger satisfaction feedback");
  console.log("   6. complaintActivityTimeline - Complete audit trail");
  console.log("   7. resolutionTimeTracking - Time metrics with SLA tracking");
  console.log("   8. staffFakeResolutionMetrics - Suspicious behavior tracking");
  console.log("   9. proofOfWorkFiles - Uploaded proof files");
  console.log("\n✨ All indexes created for optimal performance!");

} catch (error) {
  console.error("❌ Migration failed:", error);
  process.exit(1);
} finally {
  db.close();
}

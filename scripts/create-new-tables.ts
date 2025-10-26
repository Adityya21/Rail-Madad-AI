import { db } from '../db';
import { sql } from 'drizzle-orm';

async function createNewTables() {
  console.log('🔧 Creating new tables for enhanced features...');
  
  try {
    // Create inspection_checklists table
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS inspection_checklists (
        id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
        department_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL CHECK (category IN ('cleanliness', 'food_quality', 'staff_behavior', 'security', 'facilities', 'delay', 'technical', 'booking', 'refund', 'other')),
        checklist_items TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
    console.log('✅ Created inspection_checklists table');

    // Create inspection_reports table
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS inspection_reports (
        id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
        complaint_id TEXT NOT NULL,
        checklist_id TEXT NOT NULL,
        inspector_user_id TEXT NOT NULL,
        inspection_results TEXT NOT NULL,
        overall_score INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending_admin_review' CHECK (status IN ('pending_admin_review', 'approved', 'rejected', 'requires_reinspection')),
        inspector_notes TEXT,
        admin_notes TEXT,
        admin_user_id TEXT,
        is_complaint_resolved INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        reviewed_at TEXT
      )
    `);
    console.log('✅ Created inspection_reports table');

    // Create task_assignments table
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS task_assignments (
        id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
        complaint_id TEXT NOT NULL,
        assigned_by_user_id TEXT NOT NULL,
        assigned_to_user_id TEXT NOT NULL,
        previous_assigned_user_id TEXT,
        task_description TEXT,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
        due_date TEXT,
        status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'cancelled')),
        assignment_notes TEXT,
        completion_notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        completed_at TEXT
      )
    `);
    console.log('✅ Created task_assignments table');

    console.log('✅ All new tables created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  }
}

if (require.main === module) {
  createNewTables()
    .then(() => {
      console.log('🎉 Table creation completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Table creation failed:', error);
      process.exit(1);
    });
}

export { createNewTables };
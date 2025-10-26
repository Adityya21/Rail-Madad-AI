#!/usr/bin/env tsx

import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { sql } from "drizzle-orm";

// Initialize SQLite database
const sqlite = new Database("demo.db");
const db = drizzle(sqlite);

async function fixDatabaseSchema() {
  console.log("🔧 Fixing database schema...");

  try {
    // Create user_tracking_events table
    console.log("📊 Creating user_tracking_events table...");
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS "user_tracking_events" (
        "id" text PRIMARY KEY NOT NULL,
        "session_id" text NOT NULL,
        "user_id" text,
        "event_type" text NOT NULL CHECK(event_type IN ('page_visit', 'complaint_start', 'complaint_submit', 'form_abandon', 'field_focus', 'field_blur')),
        "route_path" text NOT NULL,
        "user_agent" text,
        "ip_address" text,
        "referrer" text,
        "metadata" text,
        "timestamp" text NOT NULL DEFAULT (datetime('now'))
      )
    `);
    console.log("✅ Created user_tracking_events table");

    // Create chat_interactions table
    console.log("💬 Creating chat_interactions table...");
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS "chat_interactions" (
        "id" text PRIMARY KEY NOT NULL,
        "session_id" text NOT NULL,
        "user_id" text,
        "complaint_id" text,
        "message_type" text NOT NULL CHECK(message_type IN ('user', 'bot')),
        "message" text NOT NULL,
        "intent" text,
        "confidence" real,
        "response_time" integer,
        "gemini_tokens_used" integer,
        "created_at" text NOT NULL DEFAULT (datetime('now'))
      )
    `);
    console.log("✅ Created chat_interactions table");

    // Create performance_metrics table
    console.log("📈 Creating performance_metrics table...");
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS "performance_metrics" (
        "id" text PRIMARY KEY NOT NULL,
        "route" text NOT NULL,
        "method" text NOT NULL,
        "response_time_ms" integer NOT NULL,
        "status_code" integer NOT NULL,
        "user_id" text,
        "timestamp" text NOT NULL DEFAULT (datetime('now'))
      )
    `);
    console.log("✅ Created performance_metrics table");

    // Check if complaint_id column exists in complaints table
    console.log("🔍 Checking complaints table schema...");
    const tableInfo = sqlite.prepare("PRAGMA table_info(complaints)").all() as any[];
    const hasComplaintIdColumn = tableInfo.some((col: any) => col.name === 'complaint_id');
    
    if (!hasComplaintIdColumn) {
      console.log("➕ Adding complaint_id column to complaints table...");
      await db.run(sql`
        ALTER TABLE complaints ADD COLUMN complaint_id text
      `);
      
      // Update existing complaints with auto-generated complaint IDs
      console.log("🔄 Updating existing complaints with complaint IDs...");
      await db.run(sql`
        UPDATE complaints 
        SET complaint_id = 'RM' || substr('000000' || ABS(RANDOM() % 1000000), -6, 6)
        WHERE complaint_id IS NULL
      `);
      
      // Make complaint_id unique and not null for future records
      await db.run(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_complaints_complaint_id ON complaints(complaint_id)
      `);
      
      console.log("✅ Added complaint_id column and updated existing data");
    } else {
      console.log("✅ complaint_id column already exists");
    }

    // Add indexes for performance
    console.log("📇 Adding database indexes...");
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_user_tracking_events_session ON user_tracking_events(session_id)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_user_tracking_events_user ON user_tracking_events(user_id)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_user_tracking_events_event_type ON user_tracking_events(event_type)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_user_tracking_events_timestamp ON user_tracking_events(timestamp)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_chat_interactions_session ON chat_interactions(session_id)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_performance_metrics_route ON performance_metrics(route)`);
    console.log("✅ Added database indexes");

    console.log("\n🎉 Database schema fix completed successfully!");
    console.log("✅ user_tracking_events table created");
    console.log("✅ chat_interactions table created"); 
    console.log("✅ performance_metrics table created");
    console.log("✅ complaint_id column verified/added");
    console.log("✅ Database indexes added");

  } catch (error) {
    console.error("❌ Error fixing database schema:", error);
    process.exit(1);
  } finally {
    sqlite.close();
  }
}

// Run the fix
fixDatabaseSchema().catch(console.error);
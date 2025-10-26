#!/usr/bin/env node

/**
 * Database Migration: Add userFeedback table
 * Run this script to add the userFeedback table to your database
 */

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database path - adjust as needed
const dbPath = path.join(__dirname, '../demo.db');

console.log('Adding userFeedback table to database...');
console.log('Database path:', dbPath);

try {
  const db = new Database(dbPath);

  // Create userFeedback table
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS user_feedback (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      complaint_id TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'overall' CHECK (category IN ('resolution_quality', 'response_time', 'communication', 'overall')),
      metadata TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `;

  db.exec(createTableSQL);

  // Create indexes for better performance
  const createIndexesSQL = `
    CREATE INDEX IF NOT EXISTS idx_user_feedback_user_id ON user_feedback(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_feedback_complaint_id ON user_feedback(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_user_feedback_created_at ON user_feedback(created_at);
  `;

  db.exec(createIndexesSQL);

  console.log('✅ Successfully created userFeedback table and indexes');

  // Check if table exists and show structure
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='user_feedback'").all();
  if (tables.length > 0) {
    console.log('✅ Verified: userFeedback table exists');
    
    // Show table schema
    const schema = db.prepare("PRAGMA table_info(user_feedback)").all();
    console.log('\n📋 Table schema:');
    schema.forEach((column: any) => {
      console.log(`  - ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.dflt_value ? `DEFAULT ${column.dflt_value}` : ''}`);
    });
  }

  db.close();
  console.log('\n🎉 Migration completed successfully!');

} catch (error) {
  console.error('❌ Error during migration:', error);
  process.exit(1);
}
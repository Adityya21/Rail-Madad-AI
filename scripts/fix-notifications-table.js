#!/usr/bin/env node

/**
 * Database Migration: Add metadata column to notifications table
 */

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../demo.db');

console.log('Fixing notifications table...');
console.log('Database path:', dbPath);

try {
  const db = new Database(dbPath);

  // First check if metadata column already exists
  const tableInfo = db.prepare("PRAGMA table_info(notifications)").all();
  console.log('\n📋 Current notifications table schema:');
  tableInfo.forEach((column) => {
    console.log(`  - ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.dflt_value ? `DEFAULT ${column.dflt_value}` : ''}`);
  });

  const hasMetadataColumn = tableInfo.some(column => column.name === 'metadata');

  if (!hasMetadataColumn) {
    console.log('\n🔧 Adding metadata column to notifications table...');
    
    // Add metadata column
    const addColumnSQL = `
      ALTER TABLE notifications 
      ADD COLUMN metadata TEXT;
    `;

    db.exec(addColumnSQL);
    console.log('✅ Successfully added metadata column');
  } else {
    console.log('\n✅ metadata column already exists in notifications table');
  }

  // Verify the change
  const updatedTableInfo = db.prepare("PRAGMA table_info(notifications)").all();
  console.log('\n📋 Updated notifications table schema:');
  updatedTableInfo.forEach((column) => {
    console.log(`  - ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.dflt_value ? `DEFAULT ${column.dflt_value}` : ''}`);
  });

  db.close();
  console.log('\n🎉 Migration completed successfully!');

} catch (error) {
  console.error('❌ Error during migration:', error);
  process.exit(1);
}
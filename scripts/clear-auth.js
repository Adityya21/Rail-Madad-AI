#!/usr/bin/env node

const { createConnection } = require('better-sqlite3');
const path = require('path');

/**
 * Clear all authentication tokens and force manual login
 * This script should be run on startup to ensure no automatic login
 */
async function clearAuthTokens() {
  try {
    console.log('🧹 Clearing authentication tokens...');
    
    // Clear SQLite database sessions if they exist
    const dbPath = path.join(process.cwd(), 'demo.db');
    
    try {
      const db = createConnection(dbPath);
      
      // Clear any persistent sessions or tokens from database
      // Note: We don't store tokens in DB but clearing any session data
      db.exec(`
        DELETE FROM user_sessions WHERE 1=1;
        DELETE FROM auth_tokens WHERE 1=1;
      `);
      
      db.close();
      console.log('✅ Database auth data cleared');
    } catch (dbError) {
      // DB might not exist or have these tables, which is fine
      console.log('ℹ️  No database auth data to clear');
    }
    
    console.log('✅ Authentication cleared - manual login required');
    console.log('🔐 Users must log in manually to access the system');
    
  } catch (error) {
    console.error('❌ Error clearing auth tokens:', error.message);
  }
}

if (require.main === module) {
  clearAuthTokens();
}

module.exports = clearAuthTokens;
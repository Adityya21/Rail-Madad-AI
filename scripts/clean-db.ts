import { sqlite } from '../db/index';

async function cleanDatabase() {
  try {
    console.log("🧹 Cleaning database...");

    // Tables to clean in order (reverse of dependencies)
    const tables = [
      'ai_logs',
      'audit_logs', 
      'analytics_events',
      'ai_feedback',
      'notifications',
      'complaint_updates',
      'complaint_attachments',
      'complaints',
      'categories',
      'departments',
      'users'
    ];

    for (const table of tables) {
      try {
        sqlite.exec(`DELETE FROM ${table}`);
        console.log(`✅ Cleaned table: ${table}`);
      } catch (error: any) {
        if (error.code === 'SQLITE_ERROR' && error.message.includes('no such table')) {
          console.log(`⚠️  Table ${table} does not exist, skipping...`);
        } else {
          console.error(`❌ Error cleaning table ${table}:`, error.message);
        }
      }
    }

    console.log("✅ Database cleaning completed!");
    console.log("📝 All existing data removed. You can now register new users.");

    sqlite.close();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error cleaning database:", error);
    sqlite.close();
    process.exit(1);
  }
}

cleanDatabase();
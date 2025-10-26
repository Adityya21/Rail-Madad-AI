import { db, client } from '../db/index';

async function resetDatabase() {
  try {
    console.log("🔄 Resetting database...");

    // Drop all tables in correct order (reverse of dependency)
    await client`DROP TABLE IF EXISTS ai_logs CASCADE`;
    await client`DROP TABLE IF EXISTS audit_logs CASCADE`;
    await client`DROP TABLE IF EXISTS analytics_events CASCADE`;
    await client`DROP TABLE IF EXISTS ai_feedback CASCADE`;
    await client`DROP TABLE IF EXISTS notifications CASCADE`;
    await client`DROP TABLE IF EXISTS complaint_updates CASCADE`;
    await client`DROP TABLE IF EXISTS complaint_attachments CASCADE`;
    await client`DROP TABLE IF EXISTS staff_departments CASCADE`;
    await client`DROP TABLE IF EXISTS complaints CASCADE`;
    await client`DROP TABLE IF EXISTS categories CASCADE`;
    await client`DROP TABLE IF EXISTS departments CASCADE`;
    await client`DROP TABLE IF EXISTS users CASCADE`;
    
    // Drop enums
    await client`DROP TYPE IF EXISTS user_role CASCADE`;
    await client`DROP TYPE IF EXISTS complaint_status CASCADE`;
    await client`DROP TYPE IF EXISTS complaint_priority CASCADE`;
    await client`DROP TYPE IF EXISTS complaint_category CASCADE`;
    await client`DROP TYPE IF EXISTS notification_type CASCADE`;
    await client`DROP TYPE IF EXISTS sentiment CASCADE`;

    console.log("✅ All tables dropped successfully");
    
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error resetting database:", error);
    await client.end();
    process.exit(1);
  }
}

resetDatabase();
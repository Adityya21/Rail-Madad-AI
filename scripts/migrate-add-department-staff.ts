import { sqlite, db } from "../db";
import { users, departments } from "../db/schema";
import { eq } from "drizzle-orm";

async function run() {
  try {
    console.log("🚧 Creating department_staff table if missing...");
    sqlite.exec(`CREATE TABLE IF NOT EXISTS department_staff (
      id TEXT PRIMARY KEY,
      department_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      is_active INTEGER DEFAULT 1 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);

    console.log("✅ Ensured department_staff table exists");

    console.log("🔎 Looking up staff users and departments...");
    const staffUsers = await db.select().from(users).where(eq(users.role, 'staff'));
    const allDepts = await db.select().from(departments);

    const customerService = allDepts.find(d => d.name === 'Customer Service') || allDepts[0];

    if (!customerService) {
      console.log("⚠️ No departments found. Please seed departments first (npm run db:setup). Exiting.");
      process.exit(0);
    }

    if (staffUsers.length === 0) {
      console.log("⚠️ No staff users found to map. You can still create mappings later.");
      process.exit(0);
    }

    console.log(`🧭 Mapping ${staffUsers.length} staff user(s) to department: ${customerService.name}`);
    for (const u of staffUsers) {
      // Use INSERT OR IGNORE to avoid duplicates
      sqlite.exec(`INSERT OR IGNORE INTO department_staff (id, department_id, user_id, is_active, created_at, updated_at)
        VALUES (hex(randomblob(16)), '${customerService.id}', '${u.id}', 1, datetime('now'), datetime('now'))`);
    }

    console.log("✅ Migration completed successfully.");
  } catch (e) {
    console.error("❌ Migration failed:", e);
    process.exit(1);
  }
}

run();

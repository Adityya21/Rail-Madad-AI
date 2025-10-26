import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "sqlite.db");
const db = new Database(dbPath);

console.log("📊 Checking database users...\n");

try {
  const users = db.prepare(`
    SELECT id, email, firstName, lastName, role, isActive, emailVerified 
    FROM users 
    LIMIT 10
  `).all();

  if (users.length === 0) {
    console.log("❌ No users found in database!");
    console.log("\n💡 You need to register a user first.");
    console.log("   Go to http://localhost:3000/auth/signup to create an account.");
  } else {
    console.log(`✅ Found ${users.length} user(s):\n`);
    users.forEach((user: any) => {
      console.log(`📧 Email: ${user.email}`);
      console.log(`   Name: ${user.firstName} ${user.lastName}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Active: ${user.isActive ? '✅ Yes' : '❌ No'}`);
      console.log(`   Email Verified: ${user.emailVerified ? '✅ Yes' : '❌ No'}`);
      console.log('');
    });
  }

  // Check password hash format
  const userWithPassword = db.prepare(`
    SELECT email, password FROM users LIMIT 1
  `).get() as any;

  if (userWithPassword) {
    console.log("🔐 Password hash format check:");
    console.log(`   Email: ${userWithPassword.email}`);
    console.log(`   Hash starts with: ${userWithPassword.password.substring(0, 7)}`);
    console.log(`   Hash length: ${userWithPassword.password.length}`);
    console.log(`   Expected: Should start with $2a$ or $2b$ (bcrypt format)`);
    console.log(`   Expected length: 60 characters`);
  }

} catch (error) {
  console.error("❌ Error checking database:", error);
} finally {
  db.close();
}

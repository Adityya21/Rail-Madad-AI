import { db, sqlite } from "../db";
import { users, categories, departments, complaints } from "../db/schema";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function verifyAndFixDatabase() {
  console.log("🔍 Rail Madad Database Verification & Fix");
  console.log("==========================================\n");

  try {
    // Test basic database connectivity
    console.log("1️⃣ Testing database connectivity...");
    const testQuery = sqlite.prepare("SELECT 1 as test").get();
    console.log("✅ Database connection successful:", testQuery);

    // Check if tables exist
    console.log("\n2️⃣ Checking table structure...");
    const tables = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `).all();
    
    console.log("📋 Existing tables:", tables.map((t: any) => t.name).join(", "));

    // Check users table
    console.log("\n3️⃣ Checking users...");
    const allUsers = await db.select().from(users);
    console.log(`👥 Found ${allUsers.length} users:`);
    allUsers.forEach(user => {
      console.log(`   • ${user.email} (${user.role}) - ${user.firstName} ${user.lastName}`);
    });

    // If no users exist, create a test user
    if (allUsers.length === 0) {
      console.log("\n⚠️  No users found. Creating a test passenger user...");
      const hashedPassword = await bcrypt.hash("password123", 10);
      
      const newUser = await db.insert(users).values({
        email: "passenger@test.com",
        password: hashedPassword,
        firstName: "Test",
        lastName: "Passenger",
        role: "passenger",
        isActive: true,
        emailVerified: true,
      }).returning();
      
      console.log("✅ Created test user:", newUser[0].email);
    }

    // Check categories
    console.log("\n4️⃣ Checking categories...");
    const allCategories = await db.select().from(categories);
    console.log(`📂 Found ${allCategories.length} categories:`);
    allCategories.forEach(cat => {
      console.log(`   • ${cat.name} (ID: ${cat.id})`);
    });

    if (allCategories.length === 0) {
      console.log("⚠️  No categories found. This might cause issues with complaints.");
    }

    // Check departments
    console.log("\n5️⃣ Checking departments...");
    const allDepartments = await db.select().from(departments);
    console.log(`🏢 Found ${allDepartments.length} departments:`);
    allDepartments.forEach(dept => {
      console.log(`   • ${dept.name} (ID: ${dept.id})`);
    });

    // Check complaints
    console.log("\n6️⃣ Checking complaints...");
    const allComplaints = await db.select({
      id: complaints.id,
      title: complaints.title,
      status: complaints.status,
      userId: complaints.userId,
      createdAt: complaints.createdAt
    }).from(complaints);
    
    console.log(`📋 Found ${allComplaints.length} complaints:`);
    allComplaints.slice(0, 5).forEach((complaint, idx) => {
      console.log(`   ${idx + 1}. ${complaint.title}`);
      console.log(`      ID: ${complaint.id}`);
      console.log(`      Status: ${complaint.status}`);
      console.log(`      User ID: ${complaint.userId}`);
      console.log("");
    });

    if (allComplaints.length > 5) {
      console.log(`   ... and ${allComplaints.length - 5} more complaints`);
    }

    // Test authentication with existing user
    console.log("\n7️⃣ Testing user authentication...");
    if (allUsers.length > 0) {
      const testUser = allUsers[0];
      console.log(`🔐 Testing login for: ${testUser.email}`);
      
      // Try to authenticate (this tests the bcrypt comparison)
      const passwordTest = await bcrypt.compare("password123", testUser.password);
      console.log(`🔑 Password test result: ${passwordTest ? "✅ PASS" : "❌ FAIL"}`);
      
      if (!passwordTest) {
        console.log("⚠️  Password might not match. Consider updating it.");
        console.log("   Run: npm run db:reset-password");
      }
    }

    // Database integrity check
    console.log("\n8️⃣ Database integrity check...");
    const integrityCheck = sqlite.prepare("PRAGMA integrity_check").get();
    console.log("🔍 Integrity check result:", integrityCheck);

    // Final summary
    console.log("\n" + "=".repeat(50));
    console.log("📊 SUMMARY:");
    console.log(`   Users: ${allUsers.length}`);
    console.log(`   Categories: ${allCategories.length}`);
    console.log(`   Departments: ${allDepartments.length}`);
    console.log(`   Complaints: ${allComplaints.length}`);
    console.log(`   Database: SQLite (${process.cwd()}/demo.db)`);
    
    console.log("\n✅ Database verification completed successfully!");
    
    if (allUsers.length > 0 && allComplaints.length > 0) {
      console.log("\n🎉 Your database is ready!");
      console.log(`   You can login with: ${allUsers[0].email}`);
      console.log("   Password: password123 (or the one you set)");
      console.log("\n🚀 Start the app with: npm run dev");
    } else if (allUsers.length === 0) {
      console.log("\n⚠️  Run 'npm run db:setup' first to create users and categories");
    } else if (allComplaints.length === 0) {
      console.log("\n💡 Run 'npm run db:add-samples' to create sample complaints");
    }

  } catch (error) {
    console.error("\n❌ Database verification failed:", error);
    console.error("\n🔧 Troubleshooting:");
    console.error("   1. Check if demo.db exists");
    console.error("   2. Run: npm run db:setup");
    console.error("   3. Check file permissions");
  }
}

// Run the verification
verifyAndFixDatabase()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
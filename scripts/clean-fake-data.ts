import { db } from "../db";
import { complaints, users } from "../db/schema";
import { eq, and } from "drizzle-orm";

async function cleanFakeData() {
  console.log("🧹 Cleaning fake complaint data...");
  console.log("=====================================\n");

  try {
    // First, let's see what complaints exist
    console.log("1️⃣ Checking existing complaints...");
    const allComplaints = await db.select({
      id: complaints.id,
      title: complaints.title,
      status: complaints.status,
      userId: complaints.userId,
      createdAt: complaints.createdAt
    }).from(complaints);

    console.log(`📋 Found ${allComplaints.length} complaints:`);
    allComplaints.forEach((complaint, idx) => {
      console.log(`   ${idx + 1}. ${complaint.title} (${complaint.status})`);
      console.log(`      ID: ${complaint.id}`);
    });

    if (allComplaints.length === 0) {
      console.log("✅ No complaints found - database is already clean!");
      return;
    }

    // Ask for confirmation (in a real scenario, but for automation, we'll clean all)
    console.log("\n2️⃣ Removing all sample complaints...");
    
    // Delete all complaints
    const deletedComplaints = await db.delete(complaints).returning();
    
    console.log(`✅ Successfully deleted ${deletedComplaints.length} complaints:`);
    deletedComplaints.forEach((complaint, idx) => {
      console.log(`   ${idx + 1}. ${complaint.title}`);
    });

    // Verify cleanup
    console.log("\n3️⃣ Verifying cleanup...");
    const remainingComplaints = await db.select().from(complaints);
    console.log(`📊 Remaining complaints: ${remainingComplaints.length}`);

    if (remainingComplaints.length === 0) {
      console.log("\n🎉 Database cleanup completed successfully!");
      console.log("📝 The database now contains:");
      
      // Show what's left
      const users_count = await db.select().from(users);
      console.log(`   👥 Users: ${users_count.length}`);
      console.log(`   📋 Complaints: 0`);
      
      console.log("\n✅ Your app is ready for real user data!");
      console.log("🚀 Users can now register and submit their own complaints.");
    } else {
      console.log("⚠️  Some complaints may still remain.");
    }

  } catch (error) {
    console.error("❌ Error during cleanup:", error);
    console.error("\n🔧 Troubleshooting:");
    console.error("   1. Make sure the database is accessible");
    console.error("   2. Check if any foreign key constraints are preventing deletion");
    console.error("   3. Run npm run db:verify to check database status");
  }
}

// Run the cleanup
cleanFakeData()
  .then(() => {
    console.log("\n🏁 Cleanup process completed.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
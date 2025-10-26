import { db, sqlite } from "../db";
import { users, categories, departments, complaints } from "../db/schema";
import { eq, desc } from "drizzle-orm";

async function viewDatabase() {
  console.log("🗄️  Rail Madad Database Viewer");
  console.log("===============================\n");

  try {
    // Database file info
    const dbPath = process.cwd() + "/demo.db";
    console.log(`📁 Database Location: ${dbPath}`);
    
    // Get database file size
    const fs = require('fs');
    if (fs.existsSync('./demo.db')) {
      const stats = fs.statSync('./demo.db');
      const fileSizeInBytes = stats.size;
      const fileSizeInKB = (fileSizeInBytes / 1024).toFixed(2);
      console.log(`📊 Database Size: ${fileSizeInKB} KB\n`);
    }

    // Show all tables
    console.log("📋 Database Tables:");
    console.log("===================");
    const tables = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `).all();
    
    tables.forEach((table: any, index) => {
      console.log(`${index + 1}. ${table.name}`);
    });
    console.log();

    // 1. USERS TABLE
    console.log("👥 USERS TABLE");
    console.log("================");
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    
    if (allUsers.length === 0) {
      console.log("❌ No users found");
    } else {
      console.log(`Total Users: ${allUsers.length}\n`);
      allUsers.forEach((user, index) => {
        console.log(`${index + 1}. ${user.firstName} ${user.lastName}`);
        console.log(`   📧 Email: ${user.email}`);
        console.log(`   👤 Role: ${user.role}`);
        console.log(`   ✅ Active: ${user.isActive ? 'Yes' : 'No'}`);
        console.log(`   📅 Created: ${new Date(user.createdAt).toLocaleString()}`);
        console.log(`   🆔 ID: ${user.id}\n`);
      });
    }

    // 2. CATEGORIES TABLE
    console.log("📂 CATEGORIES TABLE");
    console.log("===================");
    const allCategories = await db.select().from(categories);
    
    if (allCategories.length === 0) {
      console.log("❌ No categories found");
    } else {
      console.log(`Total Categories: ${allCategories.length}\n`);
      allCategories.forEach((category, index) => {
        console.log(`${index + 1}. ${category.name} (ID: ${category.id})`);
        if (category.description) {
          console.log(`   📝 Description: ${category.description}`);
        }
        console.log(`   ✅ Active: ${category.isActive ? 'Yes' : 'No'}`);
        console.log();
      });
    }

    // 3. DEPARTMENTS TABLE
    console.log("🏢 DEPARTMENTS TABLE");
    console.log("====================");
    const allDepartments = await db.select().from(departments);
    
    if (allDepartments.length === 0) {
      console.log("❌ No departments found");
    } else {
      console.log(`Total Departments: ${allDepartments.length}\n`);
      allDepartments.forEach((dept, index) => {
        console.log(`${index + 1}. ${dept.name}`);
        if (dept.description) {
          console.log(`   📝 Description: ${dept.description}`);
        }
        console.log(`   ✅ Active: ${dept.isActive ? 'Yes' : 'No'}`);
        console.log(`   🆔 ID: ${dept.id}\n`);
      });
    }

    // 4. COMPLAINTS TABLE
    console.log("📋 COMPLAINTS TABLE");
    console.log("===================");
    const allComplaints = await db
      .select({
        id: complaints.id,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        status: complaints.status,
        priority: complaints.priority,
        userId: complaints.userId,
        trainNumber: complaints.trainNumber,
        location: complaints.location,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .orderBy(desc(complaints.createdAt));
    
    if (allComplaints.length === 0) {
      console.log("❌ No complaints found");
    } else {
      console.log(`Total Complaints: ${allComplaints.length}\n`);
      
      // Status breakdown
      const statusCounts: Record<string, number> = {};
      allComplaints.forEach(complaint => {
        statusCounts[complaint.status] = (statusCounts[complaint.status] || 0) + 1;
      });
      
      console.log("📊 Status Breakdown:");
      Object.entries(statusCounts).forEach(([status, count]) => {
        const emoji = {
          'new': '🆕',
          'assigned': '👤',
          'in_progress': '⏳',
          'resolved': '✅',
          'closed': '🔒',
          'rejected': '❌'
        }[status] || '❓';
        console.log(`   ${emoji} ${status.replace('_', ' ').toUpperCase()}: ${count}`);
      });
      console.log();
      
      // Show recent complaints (max 5)
      console.log("🕐 Recent Complaints:");
      allComplaints.slice(0, 5).forEach((complaint, index) => {
        console.log(`\n${index + 1}. ${complaint.title}`);
        console.log(`   📝 Description: ${complaint.description.substring(0, 100)}${complaint.description.length > 100 ? '...' : ''}`);
        console.log(`   📂 Category: ${complaint.category}`);
        console.log(`   📊 Status: ${complaint.status} | Priority: ${complaint.priority}`);
        console.log(`   👤 User: ${complaint.userFirstName} ${complaint.userLastName} (${complaint.userEmail})`);
        if (complaint.trainNumber) {
          console.log(`   🚂 Train: ${complaint.trainNumber}`);
        }
        if (complaint.location) {
          console.log(`   📍 Location: ${complaint.location}`);
        }
        console.log(`   📅 Created: ${new Date(complaint.createdAt).toLocaleString()}`);
        console.log(`   🆔 ID: ${complaint.id}`);
      });
      
      if (allComplaints.length > 5) {
        console.log(`\n... and ${allComplaints.length - 5} more complaints`);
      }
    }

    // Database statistics
    console.log("\n" + "=".repeat(50));
    console.log("📊 DATABASE SUMMARY");
    console.log("=".repeat(50));
    console.log(`👥 Users: ${allUsers.length}`);
    console.log(`📂 Categories: ${allCategories.length}`);
    console.log(`🏢 Departments: ${allDepartments.length}`);
    console.log(`📋 Complaints: ${allComplaints.length}`);
    console.log(`📁 Database File: ${dbPath}`);
    console.log(`🌐 Drizzle Studio: https://local.drizzle.studio`);
    
    console.log("\n✅ Database view completed!");

  } catch (error) {
    console.error("❌ Error viewing database:", error);
    console.error("\n🔧 Troubleshooting:");
    console.error("   1. Make sure demo.db exists in the project root");
    console.error("   2. Run 'npm run db:verify' to check database health");
    console.error("   3. Check file permissions");
  }
}

// Run the database viewer
viewDatabase()
  .then(() => {
    console.log("\n💡 Tips:");
    console.log("   • Run 'npm run db:studio' for a web GUI");
    console.log("   • Run 'npm run db:verify' for health check");
    console.log("   • Run 'npm run db:view' anytime to see this summary");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
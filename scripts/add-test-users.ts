#!/usr/bin/env tsx

import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { users } from "../db/schema";
import bcrypt from "bcryptjs";

// Initialize SQLite database
const sqlite = new Database("demo.db");
const db = drizzle(sqlite);

async function addTestUsers() {
  console.log("👥 Adding test users...");

  try {
    const hashedPassword = await bcrypt.hash("password123", 12);

    const testUsers = [
      {
        email: "admin@railmadad.com",
        password: hashedPassword,
        firstName: "Admin",
        lastName: "User",
        role: "admin" as const,
        isActive: true,
        emailVerified: true
      },
      {
        email: "dhruv.mahalle@gmail.com",
        password: hashedPassword,
        firstName: "Dhruv",
        lastName: "Mahalle", 
        role: "passenger" as const,
        isActive: true,
        emailVerified: true
      },
      {
        email: "staff@railmadad.com",
        password: hashedPassword,
        firstName: "Railway",
        lastName: "Staff",
        role: "staff" as const,
        isActive: true,
        emailVerified: true
      }
    ];

    for (const user of testUsers) {
      try {
        await db.insert(users).values(user);
        console.log(`✅ Added user: ${user.email} (${user.role})`);
      } catch (error: any) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          console.log(`⚠️  User already exists: ${user.email}`);
        } else {
          console.error(`❌ Error adding user ${user.email}:`, error);
        }
      }
    }

    console.log("\n🎉 Test users setup completed!");
    console.log("🔑 Login credentials:");
    console.log("   Admin: admin@railmadad.com / password123");
    console.log("   Passenger: dhruv.mahalle@gmail.com / password123"); 
    console.log("   Staff: staff@railmadad.com / password123");

  } catch (error) {
    console.error("❌ Error adding test users:", error);
    process.exit(1);
  } finally {
    sqlite.close();
  }
}

// Run the function
addTestUsers().catch(console.error);
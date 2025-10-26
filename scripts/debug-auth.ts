#!/usr/bin/env tsx

/**
 * Debug script to check authentication issues
 * Run with: npx tsx scripts/debug-auth.ts
 */

import { db } from "../db/index";
import { users } from "../db/schema";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function debugAuthentication() {
  console.log("🔍 Debugging authentication issues...\n");

  try {
    // Get all users from database
    console.log("📋 Fetching all users from database...");
    const allUsers = await db.select().from(users);
    
    console.log(`Found ${allUsers.length} users in database:\n`);
    
    for (const user of allUsers) {
      console.log(`👤 User: ${user.email}`);
      console.log(`   Name: ${user.firstName} ${user.lastName}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Active: ${user.isActive}`);
      console.log(`   Email Verified: ${user.emailVerified}`);
      console.log(`   Created: ${user.createdAt}`);
      console.log(`   Password Hash: ${user.password.substring(0, 20)}...`);
      console.log("");
    }

    // Test specific login credentials
    console.log("🧪 Testing login credentials...\n");
    
    const testCredentials = [
      { email: "dhruv.mahalle@gmail.com", password: "password123", role: "passenger" },
      { email: "admin@railmadad.com", password: "admin123", role: "admin" },
      { email: "staff@railmadad.com", password: "staff123", role: "staff" }
    ];
    
    for (const cred of testCredentials) {
      console.log(`🔑 Testing login for: ${cred.email} (${cred.role})`);
      
      // Find user by email
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, cred.email))
        .limit(1);
      
      if (!user) {
        console.log(`   ❌ User not found in database`);
        continue;
      }
      
      console.log(`   ✅ User found in database`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   🏷️  Role: ${user.role}`);
      console.log(`   🔓 Active: ${user.isActive}`);
      
      // Test password comparison
      try {
        const isPasswordValid = await bcrypt.compare(cred.password, user.password);
        console.log(`   🔐 Password validation: ${isPasswordValid ? '✅ VALID' : '❌ INVALID'}`);
        
        if (!isPasswordValid) {
          console.log(`   🔍 Debugging password hash:`);
          console.log(`   - Expected: ${cred.password}`);
          console.log(`   - Hash in DB: ${user.password}`);
          
          // Test if password was stored as plain text (common mistake)
          if (user.password === cred.password) {
            console.log(`   ⚠️  Password stored as plain text! This is a security issue.`);
          }
          
          // Test with bcrypt.hash to see if we get the same result
          const testHash = await bcrypt.hash(cred.password, 10);
          console.log(`   - Test hash: ${testHash}`);
          const testValidation = await bcrypt.compare(cred.password, testHash);
          console.log(`   - Test validation: ${testValidation ? '✅ WORKS' : '❌ BROKEN'}`);
        }
      } catch (error) {
        console.log(`   ❌ Password validation error:`, error);
      }
      
      console.log("");
    }
    
    // Test bcrypt functionality
    console.log("🔧 Testing bcrypt functionality...");
    const testPassword = "testpass123";
    const testHash = await bcrypt.hash(testPassword, 10);
    const testComparison = await bcrypt.compare(testPassword, testHash);
    console.log(`   Hash: ${testHash}`);
    console.log(`   Validation: ${testComparison ? '✅ WORKING' : '❌ BROKEN'}`);
    
  } catch (error) {
    console.error("❌ Debug script error:", error);
  }
}

// Run the debug
debugAuthentication().catch(console.error);
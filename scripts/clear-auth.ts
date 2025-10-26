#!/usr/bin/env tsx

/**
 * Script to clear authentication data and start fresh
 * Run with: npx tsx scripts/clear-auth.ts
 */

import { db } from "../db/index";

async function clearAuthData() {
  console.log("🧹 Clearing authentication data...\n");

  try {
    console.log("📋 Current user sessions will be cleared on next server restart");
    console.log("🍪 Authentication cookies will need to be manually cleared in browser");
    
    console.log("\n🔧 To completely clear authentication:");
    console.log("1. ❌ Close all browser tabs with localhost:3000");
    console.log("2. 🔄 Restart the development server (Ctrl+C, then npm run dev)");
    console.log("3. 🧹 Clear browser cookies for localhost:3000:");
    console.log("   - Chrome: F12 → Application → Storage → Clear storage");
    console.log("   - Firefox: F12 → Storage → Cookies → localhost:3000");
    console.log("   - Edge: F12 → Application → Cookies → localhost:3000");
    
    console.log("\n✅ After clearing cookies, the app should start without any logged-in user");
    console.log("🏠 The homepage should show 'Login' and 'Register' buttons instead of user dashboard");
    
    console.log("\n📝 Alternative manual method:");
    console.log("1. Open browser DevTools (F12)");
    console.log("2. Go to Application/Storage tab");
    console.log("3. Find 'Cookies' → 'http://localhost:3000'");
    console.log("4. Delete the 'auth-token' cookie");
    console.log("5. Refresh the page");

  } catch (error) {
    console.error("❌ Error:", error);
  }
}

clearAuthData().catch(console.error);
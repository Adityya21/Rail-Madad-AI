#!/usr/bin/env tsx

/**
 * Test script to verify login functionality
 * Run with: npx tsx scripts/test-login.ts
 */

async function testLogin() {
  console.log("🧪 Testing login functionality...\n");

  const testCredentials = [
    { email: "dhruv.mahalle@gmail.com", password: "password123", role: "passenger" },
    { email: "admin@railmadad.com", password: "admin123", role: "admin" },
    { email: "staff@railmadad.com", password: "staff123", role: "staff" }
  ];

  for (const cred of testCredentials) {
    console.log(`🔐 Testing login for ${cred.email} (${cred.role})...`);
    
    try {
      // Test login API
      const response = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cred.email,
          password: cred.password,
        }),
      });

      console.log(`   📊 Response status: ${response.status}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log(`   ✅ Login successful!`);
        console.log(`   👤 User data:`, {
          email: data.user.email,
          firstName: data.user.firstName,
          lastName: data.user.lastName,
          role: data.user.role,
          isActive: data.user.isActive
        });
        console.log(`   🎟️  Token generated: ${data.token ? 'YES' : 'NO'}`);
        
        // Test auth/me endpoint with the token
        const authHeaders = response.headers.get('set-cookie');
        console.log(`   🍪 Cookie set: ${authHeaders ? 'YES' : 'NO'}`);
        
      } else {
        const errorData = await response.json();
        console.log(`   ❌ Login failed: ${errorData.error}`);
      }
      
    } catch (error) {
      console.log(`   💥 Request error:`, error);
    }
    
    console.log("");
  }

  // Test invalid credentials
  console.log("🔒 Testing invalid credentials...");
  try {
    const response = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "admin@railmadad.com",
        password: "wrongpassword",
      }),
    });

    console.log(`   📊 Response status: ${response.status}`);
    
    if (!response.ok) {
      const errorData = await response.json();
      console.log(`   ✅ Correctly rejected: ${errorData.error}`);
    } else {
      console.log(`   ❌ Should have been rejected but wasn't!`);
    }
  } catch (error) {
    console.log(`   💥 Request error:`, error);
  }
}

// Run the test
testLogin().catch(console.error);
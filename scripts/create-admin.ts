#!/usr/bin/env tsx

import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import { users } from '../db/schema';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

// Initialize database
const sqlite = new Database('./demo.db');
const db = drizzle(sqlite);

async function createAdminUser() {
  console.log('🔑 Creating admin user...');
  
  try {
    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123!@#', 10);
    
    // Create admin user
    const adminUser = {
      id: randomUUID(),
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@railmadad.com',
      password: hashedPassword,
      role: 'admin' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Insert admin user
    await db.insert(users).values(adminUser).run();
    
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@railmadad.com');
    console.log('🔐 Password: admin123!@#');
    console.log('🎯 Role: admin');
    console.log('\n🚀 You can now login at http://localhost:3000/auth/login');
    console.log('📱 Then visit http://localhost:3000/dashboard/admin');
    
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      console.log('ℹ️  Admin user already exists!');
      console.log('📧 Email: admin@railmadad.com');
      console.log('🔐 Password: admin123!@#');
      console.log('\n🚀 You can login at http://localhost:3000/auth/login');
    } else {
      console.error('❌ Error creating admin user:', error);
    }
  } finally {
    sqlite.close();
  }
}

// Run the script
createAdminUser().catch(console.error);
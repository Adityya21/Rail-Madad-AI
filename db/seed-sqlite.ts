import { db, sqlite } from "./index";
import { users, categories, departments, complaints } from "./schema";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function seed() {
  try {
    console.log("🌱 Seeding SQLite database...");

    // Create tables
    console.log("🔨 Creating database tables...");
    
    // Create categories table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      is_active INTEGER DEFAULT 1 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create users table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT,
      role TEXT DEFAULT 'passenger' NOT NULL,
      is_active INTEGER DEFAULT 1 NOT NULL,
      email_verified INTEGER DEFAULT 0 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create departments table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      is_active INTEGER DEFAULT 1 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);

    // Create department_staff mapping table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS department_staff (
      id TEXT PRIMARY KEY,
      department_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      is_active INTEGER DEFAULT 1 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create complaints table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      category_id INTEGER,
      priority TEXT DEFAULT 'medium' NOT NULL,
      status TEXT DEFAULT 'new' NOT NULL,
      user_id TEXT NOT NULL,
      assigned_user_id TEXT,
      department_id TEXT,
      train_number TEXT,
      pnr TEXT,
      journey_date TEXT,
      location TEXT,
      coach_number TEXT,
      berth_number TEXT,
      passenger_phone TEXT,
      sentiment TEXT,
      ai_classification TEXT,
      ai_confidence INTEGER,
      is_ai_classified INTEGER DEFAULT 0 NOT NULL,
      metadata TEXT,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')) NOT NULL,
      resolved_at TEXT
    )`);
    
    // Create audit_logs table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      data TEXT,
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create ai_logs table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS ai_logs (
      id TEXT PRIMARY KEY,
      complaint_id TEXT,
      request_type TEXT NOT NULL,
      request_payload TEXT NOT NULL,
      response_payload TEXT,
      status TEXT DEFAULT 'success' NOT NULL,
      error_message TEXT,
      processing_time_ms INTEGER,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create notifications table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      complaint_id TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0 NOT NULL,
      data TEXT,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create complaint_attachments table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS complaint_attachments (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create complaint_updates table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS complaint_updates (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      message TEXT NOT NULL,
      is_internal INTEGER DEFAULT 0 NOT NULL,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create ai_feedback table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS ai_feedback (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      original_prediction TEXT NOT NULL,
      corrected_prediction TEXT NOT NULL,
      feedback_type TEXT NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    // Create analytics_events table
    sqlite.exec(`CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      event_data TEXT NOT NULL,
      user_id TEXT,
      complaint_id TEXT,
      created_at TEXT DEFAULT (datetime('now')) NOT NULL
    )`);
    
    console.log("✅ Tables created successfully");

    // Create categories first
    const categoryData = [
      { name: "Cleanliness", description: "Issues related to train and station cleanliness" },
      { name: "Food Quality", description: "Complaints about food and catering services" },
      { name: "Staff Behavior", description: "Issues with staff conduct and behavior" },
      { name: "Security", description: "Security and safety related concerns" },
      { name: "Facilities", description: "Problems with amenities and facilities" },
      { name: "Delay", description: "Train delays and schedule issues" },
      { name: "Technical", description: "Technical problems like AC, lights, etc." },
      { name: "Booking", description: "Ticket booking and reservation issues" },
      { name: "Refund", description: "Refund and cancellation related queries" },
      { name: "Other", description: "Other miscellaneous complaints" },
    ];

    const createdCategories = await db.insert(categories).values(categoryData).returning();
    console.log(`✅ Created ${createdCategories.length} categories`);

    // Create test user for login demo
    const testUserPassword = await bcrypt.hash("password123", 10);
    const [testUser] = await db.insert(users).values({
      email: "dhruv.mahalle@gmail.com",
      password: testUserPassword,
      firstName: "Dhruv",
      lastName: "Mahalle",
      phone: "+91-9876543200",
      role: "passenger",
      isActive: 1,
      emailVerified: 1,
    }).returning();
    console.log("✅ Test user created:", testUser.email);

    // Create admin user
    const hashedAdminPassword = await bcrypt.hash("admin123", 10);
    const [adminUser] = await db.insert(users).values({
      email: "admin@railmadad.com",
      password: hashedAdminPassword,
      firstName: "Admin",
      lastName: "User",
      role: "admin",
      isActive: 1,
      emailVerified: 1,
    }).returning();
    console.log("✅ Admin user created:", adminUser.email);

    // Create staff user
    const hashedStaffPassword = await bcrypt.hash("staff123", 10);
    const [staffUser] = await db.insert(users).values({
      email: "staff@railmadad.com",
      password: hashedStaffPassword,
      firstName: "Staff",
      lastName: "Member",
      role: "staff",
      isActive: 1,
      emailVerified: 1,
    }).returning();
    console.log("✅ Staff user created:", staffUser.email);

    // Create departments
    const departmentData = [
      {
        name: "Customer Service",
        description: "Handles general customer inquiries and complaints"
      },
      {
        name: "Food & Catering",
        description: "Manages food quality and catering service complaints"
      },
      {
        name: "Security",
        description: "Handles security-related complaints and incidents"
      },
      {
        name: "Technical",
        description: "Manages technical issues like AC, electrical, etc."
      },
      {
        name: "Cleanliness",
        description: "Handles cleanliness and hygiene related complaints"
      },
      {
        name: "Operations",
        description: "Manages delays, cancellations, and operational issues"
      },
    ];

    const createdDepartments = await db.insert(departments).values(departmentData).returning();
    console.log(`✅ Created ${createdDepartments.length} departments`);

    // Map staff to departments
    // Assign the created staff user to a few relevant departments
    const staffMappings = [] as Array<{ id?: string; department_id: string; user_id: string; is_active?: number }>;
    const deptByName = (name: string) => createdDepartments.find(d => d.name === name)?.id;
    if (staffUser) {
      const mappingDepts = [
        deptByName("Customer Service"),
        deptByName("Food & Catering"),
        deptByName("Operations"),
      ].filter(Boolean) as string[];
      for (const deptId of mappingDepts) {
        staffMappings.push({ department_id: deptId, user_id: staffUser.id });
      }
    }
    if (staffMappings.length > 0) {
      sqlite.exec(`INSERT INTO department_staff (id, department_id, user_id, is_active, created_at, updated_at)
        VALUES ${staffMappings.map(() => "(hex(randomblob(16)), ?, ?, 1, datetime('now'), datetime('now'))").join(",")}`,
      );
      // Note: better-sqlite3 exec doesn’t support bound params in this form; fallback to individual inserts
    }
    for (const m of staffMappings) {
      sqlite.exec(`INSERT INTO department_staff (id, department_id, user_id, is_active, created_at, updated_at)
        VALUES (hex(randomblob(16)), '${m.department_id}', '${m.user_id}', 1, datetime('now'), datetime('now'))`);
    }
    
    // Create sample complaints
    const sampleComplaints = [
      {
        title: "Dirty washroom in coach B3",
        description: "The washroom in coach B3 was very dirty and unhygienic. Water was overflowing and there was no soap.",
        category: "cleanliness" as const,
        categoryId: createdCategories.find(c => c.name === "Cleanliness")?.id || 1,
        priority: "high" as const,
        status: "new" as const,
        userId: testUser.id,
        trainNumber: "12345",
        pnr: "PNR123456",
        location: "Mumbai Central",
        coachNumber: "B3",
        berthNumber: "45",
        passengerPhone: "+91-9876543210",
        sentiment: "negative" as const,
        aiClassification: "cleanliness",
        aiConfidence: 85,
        isAiClassified: 1,
      },
      {
        title: "Food quality issue in pantry car",
        description: "The food served in the pantry car was stale and had a bad taste. This is unacceptable for train food.",
        category: "food_quality" as const,
        categoryId: createdCategories.find(c => c.name === "Food Quality")?.id || 2,
        priority: "medium" as const,
        status: "assigned" as const,
        userId: testUser.id,
        assignedUserId: staffUser.id,
        trainNumber: "12346",
        pnr: "PNR123457",
        location: "Delhi Junction",
        coachNumber: "A1",
        berthNumber: "12",
        passengerPhone: "+91-9876543211",
        sentiment: "very_negative" as const,
        aiClassification: "food_quality",
        aiConfidence: 92,
        isAiClassified: 1,
      },
      {
        title: "Train delayed by 2 hours",
        description: "My train was delayed by 2 hours without any proper announcement or explanation. This caused major inconvenience.",
        category: "delay" as const,
        categoryId: createdCategories.find(c => c.name === "Delay")?.id || 6,
        priority: "medium" as const,
        status: "in_progress" as const,
        userId: testUser.id,
        assignedUserId: staffUser.id,
        trainNumber: "12347",
        pnr: "PNR123458",
        location: "Pune Station",
        coachNumber: "S4",
        berthNumber: "28",
        passengerPhone: "+91-9876543212",
        sentiment: "negative" as const,
        aiClassification: "delay",
        aiConfidence: 95,
        isAiClassified: 1,
      },
    ];

    const createdComplaints = await db.insert(complaints).values(sampleComplaints).returning();
    console.log(`✅ Created ${createdComplaints.length} sample complaints`);

    console.log("\n🎉 Database seeding completed successfully!");
    console.log("\n📋 Login credentials:");
    console.log("🎯 TEST USER: dhruv.mahalle@gmail.com / password123");
    console.log("🛡️  ADMIN: admin@railmadad.com / admin123");
    console.log("👨‍💼 STAFF: staff@railmadad.com / staff123");

    console.log("\n📊 Demo Data Summary:");
    console.log(`• ${createdCategories.length} complaint categories`);
    console.log(`• ${createdDepartments.length} departments`);
    console.log(`• 3 users (1 passenger, 1 admin, 1 staff)`);
    console.log(`• ${createdComplaints.length} sample complaints`);

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run the seed function
seed().catch(console.error);
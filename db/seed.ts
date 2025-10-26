import { db } from "./index";
import { users, departments, staffDepartments, categories } from "./schema";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function seed() {
  try {
    console.log("🌱 Seeding database...");

    // Clear existing data safely
    console.log("🧹 Clearing existing data...");
    try {
      await db.execute(sql`TRUNCATE TABLE users, categories, departments, staff_departments RESTART IDENTITY CASCADE`);
    } catch (error) {
      console.log("Tables may not exist yet, continuing...");
    }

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

    // Create admin user
    const hashedAdminPassword = await bcrypt.hash("admin123!@#", 10);
    const [adminUser] = await db.insert(users).values({
      email: "admin@railmadad.com",
      password: hashedAdminPassword,
      firstName: "Admin",
      lastName: "User",
      role: "admin",
      isActive: true,
      emailVerified: true,
    }).returning();

    console.log("✅ Admin user created:", adminUser.email);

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

    // Create sample staff users
    const staffData = [
      {
        email: "staff1@railmadad.com",
        password: await bcrypt.hash("staff123", 10),
        firstName: "John",
        lastName: "Smith",
        role: "staff" as const,
        departmentId: createdDepartments[0].id, // Customer Service
      },
      {
        email: "staff2@railmadad.com", 
        password: await bcrypt.hash("staff123", 10),
        firstName: "Sarah",
        lastName: "Johnson",
        role: "staff" as const,
        departmentId: createdDepartments[1].id, // Food & Catering
      },
      {
        email: "staff3@railmadad.com",
        password: await bcrypt.hash("staff123", 10),
        firstName: "Mike",
        lastName: "Wilson",
        role: "staff" as const,
        departmentId: createdDepartments[2].id, // Security
      },
    ];

    for (const staff of staffData) {
      const { departmentId, ...staffUser } = staff;
      const [createdStaff] = await db.insert(users).values(staffUser).returning();
      
      // Assign staff to department
      await db.insert(staffDepartments).values({
        userId: createdStaff.id,
        departmentId: departmentId,
      });
      
      console.log(`✅ Staff user created: ${createdStaff.email}`);
    }

    // Create test user for login demo
    const testUserPassword = await bcrypt.hash("password123", 10);
    const [testUser] = await db.insert(users).values({
      email: "dhruv.mahalle@gmail.com",
      password: testUserPassword,
      firstName: "Dhruv",
      lastName: "Mahalle",
      phone: "+91-9876543200",
      role: "passenger",
      isActive: true,
      emailVerified: true,
    }).returning();
    console.log("✅ Test user created:", testUser.email);

    // Create sample passenger users
    const passengerData = [
      {
        email: "passenger1@example.com",
        password: await bcrypt.hash("passenger123", 10),
        firstName: "Alice",
        lastName: "Brown",
        phone: "+91-9876543210",
        role: "passenger" as const,
      },
      {
        email: "passenger2@example.com",
        password: await bcrypt.hash("passenger123", 10),
        firstName: "Bob",
        lastName: "Davis",
        phone: "+91-9876543211",
        role: "passenger" as const,
      },
    ];

    const createdPassengers = await db.insert(users).values(passengerData).returning();
    console.log(`✅ Created ${createdPassengers.length} passenger users`);

    console.log("\n🎉 Database seeding completed successfully!");
    console.log("\n📋 Login credentials:");
    console.log("🎯 TEST USER: dhruv.mahalle@gmail.com / password123");
    console.log("Admin: admin@railmadad.com / admin123!@#");
    console.log("Staff 1: staff1@railmadad.com / staff123");
    console.log("Staff 2: staff2@railmadad.com / staff123");  
    console.log("Staff 3: staff3@railmadad.com / staff123");
    console.log("Passenger 1: passenger1@example.com / passenger123");
    console.log("Passenger 2: passenger2@example.com / passenger123");

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run the seed function
seed().catch(console.error);
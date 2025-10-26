import { db } from "../db/index";
import { categories, departments } from "../db/schema";

async function seedMinimal() {
  try {
    console.log("🌱 Adding essential data for app functionality...");

    // Add categories (essential for complaint submission)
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
    console.log(`✅ Added ${createdCategories.length} complaint categories`);

    // Add basic departments (for complaint assignment)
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
        name: "Technical Support", 
        description: "Handles technical and infrastructure issues"
      },
    ];

    const createdDepartments = await db.insert(departments).values(departmentData).returning();
    console.log(`✅ Added ${createdDepartments.length} departments`);

    console.log("\n🎉 Minimal seeding completed!");
    console.log("📝 Database is ready for new user registrations and complaints.");
    console.log("\n🔑 You can now:");
    console.log("• Register new users via the signup page");
    console.log("• Login with registered users");
    console.log("• Submit complaints with available categories");

  } catch (error) {
    console.error("❌ Error seeding minimal data:", error);
    throw error;
  }
}

seedMinimal().catch(console.error);
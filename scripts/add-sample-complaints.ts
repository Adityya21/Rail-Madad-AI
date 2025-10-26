import { db } from "../db";
import { complaints, users, categories } from "../db/schema";
import { eq } from "drizzle-orm";

async function addSampleComplaints() {
  try {
    console.log("🔍 Creating sample complaints...");
    
    // Get all users to assign complaints to them
    const allUsers = await db.select().from(users);
    const passengers = allUsers.filter(user => user.role === 'passenger');
    
    if (passengers.length === 0) {
      console.log("⚠️  No passenger users found. Please create a user first.");
      return;
    }

    // Get all categories
    const allCategories = await db.select().from(categories);
    
    if (allCategories.length === 0) {
      console.log("⚠️  No categories found. Please run db:setup first.");
      return;
    }

    // Create sample complaints
    const sampleComplaints = [
      {
        title: "Dirty coach in Express train",
        description: "The AC coach was extremely dirty with garbage scattered everywhere. The washroom was in terrible condition and the seats were not cleaned.",
        category: "cleanliness",
        categoryId: allCategories.find(c => c.name.toLowerCase().includes('clean'))?.id || allCategories[0].id,
        priority: "high" as const,
        status: "new" as const,
        userId: passengers[0].id,
        trainNumber: "12345",
        location: "New Delhi Railway Station",
        journeyDate: new Date().toISOString(),
      },
      {
        title: "Poor food quality in pantry car",
        description: "The food served was stale and had a bad smell. Multiple passengers complained about the quality. This is unacceptable for the price charged.",
        category: "food_quality",
        categoryId: allCategories.find(c => c.name.toLowerCase().includes('food'))?.id || allCategories[1]?.id || allCategories[0].id,
        priority: "medium" as const,
        status: "new" as const,
        userId: passengers[0].id,
        trainNumber: "67890",
        location: "Mumbai Central",
        pnr: "1234567890",
        journeyDate: new Date(Date.now() - 24*60*60*1000).toISOString(), // Yesterday
      },
      {
        title: "Rude behavior from train staff",
        description: "The ticket collector was extremely rude and unprofessional. He shouted at passengers and used inappropriate language when checking tickets.",
        category: "staff_behavior",
        categoryId: allCategories.find(c => c.name.toLowerCase().includes('staff'))?.id || allCategories[2]?.id || allCategories[0].id,
        priority: "high" as const,
        status: "assigned" as const,
        userId: passengers[0].id,
        trainNumber: "11111",
        location: "Chennai Central",
      },
      {
        title: "AC not working in coach",
        description: "The air conditioning system was not functioning properly in coach B2. It was very hot and uncomfortable for passengers during the journey.",
        category: "technical",
        categoryId: allCategories.find(c => c.name.toLowerCase().includes('technical'))?.id || allCategories[3]?.id || allCategories[0].id,
        priority: "medium" as const,
        status: "in_progress" as const,
        userId: passengers[0].id,
        trainNumber: "22222",
        location: "Bangalore City Junction",
      },
      {
        title: "Platform cleanliness issue",
        description: "Platform number 3 at the station was extremely dirty with water logging and garbage. This creates health hazards for passengers.",
        category: "facilities",
        categoryId: allCategories.find(c => c.name.toLowerCase().includes('facilities'))?.id || allCategories[4]?.id || allCategories[0].id,
        priority: "low" as const,
        status: "resolved" as const,
        userId: passengers[0].id,
        location: "Kolkata Howrah",
        resolvedAt: new Date().toISOString(),
      }
    ];

    // Add additional complaints if there are more passengers
    if (passengers.length > 1) {
      sampleComplaints.push(
        {
          title: "Train delay without proper announcement",
          description: "The train was delayed by 3 hours but there was no proper announcement or information provided to passengers about the reason for delay.",
          category: "delay",
          categoryId: allCategories.find(c => c.name.toLowerCase().includes('delay'))?.id || allCategories[0].id,
          priority: "medium" as const,
          status: "new" as const,
          userId: passengers[1].id,
          trainNumber: "33333",
          location: "Lucknow Junction",
        },
        {
          title: "Security concern at platform",
          description: "There were suspicious activities at platform 2 with no security personnel present. Passengers felt unsafe during waiting time.",
          category: "security",
          categoryId: allCategories.find(c => c.name.toLowerCase().includes('security'))?.id || allCategories[0].id,
          priority: "critical" as const,
          status: "new" as const,
          userId: passengers[1].id,
          location: "Pune Junction",
        }
      );
    }

    // Insert complaints into database
    for (const complaint of sampleComplaints) {
      await db.insert(complaints).values(complaint);
    }

    console.log(`✅ Created ${sampleComplaints.length} sample complaints successfully!`);
    console.log(`👥 Assigned to ${passengers.length} passenger user(s)`);
    
    // Display the created complaints
    const createdComplaints = await db
      .select({
        id: complaints.id,
        title: complaints.title,
        status: complaints.status,
        priority: complaints.priority,
        userEmail: users.email,
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .orderBy(complaints.createdAt);
    
    console.log("\n📋 Sample complaints created:");
    createdComplaints.forEach((complaint, index) => {
      console.log(`${index + 1}. ${complaint.title}`);
      console.log(`   ID: ${complaint.id}`);
      console.log(`   Status: ${complaint.status} | Priority: ${complaint.priority}`);
      console.log(`   User: ${complaint.userEmail}`);
      console.log("");
    });

    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating sample complaints:", error);
    process.exit(1);
  }
}

addSampleComplaints();
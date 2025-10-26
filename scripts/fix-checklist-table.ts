import Database from "better-sqlite3";
import path from "path";

/**
 * This script creates the resolutionChecklists table in demo.db
 * and seeds it with default data
 */

const dbPath = path.join(process.cwd(), "demo.db");
console.log("📁 Database path:", dbPath);

const db = new Database(dbPath);

try {
  console.log("\n🔨 Creating resolutionChecklists table...");
  
  // Create the table
  db.exec(`
    CREATE TABLE IF NOT EXISTS resolutionChecklists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT,
      items TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );
  `);
  
  console.log("✅ Table created successfully");
  
  // Check if data already exists
  const existingCount = db.prepare("SELECT COUNT(*) as count FROM resolutionChecklists").get() as { count: number };
  
  if (existingCount.count > 0) {
    console.log(`\n📊 Found ${existingCount.count} existing checklists - skipping seed`);
  } else {
    console.log("\n🌱 Seeding resolution checklists...");
    
    const checklists = [
      {
        category: "cleanliness",
        title: "Cleanliness Issues Resolution Checklist",
        description: "Comprehensive checklist for resolving cleanliness complaints",
        items: JSON.stringify([
          "Inspect affected area and document current condition",
          "Verify complaint details match actual situation",
          "Identify root cause of cleanliness issue",
          "Implement immediate cleaning action",
          "Verify cleaning meets quality standards",
          "Document before/after photos if applicable",
          "Schedule preventive maintenance if needed",
          "Update passenger on resolution status",
          "Confirm passenger satisfaction",
          "Record resolution in system"
        ])
      },
      {
        category: "food_quality",
        title: "Food Quality Issues Resolution Checklist",
        description: "Checklist for handling food quality and service complaints",
        items: JSON.stringify([
          "Verify food complaint details and location",
          "Inspect current food quality and preparation",
          "Check vendor compliance with standards",
          "Document quality issues with evidence",
          "Arrange replacement meal if applicable",
          "Coordinate with catering department",
          "Implement corrective measures",
          "Update passenger on actions taken",
          "Follow up on passenger satisfaction",
          "Record incident for quality tracking"
        ])
      },
      {
        category: "staff_behavior",
        title: "Staff Behavior Resolution Checklist",
        description: "Checklist for addressing staff conduct complaints",
        items: JSON.stringify([
          "Gather detailed complaint information",
          "Identify staff member(s) involved",
          "Interview witnesses if applicable",
          "Review staff conduct policies",
          "Document incident thoroughly",
          "Initiate appropriate corrective action",
          "Provide apology to passenger",
          "Arrange counseling/training for staff",
          "Update passenger on resolution",
          "Record incident in staff file"
        ])
      },
      {
        category: "technical",
        title: "Technical Issues Resolution Checklist",
        description: "Checklist for resolving technical and maintenance complaints",
        items: JSON.stringify([
          "Verify technical issue reported",
          "Assess severity and safety impact",
          "Dispatch technical team if needed",
          "Implement temporary solution if urgent",
          "Perform detailed diagnosis",
          "Execute permanent fix or repair",
          "Test functionality after repair",
          "Document repair work completed",
          "Update passenger on resolution",
          "Schedule preventive maintenance"
        ])
      },
      {
        category: "facilities",
        title: "Facilities Issues Resolution Checklist",
        description: "Checklist for addressing facility-related complaints",
        items: JSON.stringify([
          "Inspect reported facility issue",
          "Assess safety and usability impact",
          "Arrange immediate repairs if critical",
          "Coordinate with maintenance team",
          "Ensure accessibility standards met",
          "Verify quality of repair work",
          "Clean and sanitize area if needed",
          "Update signage if applicable",
          "Inform passenger of resolution",
          "Schedule regular maintenance checks"
        ])
      },
      {
        category: "delay",
        title: "Train Delay Resolution Checklist",
        description: "Checklist for handling delay-related complaints",
        items: JSON.stringify([
          "Verify delay duration and cause",
          "Check official delay records",
          "Provide accurate delay information",
          "Explain reason for delay clearly",
          "Inform about compensation eligibility",
          "Process refund request if applicable",
          "Provide alternative travel options",
          "Update passenger on current status",
          "Ensure future booking assistance",
          "Record delay incident properly"
        ])
      },
      {
        category: "booking",
        title: "Booking Issues Resolution Checklist",
        description: "Checklist for resolving booking and reservation complaints",
        items: JSON.stringify([
          "Verify booking details and PNR",
          "Identify specific booking issue",
          "Check system records and history",
          "Explain booking policies clearly",
          "Offer alternative solutions",
          "Process booking modifications",
          "Arrange seat/berth changes if needed",
          "Confirm passenger preferences met",
          "Provide updated booking confirmation",
          "Document resolution in system"
        ])
      },
      {
        category: "refund",
        title: "Refund Request Resolution Checklist",
        description: "Checklist for processing refund-related complaints",
        items: JSON.stringify([
          "Verify refund eligibility criteria",
          "Check cancellation timeline",
          "Review refund policy applicability",
          "Calculate refund amount accurately",
          "Explain deductions if applicable",
          "Process refund request promptly",
          "Provide refund timeline to passenger",
          "Confirm refund transaction details",
          "Send refund confirmation email",
          "Track refund until completion"
        ])
      },
      {
        category: "security",
        title: "Security Issues Resolution Checklist",
        description: "Checklist for addressing security-related complaints",
        items: JSON.stringify([
          "Assess security threat level",
          "Document security incident details",
          "Notify security personnel immediately",
          "Implement safety measures",
          "Coordinate with RPF if needed",
          "Protect passenger privacy",
          "Provide safe environment assurance",
          "Follow up on security action taken",
          "Update passenger on safety measures",
          "Record incident for security audit"
        ])
      },
      {
        category: "other",
        title: "General Complaint Resolution Checklist",
        description: "Universal checklist for miscellaneous complaints",
        items: JSON.stringify([
          "Understand complaint thoroughly",
          "Categorize issue appropriately",
          "Gather all relevant information",
          "Identify responsible department",
          "Coordinate with relevant teams",
          "Implement appropriate solution",
          "Verify resolution effectiveness",
          "Communicate clearly with passenger",
          "Ensure passenger satisfaction",
          "Document resolution completely"
        ])
      }
    ];
    
    const insertStmt = db.prepare(`
      INSERT INTO resolutionChecklists (category, title, description, items, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const now = Date.now();
    let inserted = 0;
    
    for (const checklist of checklists) {
      try {
        insertStmt.run(
          checklist.category,
          checklist.title,
          checklist.description,
          checklist.items,
          now,
          now
        );
        inserted++;
        console.log(`  ✓ Added checklist for: ${checklist.category}`);
      } catch (error) {
        console.error(`  ✗ Failed to add ${checklist.category}:`, error instanceof Error ? error.message : error);
      }
    }
    
    console.log(`\n✅ Successfully seeded ${inserted} checklists`);
  }
  
  // Verify the data
  console.log("\n📊 Verification:");
  const allChecklists = db.prepare("SELECT category, title FROM resolutionChecklists ORDER BY category").all();
  console.log(`   Total checklists: ${allChecklists.length}`);
  allChecklists.forEach((row: any) => {
    console.log(`   - ${row.category}: ${row.title}`);
  });
  
  console.log("\n🎉 Resolution checklists are ready!");
  console.log("   You can now resolve complaints with proper quality checks.");
  
} catch (error) {
  console.error("\n❌ Error:", error);
  process.exit(1);
} finally {
  db.close();
}

/**
 * Safe Checklist Checker and Seeder
 * 
 * This script:
 * 1. Checks if resolutionChecklists table exists
 * 2. Creates it if missing (without affecting other tables)
 * 3. Checks if checklists are already seeded
 * 4. Only adds missing checklists (doesn't delete existing data)
 */

import Database from "better-sqlite3";
import path from "path";
import { randomUUID } from "crypto";

const dbPath = path.join(process.cwd(), "sqlite.db");
const db = new Database(dbPath);

console.log("🔍 Checking Resolution Checklists...\n");

// Resolution checklists data
const checklistsData = [
  {
    category: "cleanliness",
    name: "Cleanliness Issue Resolution Checklist",
    description: "Steps to resolve cleanliness-related complaints",
    items: [
      "Verified the specific location and nature of cleanliness issue",
      "Dispatched cleaning crew to the reported location",
      "Inspected and cleaned the affected area thoroughly",
      "Applied disinfectant/sanitizer if required",
      "Took before and after photos as proof",
      "Verified cleanliness with passenger or on-site staff",
      "Scheduled regular cleaning to prevent recurrence",
      "Updated cleaning log/maintenance record"
    ]
  },
  {
    category: "delay",
    name: "Train Delay Resolution Checklist",
    description: "Steps to handle and resolve train delay complaints",
    items: [
      "Investigated the cause of delay (technical, weather, operational)",
      "Verified delay duration from system records",
      "Notified passenger about the cause and expected timeline",
      "Provided alternative travel options if applicable",
      "Checked passenger's eligibility for compensation",
      "Processed refund/compensation as per policy",
      "Submitted incident report to operations team",
      "Followed up to ensure passenger received compensation"
    ]
  },
  {
    category: "food_quality",
    name: "Food Quality Resolution Checklist",
    description: "Steps to resolve food quality and pantry complaints",
    items: [
      "Identified the specific food item and vendor/pantry car",
      "Collected evidence (photos, batch number, receipt)",
      "Reported to food safety officer/catering manager",
      "Arranged refund or replacement meal for passenger",
      "Initiated quality inspection of vendor/pantry",
      "Documented complaint with catering department",
      "Ensured corrective action by vendor",
      "Followed up on food safety measures"
    ]
  },
  {
    category: "staff_behavior",
    name: "Staff Behavior Resolution Checklist",
    description: "Steps to resolve staff behavior and misconduct complaints",
    items: [
      "Identified the staff member involved (name, ID, designation)",
      "Collected detailed account of the incident from passenger",
      "Reviewed CCTV footage or witness statements if available",
      "Issued apology to the affected passenger",
      "Reported incident to HR/staff management",
      "Initiated disciplinary action as per severity",
      "Conducted counseling/training for the staff member",
      "Followed up with passenger on actions taken"
    ]
  },
  {
    category: "security",
    name: "Security Issue Resolution Checklist",
    description: "Steps to resolve security and safety complaints",
    items: [
      "Assessed the nature and severity of security concern",
      "Alerted railway police/security personnel immediately",
      "Ensured passenger safety as top priority",
      "Collected incident details and evidence",
      "Filed formal security incident report",
      "Coordinated with law enforcement if criminal activity",
      "Arranged additional security if needed",
      "Provided passenger with incident reference number",
      "Followed up on investigation status"
    ]
  },
  {
    category: "technical",
    name: "Technical Issue Resolution Checklist",
    description: "Steps to resolve technical problems (AC, lights, etc.)",
    items: [
      "Identified specific technical issue (AC, lights, fan, charging point)",
      "Located the coach and berth/seat number",
      "Dispatched technical maintenance crew",
      "Attempted immediate repair or workaround",
      "Provided temporary solution (alternative seating, portable fan)",
      "Completed repair and tested functionality",
      "Documented issue in maintenance log",
      "Verified resolution with passenger"
    ]
  },
  {
    category: "facilities",
    name: "Facilities Resolution Checklist",
    description: "Steps to resolve issues with amenities and facilities",
    items: [
      "Identified the facility issue (washroom, water, bedding)",
      "Assessed urgency and impact on passengers",
      "Arranged immediate replacement or repair",
      "Provided alternative facilities if needed",
      "Ensured adequate supply of essentials (water, soap, towels)",
      "Took photos of resolved issue",
      "Updated facility maintenance record",
      "Confirmed passenger satisfaction"
    ]
  },
  {
    category: "booking",
    name: "Booking Issue Resolution Checklist",
    description: "Steps to resolve booking and ticketing problems",
    items: [
      "Verified booking details (PNR, passenger info, journey details)",
      "Identified the specific issue (wrong berth, duplicate booking, etc.)",
      "Checked availability for correction/alternate arrangement",
      "Processed booking modification in the system",
      "Issued corrected ticket or confirmation",
      "Waived charges if error was on railway side",
      "Sent updated booking details to passenger",
      "Confirmed passenger received correct booking"
    ]
  },
  {
    category: "refund",
    name: "Refund Request Resolution Checklist",
    description: "Steps to process refund and cancellation requests",
    items: [
      "Verified passenger's refund eligibility as per policy",
      "Collected cancellation/refund request details",
      "Checked ticket type and cancellation charges",
      "Calculated refund amount as per rules",
      "Processed refund in the system",
      "Generated refund transaction ID",
      "Sent refund confirmation to passenger",
      "Verified refund credited to passenger's account"
    ]
  },
  {
    category: "other",
    name: "General Complaint Resolution Checklist",
    description: "Generic steps for resolving miscellaneous complaints",
    items: [
      "Understood the nature of the complaint thoroughly",
      "Gathered all relevant details and evidence",
      "Identified the responsible department/personnel",
      "Coordinated with relevant teams for resolution",
      "Kept passenger informed of progress",
      "Implemented appropriate corrective action",
      "Documented the resolution process",
      "Confirmed passenger satisfaction with resolution"
    ]
  }
];

try {
  // Step 1: Check if table exists
  console.log("📋 Step 1: Checking if resolutionChecklists table exists...");
  const tableCheck = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='resolutionChecklists'
  `).get();

  if (!tableCheck) {
    console.log("⚠️  Table doesn't exist. Creating resolutionChecklists table...");
    
    db.exec(`
      CREATE TABLE IF NOT EXISTS resolutionChecklists (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        checklistName TEXT NOT NULL,
        description TEXT,
        items TEXT NOT NULL,
        isActive INTEGER DEFAULT 1,
        displayOrder INTEGER,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log("✅ Table created successfully!");
  } else {
    console.log("✅ Table exists!");
  }

  // Step 2: Check existing checklists
  console.log("\n📋 Step 2: Checking for existing checklists...");
  const existingChecklists = db.prepare(
    "SELECT category FROM resolutionChecklists"
  ).all();

  const existingCategories = new Set(existingChecklists.map((c: any) => c.category));
  console.log(`   Found ${existingChecklists.length} existing checklists`);
  
  if (existingCategories.size > 0) {
    console.log(`   Existing categories: ${Array.from(existingCategories).join(", ")}`);
  }

  // Step 3: Identify missing checklists
  const missingChecklists = checklistsData.filter(
    checklist => !existingCategories.has(checklist.category)
  );

  if (missingChecklists.length === 0) {
    console.log("\n✨ All checklists are already present! Nothing to add.");
    console.log("\n📊 Summary:");
    console.log(`   Total categories: ${checklistsData.length}`);
    console.log(`   Already present: ${existingCategories.size}`);
    console.log(`   Missing: 0`);
    process.exit(0);
  }

  // Step 4: Add only missing checklists
  console.log(`\n📋 Step 3: Adding ${missingChecklists.length} missing checklists...\n`);

  const insertStmt = db.prepare(`
    INSERT INTO resolutionChecklists (
      id, category, checklistName, description, items, isActive, displayOrder
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((checklists: typeof checklistsData) => {
    for (const [index, checklist] of checklists.entries()) {
      const displayOrder = existingChecklists.length + index;
      insertStmt.run(
        randomUUID(),
        checklist.category,
        checklist.name,
        checklist.description,
        JSON.stringify(checklist.items),
        1, // isActive
        displayOrder
      );
      console.log(`   ✅ Added: ${checklist.name} (${checklist.items.length} items)`);
    }
  });

  insertMany(missingChecklists);

  // Step 5: Verify final state
  console.log("\n📋 Step 4: Verifying final state...");
  const finalChecklists = db.prepare(
    "SELECT category, checklistName FROM resolutionChecklists ORDER BY displayOrder"
  ).all();

  console.log(`\n✅ SUCCESS! Checklists are now complete.\n`);
  console.log("📊 Final Summary:");
  console.log(`   Total checklists: ${finalChecklists.length}`);
  console.log(`   Previously existing: ${existingCategories.size}`);
  console.log(`   Newly added: ${missingChecklists.length}`);
  
  console.log("\n📋 All Checklists:");
  finalChecklists.forEach((c: any, idx: number) => {
    const isNew = missingChecklists.some(mc => mc.category === c.category);
    const marker = isNew ? "🆕" : "✓";
    console.log(`   ${marker} ${idx + 1}. ${c.checklistName} (${c.category})`);
  });

  const totalItems = checklistsData.reduce((sum, c) => sum + c.items.length, 0);
  console.log(`\n📊 Total checklist items: ${totalItems}`);
  console.log("\n✨ Your database is ready with all required checklists!");

} catch (error: any) {
  console.error("\n❌ Error:", error.message);
  
  if (error.message.includes("no such table")) {
    console.log("\n💡 Tip: Run the migration script first:");
    console.log("   npm run tsx scripts/migrate-verification-system.ts");
  } else if (error.message.includes("UNIQUE constraint")) {
    console.log("\n💡 Some checklists already exist. This is okay!");
  } else {
    console.log("\n💡 Try running: npm run db:studio to inspect your database");
  }
  
  process.exit(1);
} finally {
  db.close();
}

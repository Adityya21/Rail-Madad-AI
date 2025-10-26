import Database from "better-sqlite3";
import path from "path";
import { randomUUID } from "crypto";

const dbPath = path.join(process.cwd(), "sqlite.db");
const db = new Database(dbPath);

console.log("🌱 Seeding Resolution Checklists...");

// Resolution checklists by category
const checklists = [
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
  // Disable foreign keys for seeding
  db.exec("PRAGMA foreign_keys = OFF;");

  // Clear existing checklists
  console.log("🗑️  Clearing existing checklists...");
  db.exec("DELETE FROM resolutionChecklists");

  // Insert checklists
  const insertStmt = db.prepare(`
    INSERT INTO resolutionChecklists (
      id, category, checklistName, description, items, isActive, displayOrder
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((checklists) => {
    for (const [index, checklist] of checklists.entries()) {
      insertStmt.run(
        randomUUID(),
        checklist.category,
        checklist.name,
        checklist.description,
        JSON.stringify(checklist.items),
        1, // isActive
        index
      );
    }
  });

  insertMany(checklists);

  console.log(`✅ Successfully seeded ${checklists.length} resolution checklists!`);
  console.log("\n📋 Checklists created:");
  checklists.forEach((checklist, index) => {
    console.log(`   ${index + 1}. ${checklist.name} (${checklist.items.length} items)`);
  });

  // Display summary
  const totalItems = checklists.reduce((sum, c) => sum + c.items.length, 0);
  console.log(`\n📊 Total checklist items: ${totalItems}`);
  console.log("✨ Resolution checklists are ready to use!");

} catch (error) {
  console.error("❌ Seeding failed:", error);
  process.exit(1);
} finally {
  db.close();
}

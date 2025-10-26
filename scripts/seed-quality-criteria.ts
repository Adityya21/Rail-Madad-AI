/**
 * Seed Resolution Quality Criteria
 * 
 * This script populates the database with predefined quality criteria
 * for different complaint categories.
 */

import { db } from "../db";
import { resolutionQualityCriteria } from "../db/schema-quality-check";

const qualityCriteriaData = [
  // Cleanliness Category
  {
    complaintCategory: "cleanliness" as const,
    criteriaType: "acknowledgment" as const,
    keywords: ["understand", "acknowledge", "noted", "aware", "recognize"],
    description: "Acknowledge the cleanliness issue reported",
    weight: 2,
    isRequired: true,
    exampleText: "We acknowledge the cleanliness issue you reported in coach A3.",
  },
  {
    complaintCategory: "cleanliness" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience"],
    description: "Sincere apology for the inconvenience",
    weight: 2,
    isRequired: true,
    exampleText: "We sincerely apologize for the inconvenience caused by the unclean conditions.",
  },
  {
    complaintCategory: "cleanliness" as const,
    criteriaType: "solution" as const,
    keywords: ["cleaned", "sanitized", "disinfected", "addressed", "resolved", "action taken"],
    description: "Explain the action taken to resolve the issue",
    weight: 4,
    isRequired: true,
    exampleText: "The coach has been thoroughly cleaned and sanitized by our housekeeping team.",
  },
  {
    complaintCategory: "cleanliness" as const,
    criteriaType: "future_assurance" as const,
    keywords: ["prevent", "ensure", "monitor", "regular", "inspection", "maintain"],
    description: "Assurance about preventing similar issues",
    weight: 1,
    isRequired: false,
    exampleText: "We will increase regular inspections to maintain high cleanliness standards.",
  },

  // Delay Category
  {
    complaintCategory: "delay" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience", "delayed"],
    description: "Apologize for the delay",
    weight: 2,
    isRequired: true,
    exampleText: "We sincerely apologize for the delay in your train journey.",
  },
  {
    complaintCategory: "delay" as const,
    criteriaType: "reason" as const,
    keywords: ["due to", "caused by", "because of", "reason", "technical", "maintenance", "signal", "track", "weather"],
    description: "Explain the reason for the delay",
    weight: 3,
    isRequired: true,
    exampleText: "The delay was caused by unexpected signal maintenance on the route.",
  },
  {
    complaintCategory: "delay" as const,
    criteriaType: "compensation" as const,
    keywords: ["refund", "compensation", "reimburse", "eligible", "claim", "entitled"],
    description: "Information about compensation eligibility",
    weight: 2,
    isRequired: false,
    exampleText: "You are eligible for a partial refund. Please submit your claim through our portal.",
  },
  {
    complaintCategory: "delay" as const,
    criteriaType: "future_assurance" as const,
    keywords: ["prevent", "avoid", "improve", "working on", "measures", "steps"],
    description: "Steps to prevent future delays",
    weight: 1,
    isRequired: false,
    exampleText: "We are taking measures to improve schedule adherence and minimize delays.",
  },

  // Food Quality Category
  {
    complaintCategory: "food_quality" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience"],
    description: "Apologize for poor food quality",
    weight: 2,
    isRequired: true,
    exampleText: "We apologize for the substandard food quality you experienced.",
  },
  {
    complaintCategory: "food_quality" as const,
    criteriaType: "reason" as const,
    keywords: ["due to", "caused by", "because", "supplier", "preparation", "storage"],
    description: "Explain the cause of the quality issue",
    weight: 3,
    isRequired: true,
    exampleText: "The issue was due to a temporary lapse in quality control at our catering facility.",
  },
  {
    complaintCategory: "food_quality" as const,
    criteriaType: "solution" as const,
    keywords: ["replaced", "refund", "improved", "addressed", "action", "resolved"],
    description: "Action taken to resolve the issue",
    weight: 4,
    isRequired: true,
    exampleText: "We have addressed this with our catering partner and you are eligible for a full refund.",
  },
  {
    complaintCategory: "food_quality" as const,
    criteriaType: "compensation" as const,
    keywords: ["refund", "compensation", "reimburse", "voucher", "complimentary"],
    description: "Compensation offered",
    weight: 2,
    isRequired: false,
    exampleText: "You will receive a full refund and a complimentary meal voucher for your next journey.",
  },

  // Staff Behavior Category
  {
    complaintCategory: "staff_behavior" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "behavior", "conduct"],
    description: "Apologize for staff behavior",
    weight: 2,
    isRequired: true,
    exampleText: "We deeply apologize for the unprofessional behavior of our staff member.",
  },
  {
    complaintCategory: "staff_behavior" as const,
    criteriaType: "solution" as const,
    keywords: ["counseled", "trained", "disciplinary", "addressed", "action", "spoken to"],
    description: "Action taken against the staff member",
    weight: 4,
    isRequired: true,
    exampleText: "The staff member has been counseled and appropriate disciplinary action has been taken.",
  },
  {
    complaintCategory: "staff_behavior" as const,
    criteriaType: "future_assurance" as const,
    keywords: ["training", "ensure", "prevent", "improve", "service", "standards"],
    description: "Steps to improve service standards",
    weight: 1,
    isRequired: true,
    exampleText: "We are conducting additional customer service training for all staff members.",
  },

  // Security Category
  {
    complaintCategory: "security" as const,
    criteriaType: "acknowledgment" as const,
    keywords: ["acknowledge", "noted", "aware", "understand", "concern"],
    description: "Acknowledge the security concern",
    weight: 2,
    isRequired: true,
    exampleText: "We acknowledge your security concern and take it very seriously.",
  },
  {
    complaintCategory: "security" as const,
    criteriaType: "solution" as const,
    keywords: ["investigated", "security", "patrol", "cctv", "personnel", "action"],
    description: "Security measures taken",
    weight: 4,
    isRequired: true,
    exampleText: "We have increased security patrols and are reviewing CCTV footage.",
  },
  {
    complaintCategory: "security" as const,
    criteriaType: "future_assurance" as const,
    keywords: ["enhance", "improve", "additional", "security", "measures", "prevent"],
    description: "Enhanced security measures",
    weight: 1,
    isRequired: true,
    exampleText: "Additional security personnel have been deployed to enhance passenger safety.",
  },

  // Technical Category
  {
    complaintCategory: "technical" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience"],
    description: "Apologize for technical issues",
    weight: 2,
    isRequired: true,
    exampleText: "We apologize for the technical malfunction that affected your journey.",
  },
  {
    complaintCategory: "technical" as const,
    criteriaType: "reason" as const,
    keywords: ["due to", "caused by", "technical", "malfunction", "failure", "issue"],
    description: "Explain the technical issue",
    weight: 3,
    isRequired: true,
    exampleText: "The issue was caused by a temporary electrical malfunction.",
  },
  {
    complaintCategory: "technical" as const,
    criteriaType: "solution" as const,
    keywords: ["repaired", "fixed", "resolved", "replaced", "maintenance", "technician"],
    description: "Technical resolution provided",
    weight: 4,
    isRequired: true,
    exampleText: "Our technical team has repaired the malfunction and tested all systems.",
  },

  // Refund Category
  {
    complaintCategory: "refund" as const,
    criteriaType: "acknowledgment" as const,
    keywords: ["acknowledge", "received", "noted", "understand", "request"],
    description: "Acknowledge the refund request",
    weight: 2,
    isRequired: true,
    exampleText: "We have received and acknowledged your refund request.",
  },
  {
    complaintCategory: "refund" as const,
    criteriaType: "solution" as const,
    keywords: ["processed", "refund", "credited", "bank", "days", "approved"],
    description: "Refund processing information",
    weight: 4,
    isRequired: true,
    exampleText: "Your refund has been approved and will be credited to your account within 5-7 business days.",
  },
  {
    complaintCategory: "refund" as const,
    criteriaType: "compensation" as const,
    keywords: ["amount", "full refund", "partial", "credited", "compensation"],
    description: "Refund amount details",
    weight: 2,
    isRequired: true,
    exampleText: "You will receive a full refund of ₹1,500 to your original payment method.",
  },

  // Facilities Category
  {
    complaintCategory: "facilities" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience"],
    description: "Apologize for facility issues",
    weight: 2,
    isRequired: true,
    exampleText: "We apologize for the inconvenience caused by the non-functional facility.",
  },
  {
    complaintCategory: "facilities" as const,
    criteriaType: "solution" as const,
    keywords: ["repaired", "fixed", "replaced", "maintenance", "restored", "working"],
    description: "Facility repair/resolution",
    weight: 4,
    isRequired: true,
    exampleText: "The facility has been repaired and is now fully functional.",
  },
  {
    complaintCategory: "facilities" as const,
    criteriaType: "future_assurance" as const,
    keywords: ["regular", "maintenance", "inspection", "ensure", "prevent"],
    description: "Preventive maintenance measures",
    weight: 1,
    isRequired: false,
    exampleText: "We have scheduled regular maintenance to prevent such issues in the future.",
  },

  // Booking Category
  {
    complaintCategory: "booking" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience"],
    description: "Apologize for booking issues",
    weight: 2,
    isRequired: true,
    exampleText: "We apologize for the difficulties you faced during the booking process.",
  },
  {
    complaintCategory: "booking" as const,
    criteriaType: "solution" as const,
    keywords: ["resolved", "booked", "confirmed", "ticket", "assistance", "helped"],
    description: "Booking resolution provided",
    weight: 4,
    isRequired: true,
    exampleText: "We have successfully resolved your booking issue and confirmed your ticket.",
  },
  {
    complaintCategory: "booking" as const,
    criteriaType: "compensation" as const,
    keywords: ["refund", "compensation", "waived", "discount", "voucher"],
    description: "Compensation for booking issues",
    weight: 2,
    isRequired: false,
    exampleText: "As compensation, we have waived the convenience fee for your booking.",
  },

  // Other Category (Generic)
  {
    complaintCategory: "other" as const,
    criteriaType: "acknowledgment" as const,
    keywords: ["acknowledge", "noted", "received", "understand", "concern"],
    description: "Acknowledge the issue",
    weight: 2,
    isRequired: true,
    exampleText: "We acknowledge your concern and appreciate you bringing this to our attention.",
  },
  {
    complaintCategory: "other" as const,
    criteriaType: "apology" as const,
    keywords: ["sorry", "apologize", "regret", "apologise", "inconvenience"],
    description: "General apology",
    weight: 2,
    isRequired: true,
    exampleText: "We sincerely apologize for any inconvenience this may have caused.",
  },
  {
    complaintCategory: "other" as const,
    criteriaType: "solution" as const,
    keywords: ["addressed", "resolved", "action", "investigated", "looked into"],
    description: "Action taken",
    weight: 4,
    isRequired: true,
    exampleText: "We have thoroughly investigated the matter and taken appropriate action.",
  },
];

async function seedQualityCriteria() {
  try {
    console.log("🌱 Starting to seed quality criteria...");

    // Check if criteria already exist
    const existingCriteria = await db.select().from(resolutionQualityCriteria).limit(1);
    
    if (existingCriteria.length > 0) {
      console.log("⚠️  Quality criteria already exist. Skipping seed...");
      console.log("   To re-seed, delete existing criteria first.");
      return;
    }

    // Insert all criteria
    for (const criteria of qualityCriteriaData) {
      await db.insert(resolutionQualityCriteria).values(criteria);
    }

    console.log(`✅ Successfully seeded ${qualityCriteriaData.length} quality criteria!`);
    console.log("\n📊 Breakdown by category:");
    
    const categoryCounts: Record<string, number> = {};
    for (const criteria of qualityCriteriaData) {
      categoryCounts[criteria.complaintCategory] = (categoryCounts[criteria.complaintCategory] || 0) + 1;
    }
    
    for (const [category, count] of Object.entries(categoryCounts)) {
      console.log(`   ${category}: ${count} criteria`);
    }

    console.log("\n🎯 Quality Check System is ready to use!");

  } catch (error) {
    console.error("❌ Error seeding quality criteria:", error);
    throw error;
  }
}

// Run the seed function
seedQualityCriteria()
  .then(() => {
    console.log("\n✨ Quality criteria seed completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Fatal error:", error);
    process.exit(1);
  });

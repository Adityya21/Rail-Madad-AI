/**
 * Resolution Quality Checker Service
 * 
 * This service performs automated quality checks on staff resolution submissions
 * using keyword matching, checklist validation, and scoring algorithms.
 */

import { db } from "@/db";
import { 
  resolutionQualityCriteria, 
  resolutionSubmissions,
  qualityCheckLogs,
  staffQualityPerformance 
} from "@/db/schema-quality-check";
import { complaints } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import type { ComplaintCategory } from "@/types";

// Quality score thresholds
export const QUALITY_THRESHOLDS = {
  AUTO_APPROVE: 90, // 90-100% auto-approved
  MANUAL_REVIEW: 60, // 60-89% requires manual review
  REWORK_REQUIRED: 0, // <60% sent back for rework
} as const;

// Criteria types and their weights
export const CRITERIA_WEIGHTS = {
  reason: 3,
  apology: 2,
  solution: 4,
  compensation: 2,
  future_assurance: 1,
  acknowledgment: 2,
} as const;

interface KeywordMatch {
  criteriaType: string;
  keyword: string;
  found: boolean;
  weight: number;
}

interface QualityCheckResult {
  autoScore: number;
  qualityGrade: "excellent" | "good" | "needs_improvement" | "poor";
  status: "auto_approved" | "pending_manual_review" | "requires_rework";
  keywordMatches: KeywordMatch[];
  missedCriteria: string[];
  feedback: string;
  decision: string;
}

/**
 * Performs automated quality check on a resolution submission
 */
export async function performQualityCheck(
  resolutionText: string,
  complaintCategory: ComplaintCategory,
  checklist: {
    checkedReason: boolean;
    checkedApology: boolean;
    checkedSolution: boolean;
    checkedFutureSteps: boolean;
    checkedCompensation: boolean;
  }
): Promise<QualityCheckResult> {
  const startTime = Date.now();

  // Get quality criteria for this complaint category
  const criteria = await db
    .select()
    .from(resolutionQualityCriteria)
    .where(
      and(
        eq(resolutionQualityCriteria.complaintCategory, complaintCategory),
        eq(resolutionQualityCriteria.isActive, true)
      )
    );

  if (criteria.length === 0) {
    // No criteria defined, use default scoring
    return performDefaultQualityCheck(resolutionText, checklist);
  }

  // Normalize resolution text for matching
  const normalizedText = resolutionText.toLowerCase().trim();

  // Perform keyword matching
  const keywordMatches: KeywordMatch[] = [];
  const missedCriteria: string[] = [];
  let totalWeight = 0;
  let achievedWeight = 0;

  for (const criterion of criteria) {
    const keywords = criterion.keywords as string[];
    const weight = criterion.weight;
    totalWeight += weight;

    // Check if any keyword matches
    let foundMatch = false;
    let matchedKeyword = "";

    for (const keyword of keywords) {
      if (normalizedText.includes(keyword.toLowerCase())) {
        foundMatch = true;
        matchedKeyword = keyword;
        achievedWeight += weight;
        break;
      }
    }

    keywordMatches.push({
      criteriaType: criterion.criteriaType,
      keyword: matchedKeyword || keywords[0],
      found: foundMatch,
      weight,
    });

    if (!foundMatch && criterion.isRequired) {
      missedCriteria.push(criterion.criteriaType);
    }
  }

  // Calculate keyword-based score (70% weight)
  const keywordScore = totalWeight > 0 ? (achievedWeight / totalWeight) * 70 : 0;

  // Calculate checklist-based score (30% weight)
  const checklistScore = calculateChecklistScore(checklist);

  // Combined score
  const autoScore = Math.round(keywordScore + checklistScore);

  // Validate checklist against keyword matches (detect false claims)
  const checklistValidation = validateChecklistAgainstKeywords(checklist, keywordMatches);

  // Determine quality grade and status
  const qualityGrade = determineQualityGrade(autoScore);
  const status = determineStatus(autoScore);

  // Generate feedback
  const feedback = generateFeedback(
    autoScore,
    missedCriteria,
    checklistValidation,
    keywordMatches
  );

  const processingTime = Date.now() - startTime;

  return {
    autoScore,
    qualityGrade,
    status,
    keywordMatches,
    missedCriteria,
    feedback,
    decision: status === "auto_approved" ? "auto_approved" : 
              status === "pending_manual_review" ? "requires_manual_review" : 
              "requires_rework",
  };
}

/**
 * Calculate score based on checklist completion (30% of total)
 */
function calculateChecklistScore(checklist: {
  checkedReason: boolean;
  checkedApology: boolean;
  checkedSolution: boolean;
  checkedFutureSteps: boolean;
  checkedCompensation: boolean;
}): number {
  const items = [
    { checked: checklist.checkedReason, weight: 3 },
    { checked: checklist.checkedApology, weight: 2 },
    { checked: checklist.checkedSolution, weight: 4 },
    { checked: checklist.checkedFutureSteps, weight: 1 },
    { checked: checklist.checkedCompensation, weight: 2 },
  ];

  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  const checkedWeight = items
    .filter((item) => item.checked)
    .reduce((sum, item) => sum + item.weight, 0);

  return (checkedWeight / totalWeight) * 30;
}

/**
 * Validate if checklist matches actual keyword findings
 */
function validateChecklistAgainstKeywords(
  checklist: any,
  keywordMatches: KeywordMatch[]
): { isValid: boolean; falsePositives: string[] } {
  const falsePositives: string[] = [];

  const checklistMap = {
    reason: checklist.checkedReason,
    apology: checklist.checkedApology,
    solution: checklist.checkedSolution,
    future_assurance: checklist.checkedFutureSteps,
    compensation: checklist.checkedCompensation,
  };

  for (const [criteriaType, isChecked] of Object.entries(checklistMap)) {
    if (isChecked) {
      const keywordMatch = keywordMatches.find(
        (match) => match.criteriaType === criteriaType
      );
      if (keywordMatch && !keywordMatch.found) {
        falsePositives.push(criteriaType);
      }
    }
  }

  return {
    isValid: falsePositives.length === 0,
    falsePositives,
  };
}

/**
 * Determine quality grade based on score
 */
function determineQualityGrade(
  score: number
): "excellent" | "good" | "needs_improvement" | "poor" {
  if (score >= 90) return "excellent";
  if (score >= 75) return "good";
  if (score >= 60) return "needs_improvement";
  return "poor";
}

/**
 * Determine status based on score
 */
function determineStatus(
  score: number
): "auto_approved" | "pending_manual_review" | "requires_rework" {
  if (score >= QUALITY_THRESHOLDS.AUTO_APPROVE) return "auto_approved";
  if (score >= QUALITY_THRESHOLDS.MANUAL_REVIEW) return "pending_manual_review";
  return "requires_rework";
}

/**
 * Generate detailed feedback for staff
 */
function generateFeedback(
  score: number,
  missedCriteria: string[],
  checklistValidation: { isValid: boolean; falsePositives: string[] },
  keywordMatches: KeywordMatch[]
): string {
  const feedbackParts: string[] = [];

  // Overall performance
  if (score >= 90) {
    feedbackParts.push("✅ Excellent resolution! All quality criteria met.");
  } else if (score >= 75) {
    feedbackParts.push("✅ Good resolution with minor improvements possible.");
  } else if (score >= 60) {
    feedbackParts.push("⚠️ Resolution needs improvement. Please address the missing criteria.");
  } else {
    feedbackParts.push("❌ Resolution requires significant rework. Please review all criteria.");
  }

  // Missed criteria
  if (missedCriteria.length > 0) {
    feedbackParts.push(
      `\n\n📋 Missing Required Elements:\n${missedCriteria
        .map((c) => `  • ${formatCriteriaName(c)}`)
        .join("\n")}`
    );
  }

  // Checklist validation warnings
  if (!checklistValidation.isValid) {
    feedbackParts.push(
      `\n\n⚠️ Checklist Discrepancies:\nYou checked the following items, but they were not detected in your resolution:\n${checklistValidation.falsePositives
        .map((c) => `  • ${formatCriteriaName(c)}`)
        .join("\n")}`
    );
  }

  // Recommendations
  const recommendations = generateRecommendations(missedCriteria, keywordMatches);
  if (recommendations.length > 0) {
    feedbackParts.push(`\n\n💡 Recommendations:\n${recommendations.join("\n")}`);
  }

  return feedbackParts.join("");
}

/**
 * Generate specific recommendations based on analysis
 */
function generateRecommendations(
  missedCriteria: string[],
  keywordMatches: KeywordMatch[]
): string[] {
  const recommendations: string[] = [];

  if (missedCriteria.includes("reason")) {
    recommendations.push("  • Explain the root cause of the issue clearly");
  }
  if (missedCriteria.includes("apology")) {
    recommendations.push("  • Include a sincere apology for the inconvenience");
  }
  if (missedCriteria.includes("solution")) {
    recommendations.push("  • Provide a clear solution or resolution to the problem");
  }
  if (missedCriteria.includes("compensation")) {
    recommendations.push("  • Mention any compensation or refund eligibility if applicable");
  }
  if (missedCriteria.includes("future_assurance")) {
    recommendations.push(
      "  • Assure the passenger about steps taken to prevent future occurrences"
    );
  }

  return recommendations;
}

/**
 * Format criteria name for display
 */
function formatCriteriaName(criteriaType: string): string {
  const names: Record<string, string> = {
    reason: "Explanation of the reason/cause",
    apology: "Sincere apology",
    solution: "Solution or resolution",
    compensation: "Compensation information",
    future_assurance: "Future prevention assurance",
    acknowledgment: "Issue acknowledgment",
  };
  return names[criteriaType] || criteriaType;
}

/**
 * Fallback quality check when no criteria are defined
 */
function performDefaultQualityCheck(
  resolutionText: string,
  checklist: any
): QualityCheckResult {
  // Basic checks
  const wordCount = resolutionText.trim().split(/\s+/).length;
  const hasApology = /sorry|apologize|regret|inconvenience/i.test(resolutionText);
  const hasSolution = /resolve|fix|address|solve|provide|refund|compensate/i.test(
    resolutionText
  );

  let score = 50; // Base score

  // Length check
  if (wordCount >= 30) score += 15;
  else if (wordCount >= 20) score += 10;
  else if (wordCount >= 10) score += 5;

  // Keyword checks
  if (hasApology) score += 15;
  if (hasSolution) score += 20;

  // Checklist bonus
  const checklistItems = Object.values(checklist).filter(Boolean).length;
  score += checklistItems * 2;

  score = Math.min(100, score);

  return {
    autoScore: score,
    qualityGrade: determineQualityGrade(score),
    status: determineStatus(score),
    keywordMatches: [],
    missedCriteria: [],
    feedback: generateDefaultFeedback(score, hasApology, hasSolution, wordCount),
    decision: determineStatus(score) === "auto_approved" ? "auto_approved" : 
              determineStatus(score) === "pending_manual_review" ? "requires_manual_review" : 
              "requires_rework",
  };
}

function generateDefaultFeedback(
  score: number,
  hasApology: boolean,
  hasSolution: boolean,
  wordCount: number
): string {
  const parts: string[] = [];

  if (score >= 90) {
    parts.push("✅ Excellent resolution!");
  } else if (score >= 60) {
    parts.push("⚠️ Resolution meets minimum requirements but could be improved.");
  } else {
    parts.push("❌ Resolution needs significant improvement.");
  }

  if (!hasApology) {
    parts.push("\n• Add a sincere apology");
  }
  if (!hasSolution) {
    parts.push("\n• Provide a clear solution or action taken");
  }
  if (wordCount < 20) {
    parts.push("\n• Provide more detailed explanation");
  }

  return parts.join("");
}

/**
 * Save quality check results to database
 */
export async function saveQualityCheckLog(
  resolutionSubmissionId: string,
  complaintId: string,
  complaintCategory: string,
  checkResult: QualityCheckResult,
  processingTimeMs: number
): Promise<void> {
  await db.insert(qualityCheckLogs).values({
    resolutionSubmissionId,
    complaintId,
    complaintCategory,
    checkType: "automated",
    scoreAfter: checkResult.autoScore,
    criteriaChecked: checkResult.keywordMatches.map((m) => m.criteriaType),
    criteriaMatched: checkResult.keywordMatches
      .filter((m) => m.found)
      .map((m) => m.criteriaType),
    criteriaMissed: checkResult.missedCriteria,
    keywordsFound: checkResult.keywordMatches
      .filter((m) => m.found)
      .map((m) => ({ type: m.criteriaType, keyword: m.keyword })),
    keywordsMissing: checkResult.keywordMatches
      .filter((m) => !m.found)
      .map((m) => ({ type: m.criteriaType, keyword: m.keyword })),
    decision: checkResult.decision as "auto_approved" | "requires_manual_review" | "requires_rework" | "approved" | "rejected",
    feedback: checkResult.feedback,
    processingTimeMs,
  });
}

/**
 * Update staff quality performance metrics
 */
export async function updateStaffPerformance(
  staffUserId: string,
  resolutionScore: number,
  status: string,
  keywordMatches: KeywordMatch[]
): Promise<void> {
  // Get existing performance record
  const [existingPerformance] = await db
    .select()
    .from(staffQualityPerformance)
    .where(eq(staffQualityPerformance.staffUserId, staffUserId))
    .limit(1);

  if (!existingPerformance) {
    // Create new performance record
    await db.insert(staffQualityPerformance).values({
      staffUserId,
      totalResolutions: 1,
      autoApprovedCount: status === "auto_approved" ? 1 : 0,
      manualReviewCount: status === "pending_manual_review" ? 1 : 0,
      rejectedCount: 0,
      reworkCount: status === "requires_rework" ? 1 : 0,
      averageAutoScore: resolutionScore,
      highestScore: resolutionScore,
      lowestScore: resolutionScore,
      ...calculateCriteriaScores(keywordMatches),
    });
  } else {
    // Update existing performance record
    const newTotal = existingPerformance.totalResolutions + 1;
    const newAverage = Math.round(
      (existingPerformance.averageAutoScore * existingPerformance.totalResolutions +
        resolutionScore) /
        newTotal
    );

    await db
      .update(staffQualityPerformance)
      .set({
        totalResolutions: newTotal,
        autoApprovedCount:
          existingPerformance.autoApprovedCount +
          (status === "auto_approved" ? 1 : 0),
        manualReviewCount:
          existingPerformance.manualReviewCount +
          (status === "pending_manual_review" ? 1 : 0),
        reworkCount:
          existingPerformance.reworkCount + (status === "requires_rework" ? 1 : 0),
        averageAutoScore: newAverage,
        highestScore: Math.max(existingPerformance.highestScore, resolutionScore),
        lowestScore: Math.min(existingPerformance.lowestScore, resolutionScore),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(staffQualityPerformance.staffUserId, staffUserId));
  }
}

/**
 * Calculate individual criteria scores from keyword matches
 */
function calculateCriteriaScores(keywordMatches: KeywordMatch[]): Record<string, number> {
  const scores: Record<string, number> = {
    reasonScore: 0,
    apologyScore: 0,
    solutionScore: 0,
    compensationScore: 0,
    futureAssuranceScore: 0,
  };

  for (const match of keywordMatches) {
    const scoreValue = match.found ? 100 : 0;
    
    switch (match.criteriaType) {
      case "reason":
        scores.reasonScore = scoreValue;
        break;
      case "apology":
        scores.apologyScore = scoreValue;
        break;
      case "solution":
        scores.solutionScore = scoreValue;
        break;
      case "compensation":
        scores.compensationScore = scoreValue;
        break;
      case "future_assurance":
        scores.futureAssuranceScore = scoreValue;
        break;
    }
  }

  return scores;
}

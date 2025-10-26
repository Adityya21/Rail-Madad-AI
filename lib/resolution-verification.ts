/**
 * Resolution Verification Service
 * 
 * Handles verification of complaint resolutions including:
 * - Time tracking and suspicious behavior detection
 * - Checklist validation
 * - Activity timeline logging
 * - Fake resolution detection
 */

import { db } from "@/db";
import {
  resolutionWorkEvidence,
  resolutionTimeTracking,
  complaintActivityTimeline,
  staffFakeResolutionMetrics,
  staffChecklistCompletions,
} from "@/db/schema-verification";
import { complaints } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

// Thresholds for suspicious behavior detection
const SUSPICIOUSLY_FAST_THRESHOLD = 30; // seconds
const SUSPICIOUSLY_SLOW_THRESHOLD = 72 * 60; // 72 hours in minutes
const MINIMUM_DESCRIPTION_LENGTH = 50; // characters
const GENERIC_PHRASES = [
  "issue resolved",
  "problem fixed",
  "taken care of",
  "done",
  "completed",
  "addressed",
];

interface ResolutionWorkData {
  complaintId: string;
  staffUserId: string;
  resolutionDescription: string;
  actionTaken: string;
  referenceId?: string;
  timeSpentMinutes?: number;
  startedWorkingAt?: string;
  checklistData?: {
    checklistId: string;
    completedItems: string[];
    skippedItems?: string[];
    itemNotes?: Record<string, string>;
  };
}

/**
 * Create work evidence record when staff submits a resolution
 */
export async function createWorkEvidence(
  data: ResolutionWorkData,
  resolutionSubmissionId?: string
): Promise<{ workEvidenceId: string; isSuspicious: boolean; warnings: string[] }> {
  const warnings: string[] = [];
  
  // Check for suspiciously fast resolution
  const submittedAt = new Date().toISOString();
  let isSuspiciouslyFast = false;
  
  if (data.startedWorkingAt) {
    const timeSpent = (new Date(submittedAt).getTime() - new Date(data.startedWorkingAt).getTime()) / 1000;
    if (timeSpent < SUSPICIOUSLY_FAST_THRESHOLD) {
      isSuspiciouslyFast = true;
      warnings.push(`⚠️ Resolution submitted very quickly (${Math.round(timeSpent)}s). Please ensure all work was completed.`);
    }
  }
  
  // Check for generic/short description
  const isGeneric = GENERIC_PHRASES.some(phrase => 
    data.resolutionDescription.toLowerCase().includes(phrase) && 
    data.resolutionDescription.length < 100
  );
  
  if (data.resolutionDescription.length < MINIMUM_DESCRIPTION_LENGTH) {
    warnings.push(`⚠️ Resolution description is too short. Please provide more detail (minimum ${MINIMUM_DESCRIPTION_LENGTH} characters).`);
  }
  
  if (isGeneric) {
    warnings.push("⚠️ Resolution appears generic. Please provide specific details about what was done.");
  }
  
  // Create work evidence record
  const [workEvidence] = await db
    .insert(resolutionWorkEvidence)
    .values({
      complaintId: data.complaintId,
      resolutionSubmissionId,
      staffUserId: data.staffUserId,
      resolutionDescription: data.resolutionDescription,
      actionTaken: data.actionTaken,
      referenceId: data.referenceId,
      timeSpentMinutes: data.timeSpentMinutes,
      startedWorkingAt: data.startedWorkingAt,
      submittedAt,
      isSuspiciouslyFast,
      completedChecklist: !!data.checklistData,
      hasProof: !!data.referenceId,
    })
    .returning();
  
  // If checklist data provided, save it
  if (data.checklistData && workEvidence) {
    await saveChecklistCompletion(
      data.complaintId,
      workEvidence.id,
      data.checklistData,
      data.staffUserId
    );
  }
  
  // Log activity
  await logActivity({
    complaintId: data.complaintId,
    activityType: "resolution_submitted",
    actorId: data.staffUserId,
    actorRole: "staff",
    description: "Staff member submitted resolution for review",
    metadata: {
      workEvidenceId: workEvidence.id,
      timeSpentMinutes: data.timeSpentMinutes,
      hasReferenceId: !!data.referenceId,
    },
    previousStatus: "in_progress",
    newStatus: "pending_admin_approval",
  });
  
  // Update staff metrics
  await updateStaffMetrics(data.staffUserId, {
    isSuspiciouslyFast,
    isGeneric,
    hasProof: !!data.referenceId,
  });
  
  return {
    workEvidenceId: workEvidence.id,
    isSuspicious: isSuspiciouslyFast || isGeneric,
    warnings,
  };
}

/**
 * Save checklist completion data
 */
async function saveChecklistCompletion(
  complaintId: string,
  workEvidenceId: string,
  checklistData: {
    checklistId: string;
    completedItems: string[];
    skippedItems?: string[];
    itemNotes?: Record<string, string>;
  },
  staffUserId: string
): Promise<void> {
  const totalItems = checklistData.completedItems.length + (checklistData.skippedItems?.length || 0);
  const completedCount = checklistData.completedItems.length;
  const completionPercentage = Math.round((completedCount / totalItems) * 100);
  
  await db.insert(staffChecklistCompletions).values({
    complaintId,
    workEvidenceId,
    checklistId: checklistData.checklistId,
    staffUserId,
    completedItems: checklistData.completedItems,
    skippedItems: checklistData.skippedItems && checklistData.skippedItems.length > 0 
      ? checklistData.skippedItems 
      : null,
    itemNotes: checklistData.itemNotes && Object.keys(checklistData.itemNotes).length > 0
      ? checklistData.itemNotes
      : null,
    totalItems,
    completedCount,
    completionPercentage,
  });
}

/**
 * Track resolution time metrics
 */
export async function trackResolutionTime(
  complaintId: string,
  staffUserId: string,
  milestone: {
    type: 
      | "assigned"
      | "first_viewed"
      | "started_work"
      | "submitted_resolution"
      | "admin_review_started"
      | "admin_approved"
      | "user_confirmed"
      | "final_closed";
    timestamp?: string;
  }
): Promise<void> {
  const timestamp = milestone.timestamp || new Date().toISOString();
  
  // Get or create time tracking record
  let [tracking] = await db
    .select()
    .from(resolutionTimeTracking)
    .where(
      and(
        eq(resolutionTimeTracking.complaintId, complaintId),
        eq(resolutionTimeTracking.staffUserId, staffUserId)
      )
    )
    .limit(1);
  
  if (!tracking) {
    // Create new tracking record
    [tracking] = await db
      .insert(resolutionTimeTracking)
      .values({
        complaintId,
        staffUserId,
        assignedAt: milestone.type === "assigned" ? timestamp : new Date().toISOString(),
      })
      .returning();
  }
  
  // Update milestone
  const updates: any = {};
  
  switch (milestone.type) {
    case "first_viewed":
      updates.firstViewedAt = timestamp;
      if (tracking.assignedAt) {
        updates.timeToFirstView = calculateMinutes(tracking.assignedAt, timestamp);
      }
      break;
    case "started_work":
      updates.startedWorkAt = timestamp;
      if (tracking.assignedAt) {
        updates.timeToStartWork = calculateMinutes(tracking.assignedAt, timestamp);
      }
      break;
    case "submitted_resolution":
      updates.submittedResolutionAt = timestamp;
      if (tracking.startedWorkAt) {
        updates.activeWorkTime = calculateMinutes(tracking.startedWorkAt, timestamp);
      }
      if (tracking.assignedAt) {
        updates.totalResolutionTime = calculateMinutes(tracking.assignedAt, timestamp);
        
        // Check if suspiciously fast or slow
        const totalMinutes = updates.totalResolutionTime;
        if (totalMinutes < 1) {
          updates.isSuspiciouslyFast = true;
        } else if (totalMinutes > SUSPICIOUSLY_SLOW_THRESHOLD) {
          updates.isSuspiciouslySlow = true;
        }
      }
      break;
    case "admin_review_started":
      updates.adminReviewStartedAt = timestamp;
      break;
    case "admin_approved":
      updates.adminApprovedAt = timestamp;
      if (tracking.adminReviewStartedAt) {
        updates.adminReviewTime = calculateMinutes(tracking.adminReviewStartedAt, timestamp);
      }
      break;
    case "user_confirmed":
      updates.userConfirmedAt = timestamp;
      break;
    case "final_closed":
      updates.finalClosedAt = timestamp;
      break;
  }
  
  if (Object.keys(updates).length > 0) {
    updates.updatedAt = new Date().toISOString();
    
    await db
      .update(resolutionTimeTracking)
      .set(updates)
      .where(eq(resolutionTimeTracking.id, tracking.id));
  }
}

/**
 * Calculate time difference in minutes
 */
function calculateMinutes(startTime: string, endTime: string): number {
  return Math.round((new Date(endTime).getTime() - new Date(startTime).getTime()) / (1000 * 60));
}

/**
 * Log activity to timeline
 */
export async function logActivity(activity: {
  complaintId: string;
  activityType: any;
  actorId: string;
  actorRole: "passenger" | "staff" | "admin" | "system";
  description: string;
  metadata?: any;
  previousStatus?: string;
  newStatus?: string;
  isVisibleToUser?: boolean;
  isVisibleToStaff?: boolean;
  isVisibleToAdmin?: boolean;
}): Promise<void> {
  await db.insert(complaintActivityTimeline).values({
    complaintId: activity.complaintId,
    activityType: activity.activityType,
    actorId: activity.actorId,
    actorRole: activity.actorRole,
    description: activity.description,
    metadata: activity.metadata,
    previousStatus: activity.previousStatus,
    newStatus: activity.newStatus,
    isVisibleToUser: activity.isVisibleToUser !== false,
    isVisibleToStaff: activity.isVisibleToStaff !== false,
    isVisibleToAdmin: activity.isVisibleToAdmin !== false,
  });
}

/**
 * Update staff fake resolution metrics
 */
async function updateStaffMetrics(
  staffUserId: string,
  indicators: {
    isSuspiciouslyFast?: boolean;
    isGeneric?: boolean;
    hasProof?: boolean;
  }
): Promise<void> {
  // Get or create metrics record
  let [metrics] = await db
    .select()
    .from(staffFakeResolutionMetrics)
    .where(eq(staffFakeResolutionMetrics.staffUserId, staffUserId))
    .limit(1);
  
  if (!metrics) {
    [metrics] = await db
      .insert(staffFakeResolutionMetrics)
      .values({
        staffUserId,
        totalResolutions: 0,
        suspicionScore: 0,
        trustScore: 100,
      })
      .returning();
  }
  
  // Update counts
  const updates: any = {
    totalResolutions: metrics.totalResolutions + 1,
  };
  
  if (indicators.isSuspiciouslyFast) {
    updates.suspiciouslyFastCount = metrics.suspiciouslyFastCount + 1;
  }
  
  if (indicators.isGeneric) {
    updates.genericResponseCount = metrics.genericResponseCount + 1;
  }
  
  if (!indicators.hasProof) {
    updates.missingProofCount = metrics.missingProofCount + 1;
  }
  
  // Calculate suspicion score (0-100)
  const totalResolutions = updates.totalResolutions;
  const suspiciousCount = 
    (updates.suspiciouslyFastCount ?? metrics.suspiciouslyFastCount) +
    (updates.genericResponseCount ?? metrics.genericResponseCount) +
    (updates.missingProofCount ?? metrics.missingProofCount);
  
  updates.suspicionScore = totalResolutions > 0 
    ? Math.min(100, Math.round((suspiciousCount / totalResolutions) * 100))
    : 0;
  updates.trustScore = 100 - updates.suspicionScore;
  
  // Flag if suspicion score is high
  if (updates.suspicionScore > 50 && !metrics.isFlagged) {
    updates.isFlagged = true;
    updates.flagReason = "High suspicion score detected";
    updates.flaggedAt = new Date().toISOString();
  }
  
  updates.updatedAt = new Date().toISOString();
  
  await db
    .update(staffFakeResolutionMetrics)
    .set(updates)
    .where(eq(staffFakeResolutionMetrics.staffUserId, staffUserId));
}

/**
 * Get comprehensive work evidence for a complaint
 */
export async function getWorkEvidence(complaintId: string) {
  const [evidence] = await db
    .select()
    .from(resolutionWorkEvidence)
    .where(eq(resolutionWorkEvidence.complaintId, complaintId))
    .limit(1);
  
  if (!evidence) return null;
  
  // Get checklist completion
  const [checklistCompletion] = await db
    .select()
    .from(staffChecklistCompletions)
    .where(eq(staffChecklistCompletions.workEvidenceId, evidence.id))
    .limit(1);
  
  // Get time tracking
  const [timeTracking] = await db
    .select()
    .from(resolutionTimeTracking)
    .where(eq(resolutionTimeTracking.complaintId, complaintId))
    .limit(1);
  
  // Get activity timeline
  const activities = await db
    .select()
    .from(complaintActivityTimeline)
    .where(eq(complaintActivityTimeline.complaintId, complaintId))
    .orderBy(complaintActivityTimeline.timestamp);
  
  return {
    evidence,
    checklistCompletion,
    timeTracking,
    activities,
  };
}

/**
 * Detect if a resolution is likely fake
 */
export function detectFakeResolution(workData: {
  resolutionDescription: string;
  timeSpentMinutes?: number;
  hasProof: boolean;
  checklistCompletionPercentage?: number;
}): {
  isSuspicious: boolean;
  suspicionReasons: string[];
  suspicionScore: number;
} {
  const reasons: string[] = [];
  let score = 0;
  
  // Check 1: Very short description
  if (workData.resolutionDescription.length < MINIMUM_DESCRIPTION_LENGTH) {
    reasons.push("Resolution description is too short");
    score += 25;
  }
  
  // Check 2: Generic phrases
  const isGeneric = GENERIC_PHRASES.some(phrase =>
    workData.resolutionDescription.toLowerCase().includes(phrase)
  );
  if (isGeneric && workData.resolutionDescription.length < 100) {
    reasons.push("Uses generic phrases without specific details");
    score += 20;
  }
  
  // Check 3: Suspiciously fast
  if (workData.timeSpentMinutes !== undefined && workData.timeSpentMinutes < 1) {
    reasons.push("Completed suspiciously fast (<1 minute)");
    score += 30;
  }
  
  // Check 4: No proof provided
  if (!workData.hasProof) {
    reasons.push("No reference ID or proof of work provided");
    score += 15;
  }
  
  // Check 5: Incomplete checklist
  if (
    workData.checklistCompletionPercentage !== undefined &&
    workData.checklistCompletionPercentage < 50
  ) {
    reasons.push("Checklist less than 50% complete");
    score += 10;
  }
  
  return {
    isSuspicious: score >= 40,
    suspicionReasons: reasons,
    suspicionScore: Math.min(100, score),
  };
}

/**
 * Get staff suspicious behavior metrics
 */
export async function getStaffSuspicionMetrics(staffUserId: string) {
  const [metrics] = await db
    .select()
    .from(staffFakeResolutionMetrics)
    .where(eq(staffFakeResolutionMetrics.staffUserId, staffUserId))
    .limit(1);
  
  return metrics || null;
}

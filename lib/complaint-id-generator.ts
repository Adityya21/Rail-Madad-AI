/**
 * Complaint ID Generator for Rail Madad System
 * Format: RM-YYYY-XXXXXX (e.g., RM-2025-000001)
 */

import { db } from "@/db";
import { complaints } from "@/db/schema";
import { sql, like, eq } from "drizzle-orm";

interface ComplaintIdOptions {
  prefix?: string;
  year?: number;
  padLength?: number;
}

export class ComplaintIdGenerator {
  private static readonly DEFAULT_PREFIX = "RM";
  private static readonly DEFAULT_PAD_LENGTH = 6;

  /**
   * Generate a unique complaint ID
   */
  static async generate(options: ComplaintIdOptions = {}): Promise<string> {
    const {
      prefix = ComplaintIdGenerator.DEFAULT_PREFIX,
      year = new Date().getFullYear(),
      padLength = ComplaintIdGenerator.DEFAULT_PAD_LENGTH
    } = options;

    try {
      // Get the next sequential number for the current year
      const sequenceNumber = await this.getNextSequenceNumber(year);
      
      // Format: RM-2025-000001
      const complaintId = `${prefix}-${year}-${sequenceNumber.toString().padStart(padLength, '0')}`;
      
      // Verify uniqueness (safety check)
      const existing = await db
        .select()
        .from(complaints)
        .where(eq(complaints.complaintId, complaintId))
        .limit(1);

      if (existing.length > 0) {
        // If somehow it exists, recursively try again
        return this.generate(options);
      }

      return complaintId;
    } catch (error) {
      console.error('Error generating complaint ID:', error);
      // Fallback to UUID-based ID if generation fails
      const fallbackId = `${prefix}-${year}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      return fallbackId;
    }
  }

  /**
   * Get the next sequence number for a given year
   */
  private static async getNextSequenceNumber(year: number): Promise<number> {
    try {
      // Get the highest sequence number for the current year
      const yearPattern = `RM-${year}-%`;
      const result = await db
        .select({
          maxId: sql<string>`MAX(${complaints.complaintId})`
        })
        .from(complaints)
        .where(like(complaints.complaintId, yearPattern));

      if (!result[0]?.maxId) {
        return 1;
      }

      // Extract sequence number from the ID (e.g., "RM-2025-000001" -> "000001")
      const lastId = result[0].maxId;
      const sequencePart = lastId.split('-')[2];
      const lastSequence = parseInt(sequencePart, 10);
      
      return lastSequence + 1;
    } catch (error) {
      console.error('Error getting sequence number:', error);
      // Start from 1 if there's an error
      return 1;
    }
  }

  /**
   * Validate complaint ID format
   */
  static isValidFormat(complaintId: string): boolean {
    const pattern = /^RM-\d{4}-\d{6}$/;
    return pattern.test(complaintId);
  }

  /**
   * Extract year from complaint ID
   */
  static extractYear(complaintId: string): number | null {
    if (!this.isValidFormat(complaintId)) {
      return null;
    }
    const parts = complaintId.split('-');
    return parseInt(parts[1], 10);
  }

  /**
   * Extract sequence number from complaint ID
   */
  static extractSequenceNumber(complaintId: string): number | null {
    if (!this.isValidFormat(complaintId)) {
      return null;
    }
    const parts = complaintId.split('-');
    return parseInt(parts[2], 10);
  }

  /**
   * Generate multiple complaint IDs (batch generation)
   */
  static async generateBatch(count: number, options: ComplaintIdOptions = {}): Promise<string[]> {
    const ids: string[] = [];
    const {
      prefix = ComplaintIdGenerator.DEFAULT_PREFIX,
      year = new Date().getFullYear(),
      padLength = ComplaintIdGenerator.DEFAULT_PAD_LENGTH
    } = options;

    let startSequence = await this.getNextSequenceNumber(year);

    for (let i = 0; i < count; i++) {
      const sequenceNumber = startSequence + i;
      const complaintId = `${prefix}-${year}-${sequenceNumber.toString().padStart(padLength, '0')}`;
      ids.push(complaintId);
    }

    return ids;
  }
}

// Export utility functions
export const generateComplaintId = ComplaintIdGenerator.generate.bind(ComplaintIdGenerator);
export const isValidComplaintId = ComplaintIdGenerator.isValidFormat.bind(ComplaintIdGenerator);
export const parseComplaintId = {
  extractYear: ComplaintIdGenerator.extractYear.bind(ComplaintIdGenerator),
  extractSequenceNumber: ComplaintIdGenerator.extractSequenceNumber.bind(ComplaintIdGenerator)
};
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { resolutionChecklists } from '@/db/schema';
import { eq } from 'drizzle-orm';

/**
 * GET /api/quality/checklists/[category]
 * 
 * Fetches the resolution checklist for a specific category.
 * Used by staff when resolving complaints to ensure quality standards.
 * 
 * Categories:
 * - booking
 * - cleanliness
 * - delay
 * - facilities
 * - food_quality
 * - other
 * - refund
 * - security
 * - staff_behavior
 * - technical
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { category: string } }
) {
  try {
    const { category } = params;

    // Validate category
    const validCategories = [
      'booking',
      'cleanliness',
      'delay',
      'facilities',
      'food_quality',
      'other',
      'refund',
      'security',
      'staff_behavior',
      'technical'
    ] as const;

    type ValidCategory = typeof validCategories[number];

    if (!validCategories.includes(category as ValidCategory)) {
      return NextResponse.json(
        { 
          error: 'Invalid category',
          validCategories,
          message: `Category must be one of: ${validCategories.join(', ')}`
        },
        { status: 400 }
      );
    }

    // Type-safe category after validation
    const validCategory = category as ValidCategory;

    // Fetch checklist from database
    const checklists = await db
      .select()
      .from(resolutionChecklists)
      .where(eq(resolutionChecklists.category, validCategory))
      .limit(1);

    if (checklists.length === 0) {
      return NextResponse.json(
        { 
          error: 'Checklist not found',
          category,
          message: `No checklist found for category: ${category}. Please run: npm run db:seed-resolution-checklists`
        },
        { status: 404 }
      );
    }

    const checklist = checklists[0];

    // Parse JSON items
    let items: string[];
    try {
      items = typeof checklist.items === 'string' 
        ? JSON.parse(checklist.items) 
        : checklist.items;
    } catch (error) {
      console.error('Error parsing checklist items:', error);
      return NextResponse.json(
        { error: 'Invalid checklist data format' },
        { status: 500 }
      );
    }

    // Return checklist data
    return NextResponse.json({
      success: true,
      checklist: {
        id: checklist.id,
        category: checklist.category,
        title: checklist.title,
        description: checklist.description,
        items,
        itemCount: items.length,
        minimumRequired: Math.ceil(items.length * 0.7), // 70% requirement
        createdAt: checklist.createdAt,
        updatedAt: checklist.updatedAt
      }
    });

  } catch (error) {
    console.error('Error fetching checklist:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * Example successful response:
 * {
 *   "success": true,
 *   "checklist": {
 *     "id": 1,
 *     "category": "cleanliness",
 *     "title": "Cleanliness Issues Resolution Checklist",
 *     "description": "Comprehensive checklist for resolving cleanliness complaints",
 *     "items": [
 *       "Inspect affected area and document current condition",
 *       "Verify complaint details match actual situation",
 *       ...
 *     ],
 *     "itemCount": 10,
 *     "minimumRequired": 7,
 *     "createdAt": "2024-01-15T10:30:00.000Z",
 *     "updatedAt": "2024-01-15T10:30:00.000Z"
 *   }
 * }
 * 
 * Example error response (invalid category):
 * {
 *   "error": "Invalid category",
 *   "validCategories": ["booking", "cleanliness", ...],
 *   "message": "Category must be one of: booking, cleanliness, ..."
 * }
 * 
 * Example error response (not found):
 * {
 *   "error": "Checklist not found",
 *   "category": "booking",
 *   "message": "No checklist found for category: booking. Please run: npm run db:seed-resolution-checklists"
 * }
 */

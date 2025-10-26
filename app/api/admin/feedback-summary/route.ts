import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-auth";
import { db } from '@/db';
import { userFeedback, users, complaints } from '@/db/schema';
import { eq, sql, desc } from 'drizzle-orm';

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

// GET /api/admin/feedback-summary - Get feedback summary for admin dashboard
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    try {
      // Get total feedback count and average rating
      const feedbackStats = await db
        .select({
          totalFeedbacks: sql<number>`cast(count(*) as int)`,
          averageRating: sql<number>`cast(avg(rating) as real)`
        })
        .from(userFeedback);

      const { totalFeedbacks, averageRating } = feedbackStats[0] || { totalFeedbacks: 0, averageRating: 0 };

      // Get category breakdown
      const categoryStats = await db
        .select({
          category: userFeedback.category,
          averageRating: sql<number>`cast(avg(rating) as real)`,
          count: sql<number>`cast(count(*) as int)`
        })
        .from(userFeedback)
        .groupBy(userFeedback.category);

      // Calculate categories with percentages based on 5-star scale
      const categories = categoryStats.map(stat => ({
        name: stat.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
        rating: Math.round(stat.averageRating * 10) / 10,
        percentage: Math.round((stat.averageRating / 5) * 100)
      }));

      // Get recent comments with user information
      const recentComments = await db
        .select({
          id: userFeedback.id,
          comment: userFeedback.comment,
          rating: userFeedback.rating,
          createdAt: userFeedback.createdAt,
          userFirstName: users.firstName,
          userLastName: users.lastName
        })
        .from(userFeedback)
        .leftJoin(users, eq(userFeedback.userId, users.id))
        .orderBy(desc(userFeedback.createdAt))
        .limit(5);

      const formattedRecentComments = recentComments.map(comment => ({
        id: comment.id,
        comment: comment.comment,
        rating: comment.rating,
        createdAt: comment.createdAt,
        user: comment.userFirstName && comment.userLastName 
          ? `${comment.userFirstName} ${comment.userLastName[0]}.`
          : 'Anonymous User'
      }));

      // If no feedback exists, provide fallback data
      const feedbackSummary = {
        averageRating: totalFeedbacks > 0 ? Math.round(averageRating * 10) / 10 : 0,
        totalFeedbacks: totalFeedbacks,
        categories: categories.length > 0 ? categories : [
          { name: 'Overall', rating: 0, percentage: 0 }
        ],
        recentComments: formattedRecentComments.length > 0 ? formattedRecentComments : []
      };

      return NextResponse.json(feedbackSummary);

    } catch (error) {
      console.error("Admin feedback summary error:", error);
      return NextResponse.json(
        { error: "Failed to fetch feedback summary" },
        { status: 500 }
      );
    }
  });
}
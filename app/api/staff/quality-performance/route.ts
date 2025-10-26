import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { staffQualityPerformance, resolutionSubmissions } from "@/db/schema-quality-check";
import { eq, desc } from "drizzle-orm";
import { withApiAuth } from "@/lib/api-auth";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/staff/quality-performance
 * Get quality performance metrics for the logged-in staff member
 */
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      const { searchParams } = new URL(authedRequest.url);
      const staffUserId = searchParams.get('staffId');

      // Admin can view any staff's performance, staff can only view their own
      let targetUserId = user.id;
      
      if (staffUserId && user.role === 'admin') {
        targetUserId = staffUserId;
      } else if (staffUserId && user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized. You can only view your own performance." },
          { status: 403 }
        );
      }

      // Get performance metrics
      const [performance] = await db
        .select()
        .from(staffQualityPerformance)
        .where(eq(staffQualityPerformance.staffUserId, targetUserId))
        .limit(1);

      if (!performance) {
        return NextResponse.json({
          success: true,
          performance: null,
          message: "No performance data available yet",
        });
      }

      // Get recent resolutions
      const recentResolutions = await db
        .select()
        .from(resolutionSubmissions)
        .where(eq(resolutionSubmissions.staffUserId, targetUserId))
        .orderBy(desc(resolutionSubmissions.createdAt))
        .limit(10);

      // Calculate performance trends
      const approvalRate = performance.totalResolutions > 0
        ? Math.round((performance.autoApprovedCount / performance.totalResolutions) * 100)
        : 0;

      const reworkRate = performance.totalResolutions > 0
        ? Math.round((performance.reworkCount / performance.totalResolutions) * 100)
        : 0;

      // Determine performance level
      let performanceLevel = "Good";
      let performanceColor = "green";
      let performanceMessage = "";

      if (performance.averageAutoScore >= 90) {
        performanceLevel = "Outstanding";
        performanceColor = "emerald";
        performanceMessage = "Excellent work! Your resolutions consistently meet all quality standards.";
      } else if (performance.averageAutoScore >= 75) {
        performanceLevel = "Excellent";
        performanceColor = "green";
        performanceMessage = "Great job! Your resolutions are high quality with minor room for improvement.";
      } else if (performance.averageAutoScore >= 60) {
        performanceLevel = "Good";
        performanceColor = "yellow";
        performanceMessage = "Good work, but focus on including all required elements in your resolutions.";
      } else {
        performanceLevel = "Needs Improvement";
        performanceColor = "red";
        performanceMessage = "Your resolutions need more attention to quality standards. Review the feedback carefully.";
      }

      // Generate recommendations
      const recommendations: string[] = [];
      
      if (performance.reasonScore < 70) {
        recommendations.push("Improve explaining the root cause of issues");
      }
      if (performance.apologyScore < 70) {
        recommendations.push("Include sincere apologies more consistently");
      }
      if (performance.solutionScore < 70) {
        recommendations.push("Provide clearer solutions and action steps");
      }
      if (performance.compensationScore < 70) {
        recommendations.push("Mention compensation eligibility when applicable");
      }
      if (performance.futureAssuranceScore < 70) {
        recommendations.push("Add assurance about preventing future issues");
      }

      return NextResponse.json({
        success: true,
        performance: {
          ...performance,
          performanceLevel,
          performanceColor,
          performanceMessage,
          approvalRate,
          reworkRate,
          recommendations,
        },
        recentResolutions,
        stats: {
          totalResolutions: performance.totalResolutions,
          autoApproved: performance.autoApprovedCount,
          manualReview: performance.manualReviewCount,
          rejected: performance.rejectedCount,
          rework: performance.reworkCount,
          averageScore: performance.averageAutoScore,
          highestScore: performance.highestScore,
          lowestScore: performance.lowestScore,
        },
        criteriaBreakdown: {
          reason: performance.reasonScore,
          apology: performance.apologyScore,
          solution: performance.solutionScore,
          compensation: performance.compensationScore,
          futureAssurance: performance.futureAssuranceScore,
        },
      });

    } catch (error) {
      console.error("Get quality performance error:", error);
      return NextResponse.json(
        { error: "Failed to fetch performance metrics" },
        { status: 500 }
      );
    }
  });
}

/**
 * GET /api/staff/quality-performance/leaderboard
 * Get leaderboard of all staff quality performance (Admin only)
 */
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    try {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: "Unauthorized. Admin access required." },
          { status: 403 }
        );
      }

      // Get all staff performance records
      const allPerformance = await db
        .select()
        .from(staffQualityPerformance)
        .orderBy(desc(staffQualityPerformance.averageAutoScore));

      // Enrich with user details
      const leaderboard = await Promise.all(
        allPerformance.map(async (perf) => {
          const [staffMember] = await db
            .select({
              id: users.id,
              firstName: users.firstName,
              lastName: users.lastName,
              email: users.email,
            })
            .from(users)
            .where(eq(users.id, perf.staffUserId))
            .limit(1);

          const approvalRate = perf.totalResolutions > 0
            ? Math.round((perf.autoApprovedCount / perf.totalResolutions) * 100)
            : 0;

          return {
            ...perf,
            staffMember,
            approvalRate,
          };
        })
      );

      // Calculate overall statistics
      const stats = {
        totalStaff: leaderboard.length,
        averageScore: leaderboard.length > 0
          ? Math.round(leaderboard.reduce((sum, p) => sum + p.averageAutoScore, 0) / leaderboard.length)
          : 0,
        topPerformers: leaderboard.filter(p => p.averageAutoScore >= 90).length,
        needsImprovement: leaderboard.filter(p => p.averageAutoScore < 60).length,
      };

      return NextResponse.json({
        success: true,
        leaderboard,
        stats,
      });

    } catch (error) {
      console.error("Get leaderboard error:", error);
      return NextResponse.json(
        { error: "Failed to fetch leaderboard" },
        { status: 500 }
      );
    }
  });
}

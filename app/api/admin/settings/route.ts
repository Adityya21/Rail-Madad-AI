import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-auth";

// Use Node.js runtime for JWT support
export const runtime = 'nodejs';
// Force dynamic rendering due to request.cookies usage
export const dynamic = 'force-dynamic';

// POST /api/admin/settings - Save admin settings
export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    try {
      const settings = await authedRequest.json();

      // Validate settings structure
      if (!settings || typeof settings !== 'object') {
        return NextResponse.json({ error: "Invalid settings data" }, { status: 400 });
      }

      // In production, this would save to a settings table in the database
      // For now, we'll just validate the structure and return success
      const validSettings = {
        notifications: {
          emailAlerts: Boolean(settings.notifications?.emailAlerts),
          criticalAlerts: Boolean(settings.notifications?.criticalAlerts),
          dailyReports: Boolean(settings.notifications?.dailyReports),
        },
        priorities: {
          autoEscalation: Boolean(settings.priorities?.autoEscalation),
          escalationTime: Math.max(1, Math.min(168, Number(settings.priorities?.escalationTime) || 24)), // 1-168 hours
          criticalThreshold: Math.max(1, Math.min(24, Number(settings.priorities?.criticalThreshold) || 2)), // 1-24 hours
        },
        ai: {
          autoClassification: Boolean(settings.ai?.autoClassification),
          confidenceThreshold: Math.max(0.1, Math.min(1.0, Number(settings.ai?.confidenceThreshold) || 0.8)),
          humanReview: Boolean(settings.ai?.humanReview),
        }
      };

      // TODO: Save to database
      // await db.insert(adminSettings).values({
      //   userId: user.id,
      //   settings: JSON.stringify(validSettings),
      //   updatedAt: new Date().toISOString()
      // });

      console.log(`Admin ${user.email} updated settings:`, validSettings);

      return NextResponse.json({ 
        success: true, 
        message: "Settings saved successfully",
        settings: validSettings
      });

    } catch (error) {
      console.error("Admin settings save error:", error);
      return NextResponse.json(
        { error: "Failed to save settings" },
        { status: 500 }
      );
    }
  });
}

// GET /api/admin/settings - Get current admin settings
export async function GET(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    try {
      // In production, this would fetch from database
      // For now, return default settings
      const defaultSettings = {
        notifications: {
          emailAlerts: true,
          criticalAlerts: true,
          dailyReports: false,
        },
        priorities: {
          autoEscalation: true,
          escalationTime: 24, // hours
          criticalThreshold: 2, // hours
        },
        ai: {
          autoClassification: true,
          confidenceThreshold: 0.8,
          humanReview: true,
        }
      };

      return NextResponse.json(defaultSettings);

    } catch (error) {
      console.error("Admin settings fetch error:", error);
      return NextResponse.json(
        { error: "Failed to fetch settings" },
        { status: 500 }
      );
    }
  });
}
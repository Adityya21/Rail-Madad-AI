/**
 * User Tracking Service for Rail Madad System
 * Tracks user interactions, page visits, and form behaviors
 */

import { db } from "@/db";
import { userTrackingEvents, performanceMetrics } from "@/db/schema";
import { sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export type TrackingEventType = 
  | "page_visit" 
  | "complaint_start" 
  | "complaint_submit" 
  | "form_abandon" 
  | "field_focus" 
  | "field_blur";

interface TrackingEvent {
  sessionId: string;
  userId?: string;
  eventType: TrackingEventType;
  routePath: string;
  userAgent?: string;
  ipAddress?: string;
  referrer?: string;
  metadata?: Record<string, any>;
}

interface PerformanceEvent {
  route: string;
  method: string;
  responseTime: number;
  statusCode: number;
  userId?: string;
}

export class UserTrackingService {
  
  /**
   * Track user event
   */
  static async trackEvent(event: TrackingEvent): Promise<void> {
    try {
      await db.insert(userTrackingEvents).values({
        sessionId: event.sessionId,
        userId: event.userId,
        eventType: event.eventType,
        routePath: event.routePath,
        userAgent: event.userAgent,
        ipAddress: event.ipAddress,
        referrer: event.referrer,
        metadata: event.metadata
      });
    } catch (error) {
      console.error('Error tracking user event:', error);
    }
  }

  /**
   * Track page visit from request
   */
  static async trackPageVisit(
    request: NextRequest,
    sessionId: string,
    userId?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    const userAgent = request.headers.get('user-agent') || undefined;
    const referer = request.headers.get('referer') || undefined;
    const ipAddress = this.getClientIP(request);
    
    await this.trackEvent({
      sessionId,
      userId,
      eventType: "page_visit",
      routePath: request.nextUrl.pathname,
      userAgent,
      ipAddress,
      referrer: referer,
      metadata
    });
  }

  /**
   * Track complaint form interaction
   */
  static async trackComplaintInteraction(
    sessionId: string,
    userId: string,
    eventType: "complaint_start" | "complaint_submit" | "form_abandon",
    formData?: Record<string, any>
  ): Promise<void> {
    await this.trackEvent({
      sessionId,
      userId,
      eventType,
      routePath: "/complaints/new",
      metadata: {
        formData: formData ? Object.keys(formData) : undefined,
        formProgress: this.calculateFormProgress(formData)
      }
    });
  }

  /**
   * Track field interactions (focus/blur events)
   */
  static async trackFieldInteraction(
    sessionId: string,
    userId: string,
    eventType: "field_focus" | "field_blur",
    fieldName: string,
    fieldValue?: string
  ): Promise<void> {
    await this.trackEvent({
      sessionId,
      userId,
      eventType,
      routePath: "/complaints/new",
      metadata: {
        fieldName,
        fieldValueLength: fieldValue?.length,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Track performance metrics
   */
  static async trackPerformance(event: PerformanceEvent): Promise<void> {
    try {
      await db.insert(performanceMetrics).values({
        route: event.route,
        method: event.method,
        responseTime: event.responseTime,
        statusCode: event.statusCode,
        userId: event.userId
      });
    } catch (error) {
      console.error('Error tracking performance:', error);
    }
  }

  /**
   * Get analytics data for admin dashboard
   */
  static async getAnalytics(timeframe: '24h' | '7d' | '30d' = '24h') {
    const timeMap = {
      '24h': new Date(Date.now() - 24 * 60 * 60 * 1000),
      '7d': new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      '30d': new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    };

    const since = timeMap[timeframe];

    try {
      // Get page visits
      const pageVisits = await db
        .select()
        .from(userTrackingEvents)
        .where(sql`${userTrackingEvents.timestamp} >= ${since.toISOString()}`);

      // Get complaint interactions
      const complaintEvents = pageVisits.filter(event => 
        ['complaint_start', 'complaint_submit', 'form_abandon'].includes(event.eventType)
      );

      // Get unique users
      const uniqueUsers = new Set(pageVisits.map(event => event.userId).filter(Boolean));

      // Get performance data
      const performanceData = await db
        .select()
        .from(performanceMetrics)
        .where(sql`${performanceMetrics.timestamp} >= ${since.toISOString()}`);

      return {
        totalPageViews: pageVisits.length,
        uniqueUsers: uniqueUsers.size,
        complaintSubmissions: complaintEvents.filter(e => e.eventType === 'complaint_submit').length,
        formAbandons: complaintEvents.filter(e => e.eventType === 'form_abandon').length,
        averageResponseTime: this.calculateAverageResponseTime(performanceData),
        popularPages: this.getPopularPages(pageVisits),
        hourlyActivity: this.getHourlyActivity(pageVisits),
        conversionRate: this.calculateConversionRate(complaintEvents)
      };
    } catch (error) {
      console.error('Error fetching analytics:', error);
      return null;
    }
  }

  /**
   * Get real-time user activity for /complaints/new route
   */
  static async getComplaintRouteActivity() {
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    try {
      const events = await db
        .select()
        .from(userTrackingEvents)
        .where(sql`
          ${userTrackingEvents.routePath} LIKE '%complaint%' 
          AND ${userTrackingEvents.timestamp} >= ${last24Hours.toISOString()}
        `);

      const activeUsers = new Set(events.map(e => e.sessionId));
      const submissions = events.filter(e => e.eventType === 'complaint_submit');
      const abandonments = events.filter(e => e.eventType === 'form_abandon');

      return {
        activeUsers: activeUsers.size,
        totalVisits: events.filter(e => e.eventType === 'page_visit').length,
        submissions: submissions.length,
        abandonments: abandonments.length,
        conversionRate: submissions.length / Math.max(activeUsers.size, 1) * 100
      };
    } catch (error) {
      console.error('Error fetching complaint route activity:', error);
      return null;
    }
  }

  // Helper methods
  private static getClientIP(request: NextRequest): string | undefined {
    const forwarded = request.headers.get('x-forwarded-for');
    const realIP = request.headers.get('x-real-ip');
    
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    
    return realIP || undefined;
  }

  private static calculateFormProgress(formData?: Record<string, any>): number {
    if (!formData) return 0;
    
    const totalFields = ['title', 'description', 'category', 'trainNumber', 'pnr'];
    const filledFields = totalFields.filter(field => formData[field]);
    
    return (filledFields.length / totalFields.length) * 100;
  }

  private static calculateAverageResponseTime(performanceData: any[]): number {
    if (performanceData.length === 0) return 0;
    
    const total = performanceData.reduce((sum, data) => sum + data.responseTime, 0);
    return Math.round(total / performanceData.length);
  }

  private static getPopularPages(events: any[]) {
    const pageCounts = events.reduce((acc, event) => {
      acc[event.routePath] = (acc[event.routePath] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(pageCounts)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 10)
      .map(([path, count]) => ({ path, count: count as number }));
  }

  private static getHourlyActivity(events: any[]) {
    const hourlyData = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
    
    events.forEach(event => {
      const hour = new Date(event.timestamp).getHours();
      hourlyData[hour].count++;
    });

    return hourlyData;
  }

  private static calculateConversionRate(complaintEvents: any[]): number {
    const starts = complaintEvents.filter(e => e.eventType === 'complaint_start').length;
    const submits = complaintEvents.filter(e => e.eventType === 'complaint_submit').length;
    
    return starts > 0 ? (submits / starts) * 100 : 0;
  }
}

// Helper function to generate session ID
export function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).substring(2)}`;
}

// Middleware helper for tracking
export function createTrackingMiddleware() {
  return async (request: NextRequest, response: Response) => {
    const startTime = Date.now();
    
    // Track the request
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    await UserTrackingService.trackPerformance({
      route: request.nextUrl.pathname,
      method: request.method,
      responseTime,
      statusCode: response.status
    });
  };
}
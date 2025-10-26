/**
 * Real-time Synchronization System for Rail Madad Admin Dashboard
 * Uses Server-Sent Events (SSE) for real-time updates
 */

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, users, userTrackingEvents, chatInteractions } from "@/db/schema";
import { eq, desc, gte, sql } from "drizzle-orm";
import { UserTrackingService } from "./user-tracking";

// Event types for real-time updates
export type RealTimeEventType = 
  | 'complaint_created'
  | 'complaint_updated' 
  | 'complaint_resolved'
  | 'user_activity'
  | 'dashboard_stats'
  | 'system_alert'
  | 'performance_update';

export interface RealTimeEvent {
  id: string;
  type: RealTimeEventType;
  timestamp: string;
  data: any;
  metadata?: {
    userId?: string;
    sessionId?: string;
    source?: string;
  };
}

// Global event store for managing active connections
class EventStore {
  private connections = new Map<string, {
    response: Response;
    controller: ReadableStreamDefaultController;
    lastHeartbeat: number;
    filters?: RealTimeEventType[];
  }>();

  private events: RealTimeEvent[] = [];
  private maxEvents = 1000; // Keep last 1000 events

  addConnection(
    connectionId: string, 
    response: Response, 
    controller: ReadableStreamDefaultController,
    filters?: RealTimeEventType[]
  ) {
    this.connections.set(connectionId, {
      response,
      controller,
      lastHeartbeat: Date.now(),
      filters
    });
    
    console.log(`SSE connection added: ${connectionId}`);
    this.sendHeartbeat(connectionId);
  }

  removeConnection(connectionId: string) {
    this.connections.delete(connectionId);
    console.log(`SSE connection removed: ${connectionId}`);
  }

  broadcast(event: RealTimeEvent) {
    // Store event
    this.events.push(event);
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }

    // Send to all active connections
    this.connections.forEach((conn, connectionId) => {
      try {
        // Check if connection has filters and if event matches
        if (conn.filters && !conn.filters.includes(event.type)) {
          return;
        }

        const sseData = `data: ${JSON.stringify(event)}\n\n`;
        conn.controller.enqueue(new TextEncoder().encode(sseData));
      } catch (error) {
        console.error(`Error sending event to connection ${connectionId}:`, error);
        this.removeConnection(connectionId);
      }
    });
  }

  sendHeartbeat(connectionId?: string) {
    const heartbeatEvent: RealTimeEvent = {
      id: `heartbeat_${Date.now()}`,
      type: 'system_alert',
      timestamp: new Date().toISOString(),
      data: { type: 'heartbeat', message: 'Connection active' }
    };

    if (connectionId) {
      const conn = this.connections.get(connectionId);
      if (conn) {
        try {
          const sseData = `data: ${JSON.stringify(heartbeatEvent)}\n\n`;
          conn.controller.enqueue(new TextEncoder().encode(sseData));
          conn.lastHeartbeat = Date.now();
        } catch (error) {
          console.error(`Heartbeat failed for ${connectionId}:`, error);
          this.removeConnection(connectionId);
        }
      }
    } else {
      // Send heartbeat to all connections
      this.broadcast(heartbeatEvent);
    }
  }

  getRecentEvents(limit: number = 10): RealTimeEvent[] {
    return this.events.slice(-limit);
  }

  cleanup() {
    const now = Date.now();
    const timeout = 5 * 60 * 1000; // 5 minutes

    this.connections.forEach((conn, connectionId) => {
      if (now - conn.lastHeartbeat > timeout) {
        console.log(`Cleaning up stale connection: ${connectionId}`);
        this.removeConnection(connectionId);
      }
    });
  }

  getConnectionCount(): number {
    return this.connections.size;
  }
}

// Global event store instance
const globalEventStore = new EventStore();

// Start periodic cleanup and heartbeat
setInterval(() => {
  globalEventStore.cleanup();
  globalEventStore.sendHeartbeat();
}, 60000); // Every minute

export class RealTimeSyncService {
  
  /**
   * Create SSE endpoint for real-time updates
   */
  static createSSEHandler() {
    return async (request: NextRequest) => {
      const { searchParams } = new URL(request.url);
      const connectionId = searchParams.get('connectionId') || `conn_${Date.now()}_${Math.random()}`;
      const filtersParam = searchParams.get('filters');
      const filters = filtersParam ? filtersParam.split(',') as RealTimeEventType[] : undefined;

      // Create readable stream for SSE
      const stream = new ReadableStream({
        start(controller) {
          // Set up SSE headers
          const response = new Response(stream, {
            headers: {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              'Connection': 'keep-alive',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Headers': 'Cache-Control'
            }
          });

          // Add connection to store
          globalEventStore.addConnection(connectionId, response, controller, filters);

          // Send initial connection event
          const welcomeEvent: RealTimeEvent = {
            id: `welcome_${Date.now()}`,
            type: 'system_alert',
            timestamp: new Date().toISOString(),
            data: { 
              message: 'Connected to Rail Madad real-time updates',
              connectionId,
              filters: filters || 'all'
            }
          };

          const sseData = `data: ${JSON.stringify(welcomeEvent)}\n\n`;
          controller.enqueue(new TextEncoder().encode(sseData));

          // Send recent events on connection
          const recentEvents = globalEventStore.getRecentEvents(5);
          recentEvents.forEach(event => {
            if (!filters || filters.includes(event.type)) {
              const eventData = `data: ${JSON.stringify(event)}\n\n`;
              controller.enqueue(new TextEncoder().encode(eventData));
            }
          });
        },

        cancel() {
          globalEventStore.removeConnection(connectionId);
        }
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Cache-Control'
        }
      });
    };
  }

  /**
   * Broadcast complaint creation event
   */
  static async broadcastComplaintCreated(complaint: any) {
    const event: RealTimeEvent = {
      id: `complaint_created_${complaint.id}`,
      type: 'complaint_created',
      timestamp: new Date().toISOString(),
      data: {
        complaintId: complaint.complaintId,
        title: complaint.title,
        category: complaint.category,
        priority: complaint.priority,
        status: complaint.status,
        createdAt: complaint.createdAt,
        message: `New complaint ${complaint.complaintId} has been submitted`,
        displayText: `New ${complaint.priority} priority ${complaint.category} complaint: ${complaint.title}`
      },
      metadata: {
        userId: complaint.userId,
        source: 'complaint_system'
      }
    };

    globalEventStore.broadcast(event);
  }

  /**
   * Broadcast complaint status update
   */
  static async broadcastComplaintUpdated(complaint: any, previousStatus: string) {
    const event: RealTimeEvent = {
      id: `complaint_updated_${complaint.id}`,
      type: 'complaint_updated',
      timestamp: new Date().toISOString(),
      data: {
        complaintId: complaint.complaintId,
        title: complaint.title,
        previousStatus,
        newStatus: complaint.status,
        updatedAt: complaint.updatedAt,
        message: `Complaint ${complaint.complaintId} status changed from ${previousStatus} to ${complaint.status}`,
        displayText: `${complaint.complaintId}: ${previousStatus} → ${complaint.status}`
      },
      metadata: {
        userId: complaint.userId,
        source: 'complaint_system'
      }
    };

    globalEventStore.broadcast(event);
  }

  /**
   * Broadcast user activity updates
   */
  static async broadcastUserActivity(activity: {
    type: string;
    userId?: string;
    sessionId: string;
    details: any;
  }) {
    const event: RealTimeEvent = {
      id: `user_activity_${Date.now()}`,
      type: 'user_activity',
      timestamp: new Date().toISOString(),
      data: {
        activityType: activity.type,
        details: activity.details,
        message: `User activity: ${activity.type}`,
        sessionId: activity.sessionId
      },
      metadata: {
        userId: activity.userId,
        sessionId: activity.sessionId,
        source: 'user_tracking'
      }
    };

    globalEventStore.broadcast(event);
  }

  /**
   * Broadcast dashboard statistics updates
   */
  static async broadcastDashboardStats(stats: any) {
    const event: RealTimeEvent = {
      id: `dashboard_stats_${Date.now()}`,
      type: 'dashboard_stats',
      timestamp: new Date().toISOString(),
      data: {
        ...stats,
        message: 'Dashboard statistics updated',
        totalComplaints: stats.totalComplaints,
        recentComplaints: stats.recentComplaints,
        activeUsers: stats.activeUsers
      },
      metadata: {
        source: 'dashboard_system'
      }
    };

    globalEventStore.broadcast(event);
  }

  /**
   * Broadcast system performance updates
   */
  static async broadcastPerformanceUpdate(performance: {
    responseTime: number;
    memoryUsage?: any;
    connectionCount: number;
    cacheHitRate?: number;
  }) {
    const event: RealTimeEvent = {
      id: `performance_${Date.now()}`,
      type: 'performance_update',
      timestamp: new Date().toISOString(),
      data: {
        ...performance,
        message: 'System performance metrics updated',
        status: performance.responseTime < 1000 ? 'good' : performance.responseTime < 3000 ? 'moderate' : 'slow'
      },
      metadata: {
        source: 'performance_monitor'
      }
    };

    globalEventStore.broadcast(event);
  }

  /**
   * Get real-time dashboard data
   */
  static async getDashboardRealtimeData() {
    try {
      const [
        recentComplaints,
        activeUserSessions,
        recentChatInteractions,
        systemStats
      ] = await Promise.all([
        // Recent complaints (last 10)
        db.select({
          id: complaints.id,
          complaintId: complaints.complaintId,
          title: complaints.title,
          category: complaints.category,
          status: complaints.status,
          createdAt: complaints.createdAt,
          userFirstName: users.firstName,
          userLastName: users.lastName
        })
        .from(complaints)
        .leftJoin(users, eq(complaints.userId, users.id))
        .orderBy(desc(complaints.createdAt))
        .limit(10),

        // Active user sessions (last 1 hour)
        db.select({
          sessionId: userTrackingEvents.sessionId,
          userId: userTrackingEvents.userId,
          lastActivity: sql<string>`MAX(${userTrackingEvents.timestamp})`
        })
        .from(userTrackingEvents)
        .where(gte(userTrackingEvents.timestamp, new Date(Date.now() - 60 * 60 * 1000).toISOString()))
        .groupBy(userTrackingEvents.sessionId, userTrackingEvents.userId)
        .orderBy(sql`MAX(${userTrackingEvents.timestamp}) DESC`)
        .limit(20),

        // Recent chat interactions (last 10)
        db.select({
          id: chatInteractions.id,
          sessionId: chatInteractions.sessionId,
          messageType: chatInteractions.messageType,
          message: chatInteractions.message,
          createdAt: chatInteractions.createdAt
        })
        .from(chatInteractions)
        .orderBy(desc(chatInteractions.createdAt))
        .limit(10),

        // System statistics
        Promise.resolve({
          connectionCount: globalEventStore.getConnectionCount(),
          timestamp: new Date().toISOString()
        })
      ]);

      return {
        recentComplaints,
        activeUserSessions: activeUserSessions.length,
        recentChatInteractions,
        systemStats,
        lastUpdated: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error fetching dashboard real-time data:', error);
      return {
        error: 'Failed to fetch real-time data',
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Start periodic dashboard updates
   */
  static startPeriodicUpdates(intervalMs: number = 30000) {
    setInterval(async () => {
      try {
        const dashboardData = await this.getDashboardRealtimeData();
        await this.broadcastDashboardStats(dashboardData);
        
        // Also broadcast performance metrics
        const userAnalytics = await UserTrackingService.getAnalytics('24h');
        if (userAnalytics) {
          await this.broadcastPerformanceUpdate({
            responseTime: userAnalytics.averageResponseTime,
            connectionCount: globalEventStore.getConnectionCount(),
            cacheHitRate: 0.85 // This would be real in production
          });
        }
      } catch (error) {
        console.error('Error in periodic dashboard update:', error);
      }
    }, intervalMs);
  }

  /**
   * Get connection statistics
   */
  static getConnectionStats() {
    return {
      activeConnections: globalEventStore.getConnectionCount(),
      recentEvents: globalEventStore.getRecentEvents(10).length,
      uptime: process.uptime ? process.uptime() : 0,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Send custom event to all connections
   */
  static broadcastCustomEvent(eventType: RealTimeEventType, data: any, metadata?: any) {
    const event: RealTimeEvent = {
      id: `custom_${Date.now()}_${Math.random()}`,
      type: eventType,
      timestamp: new Date().toISOString(),
      data,
      metadata: metadata || { source: 'custom' }
    };

    globalEventStore.broadcast(event);
  }

  /**
   * Emergency alert broadcasting
   */
  static broadcastEmergencyAlert(message: string, severity: 'low' | 'medium' | 'high' | 'critical') {
    const event: RealTimeEvent = {
      id: `emergency_${Date.now()}`,
      type: 'system_alert',
      timestamp: new Date().toISOString(),
      data: {
        type: 'emergency',
        message,
        severity,
        requiresAcknowledgment: severity === 'critical',
        displayText: `⚠️ ${severity.toUpperCase()}: ${message}`
      },
      metadata: {
        source: 'emergency_system'
      }
    };

    globalEventStore.broadcast(event);
  }
}

// Start periodic updates when module loads
RealTimeSyncService.startPeriodicUpdates();

// Export the SSE handler for use in API routes
export const sseHandler = RealTimeSyncService.createSSEHandler();
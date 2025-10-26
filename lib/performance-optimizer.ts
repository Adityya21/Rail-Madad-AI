/**
 * Performance Optimization Utilities for Rail Madad System
 * Includes caching, query optimization, and lazy loading helpers
 */

import { unstable_cache } from 'next/cache';
import { db } from "@/db";
import { complaints, users, userTrackingEvents } from "@/db/schema";
import { sql, and } from "drizzle-orm";

// Cache configuration
const CACHE_TAGS = {
  COMPLAINTS: 'complaints',
  USERS: 'users',
  ANALYTICS: 'analytics',
  DASHBOARD: 'dashboard'
} as const;

const CACHE_DURATIONS = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 1800, // 30 minutes
  VERY_LONG: 3600 // 1 hour
} as const;

export class PerformanceOptimizer {
  
  /**
   * Cached complaint queries with optimized indexing suggestions
   */
  static getCachedComplaints = unstable_cache(
    async (limit: number = 50, offset: number = 0) => {
      // Optimized query with only necessary fields
      return await db
        .select({
          id: complaints.id,
          complaintId: complaints.complaintId,
          title: complaints.title,
          category: complaints.category,
          priority: complaints.priority,
          status: complaints.status,
          createdAt: complaints.createdAt,
          updatedAt: complaints.updatedAt,
          userFirstName: users.firstName,
          userLastName: users.lastName,
          userEmail: users.email
        })
        .from(complaints)
        .leftJoin(users, sql`${complaints.userId} = ${users.id}`)
        .orderBy(sql`${complaints.createdAt} DESC`)
        .limit(limit)
        .offset(offset);
    },
    ['complaints-list'],
    {
      tags: [CACHE_TAGS.COMPLAINTS],
      revalidate: CACHE_DURATIONS.SHORT
    }
  );

  /**
   * Cached dashboard analytics with longer cache duration
   */
  static getCachedDashboardAnalytics = unstable_cache(
    async (timeframe: '24h' | '7d' | '30d' = '24h') => {
      const timeMap = {
        '24h': new Date(Date.now() - 24 * 60 * 60 * 1000),
        '7d': new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        '30d': new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      };
      const since = timeMap[timeframe];

      // Batch multiple queries for better performance
      const [
        totalComplaints,
        statusCounts,
        categoryCounts,
        priorityCounts,
        recentComplaints
      ] = await Promise.all([
        // Total complaints count
        db.select({ count: sql<number>`COUNT(*)` }).from(complaints),
        
        // Status distribution
        db.select({
          status: complaints.status,
          count: sql<number>`COUNT(*)`
        }).from(complaints).groupBy(complaints.status),
        
        // Category distribution
        db.select({
          category: complaints.category,
          count: sql<number>`COUNT(*)`
        }).from(complaints).groupBy(complaints.category),
        
        // Priority distribution
        db.select({
          priority: complaints.priority,
          count: sql<number>`COUNT(*)`
        }).from(complaints).groupBy(complaints.priority),
        
        // Recent complaints count
        db.select({ count: sql<number>`COUNT(*)` })
          .from(complaints)
          .where(sql`${complaints.createdAt} >= ${since.toISOString()}`)
      ]);

      return {
        totalComplaints: totalComplaints[0]?.count || 0,
        recentComplaints: recentComplaints[0]?.count || 0,
        statusDistribution: statusCounts,
        categoryDistribution: categoryCounts,
        priorityDistribution: priorityCounts,
        generatedAt: new Date().toISOString()
      };
    },
    ['dashboard-analytics'],
    {
      tags: [CACHE_TAGS.DASHBOARD, CACHE_TAGS.ANALYTICS],
      revalidate: CACHE_DURATIONS.MEDIUM
    }
  );

  /**
   * Cached user statistics
   */
  static getCachedUserStats = unstable_cache(
    async () => {
      const [totalUsers, activeUsers, userRoleDistribution] = await Promise.all([
        db.select({ count: sql<number>`COUNT(*)` }).from(users),
        db.select({ count: sql<number>`COUNT(*)` }).from(users).where(sql`${users.isActive} = 1`),
        db.select({
          role: users.role,
          count: sql<number>`COUNT(*)`
        }).from(users).groupBy(users.role)
      ]);

      return {
        totalUsers: totalUsers[0]?.count || 0,
        activeUsers: activeUsers[0]?.count || 0,
        roleDistribution: userRoleDistribution
      };
    },
    ['user-stats'],
    {
      tags: [CACHE_TAGS.USERS],
      revalidate: CACHE_DURATIONS.LONG
    }
  );

  /**
   * Optimized complaint search with full-text search simulation
   */
  static async searchComplaints(
    searchTerm: string,
    filters: {
      status?: string;
      category?: string;
      priority?: string;
      dateFrom?: string;
      dateTo?: string;
    } = {},
    limit: number = 20,
    offset: number = 0
  ) {
    // Build all where conditions
    const conditions = [
      sql`(
        ${complaints.title} LIKE ${'%' + searchTerm + '%'} OR 
        ${complaints.description} LIKE ${'%' + searchTerm + '%'} OR
        ${complaints.complaintId} LIKE ${'%' + searchTerm + '%'} OR
        ${complaints.category} LIKE ${'%' + searchTerm + '%'}
      )`
    ];

    // Apply filters
    if (filters.status) {
      conditions.push(sql`${complaints.status} = ${filters.status}`);
    }
    if (filters.category) {
      conditions.push(sql`${complaints.category} = ${filters.category}`);
    }
    if (filters.priority) {
      conditions.push(sql`${complaints.priority} = ${filters.priority}`);
    }
    if (filters.dateFrom) {
      conditions.push(sql`${complaints.createdAt} >= ${filters.dateFrom}`);
    }
    if (filters.dateTo) {
      conditions.push(sql`${complaints.createdAt} <= ${filters.dateTo}`);
    }

    const query = db
      .select({
        id: complaints.id,
        complaintId: complaints.complaintId,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        priority: complaints.priority,
        status: complaints.status,
        createdAt: complaints.createdAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email,
        // Relevance scoring simulation
        relevance: sql<number>`
          CASE 
            WHEN ${complaints.title} LIKE ${'%' + searchTerm + '%'} THEN 10
            WHEN ${complaints.description} LIKE ${'%' + searchTerm + '%'} THEN 5
            WHEN ${complaints.complaintId} LIKE ${'%' + searchTerm + '%'} THEN 15
            ELSE 1
          END
        `
      })
      .from(complaints)
      .leftJoin(users, sql`${complaints.userId} = ${users.id}`)
      .where(and(...conditions));

    return await query
      .orderBy(sql`relevance DESC, ${complaints.createdAt} DESC`)
      .limit(limit)
      .offset(offset);
  }

  /**
   * Batch operations for better performance
   */
  static async batchUpdateComplaintStatus(
    complaintIds: string[],
    newStatus: "new" | "assigned" | "in_progress" | "resolved" | "closed" | "rejected",
    updatedBy: string
  ): Promise<number> {
    // Use a single UPDATE query instead of multiple individual updates
    const result = await db
      .update(complaints)
      .set({ 
        status: newStatus, 
        updatedAt: new Date().toISOString() 
      })
      .where(sql`${complaints.id} IN ${complaintIds}`)
      .returning({ id: complaints.id });

    // Invalidate relevant caches
    this.invalidateCache([CACHE_TAGS.COMPLAINTS, CACHE_TAGS.DASHBOARD]);

    return result.length;
  }

  /**
   * Lazy loading helper for paginated data
   */
  static createLazyLoader<T>(
    queryFn: (limit: number, offset: number) => Promise<T[]>,
    pageSize: number = 20
  ) {
    return {
      async loadPage(page: number): Promise<T[]> {
        const offset = page * pageSize;
        return await queryFn(pageSize, offset);
      },
      
      async *loadAll(): AsyncGenerator<T[], void, unknown> {
        let page = 0;
        let hasMore = true;
        
        while (hasMore) {
          const items = await this.loadPage(page);
          if (items.length === 0) {
            hasMore = false;
          } else {
            yield items;
            page++;
            hasMore = items.length === pageSize;
          }
        }
      }
    };
  }

  /**
   * Database connection pool optimization
   */
  static async healthCheck(): Promise<{
    healthy: boolean;
    responseTime: number;
    connectionCount?: number;
    cacheHitRate?: number;
  }> {
    const startTime = Date.now();
    
    try {
      // Simple health check query
      await db.select({ count: sql<number>`COUNT(*)` }).from(complaints).limit(1);
      
      const responseTime = Date.now() - startTime;
      
      return {
        healthy: true,
        responseTime,
        // These would be real metrics in production
        connectionCount: 5,
        cacheHitRate: 0.85
      };
    } catch (error) {
      return {
        healthy: false,
        responseTime: Date.now() - startTime
      };
    }
  }

  /**
   * Query optimization suggestions
   */
  static getDatabaseOptimizationSuggestions(): string[] {
    return [
      // Index suggestions for better query performance
      "CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);",
      "CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);",
      "CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at);",
      "CREATE INDEX IF NOT EXISTS idx_complaints_user_id ON complaints(user_id);",
      "CREATE INDEX IF NOT EXISTS idx_complaints_complaint_id ON complaints(complaint_id);",
      "CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);",
      "CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);",
      "CREATE INDEX IF NOT EXISTS idx_tracking_events_session ON user_tracking_events(session_id);",
      "CREATE INDEX IF NOT EXISTS idx_tracking_events_timestamp ON user_tracking_events(timestamp);",
      "CREATE INDEX IF NOT EXISTS idx_chat_interactions_session ON chat_interactions(session_id);",
      
      // Composite indexes for common query patterns
      "CREATE INDEX IF NOT EXISTS idx_complaints_status_created ON complaints(status, created_at);",
      "CREATE INDEX IF NOT EXISTS idx_complaints_category_status ON complaints(category, status);",
      "CREATE INDEX IF NOT EXISTS idx_users_role_active ON users(role, is_active);"
    ];
  }

  /**
   * Cache invalidation utilities
   */
  static invalidateCache(tags: string[]) {
    // In Next.js, you would use revalidateTag
    // This is a placeholder for the actual implementation
    console.log(`Invalidating cache for tags: ${tags.join(', ')}`);
  }

  static invalidateAllCache() {
    this.invalidateCache(Object.values(CACHE_TAGS));
  }

  /**
   * Memory usage monitoring
   */
  static getMemoryUsage() {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      const usage = process.memoryUsage();
      return {
        rss: Math.round(usage.rss / 1024 / 1024), // MB
        heapTotal: Math.round(usage.heapTotal / 1024 / 1024), // MB
        heapUsed: Math.round(usage.heapUsed / 1024 / 1024), // MB
        external: Math.round(usage.external / 1024 / 1024), // MB
        heapUsedPercentage: Math.round((usage.heapUsed / usage.heapTotal) * 100)
      };
    }
    return null;
  }

  /**
   * Response compression helper
   */
  static compressResponse(data: any): string {
    // In production, you might use compression libraries
    return JSON.stringify(data);
  }

  /**
   * Image optimization for complaints with attachments
   */
  static optimizeImageUrl(
    originalUrl: string, 
    width?: number, 
    height?: number, 
    quality: number = 80
  ): string {
    // This would integrate with your image optimization service
    // For Next.js, this might use next/image or a CDN
    const params = new URLSearchParams();
    
    if (width) params.set('w', width.toString());
    if (height) params.set('h', height.toString());
    params.set('q', quality.toString());
    
    return `${originalUrl}?${params.toString()}`;
  }

  /**
   * API rate limiting helper
   */
  static createRateLimiter(requestsPerMinute: number = 60) {
    const requests = new Map<string, number[]>();
    
    return {
      checkLimit(identifier: string): boolean {
        const now = Date.now();
        const windowStart = now - 60000; // 1 minute window
        
        if (!requests.has(identifier)) {
          requests.set(identifier, []);
        }
        
        const userRequests = requests.get(identifier)!;
        
        // Remove old requests outside the window
        const validRequests = userRequests.filter(time => time > windowStart);
        
        if (validRequests.length >= requestsPerMinute) {
          return false; // Rate limit exceeded
        }
        
        // Add current request
        validRequests.push(now);
        requests.set(identifier, validRequests);
        
        return true; // Request allowed
      },
      
      getRemainingRequests(identifier: string): number {
        const userRequests = requests.get(identifier) || [];
        const now = Date.now();
        const windowStart = now - 60000;
        const validRequests = userRequests.filter(time => time > windowStart);
        
        return Math.max(0, requestsPerMinute - validRequests.length);
      }
    };
  }
}

// Export cache utilities
export const CacheUtils = {
  TAGS: CACHE_TAGS,
  DURATIONS: CACHE_DURATIONS,
  invalidate: PerformanceOptimizer.invalidateCache.bind(PerformanceOptimizer)
};

// Export performance monitoring
export const PerformanceMonitor = {
  healthCheck: PerformanceOptimizer.healthCheck.bind(PerformanceOptimizer),
  getMemoryUsage: PerformanceOptimizer.getMemoryUsage.bind(PerformanceOptimizer),
  getDatabaseOptimizations: PerformanceOptimizer.getDatabaseOptimizationSuggestions.bind(PerformanceOptimizer)
};
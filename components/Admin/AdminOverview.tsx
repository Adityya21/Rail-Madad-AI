"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  TrendingUp,
  Users,
  ArrowUpIcon,
  ArrowDownIcon
} from "lucide-react";
import { AdminAnalytics } from "@/hooks/useAdminData";

interface AdminOverviewProps {
  data: AdminAnalytics;
  loading?: boolean;
}

export function AdminOverview({ data, loading }: AdminOverviewProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="space-y-0 pb-2">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-1"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const { overview, complaintsByStatus } = data;

  // Calculate pending complaints
  const pendingCount = complaintsByStatus
    .filter(status => ['new', 'assigned', 'in_progress'].includes(status.label))
    .reduce((sum, status) => sum + status.value, 0);

  const resolvedCount = complaintsByStatus
    .filter(status => ['resolved', 'closed'].includes(status.label))
    .reduce((sum, status) => sum + status.value, 0);

  const escalatedCount = complaintsByStatus
    .find(status => status.label === 'escalated')?.value || 0;

  // Format resolution time
  const formatResolutionTime = (hours: number) => {
    if (hours < 24) return `${Math.round(hours)}h`;
    return `${Math.round(hours / 24)}d`;
  };

  return (
    <div className="space-y-6">
      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview.totalComplaints.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              +{overview.recentComplaints} in last {data.period.days} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {overview.totalComplaints > 0 
                ? Math.round((pendingCount / overview.totalComplaints) * 100)
                : 0}% of total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resolvedCount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {overview.resolutionRate.toFixed(1)}% resolution rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Escalated</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{escalatedCount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Avg resolution: {formatResolutionTime(overview.avgResolutionTime)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trends and Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Complaint Trends</CardTitle>
            <CardDescription>Daily complaints over the last {data.period.days} days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.complaintTrends.slice(-7).map((trend, index) => {
                const isLast = index === data.complaintTrends.slice(-7).length - 1;
                const prev = index > 0 ? data.complaintTrends.slice(-7)[index - 1].count : trend.count;
                const change = trend.count - prev;
                const isIncrease = change > 0;

                return (
                  <div key={trend.date} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {new Date(trend.date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </span>
                      {isLast && <Badge variant="outline" className="text-xs">Today</Badge>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{trend.count}</span>
                      {index > 0 && change !== 0 && (
                        <div className={`flex items-center text-xs ${
                          isIncrease ? 'text-red-500' : 'text-green-500'
                        }`}>
                          {isIncrease ? (
                            <ArrowUpIcon className="h-3 w-3" />
                          ) : (
                            <ArrowDownIcon className="h-3 w-3" />
                          )}
                          {Math.abs(change)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Categories</CardTitle>
            <CardDescription>Most common complaint types</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.complaintsByCategory
                .sort((a, b) => b.value - a.value)
                .slice(0, 5)
                .map((category, index) => {
                  const percentage = overview.totalComplaints > 0 
                    ? (category.value / overview.totalComplaints) * 100 
                    : 0;

                  return (
                    <div key={category.label} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          index === 0 ? 'bg-blue-500' :
                          index === 1 ? 'bg-orange-500' :
                          index === 2 ? 'bg-green-500' :
                          index === 3 ? 'bg-purple-500' :
                          'bg-gray-500'
                        }`} />
                        <span className="text-sm capitalize">{category.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{category.value}</span>
                        <span className="text-xs text-muted-foreground">
                          ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue and Impact - Mock Data */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Operational Impact</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹10,00,000</div>
            <p className="text-xs text-muted-foreground">
              Estimated cost savings from resolved complaints
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.userStats.find(u => u.label === 'staff')?.value || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Staff members handling complaints
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Accuracy</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.aiAccuracy.accuracy}%</div>
            <p className="text-xs text-muted-foreground">
              AI classification accuracy
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
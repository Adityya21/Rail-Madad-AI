"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  CheckCircle, 
  Users, 
  Building2,
  Target,
  Award,
  AlertCircle,
  Activity,
  FileText,
  Zap
} from "lucide-react";
import { toast } from "sonner";

interface PerformanceData {
  timeRange: number;
  overallMetrics: {
    totalComplaints: number;
    resolvedComplaints: number;
    pendingComplaints: number;
    avgResolutionHours: number;
    resolutionRate: number;
  };
  realtime: {
    totalComplaintsToday: number;
    resolvedToday: number;
    pendingAssignments: number;
    activeInspections: number;
    lastUpdated: string;
  };
  staffPerformance: Array<{
    staffId: string;
    staffName: string;
    staffEmail: string;
    departmentName: string;
    totalAssigned: number;
    resolved: number;
    inProgress: number;
    avgResolutionHours: number;
    resolutionRate: number;
    inspectionReportsCount: number;
  }>;
  departmentMetrics: Array<{
    departmentId: string;
    departmentName: string;
    totalComplaints: number;
    resolvedComplaints: number;
    avgResolutionHours: number;
    resolutionRate: number;
    staffCount: number;
    inspectionReportsCount: number;
  }>;
  dailyTrend: Array<{
    date: string;
    newComplaints: number;
    resolvedComplaints: number;
    totalComplaints: number;
  }>;
  categoryMetrics: Array<{
    category: string;
    totalComplaints: number;
    resolvedComplaints: number;
    avgResolutionHours: number;
    resolutionRate: number;
  }>;
  priorityMetrics: Array<{
    priority: string;
    totalComplaints: number;
    resolvedComplaints: number;
    avgResolutionHours: number;
    resolutionRate: number;
  }>;
  inspectionMetrics: {
    totalReports: number;
    approvedReports: number;
    rejectedReports: number;
    pendingReports: number;
    avgScore: number;
    approvalRate: number;
    complaintsResolved: number;
  };
  taskMetrics: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    assignedTasks: number;
    completionRate: number;
    avgCompletionHours: number;
  };
}

export default function PerformanceTracker() {
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("30");
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchPerformanceData();
  }, [timeRange]);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchPerformanceData();
    }, 60000); // Refresh every minute

    return () => clearInterval(interval);
  }, [autoRefresh, timeRange]);

  const fetchPerformanceData = async () => {
    try {
      const response = await fetch(`/api/admin/performance?timeRange=${timeRange}`, {
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        setData(result);
      } else {
        toast.error("Failed to load performance data");
      }
    } catch (error) {
      console.error("Error fetching performance data:", error);
      toast.error("Error loading performance metrics");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold mb-2">Loading Performance Data...</h3>
          <p className="text-muted-foreground">Analyzing metrics</p>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
          <p className="text-muted-foreground">Unable to load performance metrics</p>
        </CardContent>
      </Card>
    );
  }

  // Top performers
  const topStaff = [...data.staffPerformance]
    .sort((a, b) => b.resolutionRate - a.resolutionRate)
    .slice(0, 5);

  const topDepartments = [...data.departmentMetrics]
    .sort((a, b) => b.resolutionRate - a.resolutionRate)
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header with Time Range Selector */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold">Performance Dashboard</h3>
          <p className="text-sm text-muted-foreground">
            Real-time performance metrics and analytics
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 Days</SelectItem>
              <SelectItem value="30">Last 30 Days</SelectItem>
              <SelectItem value="60">Last 60 Days</SelectItem>
              <SelectItem value="90">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant={autoRefresh ? "default" : "outline"} className="cursor-pointer" onClick={() => setAutoRefresh(!autoRefresh)}>
            <Activity className="h-3 w-3 mr-1" />
            {autoRefresh ? "Auto-Refresh On" : "Auto-Refresh Off"}
          </Badge>
        </div>
      </div>

      {/* Real-time Metrics */}
      <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Real-Time Metrics
          </CardTitle>
          <CardDescription>
            Last updated: {new Date(data.realtime.lastUpdated).toLocaleTimeString()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{data.realtime.totalComplaintsToday}</div>
              <div className="text-sm text-muted-foreground">Complaints Today</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{data.realtime.resolvedToday}</div>
              <div className="text-sm text-muted-foreground">Resolved Today</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">{data.realtime.pendingAssignments}</div>
              <div className="text-sm text-muted-foreground">Pending Assignments</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">{data.realtime.activeInspections}</div>
              <div className="text-sm text-muted-foreground">Active Inspections</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overall Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.overallMetrics.totalComplaints}</div>
            <p className="text-xs text-muted-foreground">Last {timeRange} days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolution Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.overallMetrics.resolutionRate.toFixed(1)}%</div>
            <div className="flex items-center text-xs text-green-600 mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              {data.overallMetrics.resolvedComplaints} resolved
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Resolution Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.overallMetrics.avgResolutionHours 
                ? `${data.overallMetrics.avgResolutionHours.toFixed(1)}h`
                : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">Average time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.overallMetrics.pendingComplaints}</div>
            <p className="text-xs text-muted-foreground">Awaiting resolution</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inspection Score</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.inspectionMetrics.avgScore 
                ? `${data.inspectionMetrics.avgScore.toFixed(1)}%`
                : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">Quality score</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Staff Members */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-yellow-500" />
              Top Performing Staff
            </CardTitle>
            <CardDescription>Based on resolution rate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topStaff.map((staff, index) => (
                <div key={staff.staffId} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                      index === 0 ? 'bg-yellow-500 text-white' :
                      index === 1 ? 'bg-gray-400 text-white' :
                      index === 2 ? 'bg-orange-600 text-white' :
                      'bg-blue-500 text-white'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-semibold">{staff.staffName}</div>
                      <div className="text-xs text-muted-foreground">
                        {staff.departmentName || 'No Department'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-green-600">{staff.resolutionRate.toFixed(1)}%</div>
                    <div className="text-xs text-muted-foreground">
                      {staff.resolved}/{staff.totalAssigned} resolved
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Departments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-500" />
              Top Performing Departments
            </CardTitle>
            <CardDescription>Based on resolution rate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topDepartments.map((dept, index) => (
                <div key={dept.departmentId} className="p-4 rounded-lg bg-muted/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold flex items-center gap-2">
                      <Badge variant={index === 0 ? "default" : "secondary"}>#{index + 1}</Badge>
                      {dept.departmentName}
                    </div>
                    <div className="font-bold text-green-600">{dept.resolutionRate.toFixed(1)}%</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                    <div>
                      <div className="font-medium text-foreground">{dept.totalComplaints}</div>
                      <div>Total</div>
                    </div>
                    <div>
                      <div className="font-medium text-foreground">{dept.resolvedComplaints}</div>
                      <div>Resolved</div>
                    </div>
                    <div>
                      <div className="font-medium text-foreground">{dept.staffCount}</div>
                      <div>Staff</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category & Priority Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Performance by Category</CardTitle>
            <CardDescription>Complaint category analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.categoryMetrics.map((category) => (
                <div key={category.category} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium capitalize">{category.category.replace('_', ' ')}</span>
                    <span className="text-muted-foreground">
                      {category.resolutionRate.toFixed(1)}% • {category.totalComplaints} complaints
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        category.resolutionRate >= 80 ? 'bg-green-500' :
                        category.resolutionRate >= 60 ? 'bg-yellow-500' :
                        'bg-red-500'
                      }`}
                      style={{ width: `${category.resolutionRate}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Avg time: {category.avgResolutionHours ? `${category.avgResolutionHours.toFixed(1)}h` : 'N/A'}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Priority Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Performance by Priority</CardTitle>
            <CardDescription>Priority level analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.priorityMetrics.map((priority) => (
                <div key={priority.priority} className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        priority.priority === 'critical' ? 'destructive' :
                        priority.priority === 'high' ? 'default' :
                        'secondary'
                      } className="capitalize">
                        {priority.priority}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {priority.totalComplaints} complaints
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{priority.resolutionRate.toFixed(1)}%</div>
                      <div className="text-xs text-muted-foreground">resolved</div>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div 
                      className={`h-2 rounded-full ${
                        priority.priority === 'critical' ? 'bg-red-500' :
                        priority.priority === 'high' ? 'bg-orange-500' :
                        priority.priority === 'medium' ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}
                      style={{ width: `${priority.resolutionRate}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Avg time: {priority.avgResolutionHours ? `${priority.avgResolutionHours.toFixed(1)}h` : 'N/A'}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inspection & Task Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inspection Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Inspection Quality Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-950/20">
                  <div className="text-2xl font-bold text-green-600">{data.inspectionMetrics.approvedReports}</div>
                  <div className="text-sm text-muted-foreground">Approved</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
                  <div className="text-2xl font-bold text-red-600">{data.inspectionMetrics.rejectedReports}</div>
                  <div className="text-sm text-muted-foreground">Rejected</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Total Reports</span>
                  <span className="font-semibold">{data.inspectionMetrics.totalReports}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Pending Review</span>
                  <span className="font-semibold text-orange-600">{data.inspectionMetrics.pendingReports}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Approval Rate</span>
                  <span className="font-semibold text-green-600">{data.inspectionMetrics.approvalRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Complaints Resolved</span>
                  <span className="font-semibold">{data.inspectionMetrics.complaintsResolved}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Task Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              Task Assignment Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20">
                  <div className="text-xl font-bold text-blue-600">{data.taskMetrics.completedTasks}</div>
                  <div className="text-xs text-muted-foreground">Completed</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20">
                  <div className="text-xl font-bold text-yellow-600">{data.taskMetrics.inProgressTasks}</div>
                  <div className="text-xs text-muted-foreground">In Progress</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-gray-50 dark:bg-gray-950/20">
                  <div className="text-xl font-bold">{data.taskMetrics.assignedTasks}</div>
                  <div className="text-xs text-muted-foreground">Assigned</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Total Tasks</span>
                  <span className="font-semibold">{data.taskMetrics.totalTasks}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Completion Rate</span>
                  <span className="font-semibold text-green-600">{data.taskMetrics.completionRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Avg Completion Time</span>
                  <span className="font-semibold">
                    {data.taskMetrics.avgCompletionHours 
                      ? `${data.taskMetrics.avgCompletionHours.toFixed(1)}h`
                      : 'N/A'}
                  </span>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${data.taskMetrics.completionRate}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Complaint Trend</CardTitle>
          <CardDescription>New vs Resolved complaints over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {data.dailyTrend.slice(-14).map((day) => (
              <div key={day.date} className="flex items-center gap-4">
                <div className="text-xs text-muted-foreground w-24">
                  {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-1">
                      <div className="w-full bg-blue-100 dark:bg-blue-950 rounded-full h-6 overflow-hidden flex">
                        <div 
                          className="bg-blue-500 flex items-center justify-center text-xs text-white font-medium"
                          style={{ width: `${(day.newComplaints / Math.max(...data.dailyTrend.map(d => d.newComplaints))) * 100}%` }}
                        >
                          {day.newComplaints > 0 && day.newComplaints}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground w-8 text-right">{day.newComplaints}</span>
                    </div>
                    <div className="flex-1 flex items-center gap-1">
                      <div className="w-full bg-green-100 dark:bg-green-950 rounded-full h-6 overflow-hidden flex">
                        <div 
                          className="bg-green-500 flex items-center justify-center text-xs text-white font-medium"
                          style={{ width: `${(day.resolvedComplaints / Math.max(...data.dailyTrend.map(d => d.resolvedComplaints))) * 100}%` }}
                        >
                          {day.resolvedComplaints > 0 && day.resolvedComplaints}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground w-8 text-right">{day.resolvedComplaints}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-6 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-500"></div>
              <span>New Complaints</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500"></div>
              <span>Resolved</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

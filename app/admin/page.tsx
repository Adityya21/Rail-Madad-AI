"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Users, FileText, Clock, CheckCircle, AlertTriangle, Train, 
  Brain, BarChart3, Settings, TrendingUp, Shield, RefreshCw 
} from "lucide-react";
import Link from "next/link";

interface AdminStats {
  totalComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
  totalUsers: number;
  activeStaff: number;
  aiAccuracy: {
    classification: number;
    sentiment: number;
    priority: number;
  };
  departmentWorkload: Array<{
    departmentName: string;
    pendingComplaints: number;
    totalComplaints: number;
  }>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetraining, setIsRetraining] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      // Try to fetch real admin analytics from API
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const analyticsResponse = await fetch('/api/admin/analytics', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (analyticsResponse.ok) {
        const data = await analyticsResponse.json();
        
        // Map API response to expected format
        const newCount = data.complaintsByStatus?.find((s: any) => s.label === 'new')?.value || 0;
        const inProgressCount = data.complaintsByStatus?.find((s: any) => s.label === 'in-progress')?.value || 0;
        const resolvedCount = data.complaintsByStatus?.find((s: any) => s.label === 'resolved')?.value || 0;
        const closedCount = data.complaintsByStatus?.find((s: any) => s.label === 'closed')?.value || 0;
        
        const totalUsers = data.userStats?.reduce((sum: number, stat: any) => sum + stat.value, 0) || 0;
        const activeStaff = data.userStats?.filter((stat: any) => ['staff', 'department_head', 'admin'].includes(stat.label))
                                         ?.reduce((sum: number, stat: any) => sum + stat.value, 0) || 0;
        
        const mappedStats: AdminStats = {
          totalComplaints: data.overview?.totalComplaints || 0,
          pendingComplaints: newCount + inProgressCount,
          resolvedComplaints: resolvedCount + closedCount,
          totalUsers,
          activeStaff,
          aiAccuracy: {
            classification: data.aiAccuracy?.accuracy || 89.5,
            sentiment: 92.1, // Mock for now
            priority: data.aiAccuracy?.confidenceAverage || 87.3,
          },
          departmentWorkload: data.complaintsByCategory?.slice(0, 5)?.map((cat: any) => ({
            departmentName: cat.label,
            pendingComplaints: Math.floor(cat.value * 0.3), // Mock pending ratio
            totalComplaints: cat.value,
          })) || [
            { departmentName: "Customer Service", pendingComplaints: 0, totalComplaints: 0 },
            { departmentName: "Food & Catering", pendingComplaints: 0, totalComplaints: 0 },
            { departmentName: "Security", pendingComplaints: 0, totalComplaints: 0 },
            { departmentName: "Technical", pendingComplaints: 0, totalComplaints: 0 },
            { departmentName: "Cleanliness", pendingComplaints: 0, totalComplaints: 0 },
          ],
        };
        
        setStats(mappedStats);
      } else {
        // Fallback to mock data if API fails
        const mockStats: AdminStats = {
          totalComplaints: 0,
          pendingComplaints: 0,
          resolvedComplaints: 0,
          totalUsers: 0,
          activeStaff: 0,
          aiAccuracy: {
            classification: 0,
            sentiment: 0,
            priority: 0,
          },
          departmentWorkload: [],
        };
        
        setStats(mockStats);
      }
    } catch (error) {
      console.error("Failed to fetch admin stats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetrainModel = async () => {
    setIsRetraining(true);
    try {
      const response = await fetch("/api/ai/retrain", { method: "POST" });
      if (response.ok) {
        alert("Model retraining started successfully!");
      } else {
        throw new Error("Failed to start retraining");
      }
    } catch (error) {
      alert("Failed to start model retraining");
    } finally {
      setIsRetraining(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-64 mb-6"></div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="h-32 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold rail-text-gradient">Admin Dashboard</h1>
            </div>
            <div className="flex items-center gap-4">
              <Button 
                variant="outline" 
                onClick={handleRetrainModel}
                disabled={isRetraining}
                className="gap-2"
              >
                {isRetraining ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Brain className="h-4 w-4" />
                )}
                Retrain AI Model
              </Button>
              <Link href="/complaints">
                <Button variant="outline">View Complaints</Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="outline">Dashboard</Button>
              </Link>
              <Button variant="outline" onClick={() => router.push("/api/auth/logout")}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">System Overview</h1>
          <p className="text-muted-foreground">
            Monitor system performance, manage users, and optimize AI models
          </p>
        </div>

        {/* Main Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalUsers.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Registered users</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeStaff}</div>
              <p className="text-xs text-muted-foreground">Staff members</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalComplaints.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Issues</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.pendingComplaints}</div>
              <p className="text-xs text-muted-foreground">Require attention</p>
            </CardContent>
          </Card>
        </div>

        {/* AI Performance Metrics */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                AI Classification Accuracy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 mb-2">
                {stats?.aiAccuracy.classification}%
              </div>
              <p className="text-sm text-muted-foreground">Category prediction accuracy</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Sentiment Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600 mb-2">
                {stats?.aiAccuracy.sentiment}%
              </div>
              <p className="text-sm text-muted-foreground">Sentiment detection accuracy</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Priority Assignment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600 mb-2">
                {stats?.aiAccuracy.priority}%
              </div>
              <p className="text-sm text-muted-foreground">Priority prediction accuracy</p>
            </CardContent>
          </Card>
        </div>

        {/* Department Workload */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Department Workload</CardTitle>
            <CardDescription>Current pending complaints by department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.departmentWorkload.map((dept) => (
                <div key={dept.departmentName} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">{dept.departmentName}</h4>
                    <p className="text-sm text-muted-foreground">
                      {dept.totalComplaints} total complaints
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-orange-600">
                      {dept.pendingComplaints}
                    </div>
                    <p className="text-xs text-muted-foreground">pending</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Admin Actions */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Pending Approvals
              </CardTitle>
              <CardDescription>Review staff resolutions</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/pending-resolutions">
                <Button className="w-full bg-blue-600 hover:bg-blue-700">
                  View Pending Resolutions
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Analytics & Reports
              </CardTitle>
              <CardDescription>View detailed system analytics</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">View Analytics</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                User Management
              </CardTitle>
              <CardDescription>Manage users and staff accounts</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline">Manage Users</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                System Settings
              </CardTitle>
              <CardDescription>Configure system parameters</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline">Settings</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
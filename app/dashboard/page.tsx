"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, FileText, Clock, CheckCircle, AlertTriangle, Train } from "lucide-react";
import Link from "next/link";

interface DashboardStats {
  totalComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
  averageResolutionTime: number;
  recentComplaints: any[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<string>("");
  const router = useRouter();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      // Fetch user info to determine role
      const userResponse = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!userResponse.ok) {
        router.push('/login');
        return;
      }

      const user = await userResponse.json();
      setUserRole(user.role);

      // Redirect passengers to their specific dashboard
      if (user.role === 'passenger') {
        router.push('/dashboard/passenger');
        return;
      }
      
      // Redirect admins to their specific dashboard  
      if (user.role === 'admin') {
        router.push('/dashboard/admin');
        return;
      }

      // Fetch complaint stats
      const statsResponse = await fetch('/api/complaints/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      // Fetch recent complaints
      const complaintsResponse = await fetch('/api/complaints?page=1&pageSize=5', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      let statsData = {
        total: 0,
        new: 0,
        assigned: 0,
        'in_progress': 0,
        resolved: 0,
        closed: 0,
        rejected: 0
      };

      let recentComplaints = [];

      if (statsResponse.ok) {
        statsData = await statsResponse.json();
      }

      if (complaintsResponse.ok) {
        const complaintsData = await complaintsResponse.json();
        recentComplaints = complaintsData.complaints || [];
      }

      const mappedStats: DashboardStats = {
        totalComplaints: statsData.total,
        pendingComplaints: statsData.new + statsData.assigned + statsData['in_progress'],
        resolvedComplaints: statsData.resolved + statsData.closed,
        averageResolutionTime: 2.5, // Mock for now - would need separate API endpoint
        recentComplaints: recentComplaints.slice(0, 5).map((complaint: any) => ({
          id: complaint.id,
          title: complaint.title,
          status: complaint.status.replace('-', '_'),
          createdAt: new Date(complaint.createdAt),
        })),
      };
      
      setStats(mappedStats);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-48 mb-6"></div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {Array(4).fill(0).map((_, i) => (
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
              <Train className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold rail-text-gradient">Rail Madad AI</h1>
            </div>
            <div className="flex items-center gap-4">
              {userRole === "passenger" && (
                <Link href="/complaints/new">
                  <Button className="gap-2">
                    <Plus className="h-4 w-4" />
                    New Complaint
                  </Button>
                </Link>
              )}
              {userRole === "admin" && (
                <Link href="/admin">
                  <Button variant="outline">Admin Panel</Button>
                </Link>
              )}
              <Link href="/complaints">
                <Button variant="outline">View All</Button>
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
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            {userRole === "passenger" 
              ? "Manage your railway complaints and track their status"
              : "Manage assigned complaints and provide updates"
            }
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalComplaints}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.pendingComplaints}</div>
              <p className="text-xs text-muted-foreground">Awaiting action</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.resolvedComplaints}</div>
              <p className="text-xs text-muted-foreground">Successfully closed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Resolution</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.averageResolutionTime}d</div>
              <p className="text-xs text-muted-foreground">Average days</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Complaints */}
        <Card>
          <CardHeader>
            <CardTitle>
              {userRole === 'passenger' ? 'Recent Activity' : 
               userRole === 'staff' ? 'Assigned Complaints' :
               'Recent Complaints'}
            </CardTitle>
            <CardDescription>
              {userRole === 'passenger' ? 'Your latest complaint updates' :
               userRole === 'staff' ? 'Complaints assigned to you' :
               'Latest system activity'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.recentComplaints.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  {userRole === 'passenger' ? 'No complaints submitted yet' :
                   userRole === 'staff' ? 'No complaints assigned to you' :
                   'No recent activity'}
                </p>
              ) : (
                stats?.recentComplaints.map((complaint) => (
                  <div key={complaint.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">{complaint.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        Status: <span className={`capitalize ${
                          complaint.status === 'resolved' ? 'text-green-600' : 
                          complaint.status === 'in_progress' ? 'text-blue-600' :
                          complaint.status === 'assigned' ? 'text-purple-600' :
                          complaint.status === 'new' ? 'text-orange-600' :
                          complaint.status === 'rejected' ? 'text-red-600' :
                          'text-gray-600'
                        }`}>
                          {complaint.status.replace('_', ' ').replace('-', ' ')}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(complaint.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Link href={`/complaints/${complaint.id}`}>
                      <Button variant="outline" size="sm">View</Button>
                    </Link>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {userRole === "passenger" && (
            <Card>
              <CardHeader>
                <CardTitle>Submit New Complaint</CardTitle>
                <CardDescription>Report a new railway service issue</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/complaints/new">
                  <Button className="w-full">Submit Complaint</Button>
                </Link>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>View All Complaints</CardTitle>
              <CardDescription>Browse and manage your complaints</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/complaints">
                <Button variant="outline" className="w-full">View Complaints</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
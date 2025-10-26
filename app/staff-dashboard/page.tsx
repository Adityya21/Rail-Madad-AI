"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  CheckCircle, 
  Clock, 
  Eye, 
  Edit, 
  AlertCircle,
  TrendingUp,
  Bell
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function Page() {
  const router = useRouter();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalComplaints: 0,
    pendingComplaints: 0,
    resolvedComplaints: 0,
    rejectedComplaints: 0,
    totalStaff: 0,
    activeStaff: 0
  });

  const staffDepartments = [
    'Food & Catering',
    'Customer Service', 
    'Security',
    'Technical Support'
  ];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch user info first to get current user's role
      const userResponse = await fetch('/api/auth/me');
      if (!userResponse.ok) {
        router.push('/auth/login');
        return;
      }
      const userData = await userResponse.json();
      const currentUser = userData.user;
      
      // Fetch only complaints assigned to this staff member
      const complaintsResponse = await fetch('/api/staff/complaints/resolve');
      const complaintsData = await complaintsResponse.json();
      const assignedComplaints = complaintsData.complaints || [];
      setComplaints(assignedComplaints);

      // Fetch all users for display purposes
      const usersResponse = await fetch('/api/users');
      const usersData = await usersResponse.json();
      const staffUsers = usersData.users?.filter((user: any) => 
        user.role === 'staff' && 
        user.department && 
        staffDepartments.includes(user.department)
      ) || [];
      setUsers(staffUsers);

      const pendingCount = assignedComplaints.filter((c: any) => ['new', 'assigned', 'in_progress'].includes(c.status)).length || 0;
      const resolvedCount = assignedComplaints.filter((c: any) => c.status === 'resolved').length || 0;
      const rejectedCount = assignedComplaints.filter((c: any) => c.status === 'rejected').length || 0;
      const activeStaffCount = staffUsers.filter((u: any) => u.is_active).length;

      setStats({
        totalComplaints: assignedComplaints.length || 0,
        pendingComplaints: pendingCount,
        resolvedComplaints: resolvedCount,
        rejectedComplaints: rejectedCount,
        totalStaff: staffUsers.length,
        activeStaff: activeStaffCount
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveAndNotify = () => {
    const pendingComplaints = complaints.filter((c) => ['new', 'assigned', 'in_progress'].includes(c.status));
    if (pendingComplaints.length === 0) {
      toast.info('No pending complaints assigned to you');
      return;
    }

    if (pendingComplaints.length === 1) {
      const complaint = pendingComplaints[0];
      const resolution = prompt(`Enter resolution notes for complaint: "${complaint.subject || complaint.title}"`, '');
      if (resolution) {
        resolveComplaint(complaint.id, resolution);
      }
    } else {
      toast.success(`You have ${pendingComplaints.length} pending complaints. Select one to resolve.`);
    }
  };

  const resolveComplaint = async (complaintId: string, resolutionNotes: string) => {
    try {
      const res = await fetch('/api/staff/resolve-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          complaintId,
          resolutionNotes
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(err.error || 'Failed to resolve complaint');
      }

      toast.success('Complaint resolved successfully! User has been notified.');
      fetchDashboardData(); // Refresh data
    } catch (error) {
      console.error('Error resolving complaint:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to resolve complaint');
    }
  };

  const handleComplaintDetails = () => {
    if (complaints.length === 0) {
      toast.info('No complaints available to view');
      return;
    }

    const recentComplaint = complaints.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];

    if (recentComplaint) {
      toast.success('Opening latest complaint details');
      router.push(`/complaints/${recentComplaint.id}`);
    } else {
      toast.info('Showing complaints list');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Staff Dashboard</h1>
        <p className="text-muted-foreground">
          Manage complaints and staff for Food & Catering, Customer Service, Security, and Technical Support
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <LayoutDashboard className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="complaints" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Complaints
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalComplaints}</div>
                <p className="text-xs text-muted-foreground">All complaints</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">{stats.pendingComplaints}</div>
                <p className="text-xs text-muted-foreground">Need attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resolved</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{stats.resolvedComplaints}</div>
                <p className="text-xs text-muted-foreground">Completed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Staff Members</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.activeStaff}/{stats.totalStaff}</div>
                <p className="text-xs text-muted-foreground">Active/Total</p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                <Link href="/staff-dashboard/complaints">
                  <Button className="gap-2">
                    <FileText className="h-4 w-4" />
                    View My Complaints
                  </Button>
                </Link>
                <Button onClick={handleResolveAndNotify} variant="outline" className="gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Resolve & Notify
                </Button>
                <Button variant="outline" onClick={handleComplaintDetails} className="gap-2">
                  <FileText className="h-4 w-4" />
                  Complaint Details
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Complaints */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Complaints</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {complaints.slice(0, 5).map((complaint, index) => (
                  <div key={complaint.id || index}>
                    <div className="flex justify-between items-center">
                      <div className="space-y-1">
                        <p className="font-medium">{complaint.subject || 'No Subject'}</p>
                        <p className="text-sm text-muted-foreground">
                          {complaint.description?.slice(0, 100)}...
                        </p>
                      </div>
                      <Badge 
                        variant={complaint.status === 'resolved' ? 'default' : 
                                complaint.status === 'pending' ? 'secondary' : 'destructive'}
                      >
                        {complaint.status}
                      </Badge>
                    </div>
                    {index < complaints.slice(0, 5).length - 1 && <hr className="mt-4 border-gray-200" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Complaints Tab */}
        <TabsContent value="complaints" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Complaints Management</CardTitle>
              <CardDescription>View and manage all complaints</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {complaints.map((complaint, index) => (
                  <Card key={complaint.id || index} className="border">
                    <CardHeader>
                      <CardTitle className="text-lg">{complaint.subject || 'No Subject'}</CardTitle>
                      <Badge 
                        variant={complaint.status === 'resolved' ? 'default' : 
                                complaint.status === 'pending' ? 'secondary' : 'destructive'}
                        className="w-fit"
                      >
                        {complaint.status}
                      </Badge>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-4">
                        {complaint.description?.slice(0, 100)}...
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/complaints/${complaint.id}`)}
                          className="gap-2"
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                        {['new', 'assigned', 'in_progress'].includes(complaint.status) && (
                          <Button 
                            size="sm" 
                            className="gap-2"
                            onClick={() => {
                              const resolution = prompt(`Enter resolution notes for: "${complaint.subject || complaint.title}"`, '');
                              if (resolution) {
                                resolveComplaint(complaint.id, resolution);
                              }
                            }}
                          >
                            <CheckCircle className="h-4 w-4" />
                            Resolve
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Department Management</CardTitle>
              <CardDescription>
                Manage staff for Food & Catering, Customer Service, Security, and Technical Support departments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {staffDepartments.map((department) => {
                const departmentStaff = users.filter((user) => user.department === department);
                
                return (
                  <div key={department}>
                    <h3 className="text-lg font-semibold mb-4">{department}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {departmentStaff.map((staff, index) => (
                        <Card key={staff.id || index} className="border">
                          <CardContent className="p-4">
                            <div className="space-y-2">
                              <h4 className="font-medium">{staff.first_name} {staff.last_name}</h4>
                              <p className="text-sm text-muted-foreground">{staff.email}</p>
                              <p className="text-sm text-muted-foreground">{staff.phone}</p>
                              <Badge 
                                variant={staff.is_active ? 'default' : 'secondary'}
                                className="w-fit"
                              >
                                {staff.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                            <div className="flex gap-2 mt-4">
                              <Button size="sm" variant="outline" className="gap-2">
                                <Edit className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button size="sm" variant="outline" className="gap-2">
                                <Eye className="h-4 w-4" />
                                View
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      
                      {departmentStaff.length === 0 && (
                        <div className="col-span-full">
                          <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                              No staff members found in {department} department
                            </AlertDescription>
                          </Alert>
                        </div>
                      )}
                    </div>
                    <hr className="mt-6 border-gray-200" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

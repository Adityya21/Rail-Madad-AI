"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Train, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  MessageSquare,
  LogOut,
  User,
  BarChart3,
  Users,
  TrendingUp,
  Settings,
  Bot,
  FileText,
  Download,
  Star,
  Activity
} from "lucide-react";
import { toast } from "sonner";

// Import new admin components
import { AdminOverview } from "@/components/Admin/AdminOverview";
import { AdminComplaintsTable } from "@/components/Admin/AdminComplaintsTable";
import { AdminUserManagement } from "@/components/Admin/AdminUserManagement";
import { AdminLogs } from "@/components/Admin/AdminLogs";
import PerformanceTracker from "@/components/Admin/PerformanceTracker";
import { 
  useAdminAnalytics, 
  useAdminStaff, 
  useAdminComplaints, 
  useFeedbackSummary,
  useAdminSettings,
  StaffMember
} from "@/hooks/useAdminData";
import BackButtonInline from "@/components/back-button-inline";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface Complaint {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  assignedUserId: string | null; // Added this line to fix the error
  user: { // Inferred from exportToCSV
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const router = useRouter();

  // Use consolidated data hooks
  const { data: analyticsData, loading: analyticsLoading } = useAdminAnalytics(30);
  const { staff, loading: staffLoading } = useAdminStaff();
  const { complaints, updateComplaintStatus, loading: complaintsLoading } = useAdminComplaints();
  const { feedback, loading: feedbackLoading } = useFeedbackSummary();
  const { settings, setSettings, saveSettings, loading: settingsSaving } = useAdminSettings();

  // Department staff map for direct assignment
  const [deptStaffMap, setDeptStaffMap] = useState<Record<string, StaffMember[]>>({});
  const [categoryStaffMap, setCategoryStaffMap] = useState<Record<string, StaffMember[]>>({});

  useEffect(() => {
    const fetchDeptMap = async () => {
      try {
        const res = await fetch('/api/admin/departments');
        if (!res.ok) return;
        const data = await res.json();
        const map: Record<string, StaffMember[]> = {};
        const categoryMap: Record<string, StaffMember[]> = {};

        // Category keywords mapping (case-insensitive)
        const categoryKeywords: Record<string, string[]> = {
          cleanliness: ['clean', 'cleanliness', 'sanitation', 'hygiene'],
          food_quality: ['food', 'catering', 'meal', 'pantry'],
          staff_behavior: ['staff', 'behavior', 'behaviour', 'conduct', 'customer service'],
          security: ['security', 'safety', 'rpf', 'grievance cell'],
          facilities: ['facility', 'facilities', 'amenity', 'maintenance'],
          delay: ['delay', 'punctuality', 'operations', 'schedule'],
          technical: ['technical', 'engineering', 'signal', 'track', 'coach', 'loco'],
          booking: ['booking', 'reservation', 'ticket', 'prs', 'uts'],
          refund: ['refund', 'reimbursement', 'chargeback'],
          other: ['customer service', 'general']
        };

        // Build dept -> staff, and category -> related staff
        data.forEach((dept: any) => {
          const staffList: StaffMember[] = (dept.staff || []).map((s: any) => ({
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            role: 'staff',
            isActive: s.isActive,
            createdAt: new Date().toISOString(),
            assignedComplaints: s.assignedComplaints || 0,
          }));
          map[dept.id] = staffList;

          // Determine which categories this department relates to by name keywords
          const deptName = String(dept.name || '').toLowerCase();
          for (const [cat, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some(k => deptName.includes(k))) {
              const existing = categoryMap[cat] || [];
              const seen = new Set(existing.map((m) => m.id));
              const merged = [...existing, ...staffList.filter(m => !seen.has(m.id))];
              categoryMap[cat] = merged;
            }
          }
        });

        // Fallback: if a category has no related departments, use Customer Service staff if present
        const customerServiceDept = data.find((d: any) => String(d.name || '').toLowerCase().includes('customer service'));
        if (customerServiceDept) {
          const csStaff: StaffMember[] = (customerServiceDept.staff || []).map((s: any) => ({
            id: s.userId || s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            role: 'staff',
            isActive: s.isActive,
            createdAt: new Date().toISOString(),
            assignedComplaints: s.assignedComplaints || 0,
          }));
          const categories = Object.keys(categoryKeywords);
          for (const cat of categories) {
            if (!categoryMap[cat] || categoryMap[cat].length === 0) {
              const seen = new Set((categoryMap[cat] || []).map(m => m.id));
              categoryMap[cat] = [...(categoryMap[cat] || []), ...csStaff.filter(m => !seen.has(m.id))];
            }
          }
        }

        setDeptStaffMap(map);
        setCategoryStaffMap(categoryMap);
      } catch (e) {
        // ignore
      }
    };
    // Only admins need department staff mapping
    if (user?.role === 'admin') {
      fetchDeptMap();
    }
  }, [user]);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const data = await response.json();
        if (data.user.role !== 'admin' && data.user.role !== 'staff') {
          router.push("/dashboard/passenger");
          return;
        }
        setUser(data.user);
      } else {
        router.push("/auth/login");
      }
    } catch (error) {
      console.error("Error fetching user:", error);
      router.push("/auth/login");
    } finally {
      setLoading(false);
    }
  };


  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Export functions for reports
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      toast.error('No data to export');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => JSON.stringify(row[header] || '')).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Data exported successfully');
  };

  const handleAssignComplaint = async (complaintId: string, staffId: string) => {
    try {
      const res = await fetch('/api/admin/assign-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ 
          complaintId, 
          assignedToUserId: staffId,
          taskDescription: 'Resolve this complaint',
          priority: 'medium'
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(err.error || 'Failed to assign');
      }
      toast.success('Complaint assigned successfully to staff member');
      // Refresh complaints data
      window.location.reload();
    } catch (e) {
      console.error('Assignment error:', e);
      toast.error(e instanceof Error ? e.message : 'Assignment failed');
    }
  };

  const handleResolveComplaint = async (complaintId: string, resolution: string) => {
    try {
      // First call the resolve endpoint to handle the resolution properly
      const resolveResponse = await fetch(`/api/complaints/${complaintId}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resolution: resolution,
          notifyUser: true
        })
      });
      
      if (resolveResponse.ok) {
        const result = await resolveResponse.json();
        console.log('Complaint resolved successfully:', result);
        toast.success('Complaint resolved successfully and user notified');
        
        // Refresh the data instead of full page reload
        window.location.reload();
      } else {
        const errorData = await resolveResponse.json().catch(() => ({ error: 'Unknown error' }));
        console.error('API Error:', errorData);
        toast.error(`Failed to resolve complaint: ${errorData.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error resolving complaint:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Error resolving complaint: ${errorMessage}`);
    }
  };


  // Staff-specific handlers
  const handleStaffResolveAndNotify = async (staffId: string, departmentId: string) => {
    try {
      // Find complaints assigned to this staff member
      const staffComplaints = complaints?.filter(c => 
        c.assignedUserId === staffId && ['new', 'assigned', 'in_progress'].includes(c.status)
      ) || [];
      
      if (staffComplaints.length === 0) {
        toast.info('No pending complaints assigned to this staff member');
        return;
      }
      
      if (staffComplaints.length === 1) {
        // If only one complaint, resolve it directly
        const complaint = staffComplaints[0];
        const confirmed = window.confirm(`Are you sure you want to resolve complaint "${complaint.title}" and notify the user?`);
        
        if (confirmed) {
          await resolveComplaintAndNotify(complaint.id, 'Complaint resolved by admin staff assignment');
        }
      } else {
        // If multiple complaints, navigate to complaints page for selection
        router.push(`/complaints?assignedTo=${staffId}&status=pending`);
        toast.success(`Found ${staffComplaints.length} complaints ready for resolution by this staff member`);
      }
    } catch (error) {
      console.error('Error handling staff resolve and notify:', error);
      toast.error('Failed to process resolve and notify request');
    }
  };

  const resolveComplaintAndNotify = async (complaintId: string, resolution: string) => {
    try {
      const resolveResponse = await fetch(`/api/complaints/${complaintId}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resolution: resolution,
          notifyUser: true,
          notifyDepartments: true
        })
      });
      
      if (resolveResponse.ok) {
        const result = await resolveResponse.json();
        toast.success('Complaint resolved successfully and notifications sent!');
        
        // Refresh the data
        window.location.reload();
      } else {
        const errorData = await resolveResponse.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to resolve complaint');
      }
    } catch (error) {
      console.error('Error resolving complaint:', error);
      toast.error(`Failed to resolve complaint: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleStaffComplaintDetails = async (staffId: string, departmentId: string) => {
    try {
      // Find complaints assigned to this staff member
      const staffComplaints = complaints?.filter(c => c.assignedUserId === staffId) || [];
      
      if (staffComplaints.length === 0) {
        toast.info('No complaints assigned to this staff member');
        return;
      }
      
      if (staffComplaints.length === 1) {
        // If only one complaint, navigate directly to it
        const complaint = staffComplaints[0];
        router.push(`/complaints/${complaint.id}`);
        toast.success(`Viewing complaint details: ${complaint.title}`);
      } else {
        // If multiple complaints, navigate to filtered list
        router.push(`/complaints?assignedTo=${staffId}`);
        toast.success(`Viewing all ${staffComplaints.length} complaints assigned to this staff member`);
      }
    } catch (error) {
      console.error('Error fetching staff complaint details:', error);
      toast.error('Failed to load staff complaint details');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BackButtonInline className="mr-2" />
            <Train className="h-8 w-8 text-primary" />
            <Link href="/">
              <h1 className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</h1>
            </Link>
            <Badge variant="secondary" className="ml-2">
              {user?.role === 'admin' ? 'Admin' : 'Staff'} Dashboard
            </Badge>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="text-sm font-medium">
                {user?.firstName} {user?.lastName}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">
            {user?.role === 'admin' ? 'Admin Dashboard' : 'Staff Dashboard'}
          </h2>
          <p className="text-muted-foreground">Manage and resolve railway complaints</p>
        </div>

        {/* Quick Stats - using analytics data */}
        {analyticsData && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analyticsData.overview.totalComplaints}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {analyticsData.complaintsByStatus
                    .filter(s => ['new', 'assigned', 'in_progress'].includes(s.label))
                    .reduce((sum, s) => sum + s.value, 0)
                  }
                </div>
                <p className="text-xs text-muted-foreground">Need attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resolved</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {analyticsData.complaintsByStatus
                    .filter(s => ['resolved', 'closed'].includes(s.label))
                    .reduce((sum, s) => sum + s.value, 0)
                  }
                </div>
                <p className="text-xs text-muted-foreground">Successfully handled</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Critical</CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {analyticsData.complaintsByPriority.find(p => p.label === 'critical')?.value || 0}
                </div>
                <p className="text-xs text-muted-foreground">High priority</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Top Category</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold capitalize">
                  {analyticsData.complaintsByCategory[0]?.label.replace('_', ' ') || 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {analyticsData.complaintsByCategory[0]?.value || 0} complaints
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="complaints">Complaints</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            {user?.role === 'admin' && <TabsTrigger value="settings">Settings</TabsTrigger>}
          </TabsList>

          {/* Overview Tab - Dashboard KPIs */}
          <TabsContent value="overview">
            {analyticsData ? (
              <AdminOverview data={analyticsData} loading={analyticsLoading} />
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Loading Dashboard...</h3>
                  <p className="text-muted-foreground">Fetching analytics data</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Complaints Management Tab */}
          <TabsContent value="complaints">
            <AdminComplaintsTable
              complaints={complaints}
              staff={staff}
              departmentStaffByDept={deptStaffMap}
              categoryStaffByCategory={categoryStaffMap}
              loading={complaintsLoading}
              onStatusUpdate={updateComplaintStatus}
              onAssignComplaint={handleAssignComplaint}
              onResolveComplaint={handleResolveComplaint}
            />
          </TabsContent>

          {/* User Management Tab */}
          <TabsContent value="users">
            <AdminUserManagement
              staff={staff}
              loading={staffLoading}
              onAssignComplaints={(staffId) => toast.info(`Assign complaints to ${staffId}`)}
              onViewStaffDetails={(staffId) => toast.info(`View details for ${staffId}`)}
              onStaffResolveAndNotify={handleStaffResolveAndNotify}
              onStaffComplaintDetails={handleStaffComplaintDetails}
            />
          </TabsContent>

          {/* Performance Tracking Tab */}
          <TabsContent value="performance">
            <PerformanceTracker />
          </TabsContent>

          {/* Admin Logs Tab */}
          <TabsContent value="logs">
            {analyticsData ? (
              <AdminLogs data={analyticsData} loading={analyticsLoading} />
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Loading Logs...</h3>
                  <p className="text-muted-foreground">Fetching admin actions</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Feedback Tab */}
          <TabsContent value="feedback">
            {feedback ? (
              <div className="space-y-6">
                {/* Feedback Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                      <Star className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{feedback.averageRating.toFixed(1)}</div>
                      <p className="text-xs text-muted-foreground">
                        Out of 5.0
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{feedback.totalFeedbacks.toLocaleString()}</div>
                      <p className="text-xs text-muted-foreground">
                        Customer responses
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Satisfaction</CardTitle>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {Math.round((feedback.averageRating / 5) * 100)}%
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Overall satisfaction
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Category Ratings */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Category Ratings</CardTitle>
                      <CardDescription>Performance by service area</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {feedback.categories.map((category) => (
                          <div key={category.name} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{category.name}</span>
                              <span className="text-sm text-muted-foreground">
                                {category.rating.toFixed(1)}/5.0 ({category.percentage}%)
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-blue-500 h-2 rounded-full" 
                                style={{ width: `${category.percentage}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Comments</CardTitle>
                      <CardDescription>Latest customer feedback</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {feedback.recentComments.map((comment) => (
                          <div key={comment.id} className="border-l-2 border-blue-500 pl-4">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                  <Star 
                                    key={i} 
                                    className={`h-3 w-3 ${
                                      i < comment.rating 
                                        ? 'text-yellow-500 fill-current' 
                                        : 'text-gray-300'
                                    }`} 
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-muted-foreground">
                                by {comment.user}
                              </span>
                            </div>
                            <p className="text-sm">{comment.comment}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <Star className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Loading Feedback...</h3>
                  <p className="text-muted-foreground">Fetching customer ratings</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Export Reports</CardTitle>
                  <CardDescription>
                    Generate and download reports in various formats
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Button 
                      variant="outline" 
                      className="justify-start h-auto p-4"
                      onClick={() => exportToCSV(complaints.map(c => ({
                        id: c.id,
                        title: c.title,
                        category: c.category,
                        status: c.status,
                        priority: c.priority,
                        created: c.createdAt,
                        user: `${c.user.firstName} ${c.user.lastName}`,
                        email: c.user.email
                      })), 'complaints_report.csv')}
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2 font-semibold">
                          <Download className="h-4 w-4" />
                          Complaints Report
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          All complaints with details
                        </div>
                      </div>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="justify-start h-auto p-4"
                      onClick={() => exportToCSV(staff.map(s => ({
                        id: s.id,
                        name: `${s.firstName} ${s.lastName}`,
                        email: s.email,
                        role: s.role,
                        active: s.isActive,
                        joined: s.createdAt,
                        assigned: s.assignedComplaints || 0
                      })), 'staff_report.csv')}
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2 font-semibold">
                          <Users className="h-4 w-4" />
                          Staff Report
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          Team members and assignments
                        </div>
                      </div>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="justify-start h-auto p-4"
                      onClick={() => {
                        if (analyticsData) {
                          exportToCSV(analyticsData.recentActions.map(a => ({
                            id: a.id,
                            action: a.action,
                            target: a.target,
                            actor: a.actor,
                            timestamp: a.timestamp
                          })), 'admin_logs.csv');
                        }
                      }}
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2 font-semibold">
                          <Activity className="h-4 w-4" />
                          Activity Logs
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          Admin actions and changes
                        </div>
                      </div>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="justify-start h-auto p-4"
                      onClick={() => {
                        if (feedback) {
                          exportToCSV(feedback.recentComments.map(c => ({
                            id: c.id,
                            comment: c.comment,
                            rating: c.rating,
                            user: c.user,
                            created: c.createdAt
                          })), 'feedback_report.csv');
                        }
                      }}
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2 font-semibold">
                          <Star className="h-4 w-4" />
                          Feedback Report
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          Customer feedback and ratings
                        </div>
                      </div>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="justify-start h-auto p-4"
                      onClick={() => {
                        if (analyticsData) {
                          exportToCSV([
                            { metric: 'Total Complaints', value: analyticsData.overview.totalComplaints },
                            { metric: 'Recent Complaints', value: analyticsData.overview.recentComplaints },
                            { metric: 'Resolution Rate', value: `${analyticsData.overview.resolutionRate}%` },
                            { metric: 'Avg Resolution Time', value: `${analyticsData.overview.avgResolutionTime.toFixed(1)} hours` },
                            ...analyticsData.complaintsByStatus.map(s => ({ metric: `Status: ${s.label}`, value: s.value })),
                            ...analyticsData.complaintsByCategory.map(c => ({ metric: `Category: ${c.label}`, value: c.value }))
                          ], 'analytics_summary.csv');
                        }
                      }}
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2 font-semibold">
                          <BarChart3 className="h-4 w-4" />
                          Analytics Summary
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          Key metrics and statistics
                        </div>
                      </div>
                    </Button>

                    <Button variant="outline" className="justify-start h-auto p-4">
                      <div className="text-left">
                        <div className="flex items-center gap-2 font-semibold">
                          <FileText className="h-4 w-4" />
                          Custom Report
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          Configure custom data export
                        </div>
                      </div>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>


          {user?.role === 'admin' && (
            <TabsContent value="settings">
              <div className="space-y-6">
                {/* Notification Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Notification Settings</CardTitle>
                    <CardDescription>Configure alert preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="email-alerts">Email Alerts</Label>
                        <p className="text-sm text-muted-foreground">
                          Receive email notifications for new complaints
                        </p>
                      </div>
                      <Switch
                        id="email-alerts"
                        checked={settings.notifications.emailAlerts}
                        onCheckedChange={(checked) => 
                          setSettings(prev => ({
                            ...prev,
                            notifications: { ...prev.notifications, emailAlerts: checked }
                          }))
                        }
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="critical-alerts">Critical Alerts</Label>
                        <p className="text-sm text-muted-foreground">
                          Immediate notifications for critical issues
                        </p>
                      </div>
                      <Switch
                        id="critical-alerts"
                        checked={settings.notifications.criticalAlerts}
                        onCheckedChange={(checked) => 
                          setSettings(prev => ({
                            ...prev,
                            notifications: { ...prev.notifications, criticalAlerts: checked }
                          }))
                        }
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="daily-reports">Daily Reports</Label>
                        <p className="text-sm text-muted-foreground">
                          Daily summary of complaint activities
                        </p>
                      </div>
                      <Switch
                        id="daily-reports"
                        checked={settings.notifications.dailyReports}
                        onCheckedChange={(checked) => 
                          setSettings(prev => ({
                            ...prev,
                            notifications: { ...prev.notifications, dailyReports: checked }
                          }))
                        }
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Complaint Priority Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Complaint Priorities</CardTitle>
                    <CardDescription>Configure escalation policies</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="auto-escalation">Auto-Escalation</Label>
                        <p className="text-sm text-muted-foreground">
                          Automatically escalate unresolved complaints
                        </p>
                      </div>
                      <Switch
                        id="auto-escalation"
                        checked={settings.priorities.autoEscalation}
                        onCheckedChange={(checked) => 
                          setSettings(prev => ({
                            ...prev,
                            priorities: { ...prev.priorities, autoEscalation: checked }
                          }))
                        }
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="escalation-time">Escalation Time (hours)</Label>
                      <Select 
                        value={settings.priorities.escalationTime.toString()}
                        onValueChange={(value) => 
                          setSettings(prev => ({
                            ...prev,
                            priorities: { ...prev.priorities, escalationTime: parseInt(value) }
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="6">6 hours</SelectItem>
                          <SelectItem value="12">12 hours</SelectItem>
                          <SelectItem value="24">24 hours</SelectItem>
                          <SelectItem value="48">48 hours</SelectItem>
                          <SelectItem value="72">72 hours</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="critical-threshold">Critical Response Time (hours)</Label>
                      <Select 
                        value={settings.priorities.criticalThreshold.toString()}
                        onValueChange={(value) => 
                          setSettings(prev => ({
                            ...prev,
                            priorities: { ...prev.priorities, criticalThreshold: parseInt(value) }
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 hour</SelectItem>
                          <SelectItem value="2">2 hours</SelectItem>
                          <SelectItem value="4">4 hours</SelectItem>
                          <SelectItem value="6">6 hours</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* AI Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle>AI Configuration</CardTitle>
                    <CardDescription>Manage AI classification and training settings</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="ai-classification">Automatic AI Classification</Label>
                        <p className="text-sm text-muted-foreground">
                          Automatically classify new complaints using AI
                        </p>
                      </div>
                      <Switch
                        id="ai-classification"
                        checked={settings.ai.autoClassification}
                        onCheckedChange={(checked) => 
                          setSettings(prev => ({
                            ...prev,
                            ai: { ...prev.ai, autoClassification: checked }
                          }))
                        }
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="human-review">Human Review Required</Label>
                        <p className="text-sm text-muted-foreground">
                          Require human verification for AI classifications
                        </p>
                      </div>
                      <Switch
                        id="human-review"
                        checked={settings.ai.humanReview}
                        onCheckedChange={(checked) => 
                          setSettings(prev => ({
                            ...prev,
                            ai: { ...prev.ai, humanReview: checked }
                          }))
                        }
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="confidence-threshold">Confidence Threshold</Label>
                      <Select 
                        value={settings.ai.confidenceThreshold.toString()}
                        onValueChange={(value) => 
                          setSettings(prev => ({
                            ...prev,
                            ai: { ...prev.ai, confidenceThreshold: parseFloat(value) }
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0.6">60%</SelectItem>
                          <SelectItem value="0.7">70%</SelectItem>
                          <SelectItem value="0.8">80%</SelectItem>
                          <SelectItem value="0.9">90%</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-2">AI Performance Metrics</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-sm text-muted-foreground">Classification Accuracy</span>
                          <div className="text-2xl font-bold">
                            {analyticsData?.aiAccuracy.accuracy || 0}%
                          </div>
                        </div>
                        <div>
                          <span className="text-sm text-muted-foreground">Processed Today</span>
                          <div className="text-2xl font-bold">
                            {complaints.filter(c => {
                              const today = new Date().toDateString();
                              return new Date(c.createdAt).toDateString() === today;
                            }).length}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Save Settings */}
                <div className="flex justify-end">
                  <Button 
                    onClick={saveSettings}
                    disabled={settingsSaving}
                    className="min-w-[120px]"
                  >
                    {settingsSaving ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Saving...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        Save Settings
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import BackButtonInline from "@/components/back-button-inline";
import { 
  Train, 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  MessageSquare,
  LogOut,
  User,
  BarChart3,
  Star,
  MessageCircle,
  Bell,
  X as CloseIcon
} from "lucide-react";
import { toast } from "sonner";

interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  complaintId?: string;
  metadata?: any;
}

const statusColors = {
  new: "bg-blue-500",
  assigned: "bg-yellow-500", 
  in_progress: "bg-orange-500",
  resolved: "bg-green-500",
  closed: "bg-gray-500",
  rejected: "bg-red-500"
};

const priorityColors = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800", 
  critical: "bg-red-100 text-red-800"
};

export default function PassengerDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackData, setFeedbackData] = useState<{[key: string]: any}>({});
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (user) {
      fetchComplaints();
      fetchNotifications();
    }
  }, [user]);

  useEffect(() => {
    filterComplaints();
  }, [complaints, searchTerm, statusFilter]);

  const fetchUserData = async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const data = await response.json();
        setUser(data.user); // API returns user data nested under data.user
      } else {
        router.push("/auth/login");
      }
    } catch (error) {
      console.error("Error fetching user:", error);
      router.push("/auth/login");
    }
  };

  const fetchComplaints = async () => {
    try {
      const response = await fetch("/api/complaints");
      if (response.ok) {
        const data = await response.json();
        // Filter to show only current user's complaints
        const userComplaints = (data.complaints || []).filter((c: Complaint) => c.userId === user?.id);
        setComplaints(userComplaints);
      } else {
        toast.error("Failed to fetch complaints");
      }
    } catch (error) {
      console.error("Error fetching complaints:", error);
      toast.error("Error loading complaints");
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch("/api/notifications");
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const markNotificationsAsRead = async () => {
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ markAsRead: true }),
      });
      if (response.ok) {
        setUnreadCount(0);
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
    } catch (error) {
      console.error("Error marking notifications as read:", error);
    }
  };

  const filterComplaints = () => {
    let filtered = complaints;

    if (searchTerm) {
      filtered = filtered.filter(complaint =>
        complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(complaint => complaint.status === statusFilter);
    }

    setFilteredComplaints(filtered);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "new": return <Clock className="h-4 w-4" />;
      case "resolved": return <CheckCircle className="h-4 w-4" />;
      case "rejected": return <AlertTriangle className="h-4 w-4" />;
      default: return <MessageSquare className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short", 
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const checkFeedbackStatus = async (complaintId: string) => {
    try {
      const response = await fetch(`/api/complaints/${complaintId}/feedback`);
      if (response.ok) {
        const data = await response.json();
        setFeedbackData(prev => ({ ...prev, [complaintId]: data }));
        return data;
      }
    } catch (error) {
      console.error('Error checking feedback status:', error);
    }
    return null;
  };

  const submitFeedback = async () => {
    if (!selectedComplaint || feedbackRating === 0 || !feedbackComment.trim()) {
      toast.error('Please provide a rating and comment');
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      const response = await fetch(`/api/complaints/${selectedComplaint.id}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rating: feedbackRating,
          comment: feedbackComment,
          category: 'overall'
        })
      });

      if (response.ok) {
        toast.success('Feedback submitted successfully!');
        setSelectedComplaint(null);
        setFeedbackRating(0);
        setFeedbackComment("");
        // Update feedback data to reflect submission
        await checkFeedbackStatus(selectedComplaint.id);
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Failed to submit feedback');
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Error submitting feedback. Please try again.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  useEffect(() => {
    // Check feedback status for resolved complaints
    filteredComplaints.forEach(complaint => {
      if (complaint.status === 'resolved' && !feedbackData[complaint.id]) {
        checkFeedbackStatus(complaint.id);
      }
    });
  }, [filteredComplaints]);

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
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-4">
              {/* Notifications Bell */}
              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowNotifications(!showNotifications);
                    if (!showNotifications && unreadCount > 0) {
                      markNotificationsAsRead();
                    }
                  }}
                  className="relative"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
                
                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 top-12 w-80 bg-white border rounded-lg shadow-lg z-20 max-h-96 overflow-y-auto">
                    <div className="p-4 border-b flex justify-between items-center">
                      <h3 className="font-semibold">Notifications</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowNotifications(false)}
                      >
                        <CloseIcon className="h-4 w-4" />
                      </Button>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        No notifications
                      </div>
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className={`p-4 border-b hover:bg-gray-50 ${!notification.isRead ? 'bg-blue-50' : ''}`}
                          >
                            <h4 className="font-medium text-sm">{notification.title}</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              {notification.message}
                            </p>
                            <p className="text-xs text-muted-foreground mt-2">
                              {new Date(notification.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {user?.firstName} {user?.lastName}
                </span>
              </div>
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
          <h2 className="text-3xl font-bold mb-2">Welcome back, {user?.firstName}!</h2>
          <p className="text-muted-foreground">Track and manage your railway complaints</p>
        </div>

        {/* Recent Resolution Notifications */}
        {notifications.filter(n => n.type === 'complaint_resolved' && !n.isRead).length > 0 && (
          <div className="mb-8">
            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <CardTitle className="text-lg text-green-800">Good News! Complaints Resolved</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {notifications
                    .filter(n => n.type === 'complaint_resolved' && !n.isRead)
                    .slice(0, 3)
                    .map((notification) => (
                      <div key={notification.id} className="p-3 bg-white rounded-lg border border-green-200">
                        <h4 className="font-medium text-green-800 text-sm">{notification.title}</h4>
                        <p className="text-sm text-green-700 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-green-600 mt-2">
                          {new Date(notification.createdAt).toLocaleString()}
                        </p>
                        {notification.complaintId && (
                          <Link href={`/complaints/${notification.complaintId}`}>
                            <Button variant="outline" size="sm" className="mt-2 text-green-700 border-green-300 hover:bg-green-100">
                              View Details
                            </Button>
                          </Link>
                        )}
                      </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{complaints.length}</div>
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
                {complaints.filter(c => c.status === "new" || c.status === "assigned" || c.status === "in_progress").length}
              </div>
              <p className="text-xs text-muted-foreground">Awaiting resolution</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {complaints.filter(c => c.status === "resolved" || c.status === "closed").length}
              </div>
              <p className="text-xs text-muted-foreground">Successfully resolved</p>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <Link href="/complaints/new">
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              New Complaint
            </Button>
          </Link>
          
          <div className="flex flex-1 gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search complaints..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Complaints List */}
        <div className="space-y-4">
          {filteredComplaints.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No complaints found</h3>
                <p className="text-muted-foreground mb-4">
                  {complaints.length === 0 
                    ? "You haven't submitted any complaints yet."
                    : "No complaints match your current filters."
                  }
                </p>
                <Link href="/complaints/new">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Submit Your First Complaint
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            filteredComplaints.map((complaint) => (
              <Card key={complaint.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{complaint.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {complaint.description.length > 150 
                          ? `${complaint.description.substring(0, 150)}...`
                          : complaint.description
                        }
                      </CardDescription>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2 ml-4">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className={priorityColors[complaint.priority as keyof typeof priorityColors]}>
                          {complaint.priority}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          {getStatusIcon(complaint.status)}
                          {complaint.status.replace("_", " ")}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-4">
                      <span>Category: <Badge variant="outline">{complaint.category.replace("_", " ")}</Badge></span>
                      <span>Created: {formatDate(complaint.createdAt)}</span>
                      {complaint.updatedAt !== complaint.createdAt && (
                        <span>Updated: {formatDate(complaint.updatedAt)}</span>
                      )}
                    </div>
                    
                    {/* Feedback button for resolved complaints */}
                    {complaint.status === 'resolved' && (
                      <>
                        {feedbackData[complaint.id]?.canSubmitFeedback && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="default" size="sm" onClick={() => {
                                setSelectedComplaint(complaint);
                                setFeedbackRating(0);
                                setFeedbackComment("");
                              }}>
                                <Star className="h-3 w-3 mr-1" />
                                Give Feedback
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Submit Feedback</DialogTitle>
                                <DialogDescription>
                                  Rate your experience with the complaint resolution
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label>Rating</Label>
                                  <div className="flex gap-1 mt-2">
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                      <button
                                        key={rating}
                                        type="button"
                                        onClick={() => setFeedbackRating(rating)}
                                        className={`p-1 ${feedbackRating >= rating ? 'text-yellow-500' : 'text-gray-300'}`}
                                      >
                                        <Star className={`h-6 w-6 ${feedbackRating >= rating ? 'fill-current' : ''}`} />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <Label htmlFor="feedback-comment">Comment</Label>
                                  <Textarea
                                    id="feedback-comment"
                                    placeholder="Share your experience with the complaint resolution..."
                                    value={feedbackComment}
                                    onChange={(e) => setFeedbackComment(e.target.value)}
                                    rows={3}
                                  />
                                </div>
                                <div className="flex justify-end space-x-2">
                                  <Button variant="outline" onClick={() => {
                                    setSelectedComplaint(null);
                                    setFeedbackRating(0);
                                    setFeedbackComment("");
                                  }}>
                                    Cancel
                                  </Button>
                                  <Button 
                                    onClick={submitFeedback}
                                    disabled={feedbackRating === 0 || !feedbackComment.trim() || isSubmittingFeedback}
                                  >
                                    {isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                        {feedbackData[complaint.id]?.hasExistingFeedback && (
                          <Badge variant="secondary" className="bg-green-50 text-green-700">
                            <MessageCircle className="h-3 w-3 mr-1" />
                            Feedback Submitted
                          </Badge>
                        )}
                      </>
                    )}
                    
                    <Link href={`/complaints/${complaint.id}`}>
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
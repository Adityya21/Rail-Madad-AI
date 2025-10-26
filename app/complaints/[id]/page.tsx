'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  FileText, 
  Clock, 
  User, 
  MapPin, 
  Train, 
  Calendar,
  Edit,
  Save,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'rejected';
  userId: string;
  assignedUserId?: string;
  trainNumber?: string;
  pnr?: string;
  journeyDate?: string;
  location?: string;
  sentiment?: string;
  aiClassification?: string;
  aiConfidence?: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  assignedUser?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface StatusUpdateData {
  status?: string;
  priority?: string;
  assignedUserId?: string;
  reason: string;
}

export default function ComplaintDetailsPage() {
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('');
  const [userId, setUserId] = useState('');
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  
  // Update form state
  const [updateData, setUpdateData] = useState<StatusUpdateData>({
    reason: '',
  });
  
  const router = useRouter();
  const params = useParams();
  const complaintId = (params?.id as string) || '';

  useEffect(() => {
    if (complaintId) {
      fetchComplaintDetails();
      fetchUserInfo();
    }
  }, [complaintId]);

  const fetchUserInfo = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const user = await response.json();
        setUserRole(user.role);
        setUserId(user.id);

        // Fetch staff members if admin
        if (user.role === 'admin') {
          fetchStaffMembers();
        }
      }
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  const fetchStaffMembers = async () => {
    try {
      const response = await fetch('/api/admin/staff', {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const staff = await response.json();
        setStaffMembers(staff);
      }
    } catch (error) {
      console.error('Error fetching staff members:', error);
    }
  };

  const fetchComplaintDetails = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching complaint details for ID:', complaintId);
      console.log('Full URL:', `/api/complaints/${complaintId}`);
      
      // Use cookies-based authentication instead of localStorage
      const response = await fetch(`/api/complaints/${complaintId}`, {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include' // Include cookies for authentication
      });
      
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (response.ok) {
        const data = await response.json();
        console.log('Received complaint data:', data);
        setComplaint(data.complaint);
        setUpdateData({
          status: data.complaint.status,
          priority: data.complaint.priority,
          assignedUserId: data.complaint.assignedUserId || '',
          reason: '',
        });
      } else if (response.status === 404) {
        console.error('404 - Complaint not found for ID:', complaintId);
        const errorData = await response.json();
        console.error('Error details:', errorData);
        toast.error('Complaint not found');
        router.push('/complaints');
      } else {
        console.error('Failed to load complaint, status:', response.status);
        const errorData = await response.json();
        console.error('Error details:', errorData);
        toast.error('Failed to load complaint details');
      }
    } catch (error) {
      console.error('Error fetching complaint details:', error);
      toast.error('Error loading complaint');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!updateData.reason.trim()) {
      toast.error('Please provide a reason for this update');
      return;
    }

    try {
      const response = await fetch(`/api/complaints/${complaintId}/update`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        toast.success('Complaint updated successfully');
        setIsUpdateDialogOpen(false);
        fetchComplaintDetails(); // Refresh data
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to update complaint');
      }
    } catch (error) {
      console.error('Error updating complaint:', error);
      toast.error('Failed to update complaint');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800';
      case 'assigned': return 'bg-purple-100 text-purple-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-blue-100 text-blue-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const canUpdateComplaint = () => {
    return userRole === 'admin' || 
           (userRole === 'staff' && complaint?.assignedUserId === userId);
  };


  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-64 mb-6"></div>
          <div className="grid gap-6">
            <div className="h-64 bg-muted rounded"></div>
            <div className="h-32 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground text-lg">Complaint not found</p>
            <Link href="/complaints">
              <Button className="mt-4">Back to Complaints</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Complaint Details</h1>
          <p className="text-muted-foreground">
            View and manage complaint information
          </p>
        </div>
        <div className="flex gap-2">
          {canUpdateComplaint() && (
            <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Edit className="h-4 w-4" />
                  Update Status
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Update Complaint</DialogTitle>
                  <DialogDescription>
                    Update the status, priority, or assignment of this complaint.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={updateData.status}
                      onValueChange={(value) => setUpdateData({ ...updateData, status: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="assigned">Assigned</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={updateData.priority}
                      onValueChange={(value) => setUpdateData({ ...updateData, priority: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {userRole === 'admin' && (
                    <div>
                      <Label htmlFor="assignedUser">Assign To</Label>
                      <Select
                        value={updateData.assignedUserId}
                        onValueChange={(value) => setUpdateData({ ...updateData, assignedUserId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select staff member" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Unassigned</SelectItem>
                          {staffMembers.map((staff) => (
                            <SelectItem key={staff.id} value={staff.id}>
                              {staff.firstName} {staff.lastName} ({staff.role})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="reason">Reason for Update *</Label>
                    <Textarea
                      id="reason"
                      placeholder="Explain why you're making this update..."
                      value={updateData.reason}
                      onChange={(e) => setUpdateData({ ...updateData, reason: e.target.value })}
                      rows={3}
                    />
                  </div>
                </div>
                
                <div className="flex justify-end gap-2 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => setIsUpdateDialogOpen(false)}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                  <Button onClick={handleStatusUpdate}>
                    <Save className="h-4 w-4 mr-2" />
                    Update Complaint
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          
          <Link href="/dashboard/passenger">
            <Button variant="outline">Dashboard</Button>
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{complaint.title}</CardTitle>
                <CardDescription>
                  Complaint ID: {complaint.id}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Badge className={getStatusColor(complaint.status)}>
                  {complaint.status.replace('-', ' ')}
                </Badge>
                <Badge className={getPriorityColor(complaint.priority)}>
                  {complaint.priority}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 whitespace-pre-wrap mb-6">
              {complaint.description}
            </p>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Category</p>
                    <p className="text-muted-foreground">{complaint.category}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Submitted by</p>
                    <p className="text-muted-foreground">
                      {complaint.user.firstName} {complaint.user.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{complaint.user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Created</p>
                    <p className="text-muted-foreground">
                      {new Date(complaint.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {complaint.trainNumber && (
                  <div className="flex items-center gap-3">
                    <Train className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Train Number</p>
                      <p className="text-muted-foreground">{complaint.trainNumber}</p>
                    </div>
                  </div>
                )}

                {complaint.pnr && (
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">PNR</p>
                      <p className="text-muted-foreground">{complaint.pnr}</p>
                    </div>
                  </div>
                )}

                {complaint.journeyDate && (
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Journey Date</p>
                      <p className="text-muted-foreground">
                        {new Date(complaint.journeyDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}

                {complaint.location && (
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Location</p>
                      <p className="text-muted-foreground">{complaint.location}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Analysis & Assignment */}
        {(userRole === 'admin' || userRole === 'staff') && (
          <div className="grid md:grid-cols-2 gap-6">
            {/* AI Analysis */}
            {complaint.aiClassification && (
              <Card>
                <CardHeader>
                  <CardTitle>AI Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="font-medium">AI Classification</p>
                      <p className="text-muted-foreground">{complaint.aiClassification}</p>
                    </div>
                    {complaint.aiConfidence && (
                      <div>
                        <p className="font-medium">Confidence Score</p>
                        <p className="text-muted-foreground">
                          {Math.round(complaint.aiConfidence * 100)}%
                        </p>
                      </div>
                    )}
                    {complaint.sentiment && (
                      <div>
                        <p className="font-medium">Sentiment</p>
                        <p className="text-muted-foreground capitalize">{complaint.sentiment}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Assignment */}
            <Card>
              <CardHeader>
                <CardTitle>Assignment</CardTitle>
              </CardHeader>
              <CardContent>
                {complaint.assignedUser ? (
                  <div>
                    <p className="font-medium">Assigned to</p>
                    <p className="text-muted-foreground">
                      {complaint.assignedUser.firstName} {complaint.assignedUser.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {complaint.assignedUser.email}
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Not assigned</p>
                )}
                
                {complaint.resolvedAt && (
                  <div className="mt-4">
                    <p className="font-medium">Resolved at</p>
                    <p className="text-muted-foreground">
                      {new Date(complaint.resolvedAt).toLocaleString()}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
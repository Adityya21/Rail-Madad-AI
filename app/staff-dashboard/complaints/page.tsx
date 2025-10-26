"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  FileText, Clock, CheckCircle, AlertCircle, Calendar, 
  MapPin, Train, User, RefreshCw, ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  trainNumber?: string;
  pnr?: string;
  location?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export default function StaffComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const router = useRouter();

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/staff/complaints/resolve', {
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 403) {
          toast.error('Access denied. Staff role required.');
          router.push('/auth/login');
          return;
        }
        throw new Error('Failed to fetch complaints');
      }

      const data = await response.json();
      setComplaints(data.complaints || []);
    } catch (error) {
      console.error('Error fetching complaints:', error);
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-blue-100 text-blue-800';
      case 'assigned':
        return 'bg-purple-100 text-purple-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'pending_admin_approval':
        return 'bg-orange-100 text-orange-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredComplaints = complaints.filter(complaint => {
    if (filter === 'all') return true;
    if (filter === 'pending') return ['new', 'assigned', 'in_progress'].includes(complaint.status);
    if (filter === 'pending_approval') return complaint.status === 'pending_admin_approval';
    if (filter === 'resolved') return complaint.status === 'resolved';
    return complaint.status === filter;
  });

  const handleResolve = (complaintId: string) => {
    router.push(`/staff-dashboard/resolve/${complaintId}`);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Assigned Complaints</h1>
          <p className="text-muted-foreground">
            Manage and resolve complaints assigned to you
          </p>
        </div>
        <Button onClick={fetchComplaints} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{complaints.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {complaints.filter(c => ['new', 'assigned', 'in_progress'].includes(c.status)).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Awaiting Approval</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {complaints.filter(c => c.status === 'pending_admin_approval').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {complaints.filter(c => c.status === 'resolved').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <Tabs defaultValue="all" className="space-y-4" onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="all">All ({complaints.length})</TabsTrigger>
          <TabsTrigger value="pending">
            Pending ({complaints.filter(c => ['new', 'assigned', 'in_progress'].includes(c.status)).length})
          </TabsTrigger>
          <TabsTrigger value="pending_approval">
            Awaiting Approval ({complaints.filter(c => c.status === 'pending_admin_approval').length})
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolved ({complaints.filter(c => c.status === 'resolved').length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="space-y-4">
          {filteredComplaints.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-lg font-medium text-gray-600">No complaints found</p>
                <p className="text-sm text-gray-500 mt-2">
                  {filter === 'pending' && "You have no pending complaints to resolve."}
                  {filter === 'pending_approval' && "No resolutions awaiting admin approval."}
                  {filter === 'resolved' && "You haven't resolved any complaints yet."}
                  {filter === 'all' && "No complaints assigned to you."}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredComplaints.map((complaint) => (
              <Card key={complaint.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">{complaint.title}</CardTitle>
                        <Badge className={getPriorityColor(complaint.priority)}>
                          {complaint.priority}
                        </Badge>
                        <Badge className={getStatusColor(complaint.status)}>
                          {complaint.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <CardDescription className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(complaint.createdAt).toLocaleDateString()}
                        </span>
                        {complaint.trainNumber && (
                          <span className="flex items-center gap-1">
                            <Train className="h-3 w-3" />
                            Train {complaint.trainNumber}
                          </span>
                        )}
                        {complaint.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {complaint.location}
                          </span>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-1">Category:</p>
                      <Badge variant="outline">{complaint.category}</Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Description:</p>
                      <p className="text-sm text-muted-foreground">
                        {complaint.description.length > 200
                          ? `${complaint.description.substring(0, 200)}...`
                          : complaint.description}
                      </p>
                    </div>
                    {complaint.pnr && (
                      <div>
                        <p className="text-sm font-medium mb-1">PNR:</p>
                        <p className="text-sm text-muted-foreground">{complaint.pnr}</p>
                      </div>
                    )}
                    <div className="flex gap-2 pt-2">
                      {['new', 'assigned', 'in_progress'].includes(complaint.status) && (
                        <Button 
                          onClick={() => handleResolve(complaint.id)}
                          className="gap-2"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Resolve Complaint
                        </Button>
                      )}
                      <Link href={`/complaints/${complaint.id}`}>
                        <Button variant="outline" className="gap-2">
                          <ExternalLink className="h-4 w-4" />
                          View Details
                        </Button>
                      </Link>
                      {complaint.status === 'pending_admin_approval' && (
                        <Badge variant="secondary" className="ml-auto">
                          <Clock className="h-3 w-3 mr-1" />
                          Awaiting Admin Review
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

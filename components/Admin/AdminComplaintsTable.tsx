"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ComplaintDetailsModal } from "@/components/complaint-details-modal";
import { AdminApprovalModal } from "@/components/Admin/AdminApprovalModal";
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  MessageSquare,
  Bot,
  UserCheck,
  Eye,
  Train
} from "lucide-react";
import { Complaint, StaffMember } from "@/hooks/useAdminData";

interface AdminComplaintsTableProps {
  complaints: Complaint[];
  staff: StaffMember[];
  departmentStaffByDept?: Record<string, StaffMember[]>;
  categoryStaffByCategory?: Record<string, StaffMember[]>;
  loading?: boolean;
  onStatusUpdate: (complaintId: string, newStatus: string) => void;
  onAssignComplaint?: (complaintId: string, staffId: string) => void;
  onResolveComplaint?: (complaintId: string, resolution: string) => void;
}

const statusColors = {
  new: "bg-blue-100 text-blue-800 border-blue-200",
  assigned: "bg-yellow-100 text-yellow-800 border-yellow-200", 
  in_progress: "bg-orange-100 text-orange-800 border-orange-200",
  pending_admin_approval: "bg-purple-100 text-purple-800 border-purple-200",
  resolved: "bg-green-100 text-green-800 border-green-200",
  closed: "bg-gray-100 text-gray-800 border-gray-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  escalated: "bg-purple-100 text-purple-800 border-purple-200"
};

const priorityColors = {
  low: "bg-green-50 text-green-700",
  medium: "bg-yellow-50 text-yellow-700",
  high: "bg-orange-50 text-orange-700", 
  critical: "bg-red-50 text-red-700"
};

const categoryColors = {
  cleanliness: "bg-blue-50 text-blue-700",
  food_quality: "bg-orange-50 text-orange-700",
  staff_behavior: "bg-purple-50 text-purple-700",
  security: "bg-red-50 text-red-700",
  facilities: "bg-gray-50 text-gray-700",
  delay: "bg-yellow-50 text-yellow-700",
  technical: "bg-green-50 text-green-700",
  booking: "bg-indigo-50 text-indigo-700",
  refund: "bg-pink-50 text-pink-700",
  other: "bg-slate-50 text-slate-700"
};

export function AdminComplaintsTable({ 
  complaints, 
  staff, 
  departmentStaffByDept,
  categoryStaffByCategory,
  loading, 
  onStatusUpdate, 
  onAssignComplaint,
  onResolveComplaint 
}: AdminComplaintsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [viewDetailsComplaint, setViewDetailsComplaint] = useState<Complaint | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [approvalComplaint, setApprovalComplaint] = useState<Complaint | null>(null);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "new": return <Clock className="h-4 w-4" />;
      case "resolved": return <CheckCircle className="h-4 w-4" />;
      case "escalated": return <AlertTriangle className="h-4 w-4" />;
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

  // Filter complaints based on current filters
  const filteredComplaints = complaints.filter(complaint => {
    const matchesSearch = !searchTerm || 
      complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      complaint.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      complaint.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (complaint.trainNumber && complaint.trainNumber.includes(searchTerm));

    const matchesStatus = statusFilter === "all" || complaint.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || complaint.category === categoryFilter;
    const matchesPriority = priorityFilter === "all" || complaint.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
  });

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading complaints...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search complaints, trains, users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="escalated">Escalated</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="cleanliness">Cleanliness</SelectItem>
                <SelectItem value="food_quality">Food Quality</SelectItem>
                <SelectItem value="staff_behavior">Staff Behavior</SelectItem>
                <SelectItem value="security">Security</SelectItem>
                <SelectItem value="facilities">Facilities</SelectItem>
                <SelectItem value="delay">Delays</SelectItem>
                <SelectItem value="technical">Technical</SelectItem>
                <SelectItem value="booking">Booking</SelectItem>
                <SelectItem value="refund">Refund</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              Showing {filteredComplaints.length} of {complaints.length} complaints
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Complaints List */}
      {filteredComplaints.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No complaints found</h3>
            <p className="text-muted-foreground">
              No complaints match your current filters.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredComplaints.map((complaint) => (
            <Card key={complaint.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle className="text-lg">{complaint.title}</CardTitle>
                      {complaint.aiClassification && (
                        <Badge variant="outline" className="bg-purple-50 text-purple-700">
                          <Bot className="h-3 w-3 mr-1" />
                          AI Classified
                        </Badge>
                      )}
                    </div>
                    
                    <CardDescription className="mt-1">
                      {complaint.description.length > 150 
                        ? `${complaint.description.substring(0, 150)}...`
                        : complaint.description
                      }
                    </CardDescription>
                    
                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <span>By: {complaint.user.firstName} {complaint.user.lastName}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span>{complaint.user.email}</span>
                      </div>
                      {complaint.trainNumber && (
                        <div className="flex items-center gap-1">
                          <Train className="h-3 w-3" />
                          <span>Train {complaint.trainNumber}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2 ml-4">
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="outline" 
                        className={priorityColors[complaint.priority as keyof typeof priorityColors]}
                      >
                        {complaint.priority.toUpperCase()}
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className={categoryColors[complaint.category as keyof typeof categoryColors]}
                      >
                        {complaint.category.replace("_", " ")}
                      </Badge>
                    </div>
                    
                    <Badge 
                      variant="outline" 
                      className={statusColors[complaint.status as keyof typeof statusColors]}
                    >
                      <div className="flex items-center gap-1">
                        {getStatusIcon(complaint.status)}
                        <span className="capitalize">{complaint.status.replace('_', ' ')}</span>
                      </div>
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>Created: {formatDate(complaint.createdAt)}</span>
                    {complaint.updatedAt !== complaint.createdAt && (
                      <span>Updated: {formatDate(complaint.updatedAt)}</span>
                    )}
                    {complaint.sentiment && (
                      <Badge variant="outline" className="text-xs">
                        Sentiment: {complaint.sentiment}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Admin Actions */}
                    {complaint.status === 'new' && (
                      <Select 
                        onValueChange={(staffId) => onAssignComplaint?.(complaint.id, staffId)}
                      >
                        <SelectTrigger className="w-[160px] h-8">
                          <UserCheck className="h-3 w-3 mr-1" />
                          <span className="text-xs">Assign to Staff</span>
                        </SelectTrigger>
                        <SelectContent>
{(() => {
  // Determine relevant staff in order: department -> category -> all staff
  const deptStaff = departmentStaffByDept && complaint.departmentId ? (departmentStaffByDept[complaint.departmentId] || []) : [];
  const catStaff = categoryStaffByCategory ? (categoryStaffByCategory[complaint.category] || []) : [];
  const combined = [...deptStaff, ...catStaff, ...staff];
  // De-duplicate by id while preserving order
  const seen = new Set<string>();
  const deduped = combined.filter(m => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
  return deduped;
})().map((member) => (
  <SelectItem key={member.id} value={member.id}>
    {member.firstName} {member.lastName}
  </SelectItem>
))}
                        </SelectContent>
                      </Select>
                    )}

                    {/* Approve Button for pending_admin_approval complaints */}
                    {complaint.status === 'pending_admin_approval' && (
                      <Button
                        variant="default"
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => {
                          setApprovalComplaint(complaint);
                          setIsApprovalModalOpen(true);
                        }}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Review & Approve
                      </Button>
                    )}

                    <Select 
                      value={complaint.status} 
                      onValueChange={(value) => onStatusUpdate(complaint.id, value)}
                    >
                      <SelectTrigger className="w-[160px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="assigned">Assigned</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="pending_admin_approval">Pending Approval</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setViewDetailsComplaint(complaint);
                        setIsDetailsModalOpen(true);
                      }}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      View Details
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Complaint Details Modal */}
      <ComplaintDetailsModal
        complaint={viewDetailsComplaint}
        open={isDetailsModalOpen}
        onOpenChange={(open) => {
          setIsDetailsModalOpen(open);
          if (!open) {
            setViewDetailsComplaint(null);
          }
        }}
      />

      {/* Admin Approval Modal */}
      {approvalComplaint && (
        <AdminApprovalModal
          complaintId={approvalComplaint.id}
          complaintTitle={approvalComplaint.title}
          open={isApprovalModalOpen}
          onOpenChange={(open) => {
            setIsApprovalModalOpen(open);
            if (!open) {
              setApprovalComplaint(null);
            }
          }}
          onApproved={() => {
            // Refresh the complaints list or update the specific complaint
            window.location.reload(); // Simple approach, or you can call a refresh function
          }}
        />
      )}
    </div>
  );
}

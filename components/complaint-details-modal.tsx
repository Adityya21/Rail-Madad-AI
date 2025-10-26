"use client";

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Bot,
  Train,
  Calendar,
  MapPin,
  Phone,
  User,
  Mail,
  Hash,
  FileText,
  Building2,
  UserCheck,
  Target,
  TrendingUp,
  X
} from "lucide-react";
import { Complaint } from "@/hooks/useAdminData";

interface ComplaintDetailsModalProps {
  complaint: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusColors = {
  new: "bg-blue-100 text-blue-800 border-blue-200",
  assigned: "bg-yellow-100 text-yellow-800 border-yellow-200", 
  in_progress: "bg-orange-100 text-orange-800 border-orange-200",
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

export function ComplaintDetailsModal({ complaint, open, onOpenChange }: ComplaintDetailsModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [complaintDetails, setComplaintDetails] = useState<any>(null);

  useEffect(() => {
    if (complaint && open) {
      fetchComplaintDetails(complaint.id);
    }
  }, [complaint, open]);

  const fetchComplaintDetails = async (complaintId: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        // The API returns the complaint nested under 'complaint' property
        setComplaintDetails(data.complaint || data);
      }
    } catch (error) {
      console.error('Error fetching complaint details:', error);
    } finally {
      setIsLoading(false);
    }
  };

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
      month: "long", 
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  if (!complaint) return null;

  const details = complaintDetails || complaint;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold">
                {details.title}
              </DialogTitle>
              <DialogDescription className="mt-2">
                Complaint ID: {details.complaintId || details.id}
              </DialogDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Status and Classification */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Status & Classification
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Status</p>
                    <Badge 
                      variant="outline" 
                      className={statusColors[details.status as keyof typeof statusColors]}
                    >
                      <div className="flex items-center gap-1">
                        {getStatusIcon(details.status)}
                        <span className="capitalize">{details.status.replace('_', ' ')}</span>
                      </div>
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Priority</p>
                    <Badge 
                      variant="outline" 
                      className={priorityColors[details.priority as keyof typeof priorityColors]}
                    >
                      {details.priority.toUpperCase()}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Category</p>
                    <Badge 
                      variant="outline" 
                      className={categoryColors[details.category as keyof typeof categoryColors]}
                    >
                      {details.category.replace("_", " ")}
                    </Badge>
                  </div>
                  {details.aiClassification && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">AI Classified</p>
                      <Badge variant="outline" className="bg-purple-50 text-purple-700">
                        <Bot className="h-3 w-3 mr-1" />
                        {details.aiConfidence}% confidence
                      </Badge>
                    </div>
                  )}
                </div>
                {details.sentiment && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-muted-foreground">Sentiment Analysis</p>
                    <Badge variant="outline" className="mt-1">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      {details.sentiment}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Complaint Description */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Description
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{details.description}</p>
              </CardContent>
            </Card>

            {/* Attachments */}
            {Array.isArray(details.attachments) && details.attachments.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Attachments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {details.attachments.map((att: any) => {
                      const isImage = typeof att.mimeType === 'string' && att.mimeType.startsWith('image/');
                      const url = att.url || (att.fileName ? `/uploads/complaints/${details.id}/${att.fileName}` : undefined);
                      if (!url) return null;
                      return (
                        <div key={att.id || att.fileName} className="border rounded-lg overflow-hidden bg-white">
                          {isImage ? (
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={url}
                                alt={att.originalName || att.fileName}
                                className="w-full h-48 object-cover hover:opacity-90 transition"
                              />
                            </a>
                          ) : (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block p-4 text-sm text-blue-600 hover:underline truncate"
                              title={att.originalName || att.fileName}
                            >
                              {att.originalName || att.fileName}
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* User Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Passenger Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      {details.user?.firstName} {details.user?.lastName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{details.user?.email}</span>
                  </div>
                  {details.passengerPhone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{details.passengerPhone}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Travel Information */}
            {(details.trainNumber || details.pnr || details.journeyDate || details.location) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Train className="h-5 w-5" />
                    Travel Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {details.trainNumber && (
                      <div className="flex items-center gap-2">
                        <Train className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Train {details.trainNumber}</span>
                      </div>
                    )}
                    {details.pnr && (
                      <div className="flex items-center gap-2">
                        <Hash className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">PNR: {details.pnr}</span>
                      </div>
                    )}
                    {details.journeyDate && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {new Date(details.journeyDate).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                    )}
                    {details.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{details.location}</span>
                      </div>
                    )}
                    {(details.coachNumber || details.berthNumber) && (
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {details.coachNumber && `Coach ${details.coachNumber}`}
                          {details.coachNumber && details.berthNumber && ", "}
                          {details.berthNumber && `Berth ${details.berthNumber}`}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Assignment Information */}
            {(details.assignedUserId || details.departmentId) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <UserCheck className="h-5 w-5" />
                    Assignment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {details.assignedUserId && (
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Assigned to staff member</span>
                      </div>
                    )}
                    {details.departmentName && (
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Department: {details.departmentName}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Resolution Information */}
            {details.resolution && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Resolution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{details.resolution}</p>
                  {details.resolvedAt && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Resolved on: {formatDate(details.resolvedAt)}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Timeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      <strong>Created:</strong> {formatDate(details.createdAt)}
                    </span>
                  </div>
                  {details.updatedAt !== details.createdAt && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        <strong>Last Updated:</strong> {formatDate(details.updatedAt)}
                      </span>
                    </div>
                  )}
                  {details.resolvedAt && (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">
                        <strong>Resolved:</strong> {formatDate(details.resolvedAt)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
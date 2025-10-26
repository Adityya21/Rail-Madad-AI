"use client";

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle,
  X,
  AlertTriangle,
  Clock,
  Star,
  FileText,
  ListChecks,
  Activity,
  TrendingUp,
  User
} from "lucide-react";
import { toast } from "sonner";

interface ResolutionDetails {
  resolutionSubmission?: any;
  workEvidence?: any;
  checklistCompletion?: any;
  staffMember?: any;
  timeTracking?: any;
  verificationScore?: number;
}

interface AdminApprovalModalProps {
  complaintId: string;
  complaintTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApproved?: () => void;
}

export function AdminApprovalModal({
  complaintId,
  complaintTitle,
  open,
  onOpenChange,
  onApproved,
}: AdminApprovalModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [resolutionDetails, setResolutionDetails] = useState<ResolutionDetails | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [adminComments, setAdminComments] = useState("");
  const [qualityRating, setQualityRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && complaintId) {
      fetchResolutionDetails();
    }
  }, [open, complaintId]);

  const fetchResolutionDetails = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/approve-resolution?complaintId=${complaintId}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        // Find the complaint in the returned array
        const complaint = data.complaints?.find((c: any) => c.id === complaintId);
        if (complaint) {
          setResolutionDetails({
            resolutionSubmission: complaint.resolutionSubmission,
            workEvidence: complaint.workEvidence,
            checklistCompletion: complaint.checklistCompletion,
            staffMember: complaint.staffMember,
            timeTracking: complaint.timeTracking,
            verificationScore: complaint.verificationScore,
          });
        } else {
          toast.error('Resolution details not found for this complaint');
        }
      } else {
        toast.error('Failed to load resolution details');
      }
    } catch (error) {
      console.error('Error fetching resolution details:', error);
      toast.error('Failed to load resolution details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/approve-resolution', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          complaintId,
          decision: 'approved',
          adminComments,
          qualityRating: qualityRating > 0 ? qualityRating : undefined,
          wasProofAdequate: true,
          wasTimeSpentReasonable: true,
        }),
      });

      if (response.ok) {
        toast.success('Resolution approved successfully!');
        onApproved?.();
        onOpenChange(false);
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to approve resolution');
      }
    } catch (error) {
      console.error('Error approving resolution:', error);
      toast.error('Failed to approve resolution');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!adminComments.trim()) {
      toast.error('Please provide feedback for rejection');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/approve-resolution', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          complaintId,
          decision: 'rejected',
          adminComments,
          wasProofAdequate: false,
          wasTimeSpentReasonable: false,
        }),
      });

      if (response.ok) {
        toast.success('Resolution rejected and sent back to staff');
        onApproved?.();
        onOpenChange(false);
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to reject resolution');
      }
    } catch (error) {
      console.error('Error rejecting resolution:', error);
      toast.error('Failed to reject resolution');
    } finally {
      setSubmitting(false);
    }
  };

  const getQualityGradeColor = (grade: string) => {
    switch (grade) {
      case 'excellent': return 'bg-green-100 text-green-800';
      case 'good': return 'bg-blue-100 text-blue-800';
      case 'needs_improvement': return 'bg-yellow-100 text-yellow-800';
      case 'poor': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold">
                Review Resolution: {complaintTitle}
              </DialogTitle>
              <DialogDescription className="mt-2">
                Complaint ID: {complaintId}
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
          <div className="space-y-4 py-8">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </div>
          </div>
        ) : !resolutionDetails ? (
          <div className="py-8 text-center">
            <AlertTriangle className="h-12 w-12 mx-auto text-yellow-500 mb-4" />
            <p className="text-muted-foreground">No resolution details found</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="resolution">Resolution</TabsTrigger>
              <TabsTrigger value="checklist">Checklist</TabsTrigger>
              <TabsTrigger value="staff">Staff Info</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              {/* Quality Score Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Quality Assessment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">
                        {resolutionDetails.resolutionSubmission?.autoScore || 0}%
                      </div>
                      <p className="text-sm text-muted-foreground">Quality Score</p>
                      {resolutionDetails.resolutionSubmission?.qualityGrade && (
                        <Badge 
                          className={`mt-2 ${getQualityGradeColor(resolutionDetails.resolutionSubmission.qualityGrade)}`}
                        >
                          {resolutionDetails.resolutionSubmission.qualityGrade.replace('_', ' ')}
                        </Badge>
                      )}
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600">
                        {resolutionDetails.verificationScore || 0}%
                      </div>
                      <p className="text-sm text-muted-foreground">Verification Score</p>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-600">
                        {resolutionDetails.timeTracking?.activeWorkTime || 0}m
                      </div>
                      <p className="text-sm text-muted-foreground">Time Spent</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Checklist Summary */}
              {resolutionDetails.checklistCompletion && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ListChecks className="h-5 w-5" />
                      Checklist Completion
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Completion Rate</span>
                        <Badge variant="outline">
                          {resolutionDetails.checklistCompletion.completionPercentage}%
                        </Badge>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all" 
                          style={{ width: `${resolutionDetails.checklistCompletion.completionPercentage}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span>Completed: {resolutionDetails.checklistCompletion.completedItems}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-600" />
                          <span>Skipped: {resolutionDetails.checklistCompletion.skippedItems || 0}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="resolution" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Resolution Description
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <p className="whitespace-pre-wrap">
                      {resolutionDetails.resolutionSubmission?.resolutionText || 
                       resolutionDetails.workEvidence?.resolutionDescription ||
                       'No resolution text provided'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Action Taken</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">
                    {resolutionDetails.workEvidence?.actionTaken || 'No action details provided'}
                  </p>
                </CardContent>
              </Card>

              {resolutionDetails.workEvidence?.referenceId && (
                <Card>
                  <CardHeader>
                    <CardTitle>Reference/Evidence</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="outline" className="font-mono">
                      {resolutionDetails.workEvidence.referenceId}
                    </Badge>
                  </CardContent>
                </Card>
              )}

              {/* Keyword Matches */}
              {resolutionDetails.resolutionSubmission?.keywordMatches && (
                <Card>
                  <CardHeader>
                    <CardTitle>Quality Criteria Met</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {(() => {
                        const matches = resolutionDetails.resolutionSubmission.keywordMatches;
                        const matchesArray = typeof matches === 'string' 
                          ? JSON.parse(matches || '[]') 
                          : Array.isArray(matches) 
                            ? matches 
                            : [];
                        
                        return matchesArray.map((match: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center gap-2">
                              {match.found ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <X className="h-4 w-4 text-red-600" />
                              )}
                              <span className="text-sm capitalize">{match.criteriaType?.replace('_', ' ') || 'Unknown'}</span>
                            </div>
                            <Badge variant={match.found ? "default" : "destructive"}>
                              Weight: {match.weight || 0}
                            </Badge>
                          </div>
                        ));
                      })()}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="checklist" className="space-y-4">
              {resolutionDetails.checklistCompletion ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ListChecks className="h-5 w-5" />
                      Staff Checklist Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Checklist ID:</span>
                          <p className="text-muted-foreground">{resolutionDetails.checklistCompletion.checklistId}</p>
                        </div>
                        <div>
                          <span className="font-medium">Completion:</span>
                          <p className="text-muted-foreground">{resolutionDetails.checklistCompletion.completionPercentage}%</p>
                        </div>
                        <div>
                          <span className="font-medium">Completed Items:</span>
                          <p className="text-muted-foreground">{resolutionDetails.checklistCompletion.completedItems}</p>
                        </div>
                        <div>
                          <span className="font-medium">Total Items:</span>
                          <p className="text-muted-foreground">{resolutionDetails.checklistCompletion.totalItems}</p>
                        </div>
                      </div>
                      
                      {resolutionDetails.checklistCompletion.itemNotes && (
                        <div className="mt-4 p-3 bg-blue-50 rounded">
                          <h4 className="font-medium text-sm mb-2">Staff Notes:</h4>
                          <p className="text-sm text-muted-foreground">
                            {JSON.stringify(resolutionDetails.checklistCompletion.itemNotes, null, 2)}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">No checklist data available</p>
                  </CardContent>
                </Card>
              )}

              {/* Resolution Submission Checklist */}
              {resolutionDetails.resolutionSubmission && (
                <Card>
                  <CardHeader>
                    <CardTitle>Quality Checklist (Staff Self-Assessment)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {[
                        { key: 'checkedReason', label: 'Explained Reason' },
                        { key: 'checkedApology', label: 'Provided Apology' },
                        { key: 'checkedSolution', label: 'Described Solution' },
                        { key: 'checkedFutureSteps', label: 'Mentioned Future Prevention' },
                        { key: 'checkedCompensation', label: 'Addressed Compensation' },
                      ].map((item) => (
                        <div key={item.key} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                          {resolutionDetails.resolutionSubmission?.[item.key] ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <X className="h-4 w-4 text-gray-400" />
                          )}
                          <span className="text-sm">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="staff" className="space-y-4">
              {resolutionDetails.staffMember && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Staff Member Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="font-medium">Name:</span>
                        <p className="text-muted-foreground">
                          {resolutionDetails.staffMember.firstName} {resolutionDetails.staffMember.lastName}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Email:</span>
                        <p className="text-muted-foreground">{resolutionDetails.staffMember.email}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Time Tracking */}
              {resolutionDetails.timeTracking && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5" />
                      Time Tracking
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Active Work Time:</span>
                        <p className="text-muted-foreground">{resolutionDetails.timeTracking.activeWorkTime} minutes</p>
                      </div>
                      <div>
                        <span className="font-medium">Total Time:</span>
                        <p className="text-muted-foreground">{resolutionDetails.timeTracking.totalTimeMinutes} minutes</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        )}

        <div className="space-y-4 pt-4 border-t">
          <div>
            <Label htmlFor="admin-rating">Your Quality Rating (Optional)</Label>
            <div className="flex items-center gap-2 mt-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  onClick={() => setQualityRating(rating)}
                  className="focus:outline-none"
                >
                  <Star
                    className={`h-6 w-6 ${
                      rating <= qualityRating
                        ? 'text-yellow-500 fill-current'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="admin-comments">Admin Feedback (Optional for approval, required for rejection)</Label>
            <Textarea
              id="admin-comments"
              value={adminComments}
              onChange={(e) => setAdminComments(e.target.value)}
              placeholder="Provide feedback, suggestions, or reasons for your decision..."
              rows={4}
              className="mt-2"
            />
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleReject}
            disabled={submitting}
          >
            {submitting ? 'Rejecting...' : 'Reject & Send Back'}
          </Button>
          <Button
            variant="default"
            className="bg-green-600 hover:bg-green-700"
            onClick={handleApprove}
            disabled={submitting}
          >
            {submitting ? 'Approving...' : 'Approve Resolution'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

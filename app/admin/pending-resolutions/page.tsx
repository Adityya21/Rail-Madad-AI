"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  CheckCircle, XCircle, AlertTriangle, FileText, Clock, 
  Calendar, User, Shield, RefreshCw, Eye, MessageSquare,
  TrendingUp, Image as ImageIcon, FileIcon
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Evidence {
  type: string;
  description: string;
  url: string;
  uploadedAt?: string;
}

interface WorkEvidence {
  resolutionText: string;
  actionsTaken: string[];
  rootCause?: string;
  preventiveMeasures?: string;
  evidence: Evidence[];
  workDurationMinutes: number;
}

interface QualityCheck {
  autoScore: number;
  keywordScore: number;
  checklistScore: number;
  status: string;
}

interface ComplaintForApproval {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  qualityScore: number;
  verificationScore: number;
  suspicionScore: number;
  workEvidence?: WorkEvidence;
  qualityChecks?: QualityCheck;
  staffName?: string;
  staffEmail?: string;
}

interface ApprovalSummary {
  totalPending: number;
  highPriority: number;
  lowQuality: number;
  highSuspicion: number;
  averageVerificationScore: number;
}

export default function AdminApprovalPage() {
  const [complaints, setComplaints] = useState<ComplaintForApproval[]>([]);
  const [summary, setSummary] = useState<ApprovalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintForApproval | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchPendingResolutions();
  }, []);

  const fetchPendingResolutions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/approve-resolution', {
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 403) {
          toast.error('Access denied. Admin role required.');
          router.push('/auth/login');
          return;
        }
        throw new Error('Failed to fetch pending resolutions');
      }

      const data = await response.json();
      setComplaints(data.complaints || []);
      setSummary(data.summary || null);
    } catch (error) {
      console.error('Error fetching pending resolutions:', error);
      toast.error('Failed to load pending resolutions');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = (complaint: ComplaintForApproval) => {
    setSelectedComplaint(complaint);
    setActionType('approve');
    setAdminNotes("");
    setShowDialog(true);
  };

  const handleReject = (complaint: ComplaintForApproval) => {
    setSelectedComplaint(complaint);
    setActionType('reject');
    setAdminNotes("");
    setRejectionReason("");
    setShowDialog(true);
  };

  const submitDecision = async () => {
    if (!selectedComplaint || !actionType) return;

    if (actionType === 'reject' && (!adminNotes || !rejectionReason)) {
      toast.error('Please provide admin notes and rejection reason');
      return;
    }

    try {
      setProcessing(true);
      const response = await fetch('/api/admin/approve-resolution', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          complaintId: selectedComplaint.id,
          decision: actionType,
          adminNotes,
          ...(actionType === 'reject' && { rejectionReason }),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to process decision');
      }

      const data = await response.json();
      toast.success(data.message || `Resolution ${actionType}d successfully`);
      
      setShowDialog(false);
      setSelectedComplaint(null);
      setAdminNotes("");
      setRejectionReason("");
      
      // Refresh the list
      await fetchPendingResolutions();
    } catch (error) {
      console.error('Error processing decision:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to process decision');
    } finally {
      setProcessing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSuspicionBadge = (score: number) => {
    if (score >= 70) return <Badge className="bg-red-100 text-red-800">High Risk</Badge>;
    if (score >= 40) return <Badge className="bg-yellow-100 text-yellow-800">Medium Risk</Badge>;
    return <Badge className="bg-green-100 text-green-800">Low Risk</Badge>;
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-48 bg-gray-200 rounded"></div>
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
          <h1 className="text-3xl font-bold mb-2">Pending Resolution Approvals</h1>
          <p className="text-muted-foreground">
            Review and approve staff resolutions with verification data
          </p>
        </div>
        <Button onClick={fetchPendingResolutions} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalPending}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">High Priority</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{summary.highPriority}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Low Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{summary.lowQuality}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">High Suspicion</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{summary.highSuspicion}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Avg Verification</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {summary.averageVerificationScore.toFixed(1)}%
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Complaints List */}
      <div className="space-y-4">
        {complaints.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
              <p className="text-lg font-medium text-gray-600">No pending approvals</p>
              <p className="text-sm text-gray-500 mt-2">
                All resolutions have been reviewed!
              </p>
            </CardContent>
          </Card>
        ) : (
          complaints.map((complaint) => (
            <Card key={complaint.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-lg">{complaint.title}</CardTitle>
                      <Badge variant="outline">{complaint.category}</Badge>
                      <Badge className={
                        complaint.priority === 'critical' ? 'bg-red-100 text-red-800' :
                        complaint.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                        'bg-yellow-100 text-yellow-800'
                      }>
                        {complaint.priority}
                      </Badge>
                      {getSuspicionBadge(complaint.suspicionScore)}
                    </div>
                    <CardDescription className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {complaint.staffName || 'Unknown Staff'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(complaint.createdAt).toLocaleDateString()}
                      </span>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="overview" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="resolution">Resolution</TabsTrigger>
                    <TabsTrigger value="evidence">Evidence</TabsTrigger>
                    <TabsTrigger value="scores">Scores</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="space-y-4 mt-4">
                    <div>
                      <p className="text-sm font-medium mb-1">Complaint Description:</p>
                      <p className="text-sm text-muted-foreground">{complaint.description}</p>
                    </div>
                    
                    {/* Quick Metrics */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">Quality Score</p>
                        <p className={`text-2xl font-bold ${getScoreColor(complaint.qualityScore)}`}>
                          {complaint.qualityScore}%
                        </p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">Verification</p>
                        <p className={`text-2xl font-bold ${getScoreColor(complaint.verificationScore)}`}>
                          {complaint.verificationScore}%
                        </p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">Suspicion</p>
                        <p className={`text-2xl font-bold ${getScoreColor(100 - complaint.suspicionScore)}`}>
                          {complaint.suspicionScore}%
                        </p>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="resolution" className="space-y-4 mt-4">
                    {complaint.workEvidence && (
                      <>
                        <div>
                          <p className="text-sm font-medium mb-2">Resolution Text:</p>
                          <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                            {complaint.workEvidence.resolutionText}
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-sm font-medium mb-2">Actions Taken:</p>
                          <ul className="list-disc list-inside space-y-1">
                            {complaint.workEvidence.actionsTaken.map((action, idx) => (
                              <li key={idx} className="text-sm text-muted-foreground">{action}</li>
                            ))}
                          </ul>
                        </div>

                        {complaint.workEvidence.rootCause && (
                          <div>
                            <p className="text-sm font-medium mb-2">Root Cause:</p>
                            <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                              {complaint.workEvidence.rootCause}
                            </p>
                          </div>
                        )}

                        {complaint.workEvidence.preventiveMeasures && (
                          <div>
                            <p className="text-sm font-medium mb-2">Preventive Measures:</p>
                            <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                              {complaint.workEvidence.preventiveMeasures}
                            </p>
                          </div>
                        )}

                        <div>
                          <p className="text-sm font-medium mb-2">Work Duration:</p>
                          <Badge variant="secondary">
                            <Clock className="h-3 w-3 mr-1" />
                            {complaint.workEvidence.workDurationMinutes} minutes
                          </Badge>
                        </div>
                      </>
                    )}
                  </TabsContent>

                  <TabsContent value="evidence" className="space-y-4 mt-4">
                    {complaint.workEvidence?.evidence && complaint.workEvidence.evidence.length > 0 ? (
                      <div className="space-y-3">
                        {complaint.workEvidence.evidence.map((ev, idx) => (
                          <div key={idx} className="border rounded-lg p-3">
                            <div className="flex items-start gap-3">
                              {ev.type === 'photo' ? (
                                <ImageIcon className="h-5 w-5 text-blue-500" />
                              ) : (
                                <FileIcon className="h-5 w-5 text-gray-500" />
                              )}
                              <div className="flex-1">
                                <p className="text-sm font-medium">{ev.description}</p>
                                <p className="text-xs text-muted-foreground mt-1">Type: {ev.type}</p>
                                <a 
                                  href={ev.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-xs text-blue-600 hover:underline mt-1 inline-block"
                                >
                                  View Evidence →
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-orange-500" />
                        <p className="text-sm">No evidence provided</p>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="scores" className="space-y-4 mt-4">
                    {complaint.qualityChecks && (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="border rounded-lg p-4">
                            <p className="text-sm font-medium mb-2">Keyword Matching</p>
                            <div className="flex items-end gap-2">
                              <span className={`text-3xl font-bold ${getScoreColor(complaint.qualityChecks.keywordScore)}`}>
                                {complaint.qualityChecks.keywordScore}%
                              </span>
                              <span className="text-xs text-muted-foreground mb-1">(70% weight)</span>
                            </div>
                          </div>
                          <div className="border rounded-lg p-4">
                            <p className="text-sm font-medium mb-2">Checklist Validation</p>
                            <div className="flex items-end gap-2">
                              <span className={`text-3xl font-bold ${getScoreColor(complaint.qualityChecks.checklistScore)}`}>
                                {complaint.qualityChecks.checklistScore}%
                              </span>
                              <span className="text-xs text-muted-foreground mb-1">(30% weight)</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="border rounded-lg p-4 bg-blue-50">
                          <p className="text-sm font-medium mb-2">Final Auto Score</p>
                          <div className="flex items-center justify-between">
                            <span className={`text-4xl font-bold ${getScoreColor(complaint.qualityChecks.autoScore)}`}>
                              {complaint.qualityChecks.autoScore}%
                            </span>
                            <Badge className={
                              complaint.qualityChecks.status === 'auto_approved' ? 'bg-green-100 text-green-800' :
                              complaint.qualityChecks.status === 'needs_review' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }>
                              {complaint.qualityChecks.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        </div>
                      </>
                    )}
                  </TabsContent>
                </Tabs>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-6 pt-4 border-t">
                  <Button 
                    onClick={() => handleApprove(complaint)}
                    className="gap-2 bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Approve Resolution
                  </Button>
                  <Button 
                    onClick={() => handleReject(complaint)}
                    variant="destructive"
                    className="gap-2"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject & Send Back
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Approval/Rejection Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' ? 'Approve Resolution' : 'Reject Resolution'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve' 
                ? 'Confirm that the staff member has properly resolved this complaint.'
                : 'Provide detailed feedback for the staff member to improve their resolution.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedComplaint && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="font-medium mb-1">{selectedComplaint.title}</p>
                <p className="text-sm text-muted-foreground">
                  Staff: {selectedComplaint.staffName} • 
                  Quality: {selectedComplaint.qualityScore}% • 
                  Verification: {selectedComplaint.verificationScore}%
                </p>
              </div>
            )}

            <div>
              <Label htmlFor="adminNotes">Admin Notes {actionType === 'reject' && '*'}</Label>
              <Textarea
                id="adminNotes"
                placeholder={
                  actionType === 'approve' 
                    ? "Optional: Add any comments or feedback for the staff member..."
                    : "Required: Explain why this resolution is being rejected..."
                }
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={4}
                className="mt-2"
              />
            </div>

            {actionType === 'reject' && (
              <div>
                <Label htmlFor="rejectionReason">Rejection Reason *</Label>
                <Textarea
                  id="rejectionReason"
                  placeholder="Specific reason for rejection (e.g., 'Insufficient evidence provided', 'Resolution does not address root cause')..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  className="mt-2"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowDialog(false)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button 
              onClick={submitDecision}
              disabled={processing || (actionType === 'reject' && (!adminNotes || !rejectionReason))}
              className={actionType === 'approve' ? 'bg-green-600 hover:bg-green-700' : ''}
              variant={actionType === 'reject' ? 'destructive' : 'default'}
            >
              {processing ? 'Processing...' : actionType === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

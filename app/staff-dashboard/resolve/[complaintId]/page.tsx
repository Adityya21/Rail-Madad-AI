"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function StaffResolvePage() {
  const router = useRouter();
  const params = useParams();
  const complaintId = params?.complaintId as string;

  const [complaint, setComplaint] = useState<any>(null);
  const [checklist, setChecklist] = useState<string[]>([]);
  const [completedItems, setCompletedItems] = useState<number[]>([]);
  const [resolutionText, setResolutionText] = useState("");
  const [actionsTaken, setActionsTaken] = useState<string[]>([""]);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (complaintId) {
      fetchComplaintAndChecklist();
    }
  }, [complaintId]);

  async function fetchComplaintAndChecklist() {
    setLoading(true);
    try {
      // Fetch complaint details
      const complaintRes = await fetch(`/api/complaints/${complaintId}`);
      if (!complaintRes.ok) throw new Error("Failed to fetch complaint");
      const complaintData = await complaintRes.json();
      setComplaint(complaintData.complaint);

      // Fetch checklist for complaint category
      const checklistRes = await fetch(`/api/quality/checklists/${complaintData.complaint.category}`);
      if (!checklistRes.ok) throw new Error("Failed to fetch checklist");
      const checklistData = await checklistRes.json();
      setChecklist(checklistData.checklist?.items || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  function handleChecklistChange(index: number, checked: boolean) {
    setCompletedItems((prev) =>
      checked ? [...prev, index] : prev.filter((i) => i !== index)
    );
  }

  function handleActionChange(index: number, value: string) {
    setActionsTaken((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  }

  function addAction() {
    setActionsTaken((prev) => [...prev, ""]);
  }

  function removeAction(index: number) {
    setActionsTaken((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (!resolutionText || resolutionText.length < 50) {
      toast.error("Resolution text must be at least 50 characters.");
      return;
    }
    if (completedItems.length < Math.ceil(checklist.length * 0.7)) {
      toast.error("Please complete at least 70% of checklist items.");
      return;
    }
    
    // Validate actions taken
    const validActions = actionsTaken.filter((a) => a.trim());
    const actionTakenText = validActions.join(". ");
    if (actionTakenText.length < 20) {
      toast.error("Please provide more detailed description of actions taken (minimum 20 characters).");
      return;
    }
    
    setSubmitting(true);
    try {
      const res = await fetch("/api/staff/submit-resolution-enhanced", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          complaintId,
          resolutionText,
          // Required: Action taken as a single string
          actionTaken: actionTakenText,
          // Required: Quality checklist (simplified - all true for now)
          qualityChecklist: {
            checkedReason: true,
            checkedApology: true,
            checkedSolution: true,
            checkedFutureSteps: true,
            checkedCompensation: false, // Optional based on category
          },
          // Optional: Category-specific checklist
          categoryChecklist: complaint ? {
            checklistId: `${complaint.category}-checklist`,
            completedItems: completedItems.map(idx => idx.toString()),
            skippedItems: checklist
              .map((item, idx) => idx.toString())
              .filter(idxStr => !completedItems.includes(parseInt(idxStr))),
            itemNotes: {},
          } : undefined,
          // Optional: Additional metadata
          timeSpentMinutes: Math.floor((Date.now() - Date.now()) / 60000) || 15, // Default 15 mins if can't calculate
          startedWorkingAt: new Date(Date.now() - 15 * 60000).toISOString(), // 15 mins ago
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        // Show detailed error messages
        if (data.details) {
          const errorMessages = Object.entries(data.details)
            .map(([field, errors]: [string, any]) => `${field}: ${Array.isArray(errors) ? errors.join(", ") : errors}`)
            .join("; ");
          throw new Error(errorMessages || data.error || "Failed to submit resolution");
        }
        throw new Error(data.error || data.message || "Failed to submit resolution");
      }
      
      // Handle success or improvement needed
      if (data.success) {
        toast.success(data.message || "Resolution submitted successfully!");
        
        // Show warnings if any
        if (data.result?.warnings && data.result.warnings.length > 0) {
          setTimeout(() => {
            toast.warning(`Note: ${data.result.warnings.join("; ")}`);
          }, 1000);
        }
        
        router.push("/staff-dashboard/complaints");
      } else {
        // Resolution needs improvement but was still saved
        const improvementMsg = data.result?.improvementSuggestions?.length > 0
          ? `Improvements needed: ${data.result.improvementSuggestions.join(", ")}`
          : data.message;
        
        toast.warning(improvementMsg);
        
        // Show feedback if available
        if (data.result?.feedback) {
          setTimeout(() => {
            toast.info(`Quality Score: ${data.result.autoScore}% - ${data.result.feedback}`);
          }, 1500);
        }
        
        // Optionally still redirect after showing message
        setTimeout(() => {
          router.push("/staff-dashboard/complaints");
        }, 3000);
      }
    } catch (error) {
      console.error("Resolution submission error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit resolution");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!complaintId) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600">Invalid complaint ID. Please try again.</p>
            <Button 
              onClick={() => router.push("/staff-dashboard/complaints")}
              className="mt-4"
            >
              Back to Complaints
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Resolve Complaint</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h2 className="text-xl font-bold mb-2">{complaint?.title}</h2>
            <p className="text-muted-foreground mb-2">{complaint?.description}</p>
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Category: {complaint?.category}</span>
          </div>

          <div className="checklist-section mb-6">
            <h3 className="font-semibold mb-2">Resolution Checklist</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Complete these steps to ensure thorough resolution
            </p>
            {checklist.length === 0 ? (
              <p className="text-sm text-orange-600">No checklist found for this category.</p>
            ) : (
              checklist.map((item, index) => (
                <div key={index} className="flex items-center gap-2 mb-2">
                  <Checkbox
                    id={`item-${index}`}
                    checked={completedItems.includes(index)}
                    onCheckedChange={(checked) => handleChecklistChange(index, checked as boolean)}
                  />
                  <label htmlFor={`item-${index}`} className="text-sm">
                    {item}
                  </label>
                </div>
              ))
            )}
            <div className="mt-4 p-3 bg-blue-50 rounded">
              <p className="text-sm font-medium">
                Completion: {completedItems.length} / {checklist.length}
                ({checklist.length > 0 ? Math.round(completedItems.length / checklist.length * 100) : 0}%)
              </p>
            </div>
          </div>

          <div className="mb-6">
            <Label htmlFor="resolutionText">Resolution Description *</Label>
            
            {/* Quality Check Helper */}
            {complaint?.category && (
              <div className="my-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <h4 className="font-semibold text-amber-900 mb-2 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Quality Check Requirements
                </h4>
                <p className="text-sm text-amber-800 mb-2">
                  To get auto-approved (90%+ score), your resolution MUST include these keywords:
                </p>
                {complaint.category === 'technical' && (
                  <ul className="text-sm text-amber-900 space-y-1 ml-4">
                    <li>• <strong>Apology:</strong> "sorry", "apologize", "regret", or "inconvenience"</li>
                    <li>• <strong>Reason:</strong> "caused by", "technical", "malfunction", or "issue"</li>
                    <li>• <strong>Solution:</strong> "repaired", "fixed", "maintenance", or "technician"</li>
                  </ul>
                )}
                {complaint.category === 'cleanliness' && (
                  <ul className="text-sm text-amber-900 space-y-1 ml-4">
                    <li>• <strong>Acknowledgment:</strong> "acknowledge", "understand", or "aware"</li>
                    <li>• <strong>Apology:</strong> "sorry", "apologize", or "inconvenience"</li>
                    <li>• <strong>Solution:</strong> "cleaned", "sanitized", or "disinfected"</li>
                  </ul>
                )}
                {complaint.category === 'food_quality' && (
                  <ul className="text-sm text-amber-900 space-y-1 ml-4">
                    <li>• <strong>Apology:</strong> "sorry", "apologize", or "inconvenience"</li>
                    <li>• <strong>Reason:</strong> "caused by", "supplier", or "preparation"</li>
                    <li>• <strong>Solution:</strong> "replaced", "improved", or "quality check"</li>
                  </ul>
                )}
                {complaint.category === 'delay' && (
                  <ul className="text-sm text-amber-900 space-y-1 ml-4">
                    <li>• <strong>Apology:</strong> "sorry", "apologize", "regret", or "delayed"</li>
                    <li>• <strong>Reason:</strong> "caused by", "technical", "signal", or "maintenance"</li>
                    <li>• <strong>Compensation (optional):</strong> "refund", "compensation", or "eligible"</li>
                  </ul>
                )}
                {complaint.category === 'staff_behavior' && (
                  <ul className="text-sm text-amber-900 space-y-1 ml-4">
                    <li>• <strong>Apology:</strong> "sorry", "apologize", or "unacceptable"</li>
                    <li>• <strong>Acknowledgment:</strong> "acknowledge", "behavior", or "conduct"</li>
                    <li>• <strong>Solution:</strong> "counseled", "trained", or "disciplinary"</li>
                  </ul>
                )}
                {!['technical', 'cleanliness', 'food_quality', 'delay', 'staff_behavior'].includes(complaint.category) && (
                  <ul className="text-sm text-amber-900 space-y-1 ml-4">
                    <li>• <strong>Apology:</strong> Include "sorry", "apologize", or "regret"</li>
                    <li>• <strong>Reason:</strong> Explain why the issue occurred</li>
                    <li>• <strong>Solution:</strong> Describe what action was taken</li>
                  </ul>
                )}
                <p className="text-xs text-amber-700 mt-2 italic">
                  💡 Tip: Write 50+ words with specific details for best results
                </p>
              </div>
            )}
            
            <Textarea
              id="resolutionText"
              value={resolutionText}
              onChange={(e) => setResolutionText(e.target.value)}
              rows={8}
              placeholder="Example: We sincerely apologize for the inconvenience caused by the AC not cooling. The issue was due to a technical malfunction in the compressor. Our maintenance technician has repaired the system and tested it thoroughly. The AC is now functioning properly..."
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Minimum 50 characters required • Current: {resolutionText.length} chars
            </p>
          </div>

          <div className="mb-6">
            <Label>Actions Taken *</Label>
            {actionsTaken.map((action, idx) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <Textarea
                  value={action}
                  onChange={(e) => handleActionChange(idx, e.target.value)}
                  rows={2}
                  placeholder={`Action ${idx + 1}`}
                  className="flex-1"
                />
                <Button variant="outline" onClick={() => removeAction(idx)} disabled={actionsTaken.length === 1}>
                  Remove
                </Button>
              </div>
            ))}
            <Button variant="secondary" onClick={addAction} className="mt-2">
              Add Action
            </Button>
          </div>

          <Button onClick={handleSubmit} disabled={submitting} className="w-full">
            {submitting ? "Submitting..." : "Submit Resolution"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

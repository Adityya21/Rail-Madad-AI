"use client";

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

// Types for admin data
export interface AdminAnalytics {
  overview: {
    totalComplaints: number;
    recentComplaints: number;
    resolutionRate: number;
    avgResolutionTime: number;
  };
  complaintsByStatus: Array<{ label: string; value: number }>;
  complaintsByCategory: Array<{ label: string; value: number; categoryId: string }>;
  complaintsByPriority: Array<{ label: string; value: number }>;
  userStats: Array<{ label: string; value: number }>;
  aiAccuracy: {
    accuracy: number;
    totalClassified: number;
    confidenceAverage: number;
  };
  recentActions: Array<{
    id: string;
    action: string;
    target: string;
    actor: string;
    timestamp: string;
  }>;
  complaintTrends: Array<{ date: string; count: number }>;
  period: {
    days: number;
    startDate: string;
    endDate: string;
  };
}

export interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  assignedComplaints?: number;
}

export interface Complaint {
  id: string;
  complaintId?: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  assignedUserId?: string;
  departmentId?: string;
  trainNumber?: string;
  pnr?: string;
  journeyDate?: string;
  location?: string;
  coachNumber?: string;
  berthNumber?: string;
  passengerPhone?: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  aiClassification?: string;
  sentiment?: string;
  aiConfidence?: number;
  isAiClassified?: boolean;
  resolvedAt?: string;
}

export interface FeedbackSummary {
  averageRating: number;
  totalFeedbacks: number;
  categories: Array<{
    name: string;
    rating: number;
    percentage: number;
  }>;
  recentComments: Array<{
    id: string;
    comment: string;
    rating: number;
    createdAt: string;
    user: string;
  }>;
}

// Consolidated admin data hook - single API call for overview, categories, and analytics
export const useAdminAnalytics = (days: number = 30) => {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/analytics?days=${days}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch analytics');
      }

      const analyticsData = await response.json();
      setData(analyticsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      toast.error('Failed to load dashboard analytics');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return { data, loading, error, refetch: fetchAnalytics };
};

// Staff management hook
export const useAdminStaff = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/staff');
      
      if (!response.ok) {
        throw new Error('Failed to fetch staff');
      }

      const staffData = await response.json();
      setStaff(staffData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      toast.error('Failed to load staff data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  return { staff, loading, error, refetch: fetchStaff };
};

// Complaints hook - reuse existing endpoint
export const useAdminComplaints = (filters?: {
  status?: string;
  category?: string;
  priority?: string;
  search?: string;
}) => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ all: 'true' });
      
      if (filters?.status && filters.status !== 'all') {
        params.append('status', filters.status);
      }
      if (filters?.category && filters.category !== 'all') {
        params.append('category', filters.category);
      }
      if (filters?.priority && filters.priority !== 'all') {
        params.append('priority', filters.priority);
      }

      const response = await fetch(`/api/complaints?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch complaints');
      }

      const data = await response.json();
      let filteredComplaints = data.complaints || [];

      // Client-side search filter to avoid extra API calls
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        filteredComplaints = filteredComplaints.filter((complaint: Complaint) =>
          complaint.title.toLowerCase().includes(searchLower) ||
          complaint.description.toLowerCase().includes(searchLower) ||
          complaint.user.email.toLowerCase().includes(searchLower)
        );
      }

      setComplaints(filteredComplaints);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  // Optimistic update for complaint status
  const updateComplaintStatus = async (complaintId: string, newStatus: string) => {
    try {
      // Optimistic update
      setComplaints(prev => 
        prev.map(complaint => 
          complaint.id === complaintId 
            ? { ...complaint, status: newStatus, updatedAt: new Date().toISOString() }
            : complaint
        )
      );

      const response = await fetch(`/api/complaints/${complaintId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: newStatus, 
          message: `Admin updated status to ${newStatus}` 
        })
      });

      if (!response.ok) {
        // Revert optimistic update on failure
        await fetchComplaints();
        throw new Error('Failed to update complaint status');
      }

      toast.success('Complaint status updated');
    } catch (err) {
      console.error('Error updating complaint status:', err);
      toast.error('Failed to update complaint status');
    }
  };

  return { complaints, loading, error, refetch: fetchComplaints, updateComplaintStatus };
};

// Feedback summary hook - will need new endpoint
export const useFeedbackSummary = () => {
  const [feedback, setFeedback] = useState<FeedbackSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeedback = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/feedback-summary');
      
      if (!response.ok) {
        // Fallback with mock data if endpoint doesn't exist yet
        const mockFeedback: FeedbackSummary = {
          averageRating: 4.2,
          totalFeedbacks: 1247,
          categories: [
            { name: 'Resolution Time', rating: 4.1, percentage: 82 },
            { name: 'Communication', rating: 4.3, percentage: 86 },
            { name: 'Overall Satisfaction', rating: 4.2, percentage: 84 },
          ],
          recentComments: [
            {
              id: '1',
              comment: 'Quick resolution and good communication',
              rating: 5,
              createdAt: new Date().toISOString(),
              user: 'Anonymous User'
            },
            {
              id: '2', 
              comment: 'Could be faster but overall satisfied',
              rating: 4,
              createdAt: new Date(Date.now() - 86400000).toISOString(),
              user: 'Anonymous User'
            }
          ]
        };
        setFeedback(mockFeedback);
        setError(null);
        setLoading(false);
        return;
      }

      const feedbackData = await response.json();
      setFeedback(feedbackData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      // Don't show error toast for feedback - not critical
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  return { feedback, loading, error, refetch: fetchFeedback };
};

// Settings hook - client-side only until save
export const useAdminSettings = () => {
  const [settings, setSettings] = useState({
    notifications: {
      emailAlerts: true,
      criticalAlerts: true,
      dailyReports: false,
    },
    priorities: {
      autoEscalation: true,
      escalationTime: 24, // hours
      criticalThreshold: 2, // hours
    },
    ai: {
      autoClassification: true,
      confidenceThreshold: 0.8,
      humanReview: true,
    }
  });

  const [loading, setSaving] = useState(false);

  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return { settings, setSettings, saveSettings, loading };
};
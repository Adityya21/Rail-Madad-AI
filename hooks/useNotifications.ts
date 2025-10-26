'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';

interface NotificationActivity {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  priority: string;
}

interface NotificationData {
  activities: NotificationActivity[];
  unreadCount: number;
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationData>({
    activities: [],
    unreadCount: 0,
  });
  const [lastCheck, setLastCheck] = useState<Date>(new Date());

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await fetch('/api/notifications', {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (response.ok) {
          const data: NotificationData = await response.json();
          
          // Check for new activities since last check
          const newActivities = data.activities.filter(activity => 
            new Date(activity.timestamp) > lastCheck
          );

          // Show toast for new high priority activities
          newActivities
            .filter(activity => ['high', 'urgent'].includes(activity.priority))
            .forEach(activity => {
              toast.info(activity.message, {
                description: activity.title,
                duration: 5000,
              });
            });

          setNotifications(data);
          setLastCheck(new Date());
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };

    // Fetch notifications immediately
    fetchNotifications();

    // Set up polling every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, [lastCheck]);

  const markAsRead = () => {
    setNotifications(prev => ({ ...prev, unreadCount: 0 }));
  };

  return {
    notifications,
    markAsRead,
  };
}
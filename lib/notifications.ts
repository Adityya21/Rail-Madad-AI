/**
 * Notification Service for Real-time Updates
 * This provides a simplified notification system with stub WebSocket functionality
 */

export interface NotificationData {
  id: string;
  type: "complaint_update" | "assignment" | "resolution" | "system";
  title: string;
  message: string;
  complaintId?: string;
  isRead: boolean;
  createdAt: Date;
  data?: Record<string, any>;
}

export class NotificationService {
  private static listeners: ((notification: NotificationData) => void)[] = [];
  private static isInitialized = false;

  /**
   * Initialize notification service (Stub WebSocket connection)
   */
  static initialize() {
    if (this.isInitialized) return;
    
    this.isInitialized = true;
    
    // Simulate WebSocket connection for real-time updates
    console.log("📡 Notification service initialized (WebSocket stub)");
    
    // Simulate periodic notifications for demo
    if (typeof window !== "undefined") {
      setInterval(() => {
        this.simulateNotification();
      }, 30000); // Every 30 seconds
    }
  }

  /**
   * Subscribe to real-time notifications
   */
  static subscribe(callback: (notification: NotificationData) => void) {
    this.listeners.push(callback);
    
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  /**
   * Send notification to all subscribers
   */
  static notify(notification: NotificationData) {
    this.listeners.forEach(listener => {
      try {
        listener(notification);
      } catch (error) {
        console.error("Error in notification listener:", error);
      }
    });
  }

  /**
   * Create and send a new notification
   */
  static async sendNotification(data: {
    type: NotificationData["type"];
    title: string;
    message: string;
    complaintId?: string;
    targetUserId: string;
    sendSMS?: boolean;
  }) {
    try {
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const notification = await response.json();
        
        // Notify local listeners
        this.notify({
          id: notification.id,
          type: data.type,
          title: data.title,
          message: data.message,
          complaintId: data.complaintId,
          isRead: false,
          createdAt: new Date(notification.createdAt),
          data: notification.data,
        });

        return notification;
      } else {
        throw new Error("Failed to send notification");
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string) {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "PUT",
      });

      if (!response.ok) {
        throw new Error("Failed to mark notification as read");
      }

      return await response.json();
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  }

  /**
   * Get user notifications
   */
  static async getNotifications(params?: {
    page?: number;
    pageSize?: number;
    unreadOnly?: boolean;
  }) {
    try {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.set("page", params.page.toString());
      if (params?.pageSize) searchParams.set("pageSize", params.pageSize.toString());
      if (params?.unreadOnly) searchParams.set("unreadOnly", "true");

      const response = await fetch(`/api/notifications?${searchParams.toString()}`);
      
      if (!response.ok) {
        throw new Error("Failed to fetch notifications");
      }

      return await response.json();
    } catch (error) {
      console.error("Error fetching notifications:", error);
      throw error;
    }
  }

  /**
   * Simulate a notification for demo purposes
   */
  private static simulateNotification() {
    const mockNotifications = [
      {
        type: "system" as const,
        title: "System Update",
        message: "Rail Madad AI system has been updated with improved classification accuracy.",
      },
      {
        type: "complaint_update" as const,
        title: "Complaint Status Updated",
        message: "Your complaint about AC not working has been assigned to technical team.",
        complaintId: "mock-complaint-id",
      },
    ];

    const randomNotification = mockNotifications[Math.floor(Math.random() * mockNotifications.length)];
    
    this.notify({
      id: `mock-${Date.now()}`,
      ...randomNotification,
      isRead: false,
      createdAt: new Date(),
    });
  }
}

/**
 * Browser notification integration
 */
export class BrowserNotificationService {
  /**
   * Request permission for browser notifications
   */
  static async requestPermission(): Promise<NotificationPermission> {
    if (!("Notification" in window)) {
      console.warn("This browser does not support notifications");
      return "denied";
    }

    if (Notification.permission === "granted") {
      return "granted";
    }

    const permission = await Notification.requestPermission();
    return permission;
  }

  /**
   * Show browser notification
   */
  static async showNotification(data: {
    title: string;
    message: string;
    icon?: string;
    tag?: string;
    data?: any;
  }) {
    const permission = await this.requestPermission();
    
    if (permission !== "granted") {
      console.warn("Notification permission denied");
      return;
    }

    const notification = new Notification(data.title, {
      body: data.message,
      icon: data.icon || "/icons/rail-icon.png",
      tag: data.tag,
      data: data.data,
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
      
      // Navigate to complaint if available
      if (data.data?.complaintId) {
        window.location.href = `/complaints/${data.data.complaintId}`;
      }
    };

    // Auto close after 10 seconds
    setTimeout(() => {
      notification.close();
    }, 10000);
  }
}

/**
 * Email notification service (Stub)
 */
export class EmailService {
  /**
   * Send email notification (Stub Implementation)
   */
  static async sendEmail(data: {
    to: string;
    subject: string;
    text: string;
    html?: string;
  }): Promise<{ success: boolean; messageId?: string }> {
    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1500));

    console.log(`Email Stub: Sending to ${data.to}`, {
      subject: data.subject,
      text: data.text,
    });

    // Simulate occasional failures
    const success = Math.random() > 0.02; // 98% success rate

    if (success) {
      return {
        success: true,
        messageId: `email_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      };
    } else {
      throw new Error("Email delivery failed - please try again");
    }
  }

  /**
   * Send complaint notification email
   */
  static async sendComplaintNotificationEmail(
    email: string,
    complaintId: string,
    status: string,
    title: string,
    userName: string
  ): Promise<{ success: boolean; messageId?: string }> {
    const subject = `Rail Madad - Complaint Status Update: ${status.toUpperCase()}`;
    const text = `
Dear ${userName},

Your complaint "${title}" (ID: ${complaintId}) status has been updated to: ${status.toUpperCase()}.

You can view the full details and track progress by logging into your Rail Madad account.

Thank you for using Rail Madad AI.

Best regards,
Rail Madad Team
    `.trim();

    const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #0056b3;">Rail Madad - Complaint Update</h2>
  
  <p>Dear ${userName},</p>
  
  <p>Your complaint <strong>"${title}"</strong> (ID: ${complaintId}) status has been updated to: <strong style="color: #ff6f00;">${status.toUpperCase()}</strong>.</p>
  
  <p>You can view the full details and track progress by logging into your Rail Madad account.</p>
  
  <div style="margin: 20px 0; padding: 15px; background-color: #f8fafc; border-left: 4px solid #0056b3;">
    <p style="margin: 0;"><strong>Complaint ID:</strong> ${complaintId}</p>
    <p style="margin: 0;"><strong>Status:</strong> ${status.toUpperCase()}</p>
  </div>
  
  <p>Thank you for using Rail Madad AI.</p>
  
  <p style="color: #666;">
    Best regards,<br>
    Rail Madad Team
  </p>
</div>
    `.trim();

    return this.sendEmail({
      to: email,
      subject,
      text,
      html,
    });
  }
}
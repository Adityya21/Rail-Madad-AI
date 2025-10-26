"use client";

import { useEffect, useState } from "react";

interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export default function DashboardRedirect() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const data = await response.json();
        console.log('👤 DashboardRedirect: User authenticated:', {
          email: data.user.email,
          role: data.user.role,
          firstName: data.user.firstName
        });
        
        // Only redirect admin/staff users, let passengers stay on homepage
        if (data.user.role === 'admin') {
          console.log('💼 Admin detected, redirecting to admin dashboard...');
          setTimeout(() => {
            window.location.href = '/dashboard/admin';
          }, 1500);
        } else if (data.user.role === 'staff') {
          console.log('👷 Staff detected, redirecting to staff dashboard...');
          setTimeout(() => {
            window.location.href = '/staff-dashboard';
          }, 1500);
        } else if (data.user.role === 'passenger') {
          console.log('🚂 Passenger detected - staying on homepage (clean view)');
          // Passengers stay on homepage, no automatic dashboard display
        }
      }
    } catch (error) {
      console.error("Error checking auth:", error);
    } finally {
      setLoading(false);
    }
  };

  // Don't render anything on the homepage - keep it clean
  return null;
}

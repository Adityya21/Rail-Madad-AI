"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export default function ComplaintButton({ 
  children,
  size = "lg" as const,
  variant = "default" as const,
  className = ""
}: {
  children: React.ReactNode;
  size?: "default" | "sm" | "lg";
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  className?: string;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const userData = await response.json();
        setUser(userData.user);
      }
    } catch (error) {
      console.error("Auth check failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = () => {
    if (user) {
      // Block admin and staff from submitting complaints
      if (user.role === 'admin') {
        toast.error("Only Passengers can submit a complaint.");
        return;
      }
      if (user.role === 'staff') {
        toast.error("Staff members cannot submit complaints. Only passengers can submit complaints.");
        return;
      }
      router.push("/complaints/new");
    } else {
      router.push("/auth/login?redirect=/complaints/new");
    }
  };

  if (loading) {
    return (
      <Button size={size} variant={variant} disabled className={className}>
        {children}
      </Button>
    );
  }

  return (
    <Button 
      size={size} 
      variant={variant} 
      onClick={handleClick}
      className={`gap-2 ${className}`}
    >
      {children}
    </Button>
  );
}
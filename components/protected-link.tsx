"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface ProtectedLinkProps {
  href: string;
  requireAuth?: boolean;
  redirectTo?: string;
  children: React.ReactNode;
  className?: string;
  forbiddenRoles?: string[];
  forbiddenMessage?: string;
}

export default function ProtectedLink({ 
  href, 
  requireAuth = true, 
  redirectTo,
  children,
  className = "",
  forbiddenRoles,
  forbiddenMessage
}: ProtectedLinkProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (requireAuth) {
      checkAuth();
    } else {
      setLoading(false);
    }
  }, [requireAuth]);

  const checkAuth = async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const userData = await response.json();
        setUser(userData.user || userData);
      }
    } catch (error) {
      console.error("Auth check failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (requireAuth && !user) {
      e.preventDefault();
      const loginUrl = redirectTo || `/auth/login?redirect=${encodeURIComponent(href)}`;
      router.push(loginUrl);
    }
  };

  if (!requireAuth || (requireAuth && user)) {
    // If user is present and role is forbidden, render disabled/blocked link
    if (user && Array.isArray(forbiddenRoles) && forbiddenRoles.includes(user.role)) {
      return (
        <a
          href="#"
          aria-disabled
          className={`${className} opacity-60 cursor-not-allowed`}
          onClick={(e) => {
            e.preventDefault();
            if (forbiddenMessage) {
              toast.error(forbiddenMessage);
            } else {
              toast.error("Access restricted for your role.");
            }
          }}
        >
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  if (loading) {
    return (
      <span className={className}>
        {children}
      </span>
    );
  }

  return (
    <a 
      href={href} 
      onClick={handleClick}
      className={`${className} cursor-pointer`}
    >
      {children}
    </a>
  );
}
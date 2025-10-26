"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { User, Settings, LogOut, LayoutDashboard, FileText, ChevronDown } from "lucide-react";
import { toast } from "sonner";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserNavProps {
  user: User;
}

export function UserNav({ user }: UserNavProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (response.ok) {
        toast.success("Logged out successfully");
        // Force a hard redirect to ensure authentication state is refreshed
        window.location.href = "/";
      } else {
        toast.error("Failed to logout");
      }
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Something went wrong");
    }
  };

  const getDashboardPath = () => {
    switch (user.role) {
      case 'admin':
        return "/dashboard/admin";
      case 'staff':
        return "/staff-dashboard";
      default:
        return "/dashboard/passenger";
    }
  };

  const getUserInitials = () => {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  };

  return (
    <div className="relative">
      <Button 
        variant="ghost" 
        className="flex items-center gap-2 h-8" 
        onClick={() => setIsOpen(!isOpen)}
      >
        <Avatar className="h-8 w-8">
          <AvatarFallback>{getUserInitials()}</AvatarFallback>
        </Avatar>
        <ChevronDown className="h-4 w-4" />
      </Button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <Card className="absolute right-0 top-full mt-1 w-56 z-20">
            <CardContent className="p-2">
              <div className="flex flex-col space-y-1 p-2 border-b">
                <p className="text-sm font-medium leading-none">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user.email}
                </p>
                <p className="text-xs leading-none text-muted-foreground capitalize">
                  {user.role}
                </p>
              </div>
              
              <div className="py-1">
                <Link href={getDashboardPath()} className="flex items-center px-2 py-1 text-sm hover:bg-accent rounded">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
                
                <Link href="/complaints" className="flex items-center px-2 py-1 text-sm hover:bg-accent rounded">
                  <FileText className="mr-2 h-4 w-4" />
                  <span>My Complaints</span>
                </Link>
              </div>
              
              <div className="border-t pt-1">
                <button 
                  onClick={handleLogout}
                  className="flex items-center w-full px-2 py-1 text-sm hover:bg-accent rounded"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

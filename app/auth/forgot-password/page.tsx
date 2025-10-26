"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Train, ArrowLeft, Mail, AlertCircle, UserPlus } from "lucide-react";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showUnregisteredAlert, setShowUnregisteredAlert] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsSubmitted(true);
        setShowUnregisteredAlert(false); // Clear alert on success
        toast.success("Password reset instructions sent to your email!");
      } else {
        // Handle specific error for unregistered email
        if (response.status === 404 || data.type === "EMAIL_NOT_REGISTERED") {
          setShowUnregisteredAlert(true); // Show alert
          toast.error(
            data.error || "This email is not registered. Please check the email address or register for a new account.",
            {
              duration: 5000,
              action: {
                label: "Register",
                onClick: () => window.location.href = "/auth/register",
              },
            }
          );
        } else {
          setShowUnregisteredAlert(false);
          toast.error(data.error || "Failed to send reset email");
        }
      }
    } catch (error) {
      console.error("Forgot password error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Train className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold rail-text-gradient">Rail Madad AI</span>
            </div>
            <Mail className="h-12 w-12 text-primary mx-auto mb-4" />
            <CardTitle>Check Your Email</CardTitle>
            <CardDescription>
              We've sent password reset instructions to {email}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              If you don't see the email, check your spam folder or try again.
            </p>
            <Link href="/auth/login">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Train className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold rail-text-gradient">Rail Madad AI</span>
          </div>
          <CardTitle>Forgot Password</CardTitle>
          <CardDescription>
            Enter your email address and we'll send you instructions to reset your password
          </CardDescription>
        </CardHeader>
        <CardContent>
          {showUnregisteredAlert && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-semibold text-base mb-2">Email Not Registered</p>
                <p>
                  The email address <strong>{email}</strong> is not registered in our system.
                </p>
                <p className="text-sm">
                  Please check the email address for typos or register for a new account.
                </p>
                <Link href="/auth/register">
                  <Button variant="outline" size="sm" className="mt-2 w-full bg-white dark:bg-gray-800">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Register New Account
                  </Button>
                </Link>
              </AlertDescription>
            </Alert>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setShowUnregisteredAlert(false); // Clear alert when user types
                }}
                required
                disabled={isLoading}
                placeholder="Enter your email address"
                className={showUnregisteredAlert ? "border-red-500" : ""}
              />
              {showUnregisteredAlert && (
                <p className="text-sm text-red-500 mt-1">
                  This email is not registered
                </p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Sending..." : "Send Reset Instructions"}
            </Button>
          </form>

          <div className="mt-6 text-center space-y-2">
            <Link href="/auth/login" className="text-sm font-medium text-primary hover:underline block">
              <ArrowLeft className="mr-1 h-4 w-4 inline" />
              Back to Sign In
            </Link>
            <p className="text-xs text-muted-foreground">
              Don't have an account?{" "}
              <Link href="/auth/register" className="text-primary hover:underline font-medium">
                Register here
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Train, ArrowRight, Upload, X } from "lucide-react";
import { toast } from "sonner";

interface Category {
  id: number;
  name: string;
  description: string | null;
}

export default function NewComplaintPage() {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    categoryId: "", // Changed to categoryId
    trainNumber: "",
    pnr: "",
    journeyDate: "",
    location: "",
    coachNumber: "",
    berthNumber: "",
    passengerPhone: ""
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [requireAuth, setRequireAuth] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});
  const [showSuccess, setShowSuccess] = useState(false);
  const [submittedComplaintId, setSubmittedComplaintId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchCategories();
    checkUserAccess();
  }, []);

  const checkUserAccess = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        const role = data.user?.role;
        setUserRole(role);
        
        // Block staff and admin from submitting complaints
        if (role === 'staff' || role === 'admin') {
          setAccessDenied(true);
          toast.error(`${role === 'staff' ? 'Staff members' : 'Administrators'} cannot submit complaints. Only passengers can submit complaints.`);
        }
      } else {
        setRequireAuth(true);
      }
    } catch (error) {
      console.error('Failed to check user access:', error);
      setRequireAuth(true);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      // Fallback categories if API fails
      setCategories([
        { id: 1, name: 'Cleanliness', description: 'Cleanliness issues' },
        { id: 2, name: 'Food Quality', description: 'Food quality problems' },
        { id: 10, name: 'Other', description: 'Other issues' }
      ]);
    }
  };

  const validateForm = () => {
    const errors: {[key: string]: string} = {};
    let hasMandatoryErrors = false;
    
    // Check all mandatory fields
    if (!formData.title.trim()) {
      errors.title = 'Title is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.description.trim()) {
      errors.description = 'Description is required';
      hasMandatoryErrors = true;
    } else if (formData.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters';
    }
    
    if (!formData.categoryId) {
      errors.categoryId = 'Category is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.trainNumber.trim()) {
      errors.trainNumber = 'Train Number is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.pnr.trim()) {
      errors.pnr = 'PNR Number is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.journeyDate.trim()) {
      errors.journeyDate = 'Journey Date is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.location.trim()) {
      errors.location = 'Location/Station is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.coachNumber.trim()) {
      errors.coachNumber = 'Coach Number is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.berthNumber.trim()) {
      errors.berthNumber = 'Berth Number is required';
      hasMandatoryErrors = true;
    }
    
    if (!formData.passengerPhone.trim()) {
      errors.passengerPhone = 'Passenger Phone Number is required';
      hasMandatoryErrors = true;
    }
    
    setFormErrors(errors);
    
    return {
      isValid: Object.keys(errors).length === 0,
      hasMandatoryErrors
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Client-side validation
    const validationResult = validateForm();
    if (!validationResult.isValid) {
      if (validationResult.hasMandatoryErrors) {
        toast.error('Fill the Mandatory Details.');
      } else {
        toast.error('Please fix the form errors before submitting.');
      }
      return;
    }
    
    setIsLoading(true);
    console.log('Starting complaint submission...');

    try {
      // Check if user is authenticated first using cookies
      console.log('Checking authentication...');
      const authCheck = await fetch("/api/auth/me", {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      
      console.log('Auth check response:', authCheck.status);
      if (!authCheck.ok) {
        console.log('Authentication failed, redirecting to auth');
        setRequireAuth(true);
        setIsLoading(false);
        return;
      }

      // Create request body
      const requestBody = {
        ...formData,
        categoryId: parseInt(formData.categoryId) // Convert to number
      };

      console.log('Submitting complaint with data:', {
        title: requestBody.title,
        categoryId: requestBody.categoryId,
        descriptionLength: requestBody.description.length
      });

      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(requestBody),
      });

      console.log('Complaint submission response:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (response.ok) {
        console.log('Complaint submitted successfully!');
        
        // Upload attachments if any
        if (attachments.length > 0) {
          console.log(`Uploading ${attachments.length} file(s)...`);
          const uploadFormData = new FormData();
          uploadFormData.append('complaintId', data.id);
          
          attachments.forEach((file) => {
            uploadFormData.append('files', file);
          });

          try {
            const uploadResponse = await fetch("/api/complaints/upload", {
              method: "POST",
              credentials: 'include',
              body: uploadFormData,
            });

            if (uploadResponse.ok) {
              const uploadData = await uploadResponse.json();
              console.log('Files uploaded successfully:', uploadData);
              toast.success("Complaint and files submitted successfully!");
            } else {
              console.error('File upload failed');
              toast.warning("Complaint submitted but file upload failed");
            }
          } catch (uploadError) {
            console.error('File upload error:', uploadError);
            toast.warning("Complaint submitted but file upload failed");
          }
        } else {
          toast.success("Complaint submitted successfully!");
        }
        
        setSubmittedComplaintId(data.complaintId || data.id);
        setShowSuccess(true);
        
        // Reset form after successful submission
        setFormData({
          title: "",
          description: "",
          categoryId: "",
          trainNumber: "",
          pnr: "",
          journeyDate: "",
          location: "",
          coachNumber: "",
          berthNumber: "",
          passengerPhone: ""
        });
        setAttachments([]);
        setFormErrors({});
      } else {
        console.error('Complaint submission failed:', data);
        toast.error(data.error || "Failed to submit complaint");
      }
    } catch (error) {
      console.error('Error during complaint submission:', error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      console.log('Complaint submission process completed');
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + attachments.length > 5) {
      toast.error("Maximum 5 files allowed");
      return;
    }
    setAttachments(prev => [...prev, ...files]);
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  if (requireAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="flex items-center justify-center gap-2 mb-4">
              <Train className="h-8 w-8 text-primary" />
              <Link href="/">
                <span className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</span>
              </Link>
            </div>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              You need to sign in to submit a complaint
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link href="/auth/login">
              <Button className="w-full">
                Sign In <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/auth/register">
              <Button variant="outline" className="w-full">
                Create Account
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="flex items-center justify-center gap-2 mb-4">
              <Train className="h-8 w-8 text-primary" />
              <Link href="/">
                <span className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</span>
              </Link>
            </div>
            <CardTitle className="text-red-600">Access Denied</CardTitle>
            <CardDescription>
              {userRole === 'staff' && "Staff members cannot submit complaints. Only passengers can submit complaints."}
              {userRole === 'admin' && "Administrators cannot submit complaints. Only passengers can submit complaints."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground mb-4">
              <p className="mb-2">You are logged in as a <strong>{userRole}</strong>.</p>
              <p>To submit a complaint, please use a passenger account.</p>
            </div>
            <Link href={userRole === 'staff' ? '/staff-dashboard' : '/dashboard/admin'}>
              <Button className="w-full">
                Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="w-full">
                Back to Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="flex items-center justify-center gap-2 mb-4">
              <Train className="h-8 w-8 text-primary" />
              <Link href="/">
                <span className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</span>
              </Link>
            </div>
            <CardTitle className="text-green-600">Complaint Submitted Successfully!</CardTitle>
            <CardDescription>
              Your complaint has been received and our AI has classified it for faster resolution.
              {submittedComplaintId && (
                <span className="block mt-2 font-mono text-sm">
                  Complaint ID: {submittedComplaintId}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full"
              onClick={() => setShowSuccess(false)}
            >
              Submit Another Complaint
            </Button>
            <Link href="/dashboard/passenger">
              <Button variant="outline" className="w-full">
                View Dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/">
              <Button variant="ghost" className="w-full">
                Back to Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950 p-4">
      <div className="container mx-auto max-w-2xl">
        <Card>
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Train className="h-8 w-8 text-primary" />
              <Link href="/">
                <span className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</span>
              </Link>
            </div>
            <CardTitle>Submit New Complaint</CardTitle>
            <CardDescription>
              Tell us about your railway experience. Our AI will classify and route your complaint automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Complaint Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => {
                      setFormData({ ...formData, title: e.target.value });
                      if (formErrors.title) {
                        setFormErrors({ ...formErrors, title: '' });
                      }
                    }}
                    placeholder="Brief summary of your complaint"
                    required
                    disabled={isLoading}
                    className={formErrors.title ? 'border-destructive' : ''}
                  />
                  {formErrors.title && (
                    <p className="text-sm text-destructive mt-1">{formErrors.title}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select 
                    value={formData.categoryId} 
                    onValueChange={(value) => {
                      setFormData({ ...formData, categoryId: value });
                      if (formErrors.categoryId) {
                        setFormErrors({ ...formErrors, categoryId: '' });
                      }
                    }}
                  >
                    <SelectTrigger className={formErrors.categoryId ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Select complaint category *" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.categoryId && (
                    <p className="text-sm text-destructive mt-1">{formErrors.categoryId}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Category is required for proper complaint routing
                  </p>
                </div>

                <div>
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => {
                      setFormData({ ...formData, description: e.target.value });
                      if (formErrors.description) {
                        setFormErrors({ ...formErrors, description: '' });
                      }
                    }}
                    placeholder="Describe your complaint in detail..."
                    rows={6}
                    required
                    disabled={isLoading}
                    className={formErrors.description ? 'border-destructive' : ''}
                  />
                  {formErrors.description && (
                    <p className="text-sm text-destructive mt-1">{formErrors.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Minimum 10 characters required
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="trainNumber">Train Number *</Label>
                  <Input
                    id="trainNumber"
                    value={formData.trainNumber}
                    onChange={(e) => {
                      setFormData({ ...formData, trainNumber: e.target.value });
                      if (formErrors.trainNumber) {
                        setFormErrors({ ...formErrors, trainNumber: '' });
                      }
                    }}
                    placeholder="e.g., 12345"
                    required
                    disabled={isLoading}
                    className={formErrors.trainNumber ? 'border-destructive' : ''}
                  />
                  {formErrors.trainNumber && (
                    <p className="text-sm text-destructive mt-1">{formErrors.trainNumber}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="pnr">PNR Number *</Label>
                  <Input
                    id="pnr"
                    value={formData.pnr}
                    onChange={(e) => {
                      setFormData({ ...formData, pnr: e.target.value });
                      if (formErrors.pnr) {
                        setFormErrors({ ...formErrors, pnr: '' });
                      }
                    }}
                    placeholder="e.g., ABC1234567"
                    required
                    disabled={isLoading}
                    className={formErrors.pnr ? 'border-destructive' : ''}
                  />
                  {formErrors.pnr && (
                    <p className="text-sm text-destructive mt-1">{formErrors.pnr}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="journeyDate">Journey Date *</Label>
                  <Input
                    id="journeyDate"
                    type="date"
                    value={formData.journeyDate}
                    onChange={(e) => {
                      setFormData({ ...formData, journeyDate: e.target.value });
                      if (formErrors.journeyDate) {
                        setFormErrors({ ...formErrors, journeyDate: '' });
                      }
                    }}
                    required
                    disabled={isLoading}
                    className={formErrors.journeyDate ? 'border-destructive' : ''}
                  />
                  {formErrors.journeyDate && (
                    <p className="text-sm text-destructive mt-1">{formErrors.journeyDate}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="location">Location/Station *</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => {
                      setFormData({ ...formData, location: e.target.value });
                      if (formErrors.location) {
                        setFormErrors({ ...formErrors, location: '' });
                      }
                    }}
                    placeholder="e.g., New Delhi Railway Station"
                    required
                    disabled={isLoading}
                    className={formErrors.location ? 'border-destructive' : ''}
                  />
                  {formErrors.location && (
                    <p className="text-sm text-destructive mt-1">{formErrors.location}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="coachNumber">Coach Number *</Label>
                  <Input
                    id="coachNumber"
                    value={formData.coachNumber}
                    onChange={(e) => {
                      setFormData({ ...formData, coachNumber: e.target.value });
                      if (formErrors.coachNumber) {
                        setFormErrors({ ...formErrors, coachNumber: '' });
                      }
                    }}
                    placeholder="e.g., S1, B3, A1"
                    required
                    disabled={isLoading}
                    className={formErrors.coachNumber ? 'border-destructive' : ''}
                  />
                  {formErrors.coachNumber && (
                    <p className="text-sm text-destructive mt-1">{formErrors.coachNumber}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="berthNumber">Berth Number *</Label>
                  <Input
                    id="berthNumber"
                    value={formData.berthNumber}
                    onChange={(e) => {
                      setFormData({ ...formData, berthNumber: e.target.value });
                      if (formErrors.berthNumber) {
                        setFormErrors({ ...formErrors, berthNumber: '' });
                      }
                    }}
                    placeholder="e.g., 45, 12, 8"
                    required
                    disabled={isLoading}
                    className={formErrors.berthNumber ? 'border-destructive' : ''}
                  />
                  {formErrors.berthNumber && (
                    <p className="text-sm text-destructive mt-1">{formErrors.berthNumber}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="passengerPhone">Passenger Phone Number *</Label>
                  <Input
                    id="passengerPhone"
                    type="tel"
                    value={formData.passengerPhone}
                    onChange={(e) => {
                      setFormData({ ...formData, passengerPhone: e.target.value });
                      if (formErrors.passengerPhone) {
                        setFormErrors({ ...formErrors, passengerPhone: '' });
                      }
                    }}
                    placeholder="e.g., +91 9876543210"
                    required
                    disabled={isLoading}
                    className={formErrors.passengerPhone ? 'border-destructive' : ''}
                  />
                  {formErrors.passengerPhone && (
                    <p className="text-sm text-destructive mt-1">{formErrors.passengerPhone}</p>
                  )}
                </div>
              </div>

              <div>
                <Label>Attachments (Optional)</Label>
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Upload images, documents, or other files (Max 5 files, 10MB each)
                  </p>
                  <Input
                    type="file"
                    multiple
                    accept="image/*,application/pdf,.doc,.docx"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                    disabled={isLoading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    disabled={isLoading}
                  >
                    Choose Files
                  </Button>
                </div>

                {attachments.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                        <span className="text-sm truncate">{file.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAttachment(index)}
                          disabled={isLoading}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-4">
                <Link href="/" className="flex-1">
                  <Button type="button" variant="outline" className="w-full" disabled={isLoading}>
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" className="flex-1" disabled={isLoading}>
                  {isLoading ? "Submitting..." : "Submit Complaint"}
                  {!isLoading && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
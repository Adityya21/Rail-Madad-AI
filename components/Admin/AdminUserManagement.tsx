"use client";

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Users, 
  UserCheck, 
  Shield, 
  Calendar,
  MoreHorizontal,
  Activity,
  Eye,
  Mail,
  Phone,
  CheckCircle,
  FileText,
  Bell
} from "lucide-react";
import { StaffMember } from "@/hooks/useAdminData";

interface AdminUserManagementProps {
  staff: StaffMember[];
  loading?: boolean;
  onAssignComplaints?: (staffId: string) => void;
  onViewStaffDetails?: (staffId: string) => void;
  onStaffResolveAndNotify?: (staffId: string, departmentId: string) => void;
  onStaffComplaintDetails?: (staffId: string, departmentId: string) => void;
}

export function AdminUserManagement({ 
  staff, 
  loading, 
  onAssignComplaints, 
  onViewStaffDetails,
  onStaffResolveAndNotify,
  onStaffComplaintDetails
}: AdminUserManagementProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short", 
      day: "numeric"
    });
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-50 text-red-700 border-red-200';
      case 'staff': return 'bg-blue-50 text-blue-700 border-blue-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive 
      ? 'bg-green-50 text-green-700 border-green-200'
      : 'bg-gray-50 text-gray-700 border-gray-200';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading staff...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeStaff = staff.filter(member => member.isActive);
  const adminCount = staff.filter(member => member.role === 'admin').length;
  // Only showing admin users now, so staffCount is 0
  const staffCount = 0;

  // Load departments for management view
  const [departments, setDepartments] = useState<Array<{ id: string; name: string; description?: string; staff: any[] }>>([]);
  const [loadingDepts, setLoadingDepts] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        setLoadingDepts(true);
        const res = await fetch('/api/admin/departments');
        if (res.ok) {
          const data = await res.json();
          setDepartments(data);
        }
      } catch (e) {
        // no-op
      } finally {
        setLoadingDepts(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeStaff.length}</div>
            <p className="text-xs text-muted-foreground">
              Active team members
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Administrators</CardTitle>
            <Shield className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adminCount}</div>
            <p className="text-xs text-muted-foreground">
              Admin access level
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Support Staff</CardTitle>
            <UserCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{staffCount}</div>
            <p className="text-xs text-muted-foreground">
              Filtered from display
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Load</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {staffCount > 0 
                ? Math.round(staff.reduce((acc, member) => acc + (member.assignedComplaints || 0), 0) / staffCount) 
                : 0
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Complaints per staff
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Staff List */}
      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>
            Manage staff roles and complaint assignments
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeStaff.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No staff members found</h3>
              <p className="text-muted-foreground">
                Add team members to start managing complaints.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeStaff.map((member) => (
                <div 
                  key={member.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center gap-4">
                    <Avatar className="h-10 w-10">
                      <div className="h-full w-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                        {member.firstName.charAt(0)}{member.lastName.charAt(0)}
                      </div>
                    </Avatar>
                    
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">
                          {member.firstName} {member.lastName}
                        </h4>
                        <Badge 
                          variant="outline" 
                          className={getRoleColor(member.role)}
                        >
                          <Shield className="h-3 w-3 mr-1" />
                          {member.role.toUpperCase()}
                        </Badge>
                        <Badge 
                          variant="outline" 
                          className={getStatusColor(member.isActive)}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{member.email}</span>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>Joined {formatDate(member.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Eye className="h-3 w-3 mr-1" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle>Administrator Details</DialogTitle>
                            <DialogDescription>
                              Complete information for {member.firstName} {member.lastName}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="flex items-center gap-4">
                              <Avatar className="h-16 w-16">
                                <div className="h-full w-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xl">
                                  {member.firstName.charAt(0)}{member.lastName.charAt(0)}
                                </div>
                              </Avatar>
                              <div>
                                <h3 className="text-lg font-semibold">
                                  {member.firstName} {member.lastName}
                                </h3>
                                <Badge className={getRoleColor(member.role)}>
                                  <Shield className="h-3 w-3 mr-1" />
                                  {member.role.toUpperCase()}
                                </Badge>
                              </div>
                            </div>
                            
                            <div className="space-y-3 text-sm">
                              <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <span>{member.email}</span>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>Joined: {formatDate(member.createdAt)}</span>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-muted-foreground" />
                                <span>Status: {member.isActive ? 'Active' : 'Inactive'}</span>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <UserCheck className="h-4 w-4 text-muted-foreground" />
                                <span>Assigned Complaints: {member.assignedComplaints || 0}</span>
                              </div>
                            </div>
                            
                            <div className="pt-4 border-t">
                              <p className="text-sm text-muted-foreground">
                                This administrator has full system access and can manage all complaints, users, and system settings.
                              </p>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Department Management */}
      <Card>
        <CardHeader>
          <CardTitle>Department Management</CardTitle>
          <CardDescription>
            Manage departments and staff assignments. Use buttons next to staff members to resolve complaints and view details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingDepts ? (
            <div className="text-sm text-muted-foreground">Loading departments...</div>
          ) : (
            <div className="space-y-4">
              {departments.length === 0 ? (
                <div className="text-sm text-muted-foreground">No departments found</div>
              ) : (
                departments.map((dept) => (
                  <div key={dept.id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{dept.name}</div>
                        {dept.description && (
                          <div className="text-sm text-muted-foreground">{dept.description}</div>
                        )}
                      </div>
                      <Badge variant="outline">{dept.staff.length} staff</Badge>
                    </div>
                    <div className="mt-3 space-y-3">
                      {dept.staff.map((s) => (
                        <div key={s.id} className="flex items-center justify-between p-3 border rounded-md bg-gray-50/50">
                          <div className="flex-1">
                            <div className="text-sm font-medium">
                              {s.firstName} {s.lastName}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {s.email} • {s.assignedComplaints || 0} complaints assigned
                            </div>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Button 
                              variant="default" 
                              size="sm"
                              onClick={() => onStaffResolveAndNotify?.(s.id || s.userId, dept.id)}
                              className="gap-1 text-xs px-2 py-1 h-8"
                            >
                              <CheckCircle className="h-3 w-3" />
                              <Bell className="h-2 w-2" />
                              Resolve & Notify
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => onStaffComplaintDetails?.(s.id || s.userId, dept.id)}
                              className="gap-1 text-xs px-2 py-1 h-8"
                            >
                              <FileText className="h-3 w-3" />
                              Details
                            </Button>
                          </div>
                        </div>
                      ))}
                      {dept.staff.length === 0 && (
                        <div className="text-sm text-muted-foreground">No staff assigned</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button 
              variant="outline" 
              className="justify-start h-auto p-4"
              onClick={() => {
                // Since we only show admins now, this feature is not applicable
                alert('Bulk assignment is currently not available. Only admin users are displayed in this system.');
              }}
            >
              <div className="text-left">
                <div className="font-semibold">Assign Bulk Complaints</div>
                <div className="text-sm text-muted-foreground mt-1">
                  Feature not available (Admin-only mode)
                </div>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="justify-start h-auto p-4"
              onClick={() => {
                alert('Performance metrics are available for all admin users. Check individual admin details for more information.');
              }}
            >
              <div className="text-left">
                <div className="font-semibold">Admin Performance</div>
                <div className="text-sm text-muted-foreground mt-1">
                  View resolution rates and metrics
                </div>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="justify-start h-auto p-4"
              onClick={() => {
                alert('Role management is restricted. Only admin users are shown and their roles cannot be modified through this interface.');
              }}
            >
              <div className="text-left">
                <div className="font-semibold">Role Management</div>
                <div className="text-sm text-muted-foreground mt-1">
                  Restricted access
                </div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
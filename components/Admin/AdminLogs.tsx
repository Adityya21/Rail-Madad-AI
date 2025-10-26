"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Activity, 
  Clock, 
  User,
  Shield,
  AlertTriangle,
  CheckCircle,
  FileText,
  Filter,
  Download
} from "lucide-react";
import { AdminAnalytics } from "@/hooks/useAdminData";

interface AdminLogsProps {
  data: AdminAnalytics;
  loading?: boolean;
}

export function AdminLogs({ data, loading }: AdminLogsProps) {
  const [selectedAction, setSelectedAction] = useState<any | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short", 
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const getActionIcon = (action: string) => {
    switch (action.toLowerCase()) {
      case 'complaint_assigned': return <User className="h-4 w-4 text-blue-500" />;
      case 'complaint_resolved': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'complaint_escalated': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'user_created': return <Shield className="h-4 w-4 text-purple-500" />;
      case 'settings_updated': return <FileText className="h-4 w-4 text-gray-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'complaint_assigned': return 'bg-blue-50 text-blue-700';
      case 'complaint_resolved': return 'bg-green-50 text-green-700';
      case 'complaint_escalated': return 'bg-orange-50 text-orange-700';
      case 'user_created': return 'bg-purple-50 text-purple-700';
      case 'settings_updated': return 'bg-gray-50 text-gray-700';
      default: return 'bg-gray-50 text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading logs...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-12 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const recentActions = data.recentActions || [];
  
  // Generate some mock action statistics
  const actionStats = {
    total: recentActions.length,
    assignments: recentActions.filter(a => a.action.includes('assign')).length,
    resolutions: recentActions.filter(a => a.action.includes('resolv')).length,
    escalations: recentActions.filter(a => a.action.includes('escalat')).length,
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Actions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actionStats.total}</div>
            <p className="text-xs text-muted-foreground">
              Last {data.period.days} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assignments</CardTitle>
            <User className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actionStats.assignments}</div>
            <p className="text-xs text-muted-foreground">
              Complaint assignments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolutions</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actionStats.resolutions}</div>
            <p className="text-xs text-muted-foreground">
              Marked as resolved
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Escalations</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actionStats.escalations}</div>
            <p className="text-xs text-muted-foreground">
              Escalated issues
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Action Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Admin Actions</CardTitle>
              <CardDescription>
                Track administrative actions and changes
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select defaultValue="all">
                <SelectTrigger className="w-[150px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="assignments">Assignments</SelectItem>
                  <SelectItem value="resolutions">Resolutions</SelectItem>
                  <SelectItem value="escalations">Escalations</SelectItem>
                  <SelectItem value="settings">Settings</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {recentActions.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No recent actions</h3>
              <p className="text-muted-foreground">
                Admin actions will appear here once they occur.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentActions.map((action) => (
                <div 
                  key={action.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-full bg-gray-50">
                      {getActionIcon(action.action)}
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={getActionColor(action.action)}
                        >
                          {action.action.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {action.target}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>by {action.actor || 'System'}</span>
                        <Clock className="h-3 w-3 ml-2" />
                        <span>{formatDate(action.timestamp)}</span>
                      </div>
                    </div>
                  </div>

                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      setSelectedAction(action);
                      setIsDetailsOpen(true);
                    }}
                  >
                    View Details
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Action Distribution</CardTitle>
            <CardDescription>Breakdown of admin activities</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-sm">Complaint Management</span>
                </div>
                <span className="font-semibold">
                  {Math.round((actionStats.assignments + actionStats.resolutions) / Math.max(actionStats.total, 1) * 100)}%
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span className="text-sm">Escalations</span>
                </div>
                <span className="font-semibold">
                  {Math.round(actionStats.escalations / Math.max(actionStats.total, 1) * 100)}%
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500" />
                  <span className="text-sm">System Changes</span>
                </div>
                <span className="font-semibold">
                  {Math.round((actionStats.total - actionStats.assignments - actionStats.resolutions - actionStats.escalations) / Math.max(actionStats.total, 1) * 100)}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity Timeline</CardTitle>
            <CardDescription>Recent activity summary</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Today</span>
                <span className="font-semibold">
                  {recentActions.filter(a => {
                    const today = new Date().toDateString();
                    return new Date(a.timestamp).toDateString() === today;
                  }).length} actions
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">This Week</span>
                <span className="font-semibold">
                  {recentActions.filter(a => {
                    const weekAgo = new Date();
                    weekAgo.setDate(weekAgo.getDate() - 7);
                    return new Date(a.timestamp) >= weekAgo;
                  }).length} actions
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Last 30 days</span>
                <span className="font-semibold">{recentActions.length} actions</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      {/* Action Details Modal */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Action Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected admin action
            </DialogDescription>
          </DialogHeader>
          {selectedAction && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Action</span><span className="font-medium">{selectedAction.action}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Target</span><span className="font-medium">{selectedAction.target}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Actor</span><span className="font-medium">{selectedAction.actor || 'System'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Timestamp</span><span className="font-medium">{formatDate(selectedAction.timestamp)}</span></div>
              {selectedAction.details && (
                <div className="mt-2">
                  <div className="text-muted-foreground mb-1">Details</div>
                  <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-60">
{JSON.stringify(selectedAction.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

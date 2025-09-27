import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Bell, X, Info, AlertTriangle, CheckCircle } from 'lucide-react';
import { projectId } from '../utils/supabase/info';
import { supabase } from '../utils/supabase/client';

interface Notification {
  id: string;
  type: 'announcement' | 'resource_deleted' | 'friend_request' | 'system';
  title: string;
  content: string;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  createdAt: string;
  read: boolean;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  targetAudience: string;
  authorName: string;
  createdAt: string;
  isActive: boolean;
}

interface NotificationManagerProps {
  userId: string;
  user: any;
}

export function NotificationManager({ userId, user }: NotificationManagerProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadData();
    // Poll for new notifications every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  const loadData = async () => {
    try {
      // Load user notifications
      const notificationsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}`);
      if (notificationsResponse.ok) {
        const notificationsData = await notificationsResponse.json();
        setNotifications(notificationsData);
        setUnreadCount(notificationsData.filter((n: Notification) => !n.read).length);
      }

      // Load announcements
      const announcementsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/announcements`);
      if (announcementsResponse.ok) {
        const announcementsData = await announcementsResponse.json();
        
        // Filter announcements based on user's companion type
        const filteredAnnouncements = announcementsData.filter((announcement: Announcement) => {
          if (announcement.targetAudience === 'all') return true;
          if (announcement.targetAudience === 'admins' && (user.isAdmin || user.isSuperAdmin)) return true;
          if (announcement.targetAudience === user.companionType) return true;
          return false;
        });
        
        setAnnouncements(filteredAnnouncements.slice(0, 5)); // Show only latest 5
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) return;

      // Update locally first for immediate feedback
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));

      // Update on server (you would implement this endpoint)
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const getNotificationIcon = (type: string, priority?: string) => {
    if (priority === 'urgent') return <AlertTriangle className="w-4 h-4 text-red-500" />;
    if (priority === 'high') return <AlertTriangle className="w-4 h-4 text-orange-500" />;
    
    switch (type) {
      case 'announcement': return <Bell className="w-4 h-4 text-blue-500" />;
      case 'resource_deleted': return <Info className="w-4 h-4 text-yellow-500" />;
      case 'friend_request': return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'border-red-500 bg-red-50';
      case 'high': return 'border-orange-500 bg-orange-50';
      case 'normal': return 'border-blue-500 bg-blue-50';
      case 'low': return 'border-gray-300 bg-gray-50';
      default: return 'border-gray-300 bg-gray-50';
    }
  };

  return (
    <>
      {/* Notification Bell */}
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          className="text-white hover:bg-white/20 relative"
          onClick={() => setShowNotifications(true)}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs text-white font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </div>
          )}
        </Button>
        
        {/* Urgent notification indicator */}
        {announcements.some(a => a.priority === 'urgent') && (
          <div className="absolute -top-2 -right-2 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
        )}
      </div>

      {/* Notification Panel */}
      <Dialog open={showNotifications} onOpenChange={setShowNotifications}>
        <DialogContent className="sm:max-w-md max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notifications
            </DialogTitle>
            <DialogDescription>
              Stay updated with announcements and important information.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto space-y-4">
            {/* Announcements */}
            {announcements.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground border-b pb-2">
                  Recent Announcements
                </h3>
                {announcements.map((announcement) => (
                  <Card key={announcement.id} className={`${getPriorityColor(announcement.priority)} border-l-4`}>
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            {getNotificationIcon('announcement', announcement.priority)}
                            <h4 className="font-semibold text-sm">{announcement.title}</h4>
                            <Badge variant={
                              announcement.priority === 'urgent' ? 'destructive' :
                              announcement.priority === 'high' ? 'default' :
                              'secondary'
                            } className="text-xs">
                              {announcement.priority}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{announcement.content}</p>
                          <div className="text-xs text-muted-foreground">
                            By {announcement.authorName} • {new Date(announcement.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Personal Notifications */}
            {notifications.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground border-b pb-2">
                  Personal Notifications
                </h3>
                {notifications.map((notification) => (
                  <Card key={notification.id} className={`${notification.read ? 'opacity-60' : ''} hover:shadow-md transition-shadow`}>
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            {getNotificationIcon(notification.type, notification.priority)}
                            <h4 className="font-semibold text-sm">{notification.title}</h4>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{notification.content}</p>
                          <div className="text-xs text-muted-foreground">
                            {new Date(notification.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!notification.read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead(notification.id)}
                              className="text-xs px-2 py-1 h-auto"
                            >
                              Mark Read
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Empty State */}
            {notifications.length === 0 && announcements.length === 0 && (
              <div className="text-center py-8">
                <Bell className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No notifications</h3>
                <p className="text-muted-foreground text-sm">You're all caught up!</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
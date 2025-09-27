import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Alert, AlertDescription } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import { 
  Bell, 
  BellRing, 
  BellOff, 
  Mail, 
  Smartphone, 
  Clock, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  Settings, 
  Volume2, 
  VolumeX, 
  Zap, 
  Target, 
  Users, 
  Book, 
  FileText,
  Heart,
  RefreshCw,
  Download,
  Upload,
  Shield,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Edit,
  Trash2,
  Play,
  Pause,
  BarChart3,
  TrendingUp,
  MessageSquare,
  Share,
  Copy,
  ExternalLink,
  Wifi,
  WifiOff,
  Info,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  X,
  Check
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface NotificationPermission {
  granted: boolean;
  prompt: boolean;
  denied: boolean;
  supported: boolean;
}

interface NotificationPreferences {
  pushNotifications: boolean;
  emailSummaries: boolean;
  taskReminders: boolean;
  deadlineAlerts: boolean;
  academicNotifications: boolean;
  apostolateReminders: boolean;
  subcommunityUpdates: boolean;
  aiInsights: boolean;
  weeklyDigest: boolean;
  emergencyAlerts: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  reminder_advance_time: number; // minutes
  email_frequency: 'immediate' | 'daily' | 'weekly' | 'disabled';
  priority_threshold: 'all' | 'medium' | 'high' | 'critical';
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'task' | 'deadline' | 'academic' | 'apostolate' | 'subcommunity' | 'ai' | 'system';
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  read: boolean;
  actionable: boolean;
  actionUrl?: string;
  actionLabel?: string;
  source: string;
  category: string;
}

interface NotificationStats {
  totalSent: number;
  totalRead: number;
  weeklyAverage: number;
  engagementRate: number;
  mostActiveTime: string;
  preferredTypes: string[];
}

interface NotificationSettingsProps {
  userId: string;
  userEmail: string;
}

export function NotificationSettings({ userId, userEmail }: NotificationSettingsProps) {
  const [permission, setPermission] = useState<NotificationPermission>({
    granted: false,
    prompt: false,
    denied: false,
    supported: typeof window !== 'undefined' && 'Notification' in window
  });

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    pushNotifications: false,
    emailSummaries: true,
    taskReminders: true,
    deadlineAlerts: true,
    academicNotifications: true,
    apostolateReminders: true,
    subcommunityUpdates: true,
    aiInsights: true,
    weeklyDigest: true,
    emergencyAlerts: true,
    soundEnabled: true,
    vibrationEnabled: true,
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '07:00',
    reminder_advance_time: 15,
    email_frequency: 'daily',
    priority_threshold: 'medium'
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [stats, setStats] = useState<NotificationStats>({
    totalSent: 0,
    totalRead: 0,
    weeklyAverage: 0,
    engagementRate: 0,
    mostActiveTime: '9:00 AM',
    preferredTypes: []
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof window !== 'undefined' ? navigator.onLine : true);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedNotification, setExpandedNotification] = useState<string | null>(null);
  const [customReminderText, setCustomReminderText] = useState('');
  const [customReminderTime, setCustomReminderTime] = useState(15);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Check notification permission
      checkNotificationPermission();
      
      // Load user preferences and notifications
      loadNotificationData();
      
      // Set up online/offline listeners
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);
      
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      
      // Set up real-time notification listener
      setupRealTimeNotifications();
      
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, [userId]);

  const checkNotificationPermission = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = Notification.permission;
      setPermission({
        granted: perm === 'granted',
        prompt: perm === 'default',
        denied: perm === 'denied',
        supported: true
      });
    }
  };

  const loadNotificationData = async () => {
    setLoading(true);
    try {
      // Load user notification preferences
      const prefsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notification-preferences/${userId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (prefsResponse.ok) {
        const prefs = await prefsResponse.json();
        setPreferences({ ...preferences, ...prefs });
      }

      // Load recent notifications
      const notificationsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (notificationsResponse.ok) {
        const notifData = await notificationsResponse.json();
        setNotifications(notifData.notifications || generateSampleNotifications());
        setStats(notifData.stats || generateSampleStats());
      } else {
        setNotifications(generateSampleNotifications());
        setStats(generateSampleStats());
      }

    } catch (error) {
      console.log('Error loading notification data:', error);
      setNotifications(generateSampleNotifications());
      setStats(generateSampleStats());
    }
    setLoading(false);
  };

  const setupRealTimeNotifications = () => {
    // Set up periodic check for new notifications when online
    if (isOnline) {
      const interval = setInterval(async () => {
        try {
          const response = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}/check`,
            {
              headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
              }
            }
          );

          if (response.ok) {
            const newNotifications = await response.json();
            if (newNotifications.length > 0) {
              setNotifications(prev => [...newNotifications, ...prev]);
              
              // Show browser notification if permitted
              if (permission.granted && preferences.pushNotifications) {
                newNotifications.forEach((notif: NotificationItem) => {
                  showBrowserNotification(notif);
                });
              }
            }
          }
        } catch (error) {
          console.log('Error checking for new notifications:', error);
        }
      }, 30000); // Check every 30 seconds

      return () => clearInterval(interval);
    }
  };

  const generateSampleNotifications = (): NotificationItem[] => [
    {
      id: '1',
      title: 'Assignment Due Tomorrow',
      message: 'Philosophy Ethics paper is due tomorrow at 11:59 PM',
      type: 'deadline',
      priority: 'high',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      read: false,
      actionable: true,
      actionUrl: '/academics',
      actionLabel: 'View Assignment',
      source: 'Academic System',
      category: 'Academic'
    },
    {
      id: '2',
      title: 'Apostolate Reminder',
      message: 'Community service at St. Mary\'s Hospital this Thursday 2:00 PM',
      type: 'apostolate',
      priority: 'medium',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      read: false,
      actionable: true,
      actionUrl: '/subcommunity',
      actionLabel: 'View Details',
      source: 'Subcommunity System',
      category: 'Service'
    },
    {
      id: '3',
      title: 'Weekly Schedule Ready',
      message: 'Your AI-generated weekly summary is ready for review',
      type: 'ai',
      priority: 'low',
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      read: true,
      actionable: true,
      actionUrl: '/ai-learning',
      actionLabel: 'View Summary',
      source: 'AI Assistant',
      category: 'AI Insights'
    },
    {
      id: '4',
      title: 'Subcommunity Meeting',
      message: 'Hannan subcommunity meeting tomorrow at 7:00 PM in Common Room',
      type: 'subcommunity',
      priority: 'medium',
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      read: true,
      actionable: false,
      source: 'Subcommunity System',
      category: 'Community'
    },
    {
      id: '5',
      title: 'Study Session Recommendation',
      message: 'Based on your patterns, now is a great time for a focused study session',
      type: 'ai',
      priority: 'low',
      timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      read: true,
      actionable: true,
      actionUrl: '/schedule',
      actionLabel: 'Add Study Time',
      source: 'AI Assistant',
      category: 'Productivity'
    }
  ];

  const generateSampleStats = (): NotificationStats => ({
    totalSent: 127,
    totalRead: 98,
    weeklyAverage: 18,
    engagementRate: 77,
    mostActiveTime: '9:00 AM',
    preferredTypes: ['Academic', 'Service', 'AI Insights']
  });

  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const permission = await Notification.requestPermission();
        checkNotificationPermission();
        
        if (permission === 'granted') {
          // Register for push notifications
          await registerPushNotifications();
          
          // Update preferences
          setPreferences(prev => ({ ...prev, pushNotifications: true }));
          await savePreferences({ ...preferences, pushNotifications: true });
          
          // Show success notification
          showBrowserNotification({
            id: 'welcome',
            title: 'Notifications Enabled!',
            message: 'You\'ll now receive important reminders and updates.',
            type: 'system',
            priority: 'low',
            timestamp: new Date().toISOString(),
            read: false,
            actionable: false,
            source: 'System',
            category: 'System'
          });
        }
      } catch (error) {
        console.error('Error requesting notification permission:', error);
      }
    }
  };

  const registerPushNotifications = async () => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered:', registration);
        
        // TODO: Subscribe to push notifications with your server
        // This would typically involve sending the subscription to your backend
      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }
  };

  const showBrowserNotification = (notification: NotificationItem) => {
    if (permission.granted && preferences.pushNotifications) {
      const notif = new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: notification.id,
        requireInteraction: notification.priority === 'critical',
        silent: !preferences.soundEnabled
      });

      notif.onclick = () => {
        window.focus();
        if (notification.actionUrl) {
          // Navigate to the relevant page
          window.location.hash = notification.actionUrl;
        }
        notif.close();
      };

      // Auto-close after 10 seconds unless critical
      if (notification.priority !== 'critical') {
        setTimeout(() => notif.close(), 10000);
      }
    }
  };

  const savePreferences = async (newPreferences: NotificationPreferences) => {
    setSaving(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notification-preferences/${userId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newPreferences)
        }
      );

      if (response.ok) {
        setPreferences(newPreferences);
        
        // Track preferences update
        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/track-activity/${userId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            action: 'notification_preferences_updated',
            data: { enabledTypes: Object.keys(newPreferences).filter(key => newPreferences[key as keyof NotificationPreferences]) }
          })
        });
      }
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
    setSaving(false);
  };

  const testNotification = async () => {
    setTesting(true);
    
    const testNotif: NotificationItem = {
      id: 'test',
      title: 'Test Notification',
      message: 'This is a test notification to verify your settings are working correctly.',
      type: 'system',
      priority: 'medium',
      timestamp: new Date().toISOString(),
      read: false,
      actionable: false,
      source: 'Test System',
      category: 'Test'
    };

    // Show browser notification
    if (permission.granted && preferences.pushNotifications) {
      showBrowserNotification(testNotif);
    }

    // Add to notification list
    setNotifications(prev => [testNotif, ...prev]);

    // Send test email if enabled
    if (preferences.emailSummaries) {
      try {
        await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/send-test-notification/${userId}`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email: userEmail })
          }
        );
      } catch (error) {
        console.log('Error sending test email:', error);
      }
    }

    setTimeout(() => setTesting(false), 2000);
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}/${notificationId}/read`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId 
            ? { ...notif, read: true }
            : notif
        )
      );
    } catch (error) {
      console.log('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}/read-all`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      setNotifications(prev => prev.map(notif => ({ ...notif, read: true })));
    } catch (error) {
      console.log('Error marking all notifications as read:', error);
    }
  };

  const scheduleCustomReminder = async () => {
    if (!customReminderText.trim()) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule-reminder/${userId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: customReminderText,
            reminderTime: customReminderTime,
            type: 'custom'
          })
        }
      );

      if (response.ok) {
        setCustomReminderText('');
        setCustomReminderTime(15);
        // Show success feedback
      }
    } catch (error) {
      console.error('Error scheduling reminder:', error);
    }
  };

  const getNotificationIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'task': return <Calendar className="w-4 h-4" />;
      case 'deadline': return <AlertTriangle className="w-4 h-4" />;
      case 'academic': return <Book className="w-4 h-4" />;
      case 'apostolate': return <Heart className="w-4 h-4" />;
      case 'subcommunity': return <Users className="w-4 h-4" />;
      case 'ai': return <Zap className="w-4 h-4" />;
      case 'system': return <Settings className="w-4 h-4" />;
      default: return <Bell className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: NotificationItem['priority']) => {
    switch (priority) {
      case 'critical': return 'border-l-red-500 bg-red-50';
      case 'high': return 'border-l-orange-500 bg-orange-50';
      case 'medium': return 'border-l-blue-500 bg-blue-50';
      case 'low': return 'border-l-gray-500 bg-gray-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-primary">Notification Settings</h2>
            <p className="text-muted-foreground">Loading your notification preferences...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-primary flex items-center gap-2">
            <Bell className="w-6 h-6" />
            Notifications & Alerts
          </h2>
          <p className="text-muted-foreground">
            Stay on top of your schedule with smart notifications and reminders
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isOnline && (
            <Badge variant="destructive" className="gap-1">
              <WifiOff className="w-3 h-3" />
              Offline
            </Badge>
          )}
          {unreadCount > 0 && (
            <Badge variant="default" className="gap-1">
              <BellRing className="w-3 h-3" />
              {unreadCount} unread
            </Badge>
          )}
          <Button variant="outline" onClick={testNotification} disabled={testing} className="gap-2">
            {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Test Notifications
          </Button>
        </div>
      </div>

      {/* Permission Alert */}
      {permission.supported && !permission.granted && (
        <Alert className="border-blue-200 bg-blue-50">
          <Bell className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <strong>Enable Push Notifications</strong> to receive timely reminders about deadlines, 
                assignments, and important events even when the app is closed.
              </div>
              <Button 
                onClick={requestNotificationPermission}
                className="ml-4"
                size="sm"
              >
                Enable Notifications
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
            <BellRing className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{unreadCount}</div>
            <p className="text-xs text-muted-foreground">unread notifications</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Average</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.weeklyAverage}</div>
            <p className="text-xs text-muted-foreground">notifications per week</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.engagementRate}%</div>
            <p className="text-xs text-muted-foreground">notifications acted upon</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connection Status</CardTitle>
            {isOnline ? <Wifi className="h-4 w-4 text-green-600" /> : <WifiOff className="h-4 w-4 text-red-600" />}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${isOnline ? 'text-green-600' : 'text-red-600'}`}>
              {isOnline ? 'Online' : 'Offline'}
            </div>
            <p className="text-xs text-muted-foreground">
              {isOnline ? 'Real-time notifications active' : 'Limited functionality'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="email">Email Summaries</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Current Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Notification Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Smartphone className="w-5 h-5 text-blue-600" />
                      <div>
                        <div className="font-medium">Push Notifications</div>
                        <div className="text-sm text-muted-foreground">
                          {permission.granted ? 'Enabled' : permission.denied ? 'Blocked' : 'Not enabled'}
                        </div>
                      </div>
                    </div>
                    <Badge 
                      variant={permission.granted ? 'default' : 'secondary'}
                      className={permission.granted ? 'bg-green-100 text-green-800' : ''}
                    >
                      {permission.granted ? <CheckCircle className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                      {permission.granted ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-green-600" />
                      <div>
                        <div className="font-medium">Email Summaries</div>
                        <div className="text-sm text-muted-foreground">
                          Weekly digest to {userEmail}
                        </div>
                      </div>
                    </div>
                    <Badge 
                      variant={preferences.emailSummaries ? 'default' : 'secondary'}
                      className={preferences.emailSummaries ? 'bg-green-100 text-green-800' : ''}
                    >
                      {preferences.emailSummaries ? <CheckCircle className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                      {preferences.emailSummaries ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-purple-600" />
                      <div>
                        <div className="font-medium">Smart Reminders</div>
                        <div className="text-sm text-muted-foreground">
                          AI-powered deadline alerts
                        </div>
                      </div>
                    </div>
                    <Badge 
                      variant={preferences.taskReminders ? 'default' : 'secondary'}
                      className={preferences.taskReminders ? 'bg-green-100 text-green-800' : ''}
                    >
                      {preferences.taskReminders ? <CheckCircle className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                      {preferences.taskReminders ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="text-sm font-medium mb-2">Notification Types Enabled</div>
                    <div className="flex flex-wrap gap-1">
                      {preferences.academicNotifications && <Badge variant="outline">Academic</Badge>}
                      {preferences.apostolateReminders && <Badge variant="outline">Apostolate</Badge>}
                      {preferences.subcommunityUpdates && <Badge variant="outline">Subcommunity</Badge>}
                      {preferences.aiInsights && <Badge variant="outline">AI Insights</Badge>}
                      {preferences.emergencyAlerts && <Badge variant="outline">Emergency</Badge>}
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-medium mb-2">Delivery Preferences</div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div>• {preferences.reminder_advance_time} minutes advance notice</div>
                      <div>• {preferences.email_frequency} email frequency</div>
                      <div>• {preferences.priority_threshold} priority and above</div>
                      {preferences.quiet_hours_enabled && (
                        <div>• Quiet hours: {preferences.quiet_hours_start} - {preferences.quiet_hours_end}</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {!permission.granted && (
                  <Button 
                    onClick={requestNotificationPermission}
                    className="h-20 flex-col gap-2"
                  >
                    <Bell className="w-6 h-6" />
                    Enable Push Notifications
                  </Button>
                )}
                
                <Button 
                  variant="outline" 
                  onClick={testNotification}
                  disabled={testing}
                  className="h-20 flex-col gap-2"
                >
                  {testing ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Play className="w-6 h-6" />}
                  Test Notifications
                </Button>

                <Button 
                  variant="outline" 
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                  className="h-20 flex-col gap-2"
                >
                  <CheckCircle className="w-6 h-6" />
                  Mark All Read
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Custom Reminder */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Schedule Custom Reminder
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="custom-reminder">Reminder Message</Label>
                  <Textarea
                    id="custom-reminder"
                    value={customReminderText}
                    onChange={(e) => setCustomReminderText(e.target.value)}
                    placeholder="Enter your custom reminder message..."
                    rows={3}
                  />
                </div>
                
                <div className="flex gap-4">
                  <div className="flex-1">
                    <Label htmlFor="reminder-time">Remind me in</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        id="reminder-time"
                        type="number"
                        value={customReminderTime}
                        onChange={(e) => setCustomReminderTime(parseInt(e.target.value) || 15)}
                        min="1"
                        max="10080"
                        className="w-20"
                      />
                      <span className="text-sm text-muted-foreground">minutes</span>
                    </div>
                  </div>
                  
                  <div className="flex items-end">
                    <Button 
                      onClick={scheduleCustomReminder}
                      disabled={!customReminderText.trim()}
                      className="gap-2"
                    >
                      <Clock className="w-4 h-4" />
                      Schedule
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Main Toggles */}
              <div className="space-y-4">
                <h4 className="font-medium">Main Settings</h4>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Push Notifications</div>
                    <div className="text-sm text-muted-foreground">
                      Receive browser notifications
                    </div>
                  </div>
                  <Switch
                    checked={preferences.pushNotifications && permission.granted}
                    onCheckedChange={(checked) => {
                      if (checked && !permission.granted) {
                        requestNotificationPermission();
                      } else {
                        const newPrefs = { ...preferences, pushNotifications: checked };
                        savePreferences(newPrefs);
                      }
                    }}
                    disabled={!permission.granted && preferences.pushNotifications}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Email Summaries</div>
                    <div className="text-sm text-muted-foreground">
                      Weekly schedule summaries via email
                    </div>
                  </div>
                  <Switch
                    checked={preferences.emailSummaries}
                    onCheckedChange={(checked) => {
                      const newPrefs = { ...preferences, emailSummaries: checked };
                      savePreferences(newPrefs);
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Sound & Vibration</div>
                    <div className="text-sm text-muted-foreground">
                      Play sounds and vibrate for notifications
                    </div>
                  </div>
                  <Switch
                    checked={preferences.soundEnabled}
                    onCheckedChange={(checked) => {
                      const newPrefs = { ...preferences, soundEnabled: checked, vibrationEnabled: checked };
                      savePreferences(newPrefs);
                    }}
                  />
                </div>
              </div>

              <Separator />

              {/* Notification Types */}
              <div className="space-y-4">
                <h4 className="font-medium">Notification Types</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Book className="w-4 h-4 text-green-600" />
                      <div>
                        <div className="font-medium">Academic</div>
                        <div className="text-xs text-muted-foreground">Assignments, exams, deadlines</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences.academicNotifications}
                      onCheckedChange={(checked) => {
                        const newPrefs = { ...preferences, academicNotifications: checked };
                        savePreferences(newPrefs);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-red-600" />
                      <div>
                        <div className="font-medium">Apostolate</div>
                        <div className="text-xs text-muted-foreground">Service reminders</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences.apostolateReminders}
                      onCheckedChange={(checked) => {
                        const newPrefs = { ...preferences, apostolateReminders: checked };
                        savePreferences(newPrefs);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      <div>
                        <div className="font-medium">Subcommunity</div>
                        <div className="text-xs text-muted-foreground">Meetings, activities</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences.subcommunityUpdates}
                      onCheckedChange={(checked) => {
                        const newPrefs = { ...preferences, subcommunityUpdates: checked };
                        savePreferences(newPrefs);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-purple-600" />
                      <div>
                        <div className="font-medium">AI Insights</div>
                        <div className="text-xs text-muted-foreground">Productivity tips</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences.aiInsights}
                      onCheckedChange={(checked) => {
                        const newPrefs = { ...preferences, aiInsights: checked };
                        savePreferences(newPrefs);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-orange-600" />
                      <div>
                        <div className="font-medium">Task Reminders</div>
                        <div className="text-xs text-muted-foreground">Upcoming tasks</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences.taskReminders}
                      onCheckedChange={(checked) => {
                        const newPrefs = { ...preferences, taskReminders: checked };
                        savePreferences(newPrefs);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      <div>
                        <div className="font-medium">Emergency Alerts</div>
                        <div className="text-xs text-muted-foreground">Critical deadlines</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences.emergencyAlerts}
                      onCheckedChange={(checked) => {
                        const newPrefs = { ...preferences, emergencyAlerts: checked };
                        savePreferences(newPrefs);
                      }}
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Timing Preferences */}
              <div className="space-y-4">
                <h4 className="font-medium">Timing & Frequency</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Reminder Advance Time</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        type="number"
                        value={preferences.reminder_advance_time}
                        onChange={(e) => {
                          const newPrefs = { ...preferences, reminder_advance_time: parseInt(e.target.value) || 15 };
                          savePreferences(newPrefs);
                        }}
                        min="1"
                        max="1440"
                        className="w-20"
                      />
                      <span className="text-sm text-muted-foreground">minutes before</span>
                    </div>
                  </div>

                  <div>
                    <Label>Priority Threshold</Label>
                    <select
                      value={preferences.priority_threshold}
                      onChange={(e) => {
                        const newPrefs = { ...preferences, priority_threshold: e.target.value as any };
                        savePreferences(newPrefs);
                      }}
                      className="w-full mt-1 px-3 py-2 border border-border rounded-md bg-background"
                    >
                      <option value="all">All notifications</option>
                      <option value="medium">Medium priority and above</option>
                      <option value="high">High priority and above</option>
                      <option value="critical">Critical only</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Quiet Hours</div>
                    <div className="text-sm text-muted-foreground">
                      Suppress non-emergency notifications during specified hours
                    </div>
                  </div>
                  <Switch
                    checked={preferences.quiet_hours_enabled}
                    onCheckedChange={(checked) => {
                      const newPrefs = { ...preferences, quiet_hours_enabled: checked };
                      savePreferences(newPrefs);
                    }}
                  />
                </div>

                {preferences.quiet_hours_enabled && (
                  <div className="grid grid-cols-2 gap-4 ml-6">
                    <div>
                      <Label>Start Time</Label>
                      <Input
                        type="time"
                        value={preferences.quiet_hours_start}
                        onChange={(e) => {
                          const newPrefs = { ...preferences, quiet_hours_start: e.target.value };
                          savePreferences(newPrefs);
                        }}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>End Time</Label>
                      <Input
                        type="time"
                        value={preferences.quiet_hours_end}
                        onChange={(e) => {
                          const newPrefs = { ...preferences, quiet_hours_end: e.target.value };
                          savePreferences(newPrefs);
                        }}
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>

              {saving && (
                <Alert>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <AlertDescription>Saving your preferences...</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellRing className="w-5 h-5" />
                  Recent Notifications
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                  >
                    Mark All Read
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadNotificationData}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <div className="text-center py-8">
                    <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-semibold mb-2">No Notifications Yet</h3>
                    <p className="text-muted-foreground mb-4">
                      You'll see your notifications here as they arrive.
                    </p>
                    <Button onClick={testNotification} variant="outline">
                      Send Test Notification
                    </Button>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 rounded-lg border-l-4 transition-colors cursor-pointer ${
                        getPriorityColor(notification.priority)
                      } ${!notification.read ? 'bg-opacity-100' : 'bg-opacity-50'}`}
                      onClick={() => {
                        if (!notification.read) {
                          markAsRead(notification.id);
                        }
                        setExpandedNotification(
                          expandedNotification === notification.id ? null : notification.id
                        );
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="mt-1">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{notification.title}</h4>
                              {!notification.read && (
                                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                              )}
                              <Badge variant="outline" className="text-xs">
                                {notification.type}
                              </Badge>
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${
                                  notification.priority === 'critical' ? 'border-red-500 text-red-700' :
                                  notification.priority === 'high' ? 'border-orange-500 text-orange-700' :
                                  notification.priority === 'medium' ? 'border-blue-500 text-blue-700' :
                                  'border-gray-500 text-gray-700'
                                }`}
                              >
                                {notification.priority}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {notification.message}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>{formatTimestamp(notification.timestamp)}</span>
                              <span>{notification.source}</span>
                              {notification.actionable && (
                                <Badge variant="secondary" className="text-xs">
                                  Action Required
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {notification.actionable && notification.actionUrl && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                // Navigate to action URL
                                window.location.hash = notification.actionUrl;
                              }}
                            >
                              {notification.actionLabel || 'View'}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedNotification(
                                expandedNotification === notification.id ? null : notification.id
                              );
                            }}
                          >
                            {expandedNotification === notification.id ? 
                              <ChevronDown className="w-4 h-4" /> : 
                              <ChevronRight className="w-4 h-4" />
                            }
                          </Button>
                        </div>
                      </div>

                      {expandedNotification === notification.id && (
                        <div className="mt-3 pt-3 border-t border-border/50">
                          <div className="text-sm space-y-2">
                            <div><strong>Category:</strong> {notification.category}</div>
                            <div><strong>Source:</strong> {notification.source}</div>
                            <div><strong>Full Timestamp:</strong> {new Date(notification.timestamp).toLocaleString()}</div>
                            {notification.actionUrl && (
                              <div>
                                <strong>Related Link:</strong> 
                                <Button 
                                  variant="link" 
                                  className="p-0 h-auto ml-2"
                                  onClick={() => window.location.hash = notification.actionUrl!}
                                >
                                  {notification.actionLabel || 'View Details'}
                                  <ExternalLink className="w-3 h-3 ml-1" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Email Summaries Tab */}
        <TabsContent value="email" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Weekly Email Summaries
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert className="border-blue-200 bg-blue-50">
                <Mail className="h-4 w-4" />
                <AlertDescription>
                  <strong>Automatic Weekly Summaries:</strong> Every Sunday at 6 PM, you'll receive a comprehensive 
                  email with your upcoming week's schedule, deadlines, and AI recommendations. This helps you stay 
                  prepared and never miss important events.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Enable Weekly Email Summaries</div>
                    <div className="text-sm text-muted-foreground">
                      Receive comprehensive weekly schedule summaries at {userEmail}
                    </div>
                  </div>
                  <Switch
                    checked={preferences.emailSummaries}
                    onCheckedChange={(checked) => {
                      const newPrefs = { ...preferences, emailSummaries: checked, weeklyDigest: checked };
                      savePreferences(newPrefs);
                    }}
                  />
                </div>

                <div>
                  <Label>Email Frequency</Label>
                  <select
                    value={preferences.email_frequency}
                    onChange={(e) => {
                      const newPrefs = { ...preferences, email_frequency: e.target.value as any };
                      savePreferences(newPrefs);
                    }}
                    className="w-full mt-1 px-3 py-2 border border-border rounded-md bg-background"
                    disabled={!preferences.emailSummaries}
                  >
                    <option value="immediate">Immediate (as notifications occur)</option>
                    <option value="daily">Daily digest</option>
                    <option value="weekly">Weekly summary only</option>
                    <option value="disabled">No emails</option>
                  </select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">What's Included in Your Weekly Summary</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Upcoming assignments and deadlines</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Class schedule and exam dates</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Apostolate commitments</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Subcommunity meetings and activities</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">AI productivity insights</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Recommended study times</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Progress tracking</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Upcoming events and deadlines</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Email Preview</h4>
                <div className="border rounded-lg p-4 bg-muted/30">
                  <div className="space-y-3 text-sm">
                    <div className="font-medium">📧 MyArrupeCompanion Weekly Summary - Week of March 18, 2024</div>
                    <div className="text-muted-foreground">
                      Hi {userEmail.split('@')[0]}, here's your personalized weekly summary:
                    </div>
                    
                    <div className="space-y-2">
                      <div className="font-medium">🎯 This Week's Priorities:</div>
                      <div className="ml-4 space-y-1">
                        <div>• Philosophy Ethics Paper - Due Wed, Mar 20 at 11:59 PM</div>
                        <div>• Calculus Midterm - Fri, Mar 22 at 2:00 PM</div>
                        <div>• Community Service at St. Mary's - Thu, Mar 21 at 2:00 PM</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="font-medium">🤖 AI Recommendations:</div>
                      <div className="ml-4 space-y-1">
                        <div>• Schedule study time for Calculus on Mon & Wed mornings</div>
                        <div>• You're most productive between 9-11 AM</div>
                        <div>• Consider 15-min breaks between back-to-back classes</div>
                      </div>
                    </div>

                    <div className="text-muted-foreground text-xs">
                      This email was generated by your AI assistant based on your schedule and preferences.
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    Preview Full Email
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Send Test Summary
                  </Button>
                </div>
              </div>

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  You can unsubscribe from email summaries at any time by toggling the setting above or 
                  clicking the unsubscribe link in any email we send.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Notification Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary">{stats.totalSent}</div>
                  <div className="text-sm text-muted-foreground">Total Sent</div>
                  <Progress value={(stats.totalRead / stats.totalSent) * 100} className="mt-2" />
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{stats.totalRead}</div>
                  <div className="text-sm text-muted-foreground">Read & Acted Upon</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {Math.round((stats.totalRead / stats.totalSent) * 100)}% engagement rate
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{stats.weeklyAverage}</div>
                  <div className="text-sm text-muted-foreground">Per Week</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Peak time: {stats.mostActiveTime}
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              <div>
                <h4 className="font-medium mb-4">Most Engaged Notification Types</h4>
                <div className="space-y-2">
                  {stats.preferredTypes.map((type, index) => (
                    <div key={type} className="flex items-center justify-between">
                      <span className="text-sm">{type}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={90 - (index * 15)} className="w-20 h-2" />
                        <span className="text-xs text-muted-foreground w-8">
                          {90 - (index * 15)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Optimization Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <Lightbulb className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Tip:</strong> You engage most with academic notifications between 9-11 AM. 
                    Consider enabling more detailed academic reminders during this time.
                  </AlertDescription>
                </Alert>

                <Alert>
                  <Target className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Suggestion:</strong> Your engagement with AI insights has increased 40% this month. 
                    Consider enabling more frequent AI productivity recommendations.
                  </AlertDescription>
                </Alert>

                <Alert>
                  <Clock className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Pattern Detected:</strong> You typically complete tasks after the second reminder. 
                    Consider adjusting your reminder advance time to 20 minutes for better results.
                  </AlertDescription>
                </Alert>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
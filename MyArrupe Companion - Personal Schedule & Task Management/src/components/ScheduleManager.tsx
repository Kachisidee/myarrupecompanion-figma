import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Calendar, Clock, Plus, X, Edit, Loader2, Trash2, RefreshCw, CalendarDays, Users, User, BookOpen, Cloud, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Alert, AlertDescription } from './ui/alert';
import { Checkbox } from './ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ScheduleItem {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  date: string;
  type: 'apostolate' | 'academic' | 'subcommunity' | 'personal' | 'community';
  subcommunity?: string;
  recurring?: 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';
  recurringDays?: string[]; // For weekly recurring: ['Monday', 'Wednesday']
  priority?: 'high' | 'medium' | 'low';
  createdAt?: string;
  updatedAt?: string;
  category?: 'routine' | 'event' | 'community' | 'academic' | 'personal';
  googleCalendarSync?: boolean;
  template?: boolean;
}

interface User {
  id: string;
  email: string;
  name: string;
  companionType?: string;
  religiousOrder?: string;
  subcommunity?: string;
  diocese?: string;
  city?: string;
  street?: string;
  academicLevel?: string;
  program?: string;
  yearLevel?: string;
  semester?: string;
  studentId?: string;
}

interface ScheduleManagerProps {
  userId: string;
  user: User;
}

const COMMUNITY_TEMPLATES = [
  {
    id: 'evening_prayers',
    title: 'Evening Prayers',
    startTime: '18:15',
    endTime: '18:45',
    type: 'community' as const,
    recurring: 'weekly' as const,
    recurringDays: ['Tuesday', 'Thursday'],
    description: 'Community evening prayers',
    category: 'community' as const,
    priority: 'medium' as const,
    googleCalendarSync: true
  },
  {
    id: 'community_mass',
    title: 'Community Mass',
    startTime: '17:00',
    endTime: '18:00',
    type: 'community' as const,
    recurring: 'weekly' as const,
    recurringDays: ['Wednesday'],
    description: 'Weekly community mass',
    category: 'community' as const,
    priority: 'high' as const,
    googleCalendarSync: true
  },
  {
    id: 'recollection',
    title: 'Monthly Recollection',
    startTime: '14:00',
    endTime: '17:00',
    type: 'community' as const,
    recurring: 'monthly' as const,
    description: 'Monthly community recollection',
    category: 'community' as const,
    priority: 'high' as const,
    googleCalendarSync: true
  }
];

const LAY_PERSONAL_TEMPLATES = [
  {
    id: 'personal_prayer',
    title: 'Personal Prayer Time',
    startTime: '06:00',
    endTime: '06:30',
    type: 'personal' as const,
    recurring: 'daily' as const,
    description: 'Morning personal prayer and reflection',
    category: 'routine' as const,
    priority: 'high' as const
  },
  {
    id: 'family_time',
    title: 'Family Time',
    startTime: '18:00',
    endTime: '19:30',
    type: 'personal' as const,
    recurring: 'daily' as const,
    description: 'Quality time with family',
    category: 'routine' as const,
    priority: 'high' as const
  },
  {
    id: 'personal_study',
    title: 'Personal Study',
    startTime: '20:00',
    endTime: '21:30',
    type: 'personal' as const,
    recurring: 'daily' as const,
    description: 'Individual study time',
    category: 'routine' as const,
    priority: 'medium' as const
  },
  {
    id: 'weekend_reflection',
    title: 'Weekend Spiritual Reflection',
    startTime: '09:00',
    endTime: '10:00',
    type: 'personal' as const,
    recurring: 'weekly' as const,
    recurringDays: ['Saturday', 'Sunday'],
    description: 'Weekend spiritual reading and reflection',
    category: 'routine' as const,
    priority: 'medium' as const
  },
  {
    id: 'parish_activity',
    title: 'Parish Activity',
    startTime: '10:00',
    endTime: '12:00',
    type: 'personal' as const,
    recurring: 'weekly' as const,
    recurringDays: ['Sunday'],
    description: 'Parish involvement and community service',
    category: 'community' as const,
    priority: 'medium' as const
  }
];

const PERSONAL_ROUTINE_TEMPLATES = [
  {
    id: 'wake_up',
    title: 'Wake Up',
    startTime: '05:30',
    endTime: '06:00',
    type: 'personal' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'medium' as const
  },
  {
    id: 'morning_prayer',
    title: 'Morning Prayer',
    startTime: '06:00',
    endTime: '06:30',
    type: 'personal' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'high' as const
  },
  {
    id: 'breakfast',
    title: 'Breakfast',
    startTime: '07:00',
    endTime: '08:00',
    type: 'personal' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'medium' as const
  },
  {
    id: 'lunch',
    title: 'Lunch',
    startTime: '12:30',
    endTime: '13:30',
    type: 'personal' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'medium' as const
  },
  {
    id: 'dinner',
    title: 'Dinner',
    startTime: '18:00',
    endTime: '19:00',
    type: 'personal' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'medium' as const
  },
  {
    id: 'evening_study',
    title: 'Evening Study',
    startTime: '19:30',
    endTime: '21:30',
    type: 'academic' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'high' as const
  },
  {
    id: 'night_prayer',
    title: 'Night Prayer',
    startTime: '21:30',
    endTime: '22:00',
    type: 'personal' as const,
    recurring: 'daily' as const,
    category: 'routine' as const,
    priority: 'high' as const
  }
];

export function ScheduleManager({ userId, user }: ScheduleManagerProps) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [activeTab, setActiveTab] = useState<'schedule' | 'community' | 'personal' | 'routine' | 'events'>('schedule');
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [googleCalendarEnabled, setGoogleCalendarEnabled] = useState(false);

  const subcommunities = [
    'Hannan', 'Rodriguez', 'Tansi', 'Sabonete', 'Mukasa', 
    'Dzama', 'Kavuma', 'Mtima', 'Lungu'
  ];

  const timeSlots = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0');
    return `${hour}:00`;
  });

  const halfHourSlots = Array.from({ length: 48 }, (_, i) => {
    const hour = Math.floor(i / 2).toString().padStart(2, '0');
    const minute = i % 2 === 0 ? '00' : '30';
    return `${hour}:${minute}`;
  });

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const monthDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const [newItem, setNewItem] = useState({
    title: '',
    description: '',
    startTime: '09:00',
    endTime: '10:00',
    type: 'personal' as const,
    subcommunity: '',
    recurring: 'none' as const,
    recurringDays: [] as string[],
    priority: 'medium' as const,
    category: 'event' as const,
    googleCalendarSync: false
  });

  useEffect(() => {
    if (userId) {
      loadSchedule();
      checkGoogleCalendarStatus();
    }
  }, [userId]);

  // Clear success/error messages after 5 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 8000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const loadSchedule = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setScheduleItems(Array.isArray(data) ? data : []);
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to load schedule');
      }
    } catch (error) {
      console.log('Error loading schedule:', error);
      setError('Failed to load schedule. Please check your connection and try again.');
    }
    
    setLoading(false);
  };

  const checkGoogleCalendarStatus = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/calendar-sync/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'check_status' })
      });

      if (response.ok) {
        const result = await response.json();
        setGoogleCalendarEnabled(result.enabled || false);
      }
    } catch (error) {
      console.log('Google Calendar status check error:', error);
    }
  };

  const validateScheduleItem = () => {
    if (!newItem.title.trim()) {
      setError('Please enter a title for the schedule item');
      return false;
    }

    if (newItem.startTime >= newItem.endTime) {
      setError('End time must be after start time');
      return false;
    }

    if (newItem.type === 'subcommunity' && !newItem.subcommunity) {
      setError('Please select a subcommunity for subcommunity activities');
      return false;
    }

    if (newItem.recurring === 'weekly' && newItem.recurringDays.length === 0) {
      setError('Please select at least one day for weekly recurring events');
      return false;
    }

    return true;
  };

  const handleAddItem = async () => {
    if (!validateScheduleItem()) {
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const itemData = {
        title: newItem.title.trim(),
        description: newItem.description.trim(),
        startTime: newItem.startTime,
        endTime: newItem.endTime,
        date: selectedDate,
        type: newItem.type,
        subcommunity: newItem.type === 'subcommunity' ? newItem.subcommunity : undefined,
        recurring: newItem.recurring,
        recurringDays: newItem.recurring === 'weekly' ? newItem.recurringDays : undefined,
        priority: newItem.priority,
        category: newItem.category,
        googleCalendarSync: newItem.googleCalendarSync
      };

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(itemData)
      });

      if (response.ok) {
        const result = await response.json();
        
        if (result.schedule) {
          setScheduleItems(result.schedule);
        } else {
          await loadSchedule();
        }
        
        // Reset form
        setNewItem({
          title: '',
          description: '',
          startTime: '09:00',
          endTime: '10:00',
          type: 'personal',
          subcommunity: '',
          recurring: 'none',
          recurringDays: [],
          priority: 'medium',
          category: 'event',
          googleCalendarSync: false
        });
        
        setIsAddDialogOpen(false);
        setSuccess(`Schedule item added successfully! ${newItem.googleCalendarSync ? '📅 Will sync to Google Calendar' : ''}`);

        // Google Calendar sync if enabled
        if (newItem.googleCalendarSync && googleCalendarEnabled) {
          try {
            await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/calendar-sync/${userId}`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ 
                action: 'sync_event',
                event: result.item || itemData
              })
            });
          } catch (syncError) {
            console.log('Google Calendar sync error (non-critical):', syncError);
          }
        }

        // Track activity for AI learning
        try {
          await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/track-activity/${userId}`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              action: 'schedule_created',
              data: { 
                type: newItem.type,
                category: newItem.category,
                recurring: newItem.recurring,
                startTime: newItem.startTime,
                subcommunity: newItem.subcommunity || null,
                hasDescription: !!newItem.description.trim(),
                googleCalendarSync: newItem.googleCalendarSync
              }
            })
          });
        } catch (trackError) {
          console.log('Tracking error (non-critical):', trackError);
        }

      } else {
        const result = await response.json();
        setError(result.error || 'Failed to add schedule item. Please try again.');
      }
    } catch (error) {
      console.log('Error adding schedule item:', error);
      setError('Failed to add schedule item. Please check your connection and try again.');
    }

    setSaving(false);
  };

  const handleAddFromTemplate = async (template: any) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      console.log('Adding template to schedule:', template.title);
      
      // Clean template data - remove template ID and ensure proper format
      const itemData = {
        title: template.title,
        description: template.description || '',
        startTime: template.startTime,
        endTime: template.endTime,
        date: selectedDate,
        type: template.type,
        subcommunity: template.subcommunity || undefined,
        recurring: template.recurring || 'none',
        recurringDays: template.recurringDays || undefined,
        priority: template.priority || 'medium',
        category: template.category || 'event',
        googleCalendarSync: template.googleCalendarSync || false
        // Explicitly don't include template.id - let backend generate new ID
      };

      console.log('Sending schedule item data:', itemData);

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(itemData)
      });

      console.log('Schedule API response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('Schedule API response:', result);
        
        if (result.schedule) {
          setScheduleItems(result.schedule);
        } else if (result.item) {
          setScheduleItems(prev => [...prev, result.item]);
        } else {
          await loadSchedule(); // Fallback: reload entire schedule
        }
        
        setSuccess(`${template.title} added to your schedule! ${template.googleCalendarSync ? '📅 Will sync to Google Calendar' : ''}`);

        // Google Calendar sync for templates
        if (template.googleCalendarSync && googleCalendarEnabled) {
          try {
            await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/calendar-sync/${userId}`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ 
                action: 'sync_event',
                event: result.item || itemData
              })
            });
          } catch (syncError) {
            console.log('Google Calendar sync error (non-critical):', syncError);
          }
        }

        // Track template usage for AI learning
        try {
          await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/track-activity/${userId}`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              action: 'template_used',
              data: { 
                templateType: template.type,
                templateCategory: template.category,
                templateTitle: template.title,
                recurring: template.recurring,
                googleCalendarSync: template.googleCalendarSync
              }
            })
          });
        } catch (trackError) {
          console.log('Tracking error (non-critical):', trackError);
        }

      } else {
        const errorText = await response.text();
        console.error('Schedule API error response:', errorText);
        
        try {
          const result = JSON.parse(errorText);
          setError(result.error || `Failed to add ${template.title}. Please try again.`);
        } catch (parseError) {
          setError(`Failed to add ${template.title}. Server error: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('Error adding template item:', error);
      setError(`Failed to add ${template.title}. Please check your connection and try again.`);
    }

    setSaving(false);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this schedule item?')) {
      return;
    }

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        setScheduleItems(result.schedule || scheduleItems.filter(item => item.id !== itemId));
        setSuccess('Schedule item deleted successfully! ✅');
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to delete schedule item');
      }
    } catch (error) {
      console.log('Error deleting schedule item:', error);
      setError('Failed to delete schedule item. Please try again.');
    }
  };

  const setupGoogleCalendarSync = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/calendar-sync/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'authenticate' })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.authUrl) {
          window.open(result.authUrl, '_blank', 'width=500,height=600');
          setSuccess('Google Calendar authentication window opened. Please complete the setup.');
        }
      }
    } catch (error) {
      console.log('Google Calendar setup error:', error);
      setError('Failed to setup Google Calendar integration');
    }
  };

  const getDaySchedule = (date: string) => {
    return scheduleItems
      .filter(item => {
        if (item.date === date) return true;
        
        // Handle recurring items
        if (item.recurring === 'daily') return true;
        if (item.recurring === 'weekly' && item.recurringDays) {
          const dayName = new Date(date).toLocaleDateString('en', { weekday: 'long' });
          return item.recurringDays.includes(dayName);
        }
        if (item.recurring === 'monthly') {
          const itemDate = new Date(item.date);
          const checkDate = new Date(date);
          return itemDate.getDate() === checkDate.getDate();
        }
        
        return false;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const getWeekDays = () => {
    const date = new Date(selectedDate);
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day;
    startOfWeek.setDate(diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      days.push(day.toISOString().split('T')[0]);
    }
    return days;
  };

  const getMonthDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    // First day of the month
    const firstDay = new Date(year, month, 1);
    // Last day of the month
    const lastDay = new Date(year, month + 1, 0);
    
    // Start from the beginning of the week containing the first day
    const startDate = new Date(firstDay);
    startDate.setDate(firstDay.getDate() - firstDay.getDay());
    
    // End at the end of the week containing the last day
    const endDate = new Date(lastDay);
    endDate.setDate(lastDay.getDate() + (6 - lastDay.getDay()));
    
    const days = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      days.push({
        date: currentDate.toISOString().split('T')[0],
        day: currentDate.getDate(),
        isCurrentMonth: currentDate.getMonth() === month,
        isToday: currentDate.toDateString() === new Date().toDateString()
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return days;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1));
      return newDate;
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'apostolate': return 'bg-blue-500';
      case 'academic': return 'bg-green-500';
      case 'subcommunity': return 'bg-purple-500';
      case 'personal': return 'bg-gray-500';
      case 'community': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'apostolate': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'academic': return 'bg-green-100 text-green-800 border-green-200';
      case 'subcommunity': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'personal': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'community': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case 'routine': return <Clock className="w-3 h-3" />;
      case 'community': return <Users className="w-3 h-3" />;
      case 'academic': return <BookOpen className="w-3 h-3" />;
      case 'event': return <Calendar className="w-3 h-3" />;
      default: return <Calendar className="w-3 h-3" />;
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getScheduleByCategory = (category: string) => {
    return scheduleItems.filter(item => item.category === category || 
      (category === 'community' && item.type === 'community') ||
      (category === 'personal' && item.type === 'personal') ||
      (category === 'routine' && item.recurring === 'daily') ||
      (category === 'events' && item.recurring === 'none')
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-bold text-primary">Schedule Manager</h2>
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Loading schedule...</span>
          </div>
        </div>
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading your personalized schedule...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-primary">Schedule Manager</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your personal schedule, community activities, and important events
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
          <div className="flex gap-2">
            <Button 
              variant={viewMode === 'day' ? 'default' : 'outline'}
              onClick={() => setViewMode('day')}
              size="sm"
            >
              Day
            </Button>
            <Button 
              variant={viewMode === 'week' ? 'default' : 'outline'}
              onClick={() => setViewMode('week')}
              size="sm"
            >
              Week
            </Button>
            <Button 
              variant={viewMode === 'month' ? 'default' : 'outline'}
              onClick={() => setViewMode('month')}
              size="sm"
            >
              Month
            </Button>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto">
                <Plus className="w-4 h-4" />
                Add Item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Schedule Item</DialogTitle>
                <DialogDescription>
                  Create a new schedule item for your calendar. Fill in the required fields marked with *.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">Category *</Label>
                    <Select 
                      value={newItem.category} 
                      onValueChange={(value: any) => setNewItem({...newItem, category: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="routine">Daily Routine</SelectItem>
                        <SelectItem value="event">One-time Event</SelectItem>
                        <SelectItem value="community">Community Activity</SelectItem>
                        <SelectItem value="academic">Academic</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="type">Type *</Label>
                    <Select 
                      value={newItem.type} 
                      onValueChange={(value: any) => setNewItem({...newItem, type: value, subcommunity: value !== 'subcommunity' ? '' : newItem.subcommunity})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="personal">Personal</SelectItem>
                        <SelectItem value="academic">Academic</SelectItem>
                        <SelectItem value="apostolate">Apostolate</SelectItem>
                        <SelectItem value="subcommunity">Subcommunity</SelectItem>
                        <SelectItem value="community">Community</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={newItem.title}
                    onChange={(e) => setNewItem({...newItem, title: e.target.value})}
                    placeholder="Enter activity title"
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newItem.description}
                    onChange={(e) => setNewItem({...newItem, description: e.target.value})}
                    placeholder="Enter description (optional)"
                    className="mt-1"
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startTime">Start Time *</Label>
                    <Select 
                      value={newItem.startTime} 
                      onValueChange={(value) => setNewItem({...newItem, startTime: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {halfHourSlots.map(time => (
                          <SelectItem key={time} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="endTime">End Time *</Label>
                    <Select 
                      value={newItem.endTime} 
                      onValueChange={(value) => setNewItem({...newItem, endTime: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {halfHourSlots.map(time => (
                          <SelectItem key={time} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="recurring">Recurrence</Label>
                    <Select 
                      value={newItem.recurring} 
                      onValueChange={(value: any) => setNewItem({...newItem, recurring: value, recurringDays: value !== 'weekly' ? [] : newItem.recurringDays})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">One-time</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="priority">Priority</Label>
                    <Select 
                      value={newItem.priority} 
                      onValueChange={(value: any) => setNewItem({...newItem, priority: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {newItem.recurring === 'weekly' && (
                  <div>
                    <Label>Recurring Days *</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {weekDays.map(day => (
                        <div key={day} className="flex items-center space-x-2">
                          <Checkbox 
                            id={day}
                            checked={newItem.recurringDays.includes(day)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setNewItem({...newItem, recurringDays: [...newItem.recurringDays, day]});
                              } else {
                                setNewItem({...newItem, recurringDays: newItem.recurringDays.filter(d => d !== day)});
                              }
                            }}
                          />
                          <Label htmlFor={day} className="text-sm">{day.slice(0, 3)}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {newItem.type === 'subcommunity' && (
                  <div>
                    <Label htmlFor="subcommunity">Subcommunity *</Label>
                    <Select 
                      value={newItem.subcommunity} 
                      onValueChange={(value) => setNewItem({...newItem, subcommunity: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select subcommunity" />
                      </SelectTrigger>
                      <SelectContent>
                        {subcommunities.map(sub => (
                          <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="googleCalendarSync"
                    checked={newItem.googleCalendarSync}
                    onCheckedChange={(checked) => setNewItem({...newItem, googleCalendarSync: !!checked})}
                  />
                  <Label htmlFor="googleCalendarSync" className="text-sm">
                    Sync to Google Calendar {!googleCalendarEnabled && '(Setup required)'}
                  </Label>
                </div>

                <Button onClick={handleAddItem} className="w-full" disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Add to Schedule
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <Alert variant="destructive" className="animate-in fade-in duration-300">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50 text-green-700 animate-in fade-in duration-300">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Google Calendar Integration Status */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cloud className={`w-4 h-4 ${googleCalendarEnabled ? 'text-green-600' : 'text-gray-400'}`} />
              <span className="text-sm">Google Calendar Integration</span>
              <Badge variant={googleCalendarEnabled ? 'default' : 'secondary'} className="text-xs">
                {googleCalendarEnabled ? 'Active' : 'Not Setup'}
              </Badge>
            </div>
            {!googleCalendarEnabled && (
              <Button variant="outline" size="sm" onClick={setupGoogleCalendarSync}>
                Setup
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Schedule Tabs */}
      <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="schedule" className="gap-2">
            <Calendar className="w-4 h-4" />
            All
          </TabsTrigger>
          {user.companionType === 'lay' ? (
            <TabsTrigger value="personal" className="gap-2">
              <User className="w-4 h-4" />
              Personal
            </TabsTrigger>
          ) : (
            <TabsTrigger value="community" className="gap-2">
              <Users className="w-4 h-4" />
              Community
            </TabsTrigger>
          )}
          <TabsTrigger value="routine" className="gap-2">
            <Clock className="w-4 h-4" />
            Routine
          </TabsTrigger>
          <TabsTrigger value="events" className="gap-2">
            <CalendarDays className="w-4 h-4" />
            Events
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schedule">
          {/* Date Selector */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-2">
                  <Label htmlFor="date" className="text-sm font-medium">Select Date:</Label>
                  <Input
                    id="date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-auto"
                  />
                </div>
                <Button variant="outline" onClick={loadSchedule} size="sm" className="gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </Button>
                <div className="text-sm text-muted-foreground">
                  Total items: {scheduleItems.length}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Schedule View */}
          {viewMode === 'day' ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Daily Schedule - {new Date(selectedDate).toLocaleDateString('en', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {timeSlots.map(time => {
                    const itemsAtTime = getDaySchedule(selectedDate).filter(item => 
                      item.startTime <= time && item.endTime > time
                    );
                    
                    return (
                      <div key={time} className="flex items-start gap-4 py-2 border-b border-gray-100 last:border-0">
                        <div className="w-16 text-sm text-muted-foreground font-mono flex-shrink-0">
                          {time}
                        </div>
                        <div className="flex-1 min-w-0">
                          {itemsAtTime.map(item => (
                            <div key={item.id} className="mb-2 p-3 rounded-lg border bg-card group hover:shadow-sm transition-shadow">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${getTypeColor(item.type)}`}></div>
                                  {getCategoryIcon(item.category)}
                                  <div className="min-w-0 flex-1">
                                    <div className="font-medium truncate flex items-center gap-2">
                                      {item.title}
                                      {item.googleCalendarSync && <Cloud className="w-3 h-3 text-blue-500" />}
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                      {item.startTime} - {item.endTime}
                                      {item.subcommunity && ` • ${item.subcommunity}`}
                                      {item.recurring !== 'none' && ` • ${item.recurring}`}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Badge className={getTypeBadgeColor(item.type)} variant="outline">
                                    {item.type}
                                  </Badge>
                                  {item.priority && (
                                    <Badge className={getPriorityColor(item.priority)} variant="outline">
                                      {item.priority}
                                    </Badge>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteItem(item.id)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-50"
                                    title="Delete schedule item"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              {item.description && (
                                <p className="text-sm text-muted-foreground mt-2 pl-8">{item.description}</p>
                              )}
                            </div>
                          ))}
                          {itemsAtTime.length === 0 && (
                            <div className="text-sm text-muted-foreground/50 italic">No activities</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : viewMode === 'week' ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Weekly Schedule
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
                  {getWeekDays().map(date => {
                    const daySchedule = getDaySchedule(date);
                    const dayName = new Date(date).toLocaleDateString('en', { weekday: 'short' });
                    const dayNumber = new Date(date).getDate();
                    const isToday = date === new Date().toISOString().split('T')[0];
                    
                    return (
                      <div key={date} className={`p-3 rounded-lg border ${isToday ? 'bg-primary/10 border-primary' : 'bg-card'}`}>
                        <div className="text-center mb-3">
                          <div className="text-sm font-medium">{dayName}</div>
                          <div className={`text-lg ${isToday ? 'text-primary font-bold' : 'text-foreground'}`}>
                            {dayNumber}
                          </div>
                        </div>
                        <div className="space-y-1">
                          {daySchedule.slice(0, 4).map(item => (
                            <div key={item.id} className="text-xs p-2 rounded bg-primary/20 text-primary group relative">
                              <div className="font-medium flex items-center justify-between">
                                <span>{item.startTime}</span>
                                <div className="flex items-center gap-1">
                                  {item.googleCalendarSync && <Cloud className="w-2 h-2" />}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteItem(item.id)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-50 p-0 h-4 w-4"
                                    title="Delete schedule item"
                                  >
                                    <Trash2 className="w-2 h-2" />
                                  </Button>
                                </div>
                              </div>
                              <div className="truncate" title={item.title}>{item.title}</div>
                              {item.priority === 'high' && (
                                <div className="text-red-600 font-medium">High Priority</div>
                              )}
                            </div>
                          ))}
                          {daySchedule.length > 4 && (
                            <div className="text-xs text-muted-foreground text-center">
                              +{daySchedule.length - 4} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Monthly Schedule
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => navigateMonth('prev')}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <div className="text-lg font-semibold min-w-[140px] text-center">
                      {currentMonth.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigateMonth('next')}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-1 mb-4">
                  {monthDays.map(day => (
                    <div key={day} className="p-2 text-center text-sm font-medium text-muted-foreground">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {getMonthDays().map(({ date, day, isCurrentMonth, isToday }) => {
                    const daySchedule = getDaySchedule(date);
                    
                    return (
                      <div 
                        key={date} 
                        className={`min-h-[120px] p-2 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
                          isCurrentMonth ? 'bg-card' : 'bg-muted/20'
                        } ${isToday ? 'ring-2 ring-primary bg-primary/5' : ''}`}
                        onClick={() => setSelectedDate(date)}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className={`text-sm ${
                            isCurrentMonth 
                              ? isToday 
                                ? 'font-bold text-primary' 
                                : 'font-medium' 
                              : 'text-muted-foreground'
                          }`}>
                            {day}
                          </div>
                          {daySchedule.length > 0 && (
                            <Badge variant="secondary" className="text-xs px-1 py-0">
                              {daySchedule.length}
                            </Badge>
                          )}
                        </div>
                        <div className="space-y-1">
                          {daySchedule.slice(0, 3).map(item => (
                            <div 
                              key={item.id} 
                              className={`text-xs p-1 rounded truncate group relative ${getTypeBadgeColor(item.type).replace('border-', 'border-l-4 border-l-').replace('text-', 'text-').replace('bg-', 'bg-')}`}
                              title={`${item.title} (${item.startTime} - ${item.endTime})`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="truncate flex-1">{item.startTime} {item.title}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteItem(item.id);
                                  }}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-50 p-0 h-4 w-4 ml-1 flex-shrink-0"
                                  title="Delete schedule item"
                                >
                                  <Trash2 className="w-2 h-2" />
                                </Button>
                              </div>
                              {item.googleCalendarSync && (
                                <Cloud className="w-2 h-2 text-blue-500 mt-1" />
                              )}
                            </div>
                          ))}
                          {daySchedule.length > 3 && (
                            <div className="text-xs text-muted-foreground text-center">
                              +{daySchedule.length - 3}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="community">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Community Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-3">
                  <h3 className="font-semibold">Quick Add Community Activities</h3>
                  <div className="grid gap-2">
                    {COMMUNITY_TEMPLATES.map(template => (
                      <div key={template.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium">{template.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {template.startTime} - {template.endTime}
                            {template.recurring === 'weekly' && template.recurringDays && 
                              ` • ${template.recurringDays.join(', ')}`
                            }
                            {template.recurring === 'monthly' && ' • Monthly'}
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleAddFromTemplate(template)}
                          disabled={saving}
                          className="gap-1"
                        >
                          {template.googleCalendarSync && <Cloud className="w-3 h-3" />}
                          Add
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold">Current Community Activities</h3>
                  <div className="space-y-2">
                    {getScheduleByCategory('community').map(item => (
                      <div key={item.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium flex items-center gap-2">
                              {item.title}
                              {item.googleCalendarSync && <Cloud className="w-3 h-3 text-blue-500" />}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {item.startTime} - {item.endTime}
                              {item.recurring !== 'none' && ` • ${item.recurring}`}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            title="Delete community activity"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="personal">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Personal Schedule & Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-3">
                  <h3 className="font-semibold">Quick Add Personal Activities</h3>
                  <div className="grid gap-2">
                    {LAY_PERSONAL_TEMPLATES.map(template => (
                      <div key={template.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium">{template.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {template.startTime} - {template.endTime}
                            {template.recurring === 'weekly' && template.recurringDays && 
                              ` • ${template.recurringDays.join(', ')}`
                            }
                            {template.recurring === 'daily' && ' • Daily'}
                          </div>
                          {template.description && (
                            <div className="text-xs text-muted-foreground mt-1">{template.description}</div>
                          )}
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleAddFromTemplate(template)}
                          disabled={saving}
                          className="gap-1"
                        >
                          Add
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold">Current Personal Activities</h3>
                  <div className="space-y-2">
                    {getScheduleByCategory('personal').map(item => (
                      <div key={item.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium flex items-center gap-2">
                              {item.title}
                              {item.googleCalendarSync && <Cloud className="w-3 h-3 text-blue-500" />}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {item.startTime} - {item.endTime}
                              {item.recurring !== 'none' && ` • ${item.recurring}`}
                            </div>
                            {item.description && (
                              <div className="text-xs text-muted-foreground mt-1">{item.description}</div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            title="Delete personal activity"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {getScheduleByCategory('personal').length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        <User className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No personal activities yet.</p>
                        <p className="text-sm">Use the templates above to get started!</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="routine">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Daily Routine & Personal Timetable
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-3">
                  <h3 className="font-semibold">Quick Add Routine Activities</h3>
                  <div className="grid gap-2">
                    {PERSONAL_ROUTINE_TEMPLATES.map(template => (
                      <div key={template.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium">{template.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {template.startTime} - {template.endTime} • {template.type}
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleAddFromTemplate(template)}
                          disabled={saving}
                        >
                          Add
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold">Current Routine</h3>
                  <div className="space-y-2">
                    {getScheduleByCategory('routine').map(item => (
                      <div key={item.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium">{item.title}</div>
                            <div className="text-sm text-muted-foreground">
                              {item.startTime} - {item.endTime} • Daily
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            title="Delete routine item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5" />
                One-time Events & Special Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Add one-time events like examinations, tests, visits to friends, special appointments, and other non-recurring activities.
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold">Upcoming Events</h3>
                  <div className="space-y-2">
                    {getScheduleByCategory('events').map(item => (
                      <div key={item.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium flex items-center gap-2">
                              {item.title}
                              {item.googleCalendarSync && <Cloud className="w-3 h-3 text-blue-500" />}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {item.date} • {item.startTime} - {item.endTime}
                              {item.priority === 'high' && ' • High Priority'}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getTypeBadgeColor(item.type)} variant="outline">
                              {item.type}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteItem(item.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              title="Delete event"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        {item.description && (
                          <p className="text-sm text-muted-foreground mt-2">{item.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {scheduleItems.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Schedule Items</h3>
            <p className="text-muted-foreground mb-4 max-w-md mx-auto">
              Get started by adding community activities, setting up your daily routine, or creating one-time events.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={() => setActiveTab('community')} variant="outline" className="gap-2">
                <Users className="w-4 h-4" />
                Add Community Activities
              </Button>
              <Button onClick={() => setActiveTab('routine')} variant="outline" className="gap-2">
                <Clock className="w-4 h-4" />
                Setup Daily Routine
              </Button>
              <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Create Custom Event
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Summary Statistics */}
      {scheduleItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Schedule Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-3 rounded-lg bg-orange-50 border border-orange-200">
                <div className="text-2xl font-bold text-orange-700">
                  {scheduleItems.filter(item => item.type === 'community').length}
                </div>
                <div className="text-sm text-orange-600">Community</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-200">
                <div className="text-2xl font-bold text-blue-700">
                  {scheduleItems.filter(item => item.type === 'apostolate').length}
                </div>
                <div className="text-sm text-blue-600">Apostolates</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-50 border border-green-200">
                <div className="text-2xl font-bold text-green-700">
                  {scheduleItems.filter(item => item.type === 'academic').length}
                </div>
                <div className="text-sm text-green-600">Academic</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-purple-50 border border-purple-200">
                <div className="text-2xl font-bold text-purple-700">
                  {scheduleItems.filter(item => item.type === 'subcommunity').length}
                </div>
                <div className="text-sm text-purple-600">Subcommunity</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-gray-50 border border-gray-200">
                <div className="text-2xl font-bold text-gray-700">
                  {scheduleItems.filter(item => item.type === 'personal').length}
                </div>
                <div className="text-sm text-gray-600">Personal</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="font-bold text-lg">{scheduleItems.filter(item => item.recurring === 'daily').length}</div>
                <div className="text-sm text-muted-foreground">Daily Routines</div>
              </div>
              <div>
                <div className="font-bold text-lg">{scheduleItems.filter(item => item.recurring === 'weekly').length}</div>
                <div className="text-sm text-muted-foreground">Weekly Activities</div>
              </div>
              <div>
                <div className="font-bold text-lg">{scheduleItems.filter(item => item.googleCalendarSync).length}</div>
                <div className="text-sm text-muted-foreground">Google Calendar Synced</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
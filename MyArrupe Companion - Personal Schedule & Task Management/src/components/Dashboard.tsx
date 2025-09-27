import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Calendar, Clock, Book, Users, FileText, Bell, TrendingUp, Brain, Plus, Upload } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import { AIChat } from './AIChat';

import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ScheduleItem {
  id: string;
  title: string;
  type: 'apostolate' | 'academic' | 'subcommunity' | 'personal' | 'community';
  startTime?: string;
  endTime?: string;
  date: string;
  subcommunity?: string;
  priority?: 'high' | 'medium' | 'low';
  recurring?: string;
  recurringDays?: string[];
  instructor?: string;
  courseId?: string;
  location?: string;
  description?: string;
}

interface Course {
  id: string;
  name: string;
  code: string;
  instructor: string;
  schedule: {
    days: string[];
    startTime: string;
    endTime: string;
  };
  location?: string;
  color?: string;
}

interface AcademicEvent {
  id: string;
  title: string;
  type: string;
  date: string;
  time?: string;
  endTime?: string;
  courseId?: string;
  priority: 'low' | 'medium' | 'high';
  weight?: number;
}

interface Apostolate {
  id: string;
  name: string;
  schedule: string[];
  startTime?: string;
  endTime?: string;
  location?: string;
}

interface DashboardProps {
  userId: string;
  onNavigate?: (view: string) => void;
}

function DashboardInner({ userId, onNavigate }: DashboardProps) {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [allScheduleItems, setAllScheduleItems] = useState<ScheduleItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [academicEvents, setAcademicEvents] = useState<AcademicEvent[]>([]);
  const [apostolates, setApostolates] = useState<Apostolate[]>([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [aiInsights, setAiInsights] = useState<any>({});
  const [aiChatOpen, setAiChatOpen] = useState(false);



  useEffect(() => {
    if (userId) {
      console.log('Loading dashboard data for user:', userId);
      loadDashboardData();
      loadAIInsights();
    }
  }, [userId]);

  // Add a refresh effect that monitors localStorage changes
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // Refresh dashboard when academic data changes in localStorage
      if (e.key && (
        e.key.includes(`courses_${userId}`) || 
        e.key.includes(`academic_events_${userId}`) ||
        e.key.includes(`schedule_${userId}`) ||
        e.key.includes(`apostolates_${userId}`)
      )) {
        console.log('Detected data change, refreshing dashboard...');
        loadDashboardData();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [userId]);

  // Also add a periodic refresh to catch updates from other tabs
  useEffect(() => {
    const interval = setInterval(() => {
      // Only refresh if we have less data than expected or if it's been more than 5 minutes
      const lastRefresh = localStorage.getItem(`dashboard_last_refresh_${userId}`);
      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000;
      
      if (!lastRefresh || (now - parseInt(lastRefresh)) > fiveMinutes) {
        console.log('Periodic dashboard refresh...');
        loadDashboardData();
        localStorage.setItem(`dashboard_last_refresh_${userId}`, now.toString());
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [userId]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const allItems: ScheduleItem[] = [];

      // Load main schedule
      try {
        const scheduleResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        });

        if (scheduleResponse.ok) {
          const scheduleData = await scheduleResponse.json();
          if (Array.isArray(scheduleData)) {
            allItems.push(...scheduleData);
          }
        } else {
          console.log('Failed to load main schedule, trying localStorage fallback');
          // Try localStorage fallback
          const localSchedule = localStorage.getItem(`schedule_${userId}`);
          if (localSchedule) {
            try {
              const parsed = JSON.parse(localSchedule);
              if (Array.isArray(parsed)) {
                allItems.push(...parsed);
              }
            } catch (parseError) {
              console.log('Error parsing local schedule:', parseError);
            }
          }
        }
      } catch (error) {
        console.log('Error loading main schedule, trying localStorage fallback:', error);
        const localSchedule = localStorage.getItem(`schedule_${userId}`);
        if (localSchedule) {
          try {
            const parsed = JSON.parse(localSchedule);
            if (Array.isArray(parsed)) {
              allItems.push(...parsed);
            }
          } catch (parseError) {
            console.log('Error parsing local schedule:', parseError);
          }
        }
      }

      // Load courses and convert to schedule items - Enhanced with localStorage fallback
      try {
        const coursesResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/courses/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        });

        let coursesData = [];
        if (coursesResponse.ok) {
          try {
            coursesData = await coursesResponse.json();
            if (!Array.isArray(coursesData)) {
              coursesData = [];
            }
          } catch (parseError) {
            console.log('Error parsing courses response:', parseError);
            coursesData = [];
          }
        } else {
          console.log('Backend courses failed, trying localStorage fallback');
          const localCourses = localStorage.getItem(`courses_${userId}`);
          if (localCourses) {
            try {
              coursesData = JSON.parse(localCourses);
              if (!Array.isArray(coursesData)) {
                coursesData = [];
              }
            } catch (parseError) {
              console.log('Error parsing local courses:', parseError);
              coursesData = [];
            }
          }
        }

        // Set courses data
        setCourses(coursesData);
        console.log(`Loaded ${coursesData.length} courses for dashboard`);
        
        // Convert courses to schedule items with better error handling
        if (coursesData.length > 0) {
          coursesData.forEach((course: any) => {
            try {
              // Handle different course data structures (from backend vs localStorage)
              const courseSchedule = course.schedule || {};
              const scheduleDays = courseSchedule.days || [];
              const startTime = courseSchedule.startTime || course.startTime;
              const endTime = courseSchedule.endTime || course.endTime;

              if (Array.isArray(scheduleDays) && scheduleDays.length > 0 && startTime) {
                scheduleDays.forEach(day => {
                  try {
                    const nextDate = getNextDateForDay(day);
                    allItems.push({
                      id: `course-${course.id}-${day}`,
                      title: `${course.code || course.name} - ${course.name || course.title}`,
                      type: 'academic',
                      date: nextDate,
                      startTime: startTime,
                      endTime: endTime,
                      location: course.location,
                      instructor: course.instructor,
                      courseId: course.id,
                      recurring: 'weekly',
                      recurringDays: [day],
                      description: `Instructor: ${course.instructor || 'TBA'}`
                    });
                  } catch (dayError) {
                    console.log('Error processing course day:', dayError, course, day);
                  }
                });
              }
            } catch (courseError) {
              console.log('Error processing course:', courseError, course);
            }
          });
        }
      } catch (error) {
        console.log('Error loading courses, trying localStorage fallback:', error);
        const localCourses = localStorage.getItem(`courses_${userId}`);
        if (localCourses) {
          try {
            const coursesData = JSON.parse(localCourses);
            if (Array.isArray(coursesData)) {
              setCourses(coursesData);
              console.log(`Loaded ${coursesData.length} courses from localStorage`);
              // Process courses for schedule items
              coursesData.forEach((course: any) => {
                try {
                  const courseSchedule = course.schedule || {};
                  const scheduleDays = courseSchedule.days || [];
                  const startTime = courseSchedule.startTime || course.startTime;
                  const endTime = courseSchedule.endTime || course.endTime;

                  if (Array.isArray(scheduleDays) && scheduleDays.length > 0 && startTime) {
                    scheduleDays.forEach(day => {
                      const nextDate = getNextDateForDay(day);
                      allItems.push({
                        id: `course-${course.id}-${day}`,
                        title: `${course.code || course.name} - ${course.name || course.title}`,
                        type: 'academic',
                        date: nextDate,
                        startTime: startTime,
                        endTime: endTime,
                        location: course.location,
                        instructor: course.instructor,
                        courseId: course.id,
                        recurring: 'weekly',
                        recurringDays: [day],
                        description: `Instructor: ${course.instructor || 'TBA'}`
                      });
                    });
                  }
                } catch (courseError) {
                  console.log('Error processing local course:', courseError, course);
                }
              });
            } else {
              setCourses([]);
            }
          } catch (parseError) {
            console.log('Error parsing local courses:', parseError);
            setCourses([]);
          }
        } else {
          setCourses([]);
        }
      }

      // Load academic events with localStorage fallback
      try {
        const eventsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/academic-events/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        });

        let eventsData = [];
        if (eventsResponse.ok) {
          try {
            eventsData = await eventsResponse.json();
            if (!Array.isArray(eventsData)) {
              eventsData = [];
            }
          } catch (parseError) {
            console.log('Error parsing events response:', parseError);
            eventsData = [];
          }
        } else {
          console.log('Backend events failed, trying localStorage fallback');
          const localEvents = localStorage.getItem(`academic_events_${userId}`);
          if (localEvents) {
            try {
              eventsData = JSON.parse(localEvents);
              if (!Array.isArray(eventsData)) {
                eventsData = [];
              }
            } catch (parseError) {
              console.log('Error parsing local events:', parseError);
              eventsData = [];
            }
          }
        }

        setAcademicEvents(eventsData);
        console.log(`Loaded ${eventsData.length} academic events for dashboard`);
        
        // Convert academic events to schedule items with better error handling
        if (eventsData.length > 0) {
          eventsData.forEach((event: any) => {
            try {
              allItems.push({
                id: `event-${event.id}`,
                title: event.title || 'Academic Event',
                type: 'academic',
                date: event.date || event.dueDate,
                startTime: event.time || event.startTime || '09:00',
                endTime: event.endTime,
                priority: event.priority,
                courseId: event.courseId,
                description: `Academic Event: ${event.type || 'Event'}`
              });
            } catch (eventError) {
              console.log('Error processing academic event:', eventError, event);
            }
          });
        }
      } catch (error) {
        console.log('Error loading academic events, trying localStorage fallback:', error);
        const localEvents = localStorage.getItem(`academic_events_${userId}`);
        if (localEvents) {
          try {
            const eventsData = JSON.parse(localEvents);
            if (Array.isArray(eventsData)) {
              setAcademicEvents(eventsData);
              console.log(`Loaded ${eventsData.length} academic events from localStorage`);
              eventsData.forEach((event: any) => {
                try {
                  allItems.push({
                    id: `event-${event.id}`,
                    title: event.title || 'Academic Event',
                    type: 'academic',
                    date: event.date || event.dueDate,
                    startTime: event.time || event.startTime || '09:00',
                    endTime: event.endTime,
                    priority: event.priority,
                    courseId: event.courseId,
                    description: `Academic Event: ${event.type || 'Event'}`
                  });
                } catch (eventError) {
                  console.log('Error processing local academic event:', eventError, event);
                }
              });
            } else {
              setAcademicEvents([]);
            }
          } catch (parseError) {
            console.log('Error parsing local academic events:', parseError);
            setAcademicEvents([]);
          }
        } else {
          setAcademicEvents([]);
        }
      }

      // Load apostolates and convert to schedule items
      try {
        const apostolatesResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/apostolates/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        });

        if (apostolatesResponse.ok) {
          const apostolatesData = await apostolatesResponse.json();
          if (Array.isArray(apostolatesData)) {
            setApostolates(apostolatesData);
            
            // Convert apostolates to schedule items
            apostolatesData.forEach((apostolate: Apostolate) => {
              if (apostolate.schedule.length > 0) {
                apostolate.schedule.forEach(day => {
                  const nextDate = getNextDateForDay(day);
                  allItems.push({
                    id: `apostolate-${apostolate.id}-${day}`,
                    title: apostolate.name,
                    type: 'apostolate',
                    date: nextDate,
                    startTime: apostolate.startTime || '09:00',
                    endTime: apostolate.endTime,
                    location: apostolate.location,
                    recurring: 'weekly',
                    recurringDays: [day],
                    description: 'Apostolate Service'
                  });
                });
              }
            });
          }
        } else {
          setApostolates([]);
        }
      } catch (error) {
        console.log('Error loading apostolates:', error);
        setApostolates([]);
      }

      // Load notifications (optional)
      try {
        const notificationsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/notifications/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        });

        if (notificationsResponse.ok) {
          const notificationsData = await notificationsResponse.json();
          setNotifications(Array.isArray(notificationsData) ? notificationsData : []);
        } else {
          setNotifications([]);
        }
      } catch (error) {
        console.log('Notifications not available:', error);
        setNotifications([]);
      }

      // Remove duplicates and set all schedule items
      const uniqueItems = allItems.filter((item, index, self) => 
        index === self.findIndex(t => t.id === item.id)
      );
      
      console.log(`Dashboard loaded total: ${uniqueItems.length} schedule items (${courses.length} courses, ${academicEvents.length} events, ${apostolates.length} apostolates)`);
      setAllScheduleItems(uniqueItems);

    } catch (error) {
      console.error('Critical error loading dashboard data:', error);
      
      // Try to load everything from localStorage as final fallback
      try {
        const localCourses = localStorage.getItem(`courses_${userId}`);
        const localEvents = localStorage.getItem(`academic_events_${userId}`);
        const localApostolates = localStorage.getItem(`apostolates_${userId}`);
        const localSchedule = localStorage.getItem(`schedule_${userId}`);
        
        const fallbackItems: ScheduleItem[] = [];
        
        if (localCourses) {
          const coursesData = JSON.parse(localCourses);
          if (Array.isArray(coursesData)) {
            setCourses(coursesData);
            console.log(`Loaded ${coursesData.length} courses from localStorage fallback`);
          }
        }
        
        if (localEvents) {
          const eventsData = JSON.parse(localEvents);
          if (Array.isArray(eventsData)) {
            setAcademicEvents(eventsData);
            console.log(`Loaded ${eventsData.length} events from localStorage fallback`);
          }
        }
        
        if (localApostolates) {
          const apostolatesData = JSON.parse(localApostolates);
          if (Array.isArray(apostolatesData)) {
            setApostolates(apostolatesData);
            console.log(`Loaded ${apostolatesData.length} apostolates from localStorage fallback`);
          }
        }
        
        if (localSchedule) {
          const scheduleData = JSON.parse(localSchedule);
          if (Array.isArray(scheduleData)) {
            fallbackItems.push(...scheduleData);
            console.log(`Loaded ${scheduleData.length} schedule items from localStorage fallback`);
          }
        }
        
        setAllScheduleItems(fallbackItems);
        
      } catch (fallbackError) {
        console.error('Fallback data loading also failed:', fallbackError);
        // Set empty arrays as last resort
        setAllScheduleItems([]);
        setCourses([]);
        setAcademicEvents([]);
        setApostolates([]);
        setNotifications([]);
      }
    }
    setLoading(false);
  };

  const loadAIInsights = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-insights/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const insights = await response.json();
        setAiInsights(insights);
      }
    } catch (error) {
      console.log('AI insights not available:', error);
      setAiInsights({});
    }
  };

  const getNextDateForDay = (dayName: string) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = new Date();
    const targetDay = days.indexOf(dayName);
    const todayDay = today.getDay();
    
    let daysToAdd = targetDay - todayDay;
    if (daysToAdd <= 0) daysToAdd += 7;
    
    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + daysToAdd);
    return nextDate.toISOString().split('T')[0];
  };

  const handleQuickAction = (action: string) => {
    if (action === 'ai-assistant') {
      setAiChatOpen(true);
      return;
    }

    if (action === 'refresh') {
      loadDashboardData();
      return;
    }

    if (onNavigate) {
      switch (action) {
        case 'add-task':
          onNavigate('schedule');
          break;
        case 'subcommunity':
          onNavigate('subcommunity');
          break;
        case 'academics':
          onNavigate('academics');
          break;
        case 'upload-doc':
          onNavigate('documents');
          break;
        default:
          console.log('Unknown action:', action);
      }
    }
  };

  const closeAIChat = () => {
    setAiChatOpen(false);
  };

  const getWeekDays = (date: Date) => {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day;
    startOfWeek.setDate(diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const weekDays = getWeekDays(currentWeek);

  const getTodayItems = () => {
    const today = new Date().toISOString().split('T')[0];
    return allScheduleItems.filter(item => {
      if (item.date === today) return true;
      
      // Handle recurring items
      if (item.recurring === 'daily') return true;
      if (item.recurring === 'weekly') {
        const dayName = new Date(today).toLocaleDateString('en', { weekday: 'long' });
        return item.recurringDays?.includes(dayName) || false;
      }
      
      return false;
    });
  };

  const getUpcomingItems = () => {
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    
    return allScheduleItems.filter(item => {
      const itemDate = new Date(item.date);
      return itemDate > today && itemDate <= nextWeek;
    });
  };

  const getItemsForDay = (day: Date) => {
    const dayStr = day.toISOString().split('T')[0];
    return allScheduleItems.filter(item => {
      if (item.date === dayStr) return true;
      if (item.recurring === 'daily') return true;
      if (item.recurring === 'weekly') {
        const dayName = day.toLocaleDateString('en', { weekday: 'long' });
        return item.recurringDays?.includes(dayName) || false;
      }
      return false;
    });
  };

  const getTaskTypeColor = (type: string) => {
    switch (type) {
      case 'apostolate': return 'bg-primary/10 text-primary border-primary/20';
      case 'academic': return 'bg-green-50 text-green-700 border-green-200';
      case 'subcommunity': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'personal': return 'bg-gray-50 text-gray-700 border-gray-200';
      case 'community': return 'bg-orange-50 text-orange-700 border-orange-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return 'border-l-4 border-l-red-500';
      case 'medium': return 'border-l-4 border-l-yellow-500';
      case 'low': return 'border-l-4 border-l-green-500';
      default: return '';
    }
  };

  const todayItems = getTodayItems();
  const upcomingItems = getUpcomingItems();

  if (loading) {
    return (
      <div className="space-y-4 md:space-y-6 p-1">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-3xl font-bold text-primary">MyArrupeCompanion</h1>
            <p className="text-muted-foreground text-sm md:text-base">Loading your personalized dashboard...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-0 pb-2">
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
    <div className="space-y-4 md:space-y-6 p-1">
      {/* AI Chat Modal */}
      <AIChat 
        userId={userId} 
        isOpen={aiChatOpen}
        onClose={closeAIChat}
        context="general"
        initialPrompt=""
      />

      {/* Header - Mobile Optimized */}
      <div className="flex flex-col gap-3 md:gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl md:text-3xl font-bold text-primary truncate">
              MyArrupeCompanion
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Your personal assistant for schedule and task management
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {notifications.length > 0 && (
              <Badge variant="destructive" className="gap-1 text-xs">
                <Bell className="w-3 h-3" />
                {notifications.length}
              </Badge>
            )}
            <Button 
              variant="outline" 
              className="gap-2" 
              onClick={loadDashboardData} 
              size="sm"
            >
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

          </div>
        </div>

        {/* Notifications - Mobile Optimized */}
        {notifications.length > 0 && (
          <Alert className="border-amber-200 bg-amber-50">
            <Bell className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-sm text-amber-800">
              You have {notifications.length} notification{notifications.length > 1 ? 's' : ''} for today. 
              Check your schedule below.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Overview Cards - Mobile Optimized */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
        <Card className="hover:shadow-md transition-all duration-200 hover:scale-105 card-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-primary">Today's Items</CardTitle>
            <Calendar className="h-3 w-3 md:h-4 md:w-4 text-primary/60" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-primary">{todayItems.length}</div>
            <p className="text-xs text-muted-foreground">
              {todayItems.length === 0 ? 'No items' : 'tasks today'}
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-all duration-200 hover:scale-105 card-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-primary">Upcoming</CardTitle>
            <Clock className="h-3 w-3 md:h-4 md:w-4 text-primary/60" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-primary">{upcomingItems.length}</div>
            <p className="text-xs text-muted-foreground">
              next 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-all duration-200 hover:scale-105 card-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-primary">Courses</CardTitle>
            <Book className="h-3 w-3 md:h-4 md:w-4 text-primary/60" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-primary">{courses.length}</div>
            <p className="text-xs text-muted-foreground">
              active courses
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-all duration-200 hover:scale-105 card-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-primary">Apostolates</CardTitle>
            <Users className="h-3 w-3 md:h-4 md:w-4 text-primary/60" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-primary">{apostolates.length}</div>
            <p className="text-xs text-muted-foreground">
              service commitments
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-all duration-200 hover:scale-105 card-elegant col-span-2 sm:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-primary">AI Assistant</CardTitle>
            <Brain className="h-3 w-3 md:h-4 md:w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-green-600">Active</div>
            <p className="text-xs text-muted-foreground">
              Learning patterns
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions - Mobile Optimized */}
      <Card className="card-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
            <Button 
              variant="outline" 
              className="h-16 md:h-20 flex-col gap-1 md:gap-2 hover:bg-primary/5 hover:border-primary hover:scale-105 transition-all duration-200 text-xs md:text-sm"
              onClick={() => handleQuickAction('add-task')}
            >
              <Calendar className="w-5 h-5 md:w-6 md:h-6 text-primary" />
              <span>Add Task</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 md:h-20 flex-col gap-1 md:gap-2 hover:bg-primary/5 hover:border-primary hover:scale-105 transition-all duration-200 text-xs md:text-sm"
              onClick={() => handleQuickAction('academics')}
            >
              <Book className="w-5 h-5 md:w-6 md:h-6 text-primary" />
              <span>Academics</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 md:h-20 flex-col gap-1 md:gap-2 hover:bg-primary/5 hover:border-primary hover:scale-105 transition-all duration-200 text-xs md:text-sm"
              onClick={() => handleQuickAction('subcommunity')}
            >
              <Users className="w-5 h-5 md:w-6 md:h-6 text-primary" />
              <span>Subcommunity</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 md:h-20 flex-col gap-1 md:gap-2 hover:bg-primary/5 hover:border-primary hover:scale-105 transition-all duration-200 text-xs md:text-sm"
              onClick={() => handleQuickAction('upload-doc')}
            >
              <Upload className="w-5 h-5 md:w-6 md:h-6 text-primary" />
              <span>Upload Docs</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 md:h-20 flex-col gap-1 md:gap-2 hover:bg-primary/5 hover:border-primary hover:scale-105 transition-all duration-200 text-xs md:text-sm col-span-2 sm:col-span-1"
              onClick={() => handleQuickAction('ai-assistant')}
            >
              <Brain className="w-5 h-5 md:w-6 md:h-6 text-primary" />
              <span>AI Assistant</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Weekly Overview - Mobile Optimized */}
      <Card className="card-elegant">
        <CardHeader>
          <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-primary">
              <Calendar className="w-4 h-4 md:w-5 md:h-5" />
              Weekly Overview
            </div>
            <Badge variant="secondary" className="text-xs w-fit">
              {allScheduleItems.length} total items
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 md:gap-2">
            {weekDays.map((day, index) => {
              const dayItems = getItemsForDay(day);
              const isToday = day.toDateString() === new Date().toDateString();
              
              return (
                <div 
                  key={index} 
                  className={`p-2 md:p-3 rounded-lg border transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-105 ${
                    isToday ? 'bg-primary/10 border-primary shadow-sm' : 'bg-card hover:bg-primary/5'
                  }`}
                  onClick={() => onNavigate && onNavigate('schedule')}
                >
                  <div className="text-center mb-2">
                    <div className="text-xs font-medium text-primary">
                      {day.toLocaleDateString('en', { weekday: 'short' })}
                    </div>
                    <div className={`text-sm md:text-lg ${isToday ? 'text-primary font-bold' : 'text-foreground'}`}>
                      {day.getDate()}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {dayItems.slice(0, 2).map((item, idx) => {
                      return (
                        <div key={idx} className={`text-xs p-1 rounded border ${getTaskTypeColor(item.type)} truncate`}>
                          <div className="flex items-center gap-1">
                            <span className="font-medium text-xs">{item.startTime || '⏰'}</span>
                            <span className="truncate text-xs">{item.title}</span>
                          </div>
                        </div>
                      );
                    })}
                    {dayItems.length > 2 && (
                      <div className="text-xs text-primary font-medium text-center py-0.5">
                        +{dayItems.length - 2} more
                      </div>
                    )}
                    {dayItems.length === 0 && (
                      <div className="text-xs text-muted-foreground text-center py-1">
                        No items
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Today's Schedule Details - Mobile Optimized */}
      {todayItems.length > 0 && (
        <Card className="card-elegant">
          <CardHeader>
            <CardTitle className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-2 text-primary">
                <Clock className="w-4 h-4 md:w-5 md:h-5" />
                Today's Schedule
              </div>
              <Badge variant="secondary" className="text-xs w-fit">
                {todayItems.length} items
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todayItems
                .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
                .map(item => (
                <div 
                  key={item.id} 
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border hover:shadow-md transition-all duration-200 hover:scale-[1.02] ${getPriorityColor(item.priority)}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="text-sm font-medium text-primary flex-shrink-0">
                      {item.startTime || 'All day'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate text-sm md:text-base">{item.title}</div>
                      <div className="text-xs md:text-sm text-muted-foreground">
                        {item.location && `📍 ${item.location}`}
                        {item.instructor && ` • ${item.instructor}`}
                        {item.subcommunity && ` • ${item.subcommunity}`}
                        {item.recurring && item.recurring !== 'none' && ` • ${item.recurring}`}
                      </div>
                    </div>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-xs mt-2 sm:mt-0 w-fit ${getTaskTypeColor(item.type)} border-0`}
                  >
                    {item.type}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Insights - Mobile Optimized */}
      {aiInsights && Object.keys(aiInsights).length > 0 && (
        <Card className="border-primary/20 bg-primary/5 card-elegant">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Brain className="w-4 h-4 md:w-5 md:h-5" />
              AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-primary">{aiInsights.data_points || 0}</div>
                <div className="text-xs text-primary/70">Data Points</div>
              </div>
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-primary">{aiInsights.patterns_identified || 0}</div>
                <div className="text-xs text-primary/70">Patterns Found</div>
              </div>
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-primary">{aiInsights.peak_productivity_hour || 'N/A'}</div>
                <div className="text-xs text-primary/70">Peak Hour</div>
              </div>
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-primary">{aiInsights.consistency_score || 'N/A'}</div>
                <div className="text-xs text-primary/70">Consistency</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}



      {/* Smart Features Section - Mobile Optimized */}
      <Card className="card-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Brain className="w-4 h-4 md:w-5 md:h-5" />
            Smart Features
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="w-4 h-4 text-primary" />
                <h4 className="font-medium text-primary">AI Schedule Optimization</h4>
              </div>
              <p className="text-xs md:text-sm text-muted-foreground">
                Automatically optimize your schedule based on your patterns and preferences.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <h4 className="font-medium text-green-700">Productivity Insights</h4>
              </div>
              <p className="text-xs md:text-sm text-muted-foreground">
                Track your productivity patterns and get personalized recommendations.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-gradient-to-r from-purple-50 to-violet-50 border border-purple-200 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2 mb-2">
                <Bell className="w-4 h-4 text-purple-600" />
                <h4 className="font-medium text-purple-700">Smart Notifications</h4>
              </div>
              <p className="text-xs md:text-sm text-muted-foreground">
                Get intelligent reminders based on your schedule and priorities.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Error boundary wrapper for Dashboard
export function Dashboard({ userId, onNavigate }: DashboardProps) {
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // Reset error state when userId changes
    setHasError(false);
    setErrorMessage('');
  }, [userId]);

  if (hasError) {
    return (
      <div className="space-y-4 md:space-y-6 p-1">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-3xl font-bold text-primary">MyArrupeCompanion</h1>
            <p className="text-muted-foreground text-sm md:text-base">Something went wrong with the dashboard</p>
          </div>
        </div>
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Dashboard Error: {errorMessage}
          </AlertDescription>
        </Alert>
        <Button 
          onClick={() => {
            setHasError(false);
            setErrorMessage('');
          }}
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </Button>
      </div>
    );
  }

  try {
    return <DashboardInner userId={userId} onNavigate={onNavigate} />;
  } catch (error) {
    console.error('Dashboard render error:', error);
    setHasError(true);
    setErrorMessage(error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}
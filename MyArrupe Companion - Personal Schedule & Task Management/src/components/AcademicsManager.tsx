import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Alert, AlertDescription } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { AIChat } from './AIChat';
import { 
  Book, 
  Calendar, 
  Target, 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  GraduationCap,
  FileText,
  PenTool,
  Presentation,
  Brain,
  TrendingUp,
  Star,
  Award,
  RefreshCw,
  Info,
  Lightbulb,
  Zap,
  Users,
  BookOpen,
  Calculator,
  Globe,
  Microscope,
  Palette,
  Music,
  Activity,
  ChevronRight,
  ChevronDown,
  Filter,
  Search,
  Download,
  Upload,
  Play,
  Pause,
  Square,
  Timer,
  BarChart3,
  Link,
  ExternalLink,
  Folder,
  Tag,
  ArrowRight,
  TrendingDown,
  Focus,
  Coffee,
  BookmarkPlus,
  Eye,
  Share,
  Copy,
  Heart,
  Settings,
  MoreHorizontal,
  MessageSquare,
  Sparkles,
  HelpCircle,
  Rocket,
  CheckSquare
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface CourseAssignment {
  id: string;
  courseId: string;
  title: string;
  type: 'assignment' | 'paper' | 'quiz' | 'test' | 'project' | 'final-exam';
  totalPoints: number;
  earnedPoints?: number;
  weight: number; // percentage of final grade (0-100)
  dueDate?: string;
  completed: boolean;
  createdAt: string;
}

interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  grade?: string;
  gradePoints?: number;
  semester: string;
  status: 'current' | 'completed' | 'planned';
  instructor?: string;
  description?: string;
  assignments?: CourseAssignment[];
  finalExamScore?: number;
  finalExamWeight?: number;
  createdAt: string;
  updatedAt: string;
}

interface AcademicEvent {
  id: string;
  title: string;
  description: string;
  type: 'exam' | 'test' | 'quiz' | 'assignment' | 'paper' | 'presentation' | 'project' | 'lab' | 'seminar' | 'other';
  subject: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'upcoming' | 'in-progress' | 'completed' | 'overdue';
  estimatedHours: number;
  actualHours?: number;
  grade?: string;
  notes: string;
  reminders: string[];
  createdAt: string;
  updatedAt: string;
}

interface AcademicGoal {
  id: string;
  title: string;
  description: string;
  category: 'gpa' | 'skill' | 'research' | 'career' | 'personal' | 'academic' | 'extracurricular';
  targetDate: string;
  priority: 'low' | 'medium' | 'high';
  status: 'not-started' | 'in-progress' | 'completed' | 'paused';
  progress: number;
  milestones: string[];
  completedMilestones: string[];
  resources: string[];
  notes: string;
  isRecommended: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StudySession {
  id: string;
  title: string;
  subject: string;
  plannedDuration: number; // minutes
  actualDuration: number; // minutes
  startTime: string;
  endTime?: string;
  status: 'planned' | 'active' | 'paused' | 'completed' | 'cancelled';
  breaks: number;
  productivity: number; // 1-5 scale
  notes: string;
  tags: string[];
  createdAt: string;
  completedAt?: string;
}

interface StudyResource {
  id: string;
  title: string;
  description: string;
  type: 'book' | 'website' | 'video' | 'document' | 'note' | 'course' | 'tool' | 'other';
  url?: string;
  subject: string;
  tags: string[];
  priority: 'low' | 'medium' | 'high';
  rating: number; // 1-5 scale
  isPublic: boolean;
  isFavorite: boolean;
  addedBy: string;
  notes: string;
  createdAt: string;
  lastAccessed?: string;
}

interface AcademicsManagerProps {
  userId: string;
}

function AcademicsManagerInner({ userId }: AcademicsManagerProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [events, setEvents] = useState<AcademicEvent[]>([]);
  const [goals, setGoals] = useState<AcademicGoal[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [studyResources, setStudyResources] = useState<StudyResource[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [saveMessage, setSaveMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  // AI Chat state
  const [showAIChat, setShowAIChat] = useState(false);
  const [aiChatContext, setAiChatContext] = useState<'academic' | 'schedule' | 'general'>('academic');
  const [aiInitialPrompt, setAiInitialPrompt] = useState('');
  
  // Course form state
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({
    code: '',
    name: '',
    credits: 3,
    grade: '',
    semester: '',
    status: 'current' as Course['status'],
    instructor: '',
    description: ''
  });

  // Course detail state
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showCourseDetail, setShowCourseDetail] = useState(false);
  
  // Assignment form state
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<string | null>(null);
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    type: 'assignment' as CourseAssignment['type'],
    totalPoints: 100,
    earnedPoints: 0,
    weight: 10,
    dueDate: '',
    completed: false
  });
  
  // Event form state
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    type: 'assignment' as AcademicEvent['type'],
    subject: '',
    dueDate: '',
    priority: 'medium' as AcademicEvent['priority'],
    estimatedHours: 2,
    notes: ''
  });

  // Goal form state
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<string | null>(null);
  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    category: 'academic' as AcademicGoal['category'],
    targetDate: '',
    priority: 'medium' as AcademicGoal['priority'],
    milestones: [''],
    resources: [''],
    notes: ''
  });

  // Study session state
  const [currentSession, setCurrentSession] = useState<StudySession | null>(null);
  const [sessionTimer, setSessionTimer] = useState(0); // seconds
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    title: '',
    subject: '',
    plannedDuration: 25, // Pomodoro default
    tags: ['']
  });

  // Resource form state
  const [showResourceForm, setShowResourceForm] = useState(false);
  const [editingResource, setEditingResource] = useState<string | null>(null);
  const [resourceForm, setResourceForm] = useState({
    title: '',
    description: '',
    type: 'website' as StudyResource['type'],
    url: '',
    subject: '',
    tags: [''],
    priority: 'medium' as StudyResource['priority'],
    notes: ''
  });

  // UI state
  const [eventFilter, setEventFilter] = useState('all');
  const [goalFilter, setGoalFilter] = useState('all');
  const [resourceFilter, setResourceFilter] = useState('all');
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);
  const [expandedResource, setExpandedResource] = useState<string | null>(null);
  const [showRecommendedGoals, setShowRecommendedGoals] = useState(false);
  
  // Timer ref
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (userId) {
      console.log('AcademicsManager initializing for user:', userId);
      setError(null);
      loadAcademicData();
    }
  }, [userId]);

  // Error boundary-like error handling
  const handleError = (error: any, context: string) => {
    console.error(`Error in ${context}:`, error);
    setError(`Error in ${context}: ${error.message || 'Unknown error'}`);
    
    // Don't let errors break the entire component
    return false;
  };

  useEffect(() => {
    // Load active session on component mount
    const savedSession = localStorage.getItem(`active_session_${userId}`);
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession);
        setCurrentSession(session);
        if (session.status === 'active') {
          const elapsed = Math.floor((Date.now() - new Date(session.startTime).getTime()) / 1000);
          setSessionTimer(elapsed);
          setIsSessionActive(true);
        }
      } catch (error) {
        console.log('Error loading saved session:', error);
        localStorage.removeItem(`active_session_${userId}`);
      }
    }
  }, [userId]);

  useEffect(() => {
    if (isSessionActive && currentSession) {
      timerRef.current = setInterval(() => {
        setSessionTimer(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isSessionActive, currentSession]);

  const loadAcademicData = async () => {
    console.log('Loading academic data for user:', userId);
    setLoading(true);
    setError(null);
    
    try {
      // Try to load from backend with enhanced error handling
      const [coursesResponse, eventsResponse, goalsResponse, sessionsResponse, resourcesResponse] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/courses/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }).catch((error) => {
          console.log('Courses fetch failed:', error);
          return null;
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/academic-events/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }).catch((error) => {
          console.log('Events fetch failed:', error);
          return null;
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/academic-goals/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }).catch((error) => {
          console.log('Goals fetch failed:', error);
          return null;
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/study-sessions/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }).catch((error) => {
          console.log('Sessions fetch failed:', error);
          return null;
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/study-resources/${userId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }).catch((error) => {
          console.log('Resources fetch failed:', error);
          return null;
        })
      ]);

      // Load courses with enhanced error handling and validation
      let coursesLoaded = false;
      if (coursesResponse && coursesResponse.ok) {
        try {
          const coursesData = await coursesResponse.json();
          if (Array.isArray(coursesData)) {
            setCourses(coursesData);
            coursesLoaded = true;
            console.log(`Loaded ${coursesData.length} courses from backend`);
          } else {
            console.warn('Courses data is not an array:', coursesData);
            setCourses([]);
          }
        } catch (error) {
          console.error('Error parsing courses data from backend:', error);
          setCourses([]);
        }
      }

      // Fallback to localStorage if backend failed
      if (!coursesLoaded) {
        console.log('Attempting to load courses from localStorage...');
        const localCourses = localStorage.getItem(`courses_${userId}`);
        if (localCourses) {
          try {
            const parsedCourses = JSON.parse(localCourses);
            if (Array.isArray(parsedCourses)) {
              setCourses(parsedCourses);
              console.log(`Loaded ${parsedCourses.length} courses from localStorage`);
            } else {
              console.warn('Local courses data is not an array:', parsedCourses);
              setCourses([]);
            }
          } catch (error) {
            console.error('Error parsing local courses data:', error);
            setCourses([]);
          }
        } else {
          console.log('No local courses data found, starting with empty array');
          setCourses([]);
        }
      }

      // Load events with error handling
      if (eventsResponse && eventsResponse.ok) {
        try {
          const eventsData = await eventsResponse.json();
          setEvents(Array.isArray(eventsData) ? eventsData : []);
        } catch (error) {
          console.log('Error parsing events data:', error);
          setEvents(generateSampleEvents());
        }
      } else {
        const localEvents = localStorage.getItem(`academic_events_${userId}`);
        if (localEvents) {
          try {
            setEvents(JSON.parse(localEvents));
          } catch (error) {
            console.log('Error parsing local events data:', error);
            setEvents(generateSampleEvents());
          }
        } else {
          setEvents(generateSampleEvents());
        }
      }

      // Load goals with error handling
      if (goalsResponse && goalsResponse.ok) {
        try {
          const goalsData = await goalsResponse.json();
          setGoals(Array.isArray(goalsData) ? goalsData : []);
        } catch (error) {
          console.log('Error parsing goals data:', error);
          setGoals(generateSampleGoals());
        }
      } else {
        const localGoals = localStorage.getItem(`academic_goals_${userId}`);
        if (localGoals) {
          try {
            setGoals(JSON.parse(localGoals));
          } catch (error) {
            console.log('Error parsing local goals data:', error);
            setGoals(generateSampleGoals());
          }
        } else {
          setGoals(generateSampleGoals());
        }
      }

      // Load study sessions with error handling
      if (sessionsResponse && sessionsResponse.ok) {
        try {
          const sessionsData = await sessionsResponse.json();
          setStudySessions(Array.isArray(sessionsData) ? sessionsData : []);
        } catch (error) {
          console.log('Error parsing sessions data:', error);
          setStudySessions([]);
        }
      } else {
        const localSessions = localStorage.getItem(`study_sessions_${userId}`);
        if (localSessions) {
          try {
            setStudySessions(JSON.parse(localSessions));
          } catch (error) {
            console.log('Error parsing local sessions data:', error);
            setStudySessions([]);
          }
        } else {
          setStudySessions([]);
        }
      }

      // Load study resources with error handling
      if (resourcesResponse && resourcesResponse.ok) {
        try {
          const resourcesData = await resourcesResponse.json();
          setStudyResources(Array.isArray(resourcesData) ? resourcesData : []);
        } catch (error) {
          console.log('Error parsing resources data:', error);
          setStudyResources(generateSampleResources());
        }
      } else {
        const localResources = localStorage.getItem(`study_resources_${userId}`);
        if (localResources) {
          try {
            setStudyResources(JSON.parse(localResources));
          } catch (error) {
            console.log('Error parsing local resources data:', error);
            setStudyResources(generateSampleResources());
          }
        } else {
          setStudyResources(generateSampleResources());
        }
      }

    } catch (error) {
      console.error('Critical error loading academic data:', error);
      
      // Comprehensive localStorage fallback with validation
      try {
        console.log('Attempting comprehensive localStorage fallback...');
        
        const localCourses = localStorage.getItem(`courses_${userId}`);
        const localEvents = localStorage.getItem(`academic_events_${userId}`);
        const localGoals = localStorage.getItem(`academic_goals_${userId}`);
        const localSessions = localStorage.getItem(`study_sessions_${userId}`);
        const localResources = localStorage.getItem(`study_resources_${userId}`);
        
        // Handle courses
        if (localCourses) {
          try {
            const parsedCourses = JSON.parse(localCourses);
            setCourses(Array.isArray(parsedCourses) ? parsedCourses : []);
            console.log(`Fallback loaded courses: ${Array.isArray(parsedCourses) ? parsedCourses.length : 'invalid data'}`);
          } catch (courseParseError) {
            console.error('Error parsing local courses:', courseParseError);
            setCourses([]);
          }
        } else {
          setCourses([]);
        }
        
        // Handle events
        if (localEvents) {
          try {
            const parsedEvents = JSON.parse(localEvents);
            setEvents(Array.isArray(parsedEvents) ? parsedEvents : generateSampleEvents());
          } catch (eventParseError) {
            console.error('Error parsing local events:', eventParseError);
            setEvents(generateSampleEvents());
          }
        } else {
          setEvents(generateSampleEvents());
        }
        
        // Handle goals
        if (localGoals) {
          try {
            const parsedGoals = JSON.parse(localGoals);
            setGoals(Array.isArray(parsedGoals) ? parsedGoals : generateSampleGoals());
          } catch (goalParseError) {
            console.error('Error parsing local goals:', goalParseError);
            setGoals(generateSampleGoals());
          }
        } else {
          setGoals(generateSampleGoals());
        }
        
        // Handle sessions
        if (localSessions) {
          try {
            const parsedSessions = JSON.parse(localSessions);
            setStudySessions(Array.isArray(parsedSessions) ? parsedSessions : []);
          } catch (sessionParseError) {
            console.error('Error parsing local sessions:', sessionParseError);
            setStudySessions([]);
          }
        } else {
          setStudySessions([]);
        }
        
        // Handle resources
        if (localResources) {
          try {
            const parsedResources = JSON.parse(localResources);
            setStudyResources(Array.isArray(parsedResources) ? parsedResources : generateSampleResources());
          } catch (resourceParseError) {
            console.error('Error parsing local resources:', resourceParseError);
            setStudyResources(generateSampleResources());
          }
        } else {
          setStudyResources(generateSampleResources());
        }
        
        console.log('Fallback data loading completed successfully');
        
      } catch (fallbackError) {
        console.error('Complete fallback failed, using safe defaults:', fallbackError);
        // Set safe defaults to prevent white screen
        setCourses([]);
        setEvents(generateSampleEvents());
        setGoals(generateSampleGoals());
        setStudySessions([]);
        setStudyResources(generateSampleResources());
      }
    }
    
    setLoading(false);
    console.log('Academic data loading completed');
  };

  const generateSampleEvents = (): AcademicEvent[] => [
    {
      id: '1',
      title: 'Philosophy Ethics Midterm',
      description: 'Comprehensive exam covering virtue ethics, deontology, and utilitarianism',
      type: 'exam',
      subject: 'Philosophy',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      priority: 'high',
      status: 'upcoming',
      estimatedHours: 8,
      notes: 'Focus on Kant and Aristotle comparison',
      reminders: ['3 days before', '1 day before'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: '2',
      title: 'Research Paper Draft',
      description: 'First draft of research paper on social justice theory',
      type: 'paper',
      subject: 'Theology',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      priority: 'medium',
      status: 'in-progress',
      estimatedHours: 12,
      actualHours: 4,
      notes: 'Need to find more primary sources',
      reminders: ['1 week before'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  const generateSampleGoals = (): AcademicGoal[] => [
    {
      id: '1',
      title: 'Achieve 3.5 GPA This Semester',
      description: 'Maintain consistent study habits and improve time management',
      category: 'gpa',
      targetDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString(),
      priority: 'high',
      status: 'in-progress',
      milestones: ['Complete all assignments on time', 'Study 2 hours daily', 'Attend all classes'],
      completedMilestones: ['Complete all assignments on time'],
      resources: ['Study groups', 'Office hours', 'Tutoring center'],
      notes: 'Making good progress, need to focus on Philosophy',
      isRecommended: false,
      progress: 65,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  const generateSampleResources = (): StudyResource[] => [
    {
      id: '1',
      title: 'Stanford Encyclopedia of Philosophy',
      description: 'Comprehensive online philosophy reference',
      type: 'website',
      url: 'https://plato.stanford.edu/',
      subject: 'Philosophy',
      tags: ['philosophy', 'reference', 'encyclopedia'],
      priority: 'high',
      rating: 5,
      isPublic: true,
      isFavorite: true,
      addedBy: userId,
      notes: 'Excellent for research and understanding complex concepts',
      createdAt: new Date().toISOString()
    },
    {
      id: '2',
      title: 'Introduction to Ethics Textbook',
      description: 'Course textbook covering major ethical theories',
      type: 'book',
      subject: 'Philosophy',
      tags: ['ethics', 'textbook', 'required'],
      priority: 'high',
      rating: 4,
      isPublic: false,
      isFavorite: false,
      addedBy: userId,
      notes: 'Chapter 3 has great examples for the exam',
      createdAt: new Date().toISOString()
    }
  ];

  const saveAcademicData = async (newCourses?: Course[], newEvents?: AcademicEvent[], newGoals?: AcademicGoal[], newSessions?: StudySession[], newResources?: StudyResource[]) => {
    const coursesToSave = newCourses || courses;
    const eventsToSave = newEvents || events;
    const goalsToSave = newGoals || goals;
    const sessionsToSave = newSessions || studySessions;
    const resourcesToSave = newResources || studyResources;

    // Always save to localStorage first
    localStorage.setItem(`courses_${userId}`, JSON.stringify(coursesToSave));
    localStorage.setItem(`academic_events_${userId}`, JSON.stringify(eventsToSave));
    localStorage.setItem(`academic_goals_${userId}`, JSON.stringify(goalsToSave));
    localStorage.setItem(`study_sessions_${userId}`, JSON.stringify(sessionsToSave));
    localStorage.setItem(`study_resources_${userId}`, JSON.stringify(resourcesToSave));

    // Try to save to backend
    try {
      await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/courses/${userId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(coursesToSave)
        }).catch(() => null),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/academic-events/${userId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(eventsToSave)
        }).catch(() => null),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/academic-goals/${userId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(goalsToSave)
        }).catch(() => null),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/study-sessions/${userId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(sessionsToSave)
        }).catch(() => null),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/study-resources/${userId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(resourcesToSave)
        }).catch(() => null)
      ]);
    } catch (error) {
      console.log('Backend save failed, data saved locally:', error);
    }
  };

  // Course Functions
  const handleSaveCourse = async () => {
    if (!courseForm.code || !courseForm.name) {
      setSaveMessage('Please fill in course code and name.');
      return;
    }

    setSaving(true);
    setSaveMessage('');

    try {
      const courseData: Course = {
        id: editingCourse || Date.now().toString(),
        ...courseForm,
        gradePoints: courseForm.grade && courseForm.grade !== 'none' ? calculateGradePoints(courseForm.grade) : undefined,
        createdAt: editingCourse ? courses.find(c => c.id === editingCourse)?.createdAt || new Date().toISOString() : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      let newCourses;
      if (editingCourse) {
        newCourses = courses.map(course => 
          course.id === editingCourse ? courseData : course
        );
      } else {
        newCourses = [...courses, courseData];
      }

      console.log('Saving course:', courseData);
      console.log('New courses array:', newCourses);

      // Update state immediately for better UX
      setCourses(newCourses);
      
      // Save to backend and localStorage
      await saveAcademicData(newCourses, events, goals, studySessions, studyResources);
      
      // Trigger dashboard refresh by updating localStorage timestamp
      localStorage.setItem(`dashboard_last_refresh_${userId}`, '0');
      
      setSaveMessage('Course saved successfully!');
      resetCourseForm();
      
      console.log(`Course saved successfully. Total courses: ${newCourses.length}`);
      
    } catch (error) {
      console.error('Error saving course:', error);
      setSaveMessage('Course saved locally, but may not sync to backend.');
      
      // Still update state to prevent loss of data
      try {
        const courseData: Course = {
          id: editingCourse || Date.now().toString(),
          ...courseForm,
          gradePoints: courseForm.grade && courseForm.grade !== 'none' ? calculateGradePoints(courseForm.grade) : undefined,
          createdAt: editingCourse ? courses.find(c => c.id === editingCourse)?.createdAt || new Date().toISOString() : new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        let newCourses;
        if (editingCourse) {
          newCourses = courses.map(course => 
            course.id === editingCourse ? courseData : course
          );
        } else {
          newCourses = [...courses, courseData];
        }

        setCourses(newCourses);
        
        // Save to localStorage at minimum
        localStorage.setItem(`courses_${userId}`, JSON.stringify(newCourses));
        console.log('Course saved to localStorage as fallback');
        
      } catch (fallbackError) {
        console.error('Even fallback save failed:', fallbackError);
        setSaveMessage('Error saving course. Please try again.');
      }
    }

    setSaving(false);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const deleteCourse = async (courseId: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return;

    const newCourses = courses.filter(course => course.id !== courseId);
    setCourses(newCourses);
    await saveAcademicData(newCourses, events, goals, studySessions, studyResources);
    setSaveMessage('Course deleted successfully!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const resetCourseForm = () => {
    setCourseForm({
      code: '',
      name: '',
      credits: 3,
      grade: '',
      semester: '',
      status: 'current',
      instructor: '',
      description: ''
    });
    setEditingCourse(null);
    setShowCourseForm(false);
  };

  const editCourse = (course: Course) => {
    setCourseForm({
      code: course.code,
      name: course.name,
      credits: course.credits,
      grade: course.grade || '',
      semester: course.semester,
      status: course.status,
      instructor: course.instructor || '',
      description: course.description || ''
    });
    setEditingCourse(course.id);
    setShowCourseForm(true);
  };

  const viewCourseDetail = (course: Course) => {
    setSelectedCourse(course);
    setShowCourseDetail(true);
  };

  const handleSaveAssignment = async () => {
    if (!assignmentForm.title || !selectedCourse) {
      setSaveMessage('Please fill in assignment title.');
      return;
    }

    setSaving(true);
    setSaveMessage('');

    try {
      const assignmentData: CourseAssignment = {
        id: editingAssignment || Date.now().toString(),
        courseId: selectedCourse.id,
        ...assignmentForm,
        earnedPoints: assignmentForm.completed ? assignmentForm.earnedPoints : undefined,
        createdAt: editingAssignment ? 
          selectedCourse.assignments?.find(a => a.id === editingAssignment)?.createdAt || new Date().toISOString() : 
          new Date().toISOString()
      };

      const updatedCourse = {
        ...selectedCourse,
        assignments: editingAssignment ? 
          selectedCourse.assignments?.map(a => a.id === editingAssignment ? assignmentData : a) || [assignmentData] :
          [...(selectedCourse.assignments || []), assignmentData],
        updatedAt: new Date().toISOString()
      };

      const newCourses = courses.map(c => c.id === selectedCourse.id ? updatedCourse : c);
      setCourses(newCourses);
      setSelectedCourse(updatedCourse);
      
      await saveAcademicData(newCourses, events, goals, studySessions, studyResources);
      
      setSaveMessage('Assignment saved successfully!');
      resetAssignmentForm();
    } catch (error) {
      console.log('Error saving assignment:', error);
      setSaveMessage('Assignment saved locally.');
    }

    setSaving(false);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const deleteAssignment = async (assignmentId: string) => {
    if (!confirm('Are you sure you want to delete this assignment?') || !selectedCourse) return;

    const updatedCourse = {
      ...selectedCourse,
      assignments: selectedCourse.assignments?.filter(a => a.id !== assignmentId) || [],
      updatedAt: new Date().toISOString()
    };

    const newCourses = courses.map(c => c.id === selectedCourse.id ? updatedCourse : c);
    setCourses(newCourses);
    setSelectedCourse(updatedCourse);
    
    await saveAcademicData(newCourses, events, goals, studySessions, studyResources);
    setSaveMessage('Assignment deleted successfully!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const updateFinalExam = async (score: number, weight: number) => {
    if (!selectedCourse) return;

    const updatedCourse = {
      ...selectedCourse,
      finalExamScore: score,
      finalExamWeight: weight,
      updatedAt: new Date().toISOString()
    };

    const newCourses = courses.map(c => c.id === selectedCourse.id ? updatedCourse : c);
    setCourses(newCourses);
    setSelectedCourse(updatedCourse);
    
    await saveAcademicData(newCourses, events, goals, studySessions, studyResources);
    setSaveMessage('Final exam score updated!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const resetAssignmentForm = () => {
    setAssignmentForm({
      title: '',
      type: 'assignment',
      totalPoints: 100,
      earnedPoints: 0,
      weight: 10,
      dueDate: '',
      completed: false
    });
    setEditingAssignment(null);
    setShowAssignmentForm(false);
  };

  const calculateGradePoints = (grade: string): number => {
    if (!grade || grade === "none") return 0;
    const gradeScale: { [key: string]: number } = {
      'A+': 4.0, 'A': 4.0, 'A-': 3.7,
      'B+': 3.3, 'B': 3.0, 'B-': 2.7,
      'C+': 2.3, 'C': 2.0, 'C-': 1.7,
      'D+': 1.3, 'D': 1.0, 'D-': 0.7,
      'F': 0.0
    };
    return gradeScale[grade] || 0;
  };

  const calculateCourseGrade = (course: Course): number => {
    if (!course.assignments || course.assignments.length === 0) {
      return course.gradePoints || 0;
    }

    let totalWeightedScore = 0;
    let totalWeight = 0;

    // Calculate assignment scores
    course.assignments.forEach(assignment => {
      if (assignment.completed && assignment.earnedPoints !== undefined) {
        const percentage = (assignment.earnedPoints / assignment.totalPoints) * 100;
        totalWeightedScore += (percentage * assignment.weight) / 100;
        totalWeight += assignment.weight;
      }
    });

    // Add final exam score if exists
    if (course.finalExamScore !== undefined && course.finalExamWeight !== undefined) {
      totalWeightedScore += (course.finalExamScore * course.finalExamWeight) / 100;
      totalWeight += course.finalExamWeight;
    }

    if (totalWeight === 0) return course.gradePoints || 0;

    // Convert percentage to grade points
    const percentage = totalWeightedScore;
    if (percentage >= 97) return 4.0;
    if (percentage >= 93) return 4.0;
    if (percentage >= 90) return 3.7;
    if (percentage >= 87) return 3.3;
    if (percentage >= 83) return 3.0;
    if (percentage >= 80) return 2.7;
    if (percentage >= 77) return 2.3;
    if (percentage >= 73) return 2.0;
    if (percentage >= 70) return 1.7;
    if (percentage >= 67) return 1.3;
    if (percentage >= 65) return 1.0;
    if (percentage >= 60) return 0.7;
    return 0.0;
  };

  const calculateGPA = (): { overall: number; semester: string; current: number } => {
    const completedCourses = courses.filter(c => c.status === 'completed');
    const currentCourses = courses.filter(c => c.status === 'current');
    
    const calculateForCourses = (courseList: Course[]) => {
      if (courseList.length === 0) return 0;
      const totalCredits = courseList.reduce((sum, c) => sum + c.credits, 0);
      const totalPoints = courseList.reduce((sum, c) => {
        const gradePoints = calculateCourseGrade(c);
        return sum + (gradePoints * c.credits);
      }, 0);
      return totalCredits > 0 ? totalPoints / totalCredits : 0;
    };

    const currentSemester = new Date().getFullYear() + (new Date().getMonth() >= 6 ? ' Fall' : ' Spring');
    
    return {
      overall: calculateForCourses(completedCourses),
      semester: currentSemester,
      current: calculateForCourses(currentCourses)
    };
  };

  // AI Chat functions - Fixed navigation
  const openAIChat = (context: 'academic' | 'schedule' | 'general' = 'academic', prompt: string = '') => {
    console.log('Opening AI Chat with context:', context, 'prompt:', prompt);
    setAiChatContext(context);
    setAiInitialPrompt(prompt);
    setShowAIChat(true);
  };

  const navigateToAILearning = () => {
    // Navigate to AI Learning page
    console.log('Navigating to AI Learning');
    // Trigger navigation through parent component if available
    if (typeof window !== 'undefined') {
      window.location.hash = '#ai-learning';
    }
  };

  const handleAIQuickAction = (action: string) => {
    let prompt = '';
    switch (action) {
      case 'study-plan':
        prompt = 'Help me create a study plan for my upcoming exams and assignments';
        break;
      case 'time-management':
        prompt = 'I need help managing my time better between classes, study sessions, and assignments';
        break;
      case 'productivity-tips':
        prompt = 'What are some effective study techniques and productivity tips for university students?';
        break;
      case 'goal-setting':
        prompt = 'Help me set and track academic goals for this semester';
        break;
      case 'assignment-help':
        prompt = 'I need help organizing and prioritizing my assignments';
        break;
      case 'gpa-improvement':
        prompt = 'How can I improve my GPA and academic performance?';
        break;
      default:
        prompt = '';
    }
    openAIChat('academic', prompt);
  };

  // Study Session Functions
  const startStudySession = async () => {
    if (!sessionForm.title || !sessionForm.subject) {
      setSaveMessage('Please fill in session title and subject.');
      return;
    }

    const newSession: StudySession = {
      id: Date.now().toString(),
      title: sessionForm.title,
      subject: sessionForm.subject,
      plannedDuration: sessionForm.plannedDuration,
      actualDuration: 0,
      startTime: new Date().toISOString(),
      status: 'active',
      breaks: 0,
      productivity: 0,
      notes: '',
      tags: sessionForm.tags.filter(t => t.trim()),
      createdAt: new Date().toISOString()
    };

    setCurrentSession(newSession);
    setSessionTimer(0);
    setIsSessionActive(true);
    localStorage.setItem(`active_session_${userId}`, JSON.stringify(newSession));
    
    const newSessions = [...studySessions, newSession];
    setStudySessions(newSessions);
    await saveAcademicData(courses, events, goals, newSessions, studyResources);
    
    setShowSessionForm(false);
    setSaveMessage('Study session started!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const pauseStudySession = () => {
    if (currentSession) {
      setIsSessionActive(false);
      const updatedSession = { ...currentSession, status: 'paused' as const };
      setCurrentSession(updatedSession);
      localStorage.setItem(`active_session_${userId}`, JSON.stringify(updatedSession));
    }
  };

  const resumeStudySession = () => {
    if (currentSession) {
      setIsSessionActive(true);
      const updatedSession = { ...currentSession, status: 'active' as const };
      setCurrentSession(updatedSession);
      localStorage.setItem(`active_session_${userId}`, JSON.stringify(updatedSession));
    }
  };

  const endStudySession = async (productivity: number = 3, notes: string = '') => {
    if (!currentSession) return;

    const endTime = new Date().toISOString();
    const actualDuration = Math.floor(sessionTimer / 60); // Convert to minutes

    const completedSession: StudySession = {
      ...currentSession,
      endTime,
      actualDuration,
      status: 'completed',
      productivity,
      notes,
      completedAt: endTime
    };

    const newSessions = studySessions.map(s => 
      s.id === currentSession.id ? completedSession : s
    );

    setStudySessions(newSessions);
    setCurrentSession(null);
    setSessionTimer(0);
    setIsSessionActive(false);
    
    localStorage.removeItem(`active_session_${userId}`);
    await saveAcademicData(courses, events, goals, newSessions, studyResources);
    
    setSaveMessage('Study session completed!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const planStudySession = async () => {
    if (!sessionForm.title || !sessionForm.subject) {
      setSaveMessage('Please fill in session title and subject.');
      return;
    }

    const plannedSession: StudySession = {
      id: Date.now().toString(),
      title: sessionForm.title,
      subject: sessionForm.subject,
      plannedDuration: sessionForm.plannedDuration,
      actualDuration: 0,
      startTime: new Date().toISOString(), // Will be updated when started
      status: 'planned',
      breaks: 0,
      productivity: 0,
      notes: '',
      tags: sessionForm.tags.filter(t => t.trim()),
      createdAt: new Date().toISOString()
    };

    const newSessions = [...studySessions, plannedSession];
    setStudySessions(newSessions);
    await saveAcademicData(courses, events, goals, newSessions, studyResources);
    
    setShowSessionForm(false);
    resetSessionForm();
    setSaveMessage('Study session planned!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const resetSessionForm = () => {
    setSessionForm({
      title: '',
      subject: '',
      plannedDuration: 25,
      tags: ['']
    });
    setShowSessionForm(false);
  };

  // Resource Functions
  const handleSaveResource = async () => {
    if (!resourceForm.title || !resourceForm.subject) {
      setSaveMessage('Please fill in resource title and subject.');
      return;
    }

    setSaving(true);
    setSaveMessage('');

    try {
      const resourceData: StudyResource = {
        id: editingResource || Date.now().toString(),
        ...resourceForm,
        tags: resourceForm.tags.filter(t => t.trim()),
        rating: 0,
        isPublic: false,
        isFavorite: false,
        addedBy: userId,
        createdAt: editingResource ? studyResources.find(r => r.id === editingResource)?.createdAt || new Date().toISOString() : new Date().toISOString()
      };

      let newResources;
      if (editingResource) {
        newResources = studyResources.map(resource => 
          resource.id === editingResource ? resourceData : resource
        );
      } else {
        newResources = [...studyResources, resourceData];
      }

      setStudyResources(newResources);
      await saveAcademicData(courses, events, goals, studySessions, newResources);
      
      setSaveMessage('Resource saved successfully!');
      resetResourceForm();
    } catch (error) {
      console.log('Error saving resource:', error);
      setSaveMessage('Resource saved locally.');
    }

    setSaving(false);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const deleteResource = async (resourceId: string) => {
    if (!confirm('Are you sure you want to delete this resource?')) return;

    const newResources = studyResources.filter(resource => resource.id !== resourceId);
    setStudyResources(newResources);
    await saveAcademicData(courses, events, goals, studySessions, newResources);
    setSaveMessage('Resource deleted successfully!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const toggleResourceFavorite = async (resourceId: string) => {
    const newResources = studyResources.map(resource =>
      resource.id === resourceId 
        ? { ...resource, isFavorite: !resource.isFavorite }
        : resource
    );
    setStudyResources(newResources);
    await saveAcademicData(courses, events, goals, studySessions, newResources);
  };

  const resetResourceForm = () => {
    setResourceForm({
      title: '',
      description: '',
      type: 'website',
      url: '',
      subject: '',
      tags: [''],
      priority: 'medium',
      notes: ''
    });
    setEditingResource(null);
    setShowResourceForm(false);
  };

  // Event and Goal Functions
  const handleSaveEvent = async () => {
    if (!eventForm.title || !eventForm.dueDate) {
      setSaveMessage('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    setSaveMessage('');

    try {
      const eventData: AcademicEvent = {
        id: editingEvent || Date.now().toString(),
        ...eventForm,
        status: new Date(eventForm.dueDate) < new Date() ? 'overdue' : 'upcoming',
        reminders: [],
        actualHours: undefined,
        grade: undefined,
        createdAt: editingEvent ? events.find(e => e.id === editingEvent)?.createdAt || new Date().toISOString() : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      let newEvents;
      if (editingEvent) {
        newEvents = events.map(event => event.id === editingEvent ? eventData : event);
      } else {
        newEvents = [...events, eventData];
      }

      setEvents(newEvents);
      await saveAcademicData(courses, newEvents, goals, studySessions, studyResources);
      
      setSaveMessage('Event saved successfully!');
      resetEventForm();
    } catch (error) {
      console.log('Error saving event:', error);
      setSaveMessage('Event saved locally.');
    }

    setSaving(false);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleSaveGoal = async () => {
    if (!goalForm.title || !goalForm.targetDate) {
      setSaveMessage('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    setSaveMessage('');

    try {
      const goalData: AcademicGoal = {
        id: editingGoal || Date.now().toString(),
        ...goalForm,
        milestones: goalForm.milestones.filter(m => m.trim()),
        resources: goalForm.resources.filter(r => r.trim()),
        completedMilestones: [],
        progress: 0,
        status: 'not-started',
        isRecommended: false,
        createdAt: editingGoal ? goals.find(g => g.id === editingGoal)?.createdAt || new Date().toISOString() : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      let newGoals;
      if (editingGoal) {
        newGoals = goals.map(goal => goal.id === editingGoal ? goalData : goal);
      } else {
        newGoals = [...goals, goalData];
      }

      setGoals(newGoals);
      await saveAcademicData(courses, events, newGoals, studySessions, studyResources);
      
      setSaveMessage('Goal saved successfully!');
      resetGoalForm();
    } catch (error) {
      console.log('Error saving goal:', error);
      setSaveMessage('Goal saved locally.');
    }

    setSaving(false);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const resetEventForm = () => {
    setEventForm({
      title: '',
      description: '',
      type: 'assignment',
      subject: '',
      dueDate: '',
      priority: 'medium',
      estimatedHours: 2,
      notes: ''
    });
    setEditingEvent(null);
    setShowEventForm(false);
  };

  const resetGoalForm = () => {
    setGoalForm({
      title: '',
      description: '',
      category: 'academic',
      targetDate: '',
      priority: 'medium',
      milestones: [''],
      resources: [''],
      notes: ''
    });
    setEditingGoal(null);
    setShowGoalForm(false);
  };

  const formatSessionTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-primary/5 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-primary">Loading academic data...</p>
        </div>
      </div>
    );
  }

  const gpaData = calculateGPA();

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50/50 to-primary/5 p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
              <GraduationCap className="w-8 h-8" />
              Academics
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your courses, assignments, and academic goals
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                console.log('AI Study Plan clicked');
                openAIChat('academic', 'Please help me create a personalized study plan based on my current courses and goals. Consider my schedule, upcoming assignments, and learning preferences.');
              }}
              className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
            >
              <Brain className="w-4 h-4" />
              AI Study Plan
            </Button>
            <Button
              onClick={() => {
                console.log('AI Chat clicked');
                openAIChat('academic', 'I need help with my academic planning and studies. What can you help me with?');
              }}
              variant="outline"
              className="gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              AI Chat
            </Button>
          </div>
        </div>

        {/* Save Message */}
        {saveMessage && (
          <Alert className="bg-green-50 border-green-200 text-green-800">
            <CheckCircle className="w-4 h-4" />
            <AlertDescription>{saveMessage}</AlertDescription>
          </Alert>
        )}

        {/* Current Study Session */}
        {currentSession && (
          <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-primary flex items-center gap-2">
                    <Timer className="w-5 h-5" />
                    {currentSession.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Subject: {currentSession.subject} | Planned: {currentSession.plannedDuration} min
                  </p>
                  <div className="text-2xl font-bold text-primary mt-2">
                    {formatSessionTime(sessionTimer)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {isSessionActive ? (
                    <Button onClick={pauseStudySession} variant="outline" size="sm" className="gap-2">
                      <Pause className="w-4 h-4" />
                      Pause
                    </Button>
                  ) : (
                    <Button onClick={resumeStudySession} size="sm" className="gap-2">
                      <Play className="w-4 h-4" />
                      Resume
                    </Button>
                  )}
                  <Button 
                    onClick={() => endStudySession()} 
                    variant="outline" 
                    size="sm" 
                    className="gap-2 text-green-600 border-green-600 hover:bg-green-50"
                  >
                    <Square className="w-4 h-4" />
                    End Session
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-6 bg-white/50 backdrop-blur-sm border border-primary/20">
            <TabsTrigger value="overview" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden md:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="courses" className="gap-2">
              <Book className="w-4 h-4" />
              <span className="hidden md:inline">Courses</span>
            </TabsTrigger>
            <TabsTrigger value="assignments" className="gap-2">
              <FileText className="w-4 h-4" />
              <span className="hidden md:inline">Tasks</span>
            </TabsTrigger>
            <TabsTrigger value="goals" className="gap-2">
              <Target className="w-4 h-4" />
              <span className="hidden md:inline">Goals</span>
            </TabsTrigger>
            <TabsTrigger value="study" className="gap-2">
              <Timer className="w-4 h-4" />
              <span className="hidden md:inline">Study</span>
            </TabsTrigger>
            <TabsTrigger value="resources" className="gap-2">
              <Folder className="w-4 h-4" />
              <span className="hidden md:inline">Resources</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="card-elegant">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Overall GPA</p>
                      <p className="text-2xl font-bold text-primary">
                        {gpaData.overall.toFixed(2)}
                      </p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="card-elegant">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Current GPA</p>
                      <p className="text-2xl font-bold text-primary">
                        {gpaData.current.toFixed(2)}
                      </p>
                    </div>
                    <Star className="w-8 h-8 text-yellow-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="card-elegant">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Courses</p>
                      <p className="text-2xl font-bold text-primary">{courses.length}</p>
                    </div>
                    <Book className="w-8 h-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="card-elegant">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Pending Tasks</p>
                      <p className="text-2xl font-bold text-primary">
                        {events.filter(e => e.status === 'upcoming' || e.status === 'in-progress').length}
                      </p>
                    </div>
                    <Clock className="w-8 h-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Button
                    onClick={() => setShowCourseForm(true)}
                    variant="outline"
                    className="gap-2 h-auto p-4 flex-col"
                  >
                    <Plus className="w-5 h-5" />
                    Add Course
                  </Button>
                  <Button
                    onClick={() => setShowEventForm(true)}
                    variant="outline"
                    className="gap-2 h-auto p-4 flex-col"
                  >
                    <Plus className="w-5 h-5" />
                    Add Task
                  </Button>
                  <Button
                    onClick={() => setShowSessionForm(true)}
                    variant="outline"
                    className="gap-2 h-auto p-4 flex-col"
                  >
                    <Play className="w-5 h-5" />
                    Start Study
                  </Button>
                  <Button
                    onClick={() => handleAIQuickAction('gpa-improvement')}
                    variant="outline"
                    className="gap-2 h-auto p-4 flex-col"
                  >
                    <Brain className="w-5 h-5" />
                    GPA Help
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Courses Tab */}
          <TabsContent value="courses" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-primary">Your Courses</h2>
              <Button 
                onClick={() => setShowCourseForm(true)}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Course
              </Button>
            </div>

            {/* GPA Summary */}
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="w-5 h-5" />
                  GPA Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Overall GPA</p>
                    <p className="text-3xl font-bold text-primary">{gpaData.overall.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">
                      {courses.filter(c => c.status === 'completed').length} completed courses
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Current Semester</p>
                    <p className="text-3xl font-bold text-accent">{gpaData.current.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">
                      {courses.filter(c => c.status === 'current').length} current courses
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Total Credits</p>
                    <p className="text-3xl font-bold text-green-600">
                      {courses.reduce((sum, c) => sum + c.credits, 0)}
                    </p>
                    <p className="text-xs text-muted-foreground">all courses</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Courses List */}
            <div className="grid gap-4">
              {courses.length === 0 ? (
                <Card className="card-elegant">
                  <CardContent className="p-8 text-center">
                    <Book className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No courses yet</h3>
                    <p className="text-muted-foreground mb-4">Add your first course to start tracking your academic progress</p>
                    <Button 
                      onClick={() => setShowCourseForm(true)}
                      className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white"
                    >
                      Add Course
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                courses.map((course) => (
                  <Card key={course.id} className="card-elegant hover:shadow-lg transition-all cursor-pointer" onClick={() => viewCourseDetail(course)}>
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-primary">
                              {course.code} - {course.name}
                            </h3>
                            <Badge variant={course.status === 'completed' ? 'default' : course.status === 'current' ? 'secondary' : 'outline'}>
                              {course.status}
                            </Badge>
                            {course.assignments && course.assignments.length > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {course.assignments.length} assignments
                              </Badge>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Credits</p>
                              <p className="font-semibold">{course.credits}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Current Grade</p>
                              <p className="font-semibold text-primary">
                                {calculateCourseGrade(course).toFixed(2)} GPA
                              </p>
                            </div>
                            {course.semester && (
                              <div>
                                <p className="text-sm text-muted-foreground">Semester</p>
                                <p className="font-semibold">{course.semester}</p>
                              </div>
                            )}
                            {course.instructor && (
                              <div>
                                <p className="text-sm text-muted-foreground">Instructor</p>
                                <p className="font-semibold">{course.instructor}</p>
                              </div>
                            )}
                          </div>
                          
                          {course.description && (
                            <p className="text-sm text-muted-foreground mt-3">{course.description}</p>
                          )}
                          
                          <div className="mt-3 text-sm text-primary cursor-pointer hover:underline">
                            Click to view assignments and scores →
                          </div>
                        </div>
                        
                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button
                            onClick={() => editCourse(course)}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Button>
                          <Button
                            onClick={() => deleteCourse(course.id)}
                            variant="outline"
                            size="sm"
                            className="gap-2 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="assignments" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-primary">Academic Tasks</h2>
              <Button 
                onClick={() => setShowEventForm(true)}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </Button>
            </div>

            {/* Tasks List */}
            <div className="grid gap-4">
              {events.length === 0 ? (
                <Card className="card-elegant">
                  <CardContent className="p-8 text-center">
                    <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No tasks yet</h3>
                    <p className="text-muted-foreground mb-4">Add your first academic task to get organized</p>
                    <Button 
                      onClick={() => setShowEventForm(true)}
                      className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white"
                    >
                      Add Task
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                events.map((event) => (
                  <Card key={event.id} className="card-elegant">
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-primary">{event.title}</h3>
                            <Badge variant={event.status === 'completed' ? 'default' : event.status === 'overdue' ? 'destructive' : 'secondary'}>
                              {event.status}
                            </Badge>
                            <Badge variant="outline">{event.type}</Badge>
                          </div>
                          
                          <p className="text-muted-foreground mb-3">{event.description}</p>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Subject</p>
                              <p className="font-semibold">{event.subject}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Due Date</p>
                              <p className="font-semibold">{new Date(event.dueDate).toLocaleDateString()}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Estimated Hours</p>
                              <p className="font-semibold">{event.estimatedHours}h</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Priority</p>
                              <Badge variant={event.priority === 'high' || event.priority === 'critical' ? 'destructive' : 'secondary'}>
                                {event.priority}
                              </Badge>
                            </div>
                          </div>
                          
                          {event.notes && (
                            <p className="text-sm text-muted-foreground mt-3">{event.notes}</p>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            onClick={() => {
                              setEventForm({
                                title: event.title,
                                description: event.description,
                                type: event.type,
                                subject: event.subject,
                                dueDate: event.dueDate.split('T')[0],
                                priority: event.priority,
                                estimatedHours: event.estimatedHours,
                                notes: event.notes
                              });
                              setEditingEvent(event.id);
                              setShowEventForm(true);
                            }}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Button>
                          <Button
                            onClick={async () => {
                              if (!confirm('Are you sure you want to delete this task?')) return;
                              const newEvents = events.filter(e => e.id !== event.id);
                              setEvents(newEvents);
                              await saveAcademicData(courses, newEvents, goals, studySessions, studyResources);
                              setSaveMessage('Task deleted successfully!');
                              setTimeout(() => setSaveMessage(''), 3000);
                            }}
                            variant="outline"
                            size="sm"
                            className="gap-2 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Goals Tab */}
          <TabsContent value="goals" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-primary">Academic Goals</h2>
              <Button 
                onClick={() => setShowGoalForm(true)}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Goal
              </Button>
            </div>

            {/* Goals List */}
            <div className="grid gap-4">
              {goals.length === 0 ? (
                <Card className="card-elegant">
                  <CardContent className="p-8 text-center">
                    <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No goals yet</h3>
                    <p className="text-muted-foreground mb-4">Set your first academic goal to stay motivated</p>
                    <Button 
                      onClick={() => setShowGoalForm(true)}
                      className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white"
                    >
                      Add Goal
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                goals.map((goal) => (
                  <Card key={goal.id} className="card-elegant">
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-primary">{goal.title}</h3>
                            <Badge variant={goal.status === 'completed' ? 'default' : goal.status === 'in-progress' ? 'secondary' : 'outline'}>
                              {goal.status}
                            </Badge>
                            <Badge variant="outline">{goal.category}</Badge>
                          </div>
                          
                          <p className="text-muted-foreground mb-3">{goal.description}</p>
                          
                          <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm text-muted-foreground">Progress</span>
                              <span className="text-sm font-semibold">{goal.progress}%</span>
                            </div>
                            <Progress value={goal.progress} className="h-2" />
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Target Date</p>
                              <p className="font-semibold">{new Date(goal.targetDate).toLocaleDateString()}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Priority</p>
                              <Badge variant={goal.priority === 'high' ? 'destructive' : 'secondary'}>
                                {goal.priority}
                              </Badge>
                            </div>
                          </div>
                          
                          {goal.notes && (
                            <p className="text-sm text-muted-foreground mt-3">{goal.notes}</p>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            onClick={() => {
                              setGoalForm({
                                title: goal.title,
                                description: goal.description,
                                category: goal.category,
                                targetDate: goal.targetDate.split('T')[0],
                                priority: goal.priority,
                                milestones: goal.milestones.length > 0 ? goal.milestones : [''],
                                resources: goal.resources.length > 0 ? goal.resources : [''],
                                notes: goal.notes
                              });
                              setEditingGoal(goal.id);
                              setShowGoalForm(true);
                            }}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Button>
                          <Button
                            onClick={async () => {
                              if (!confirm('Are you sure you want to delete this goal?')) return;
                              const newGoals = goals.filter(g => g.id !== goal.id);
                              setGoals(newGoals);
                              await saveAcademicData(courses, events, newGoals, studySessions, studyResources);
                              setSaveMessage('Goal deleted successfully!');
                              setTimeout(() => setSaveMessage(''), 3000);
                            }}
                            variant="outline"
                            size="sm"
                            className="gap-2 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Study Tab */}
          <TabsContent value="study" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-primary">Study Sessions</h2>
              <Button 
                onClick={() => setShowSessionForm(true)}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                New Session
              </Button>
            </div>

            {/* Study Sessions List */}
            <div className="grid gap-4">
              {studySessions.length === 0 ? (
                <Card className="card-elegant">
                  <CardContent className="p-8 text-center">
                    <Timer className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No study sessions yet</h3>
                    <p className="text-muted-foreground mb-4">Start your first study session to track your progress</p>
                    <Button 
                      onClick={() => setShowSessionForm(true)}
                      className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white"
                    >
                      Start Session
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                studySessions.map((session) => (
                  <Card key={session.id} className="card-elegant">
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-primary">{session.title}</h3>
                            <Badge variant={session.status === 'completed' ? 'default' : session.status === 'active' ? 'secondary' : 'outline'}>
                              {session.status}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Subject</p>
                              <p className="font-semibold">{session.subject}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Planned Duration</p>
                              <p className="font-semibold">{session.plannedDuration} min</p>
                            </div>
                            {session.actualDuration > 0 && (
                              <div>
                                <p className="text-sm text-muted-foreground">Actual Duration</p>
                                <p className="font-semibold">{session.actualDuration} min</p>
                              </div>
                            )}
                            {session.productivity > 0 && (
                              <div>
                                <p className="text-sm text-muted-foreground">Productivity</p>
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star 
                                      key={i} 
                                      className={`w-3 h-3 ${i < session.productivity ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {session.tags.length > 0 && (
                            <div className="flex gap-2 mt-3">
                              {session.tags.map((tag, i) => (
                                <Badge key={i} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                          
                          {session.notes && (
                            <p className="text-sm text-muted-foreground mt-3">{session.notes}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Resources Tab */}
          <TabsContent value="resources" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-primary">Study Resources</h2>
              <Button 
                onClick={() => setShowResourceForm(true)}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Resource
              </Button>
            </div>

            {/* Resources List */}
            <div className="grid gap-4">
              {studyResources.length === 0 ? (
                <Card className="card-elegant">
                  <CardContent className="p-8 text-center">
                    <Folder className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No resources yet</h3>
                    <p className="text-muted-foreground mb-4">Add your first study resource to build your library</p>
                    <Button 
                      onClick={() => setShowResourceForm(true)}
                      className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white"
                    >
                      Add Resource
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                studyResources.map((resource) => (
                  <Card key={resource.id} className="card-elegant">
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-primary">{resource.title}</h3>
                            <Badge variant="outline">{resource.type}</Badge>
                            {resource.isFavorite && <Star className="w-4 h-4 text-yellow-400 fill-current" />}
                          </div>
                          
                          <p className="text-muted-foreground mb-3">{resource.description}</p>
                          
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Subject</p>
                              <p className="font-semibold">{resource.subject}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Priority</p>
                              <Badge variant={resource.priority === 'high' ? 'destructive' : 'secondary'}>
                                {resource.priority}
                              </Badge>
                            </div>
                            {resource.rating > 0 && (
                              <div>
                                <p className="text-sm text-muted-foreground">Rating</p>
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star 
                                      key={i} 
                                      className={`w-3 h-3 ${i < resource.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {resource.url && (
                            <div className="mt-3">
                              <a 
                                href={resource.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-2 text-sm"
                              >
                                <ExternalLink className="w-4 h-4" />
                                Visit Resource
                              </a>
                            </div>
                          )}
                          
                          {resource.tags.length > 0 && (
                            <div className="flex gap-2 mt-3">
                              {resource.tags.map((tag, i) => (
                                <Badge key={i} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                          
                          {resource.notes && (
                            <p className="text-sm text-muted-foreground mt-3">{resource.notes}</p>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            onClick={() => toggleResourceFavorite(resource.id)}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Heart className={`w-4 h-4 ${resource.isFavorite ? 'text-red-500 fill-current' : ''}`} />
                            {resource.isFavorite ? 'Unfavorite' : 'Favorite'}
                          </Button>
                          <Button
                            onClick={() => {
                              setResourceForm({
                                title: resource.title,
                                description: resource.description,
                                type: resource.type,
                                url: resource.url || '',
                                subject: resource.subject,
                                tags: resource.tags.length > 0 ? resource.tags : [''],
                                priority: resource.priority,
                                notes: resource.notes
                              });
                              setEditingResource(resource.id);
                              setShowResourceForm(true);
                            }}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Button>
                          <Button
                            onClick={() => deleteResource(resource.id)}
                            variant="outline"
                            size="sm"
                            className="gap-2 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Course Form Modal */}
        {showCourseForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Book className="w-5 h-5" />
                    {editingCourse ? 'Edit Course' : 'Add Course'}
                  </span>
                  <Button
                    onClick={resetCourseForm}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="course-code">Course Code*</Label>
                    <Input
                      id="course-code"
                      value={courseForm.code}
                      onChange={(e) => setCourseForm(prev => ({ ...prev, code: e.target.value }))}
                      placeholder="e.g., CS101"
                    />
                  </div>
                  <div>
                    <Label htmlFor="course-credits">Credits</Label>
                    <Input
                      id="course-credits"
                      type="number"
                      value={courseForm.credits}
                      onChange={(e) => setCourseForm(prev => ({ ...prev, credits: parseInt(e.target.value) || 3 }))}
                      min="1"
                      max="6"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="course-name">Course Name*</Label>
                  <Input
                    id="course-name"
                    value={courseForm.name}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Introduction to Computer Science"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="course-grade">Grade</Label>
                    <Select value={courseForm.grade || "none"} onValueChange={(value) => setCourseForm(prev => ({ ...prev, grade: value === "none" ? "" : value }))}>
                      <SelectTrigger id="course-grade">
                        <SelectValue placeholder="Select grade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No grade yet</SelectItem>
                        <SelectItem value="A+">A+</SelectItem>
                        <SelectItem value="A">A</SelectItem>
                        <SelectItem value="A-">A-</SelectItem>
                        <SelectItem value="B+">B+</SelectItem>
                        <SelectItem value="B">B</SelectItem>
                        <SelectItem value="B-">B-</SelectItem>
                        <SelectItem value="C+">C+</SelectItem>
                        <SelectItem value="C">C</SelectItem>
                        <SelectItem value="C-">C-</SelectItem>
                        <SelectItem value="D+">D+</SelectItem>
                        <SelectItem value="D">D</SelectItem>
                        <SelectItem value="D-">D-</SelectItem>
                        <SelectItem value="F">F</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="course-status">Status</Label>
                    <Select value={courseForm.status} onValueChange={(value: Course['status']) => setCourseForm(prev => ({ ...prev, status: value }))}>
                      <SelectTrigger id="course-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="current">Current</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="planned">Planned</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="course-semester">Semester</Label>
                  <Input
                    id="course-semester"
                    value={courseForm.semester}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, semester: e.target.value }))}
                    placeholder="e.g., Fall 2024"
                  />
                </div>

                <div>
                  <Label htmlFor="course-instructor">Instructor</Label>
                  <Input
                    id="course-instructor"
                    value={courseForm.instructor}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, instructor: e.target.value }))}
                    placeholder="Professor name"
                  />
                </div>

                <div>
                  <Label htmlFor="course-description">Description</Label>
                  <Textarea
                    id="course-description"
                    value={courseForm.description}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Course description..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveCourse}
                    disabled={saving}
                    className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {saving ? 'Saving...' : 'Save Course'}
                  </Button>
                  <Button onClick={resetCourseForm} variant="outline">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Event/Task Form Modal */}
        {showEventForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    {editingEvent ? 'Edit Task' : 'Add Task'}
                  </span>
                  <Button
                    onClick={resetEventForm}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="event-title">Title*</Label>
                  <Input
                    id="event-title"
                    value={eventForm.title}
                    onChange={(e) => setEventForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Philosophy Essay"
                  />
                </div>

                <div>
                  <Label htmlFor="event-description">Description</Label>
                  <Textarea
                    id="event-description"
                    value={eventForm.description}
                    onChange={(e) => setEventForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Task description..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="event-type">Type</Label>
                    <Select value={eventForm.type} onValueChange={(value: AcademicEvent['type']) => setEventForm(prev => ({ ...prev, type: value }))}>
                      <SelectTrigger id="event-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="assignment">Assignment</SelectItem>
                        <SelectItem value="exam">Exam</SelectItem>
                        <SelectItem value="test">Test</SelectItem>
                        <SelectItem value="quiz">Quiz</SelectItem>
                        <SelectItem value="paper">Paper</SelectItem>
                        <SelectItem value="presentation">Presentation</SelectItem>
                        <SelectItem value="project">Project</SelectItem>
                        <SelectItem value="lab">Lab</SelectItem>
                        <SelectItem value="seminar">Seminar</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="event-subject">Subject</Label>
                    <Input
                      id="event-subject"
                      value={eventForm.subject}
                      onChange={(e) => setEventForm(prev => ({ ...prev, subject: e.target.value }))}
                      placeholder="e.g., Philosophy"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="event-due-date">Due Date*</Label>
                    <Input
                      id="event-due-date"
                      type="date"
                      value={eventForm.dueDate}
                      onChange={(e) => setEventForm(prev => ({ ...prev, dueDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="event-priority">Priority</Label>
                    <Select value={eventForm.priority} onValueChange={(value: AcademicEvent['priority']) => setEventForm(prev => ({ ...prev, priority: value }))}>
                      <SelectTrigger id="event-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="event-hours">Estimated Hours</Label>
                  <Input
                    id="event-hours"
                    type="number"
                    value={eventForm.estimatedHours}
                    onChange={(e) => setEventForm(prev => ({ ...prev, estimatedHours: parseInt(e.target.value) || 2 }))}
                    min="1"
                    max="100"
                  />
                </div>

                <div>
                  <Label htmlFor="event-notes">Notes</Label>
                  <Textarea
                    id="event-notes"
                    value={eventForm.notes}
                    onChange={(e) => setEventForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Additional notes..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveEvent}
                    disabled={saving}
                    className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {saving ? 'Saving...' : 'Save Task'}
                  </Button>
                  <Button onClick={resetEventForm} variant="outline">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Goal Form Modal */}
        {showGoalForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    {editingGoal ? 'Edit Goal' : 'Add Goal'}
                  </span>
                  <Button
                    onClick={resetGoalForm}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="goal-title">Title*</Label>
                  <Input
                    id="goal-title"
                    value={goalForm.title}
                    onChange={(e) => setGoalForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Achieve 3.5 GPA"
                  />
                </div>

                <div>
                  <Label htmlFor="goal-description">Description</Label>
                  <Textarea
                    id="goal-description"
                    value={goalForm.description}
                    onChange={(e) => setGoalForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Goal description..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="goal-category">Category</Label>
                    <Select value={goalForm.category} onValueChange={(value: AcademicGoal['category']) => setGoalForm(prev => ({ ...prev, category: value }))}>
                      <SelectTrigger id="goal-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gpa">GPA</SelectItem>
                        <SelectItem value="skill">Skill</SelectItem>
                        <SelectItem value="research">Research</SelectItem>
                        <SelectItem value="career">Career</SelectItem>
                        <SelectItem value="personal">Personal</SelectItem>
                        <SelectItem value="academic">Academic</SelectItem>
                        <SelectItem value="extracurricular">Extracurricular</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="goal-priority">Priority</Label>
                    <Select value={goalForm.priority} onValueChange={(value: AcademicGoal['priority']) => setGoalForm(prev => ({ ...prev, priority: value }))}>
                      <SelectTrigger id="goal-priority">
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

                <div>
                  <Label htmlFor="goal-target-date">Target Date*</Label>
                  <Input
                    id="goal-target-date"
                    type="date"
                    value={goalForm.targetDate}
                    onChange={(e) => setGoalForm(prev => ({ ...prev, targetDate: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="goal-notes">Notes</Label>
                  <Textarea
                    id="goal-notes"
                    value={goalForm.notes}
                    onChange={(e) => setGoalForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Additional notes..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveGoal}
                    disabled={saving}
                    className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {saving ? 'Saving...' : 'Save Goal'}
                  </Button>
                  <Button onClick={resetGoalForm} variant="outline">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Study Session Form Modal */}
        {showSessionForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Timer className="w-5 h-5" />
                    Plan Study Session
                  </span>
                  <Button
                    onClick={resetSessionForm}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="session-title">Session Title*</Label>
                  <Input
                    id="session-title"
                    value={sessionForm.title}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Philosophy Reading"
                  />
                </div>

                <div>
                  <Label htmlFor="session-subject">Subject*</Label>
                  <Input
                    id="session-subject"
                    value={sessionForm.subject}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="e.g., Philosophy"
                  />
                </div>

                <div>
                  <Label htmlFor="session-duration">Planned Duration (minutes)</Label>
                  <Input
                    id="session-duration"
                    type="number"
                    value={sessionForm.plannedDuration}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, plannedDuration: parseInt(e.target.value) || 25 }))}
                    min="5"
                    max="300"
                  />
                </div>

                <div>
                  <Label htmlFor="session-tags">Tags (comma-separated)</Label>
                  <Input
                    id="session-tags"
                    value={sessionForm.tags.join(', ')}
                    onChange={(e) => setSessionForm(prev => ({ 
                      ...prev, 
                      tags: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                    }))}
                    placeholder="e.g., reading, notes, exam-prep"
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={startStudySession}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white gap-2"
                  >
                    <Play className="w-4 h-4" />
                    Start Now
                  </Button>
                  <Button
                    onClick={planStudySession}
                    variant="outline"
                    className="flex-1 gap-2"
                  >
                    <Calendar className="w-4 h-4" />
                    Plan Later
                  </Button>
                </div>
                <Button onClick={resetSessionForm} variant="outline" className="w-full">
                  Cancel
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Resource Form Modal */}
        {showResourceForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Folder className="w-5 h-5" />
                    {editingResource ? 'Edit Resource' : 'Add Resource'}
                  </span>
                  <Button
                    onClick={resetResourceForm}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="resource-title">Title*</Label>
                  <Input
                    id="resource-title"
                    value={resourceForm.title}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Stanford Encyclopedia of Philosophy"
                  />
                </div>

                <div>
                  <Label htmlFor="resource-description">Description</Label>
                  <Textarea
                    id="resource-description"
                    value={resourceForm.description}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Resource description..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="resource-type">Type</Label>
                    <Select value={resourceForm.type} onValueChange={(value: StudyResource['type']) => setResourceForm(prev => ({ ...prev, type: value }))}>
                      <SelectTrigger id="resource-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="book">Book</SelectItem>
                        <SelectItem value="website">Website</SelectItem>
                        <SelectItem value="video">Video</SelectItem>
                        <SelectItem value="document">Document</SelectItem>
                        <SelectItem value="note">Note</SelectItem>
                        <SelectItem value="course">Course</SelectItem>
                        <SelectItem value="tool">Tool</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="resource-priority">Priority</Label>
                    <Select value={resourceForm.priority} onValueChange={(value: StudyResource['priority']) => setResourceForm(prev => ({ ...prev, priority: value }))}>
                      <SelectTrigger id="resource-priority">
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

                <div>
                  <Label htmlFor="resource-url">URL (optional)</Label>
                  <Input
                    id="resource-url"
                    value={resourceForm.url}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, url: e.target.value }))}
                    placeholder="https://example.com"
                  />
                </div>

                <div>
                  <Label htmlFor="resource-subject">Subject*</Label>
                  <Input
                    id="resource-subject"
                    value={resourceForm.subject}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="e.g., Philosophy"
                  />
                </div>

                <div>
                  <Label htmlFor="resource-tags">Tags (comma-separated)</Label>
                  <Input
                    id="resource-tags"
                    value={resourceForm.tags.join(', ')}
                    onChange={(e) => setResourceForm(prev => ({ 
                      ...prev, 
                      tags: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                    }))}
                    placeholder="e.g., philosophy, reference, ethics"
                  />
                </div>

                <div>
                  <Label htmlFor="resource-notes">Notes</Label>
                  <Textarea
                    id="resource-notes"
                    value={resourceForm.notes}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Additional notes..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveResource}
                    disabled={saving}
                    className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {saving ? 'Saving...' : 'Save Resource'}
                  </Button>
                  <Button onClick={resetResourceForm} variant="outline">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Course Detail Modal */}
        {showCourseDetail && selectedCourse && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-4xl bg-white max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Book className="w-5 h-5" />
                    {selectedCourse.code} - {selectedCourse.name}
                  </span>
                  <Button
                    onClick={() => {
                      setShowCourseDetail(false);
                      setSelectedCourse(null);
                    }}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Course Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-primary/5 rounded-lg">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Current Grade</p>
                    <p className="text-2xl font-bold text-primary">{calculateCourseGrade(selectedCourse).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">GPA Points</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Assignments</p>
                    <p className="text-2xl font-bold text-green-600">{selectedCourse.assignments?.filter(a => a.completed).length || 0}</p>
                    <p className="text-xs text-muted-foreground">of {selectedCourse.assignments?.length || 0} completed</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Final Exam</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {selectedCourse.finalExamScore ? `${selectedCourse.finalExamScore}%` : 'Not taken'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedCourse.finalExamWeight ? `${selectedCourse.finalExamWeight}% of grade` : 'Weight not set'}
                    </p>
                  </div>
                </div>

                {/* Final Exam Section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Final Exam</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="final-score">Final Exam Score (%)</Label>
                      <Input
                        id="final-score"
                        type="number"
                        min="0"
                        max="100"
                        value={selectedCourse.finalExamScore || ''}
                        onChange={(e) => {
                          const score = parseFloat(e.target.value) || 0;
                          const weight = selectedCourse.finalExamWeight || 30;
                          updateFinalExam(score, weight);
                        }}
                        placeholder="Enter score"
                      />
                    </div>
                    <div>
                      <Label htmlFor="final-weight">Weight in Final Grade (%)</Label>
                      <Input
                        id="final-weight"
                        type="number"
                        min="0"
                        max="100"
                        value={selectedCourse.finalExamWeight || ''}
                        onChange={(e) => {
                          const weight = parseFloat(e.target.value) || 0;
                          const score = selectedCourse.finalExamScore || 0;
                          updateFinalExam(score, weight);
                        }}
                        placeholder="Enter weight"
                      />
                    </div>
                  </div>
                </div>

                {/* Assignments Section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Assignments</h3>
                    <Button
                      onClick={() => setShowAssignmentForm(true)}
                      className="gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Assignment
                    </Button>
                  </div>

                  {selectedCourse.assignments && selectedCourse.assignments.length > 0 ? (
                    <div className="space-y-3">
                      {selectedCourse.assignments.map((assignment) => (
                        <div key={assignment.id} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h4 className="font-semibold">{assignment.title}</h4>
                                <Badge variant="outline">{assignment.type}</Badge>
                                {assignment.completed && <CheckCircle className="w-4 h-4 text-green-600" />}
                              </div>
                              
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Score: </span>
                                  {assignment.completed && assignment.earnedPoints !== undefined ? 
                                    `${assignment.earnedPoints}/${assignment.totalPoints}` : 
                                    'Not graded'
                                  }
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Weight: </span>
                                  {assignment.weight}%
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Percentage: </span>
                                  {assignment.completed && assignment.earnedPoints !== undefined ? 
                                    `${((assignment.earnedPoints / assignment.totalPoints) * 100).toFixed(1)}%` : 
                                    'N/A'
                                  }
                                </div>
                                {assignment.dueDate && (
                                  <div>
                                    <span className="text-muted-foreground">Due: </span>
                                    {new Date(assignment.dueDate).toLocaleDateString()}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex gap-2">
                              <Button
                                onClick={() => {
                                  setAssignmentForm({
                                    title: assignment.title,
                                    type: assignment.type,
                                    totalPoints: assignment.totalPoints,
                                    earnedPoints: assignment.earnedPoints || 0,
                                    weight: assignment.weight,
                                    dueDate: assignment.dueDate || '',
                                    completed: assignment.completed
                                  });
                                  setEditingAssignment(assignment.id);
                                  setShowAssignmentForm(true);
                                }}
                                variant="outline"
                                size="sm"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                onClick={() => deleteAssignment(assignment.id)}
                                variant="outline"
                                size="sm"
                                className="text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No assignments added yet</p>
                      <Button
                        onClick={() => setShowAssignmentForm(true)}
                        variant="outline"
                        className="mt-2"
                      >
                        Add First Assignment
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Assignment Form Modal */}
        {showAssignmentForm && selectedCourse && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-white">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    {editingAssignment ? 'Edit Assignment' : 'Add Assignment'}
                  </span>
                  <Button
                    onClick={resetAssignmentForm}
                    variant="ghost"
                    size="sm"
                    className="p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="assignment-title">Title*</Label>
                  <Input
                    id="assignment-title"
                    value={assignmentForm.title}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Midterm Essay"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="assignment-type">Type</Label>
                    <Select value={assignmentForm.type} onValueChange={(value: CourseAssignment['type']) => setAssignmentForm(prev => ({ ...prev, type: value }))}>
                      <SelectTrigger id="assignment-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="assignment">Assignment</SelectItem>
                        <SelectItem value="paper">Paper</SelectItem>
                        <SelectItem value="quiz">Quiz</SelectItem>
                        <SelectItem value="test">Test</SelectItem>
                        <SelectItem value="project">Project</SelectItem>
                        <SelectItem value="final-exam">Final Exam</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="assignment-weight">Weight (%)</Label>
                    <Input
                      id="assignment-weight"
                      type="number"
                      min="0"
                      max="100"
                      value={assignmentForm.weight}
                      onChange={(e) => setAssignmentForm(prev => ({ ...prev, weight: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="assignment-total">Total Points</Label>
                    <Input
                      id="assignment-total"
                      type="number"
                      min="1"
                      value={assignmentForm.totalPoints}
                      onChange={(e) => setAssignmentForm(prev => ({ ...prev, totalPoints: parseInt(e.target.value) || 100 }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="assignment-earned">Earned Points</Label>
                    <Input
                      id="assignment-earned"
                      type="number"
                      min="0"
                      max={assignmentForm.totalPoints}
                      value={assignmentForm.earnedPoints}
                      onChange={(e) => setAssignmentForm(prev => ({ ...prev, earnedPoints: parseInt(e.target.value) || 0 }))}
                      disabled={!assignmentForm.completed}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="assignment-due">Due Date (optional)</Label>
                  <Input
                    id="assignment-due"
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, dueDate: e.target.value }))}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="assignment-completed"
                    checked={assignmentForm.completed}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, completed: e.target.checked }))}
                    className="rounded border-gray-300"
                  />
                  <Label htmlFor="assignment-completed">Assignment completed and graded</Label>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveAssignment}
                    disabled={saving}
                    className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white gap-2"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {saving ? 'Saving...' : 'Save Assignment'}
                  </Button>
                  <Button onClick={resetAssignmentForm} variant="outline">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* AI Chat Modal */}
        <AIChat
          userId={userId}
          isOpen={showAIChat}
          onClose={() => setShowAIChat(false)}
          context={aiChatContext}
          initialPrompt={aiInitialPrompt}
        />
      </div>
    </div>
  );
}

// Error boundary wrapper component
export function AcademicsManager({ userId }: AcademicsManagerProps) {
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryAttempt, setRetryAttempt] = useState(0);

  // Reset error state when userId changes
  useEffect(() => {
    setHasError(false);
    setErrorMessage('');
    setRetryAttempt(0);
  }, [userId]);

  // Error handler
  const handleError = (error: Error, errorInfo: any) => {
    console.error('AcademicsManager Error:', error, errorInfo);
    setHasError(true);
    setErrorMessage(error.message || 'An unexpected error occurred');
  };

  // Retry handler
  const handleRetry = () => {
    setHasError(false);
    setErrorMessage('');
    setRetryAttempt(prev => prev + 1);
  };

  // Reset handler
  const handleReset = () => {
    setHasError(false);
    setErrorMessage('');
    setRetryAttempt(0);
    
    // Clear localStorage for this user to start fresh
    try {
      const keysToRemove = [
        `courses_${userId}`,
        `academic_events_${userId}`,
        `academic_goals_${userId}`,
        `study_sessions_${userId}`,
        `study_resources_${userId}`,
        `dashboard_last_refresh_${userId}`
      ];
      
      keysToRemove.forEach(key => {
        localStorage.removeItem(key);
      });
      
      console.log('Cleared localStorage for fresh start');
    } catch (clearError) {
      console.error('Error clearing localStorage:', clearError);
    }
  };

  if (hasError) {
    return (
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-primary flex items-center gap-2">
              <GraduationCap className="w-6 h-6 md:w-8 md:h-8" />
              Academics Manager
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">Something went wrong</p>
          </div>
        </div>
        
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <div className="mb-3">
              <strong>Error:</strong> {errorMessage}
            </div>
            <div className="text-sm text-red-600">
              This error has been logged. The page failed to load properly, but your data should be safe.
            </div>
          </AlertDescription>
        </Alert>
        
        <div className="flex flex-col sm:flex-row gap-4">
          <Button 
            onClick={handleRetry}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again {retryAttempt > 0 && `(Attempt ${retryAttempt + 1})`}
          </Button>
          
          <Button 
            variant="outline"
            onClick={handleReset}
            className="gap-2"
          >
            <AlertTriangle className="w-4 h-4" />
            Reset & Clear Data
          </Button>
          
          <Button 
            variant="ghost"
            onClick={() => window.location.reload()}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Page
          </Button>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>What happened?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              The Academics Manager encountered an error while trying to load or display your data. 
              This could be due to:
            </p>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4">
              <li>• Network connectivity issues</li>
              <li>• Corrupted local data</li>
              <li>• Backend service unavailability</li>
              <li>• Browser compatibility issues</li>
            </ul>
            <p className="text-sm text-muted-foreground">
              Your course and academic data should be preserved. Try refreshing or resetting if the problem persists.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Wrap the main component in a try-catch
  try {
    return <AcademicsManagerInner key={`${userId}-${retryAttempt}`} userId={userId} />;
  } catch (error) {
    // This catches render errors
    console.error('Render error in AcademicsManager:', error);
    setHasError(true);
    setErrorMessage(error instanceof Error ? error.message : 'Render error occurred');
    
    // Return a minimal fallback
    return (
      <div className="p-4">
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Failed to render Academics Manager. Please refresh the page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
}
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { ScheduleManager } from './components/ScheduleManager';
import { SubcommunityManager } from './components/SubcommunityManager';
import { AcademicsManager } from './components/AcademicsManager';
import { ContentManager } from './components/ContentManager';
import { AILearning } from './components/AILearning';
import { AIChat } from './components/AIChat';
import { Settings } from './components/Settings';
import { FriendsAndGroups } from './components/FriendsAndGroups';
import { Button } from './components/ui/button';
import { 
  Calendar, 
  Users, 
  Book, 
  FileText, 
  Home, 
  Settings as SettingsIcon,
  Upload,
  Bell,
  LogOut,
  Brain,
  Menu,
  X,
  AlertCircle,
  RefreshCw,
  Clock,
  Zap,
  Users2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Alert, AlertDescription } from './components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './components/ui/dialog';
import { Toaster } from './components/ui/sonner';
import { supabase } from './utils/supabase/client';
import { projectId, publicAnonKey } from './utils/supabase/info';

type ActiveView = 'dashboard' | 'schedule' | 'subcommunity' | 'academics' | 'content' | 'ai-learning' | 'settings' | 'friends';

interface User {
  id: string;
  email: string;
  name: string;
  companionType?: string; // 'jesuit' | 'religious_other' | 'diocesan' | 'lay'
  religiousOrder?: string; // For religious_other
  subcommunity?: string; // For jesuits only
  diocese?: string; // For diocesan
  city?: string; // For lay companions
  street?: string; // For lay companions
  academicLevel?: string;
  program?: string;
  yearLevel?: string;
  semester?: string;
  studentId?: string;
  profilePicture?: string;
}

// Valid views that can be restored
const VALID_VIEWS: ActiveView[] = ['dashboard', 'schedule', 'subcommunity', 'academics', 'content', 'ai-learning', 'settings', 'friends'];

// Key for localStorage
const ACTIVE_VIEW_KEY = 'myarrupecompanion_active_view';

// Idle timeout constants (30 minutes in milliseconds)
const IDLE_TIMEOUT = 30 * 60 * 1000;
const WARNING_TIMEOUT = 5 * 60 * 1000; // Show warning 5 minutes before logout

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    // Initialize activeView from localStorage if available and valid
    if (typeof window !== 'undefined') {
      try {
        const savedView = localStorage.getItem(ACTIVE_VIEW_KEY);
        // Handle migration from old view names
        if (savedView === 'documents' || savedView === 'resources') {
          console.log('Migrating old view to content:', savedView);
          return 'content';
        }
        if (savedView && VALID_VIEWS.includes(savedView as ActiveView)) {
          console.log('Restoring saved view:', savedView);
          return savedView as ActiveView;
        }
      } catch (error) {
        console.log('Error reading saved view from localStorage:', error);
      }
    }
    return 'dashboard'; // Default fallback
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  
  // Idle timeout states
  const [showIdleWarning, setShowIdleWarning] = useState(false);
  const [warningCountdown, setWarningCountdown] = useState(5 * 60); // 5 minutes in seconds
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Activity tracking - Optimized to prevent timeouts
  const resetIdleTimer = useCallback(() => {
    if (!user) return;

    lastActivityRef.current = Date.now();
    
    // Clear existing timers safely
    try {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current);
        warningTimerRef.current = null;
      }
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    } catch (error) {
      console.log('Error clearing timers:', error);
    }
    
    // Hide warning if shown
    if (showIdleWarning) {
      setShowIdleWarning(false);
    }
    
    // Set warning timer (25 minutes) - with error handling
    try {
      warningTimerRef.current = setTimeout(() => {
        try {
          setShowIdleWarning(true);
          setWarningCountdown(5 * 60); // Reset countdown to 5 minutes
          
          // Start countdown with error handling
          countdownTimerRef.current = setInterval(() => {
            setWarningCountdown(prev => {
              if (prev <= 1) {
                try {
                  handleIdleLogout();
                } catch (error) {
                  console.error('Error in idle logout:', error);
                }
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        } catch (error) {
          console.error('Error in warning timer:', error);
        }
      }, IDLE_TIMEOUT - WARNING_TIMEOUT);
      
      // Set idle timer (30 minutes) - with error handling
      idleTimerRef.current = setTimeout(() => {
        try {
          handleIdleLogout();
        } catch (error) {
          console.error('Error in idle timer logout:', error);
        }
      }, IDLE_TIMEOUT);
    } catch (error) {
      console.error('Error setting timers:', error);
    }
  }, [user, showIdleWarning]); // Added showIdleWarning to dependencies

  const handleIdleLogout = useCallback(async () => {
    console.log('Auto-logging out due to inactivity');
    
    // Clear all timers safely
    try {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current);
        warningTimerRef.current = null;
      }
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    } catch (error) {
      console.log('Error clearing timers during logout:', error);
    }
    
    setShowIdleWarning(false);
    
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error during idle logout:', error);
      // Still proceed with logout even if signOut fails
    }
    
    setUser(null);
    setActiveView('dashboard');
    setError('You were automatically signed out due to inactivity.');
  }, []);

  const extendSession = useCallback(() => {
    setShowIdleWarning(false);
    resetIdleTimer();
  }, [resetIdleTimer]);

  // Set up activity listeners - Optimized with throttling
  useEffect(() => {
    if (!user) return;

    const activityEvents = ['mousedown', 'keypress', 'scroll', 'touchstart', 'click'];
    let activityTimeout: NodeJS.Timeout | null = null;
    
    const handleActivity = () => {
      // Throttle activity detection to prevent excessive timer resets
      if (activityTimeout) return;
      
      activityTimeout = setTimeout(() => {
        try {
          resetIdleTimer();
        } catch (error) {
          console.error('Error in activity handler:', error);
        }
        activityTimeout = null;
      }, 1000); // Only reset timers once per second max
    };

    // Add event listeners with error handling
    try {
      activityEvents.forEach(event => {
        document.addEventListener(event, handleActivity, { passive: true, capture: true });
      });

      // Initial timer setup
      resetIdleTimer();
    } catch (error) {
      console.error('Error setting up activity listeners:', error);
    }

    return () => {
      try {
        // Clear activity timeout
        if (activityTimeout) {
          clearTimeout(activityTimeout);
        }
        
        // Clean up event listeners
        activityEvents.forEach(event => {
          document.removeEventListener(event, handleActivity, true);
        });
        
        // Clear timers
        if (idleTimerRef.current) {
          clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }
        if (warningTimerRef.current) {
          clearTimeout(warningTimerRef.current);
          warningTimerRef.current = null;
        }
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
      } catch (error) {
        console.log('Error cleaning up activity listeners:', error);
      }
    };
  }, [user, resetIdleTimer]);

  // Format countdown time
  const formatCountdown = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Save activeView to localStorage whenever it changes - Optimized with debouncing
  useEffect(() => {
    if (typeof window !== 'undefined' && user) {
      // Debounce localStorage writes to prevent excessive operations
      const timeoutId = setTimeout(() => {
        try {
          localStorage.setItem(ACTIVE_VIEW_KEY, activeView);
          console.log('Saved active view to localStorage:', activeView);
        } catch (error) {
          console.log('Error saving active view to localStorage:', error);
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [activeView, user]);

  useEffect(() => {
    let isMounted = true;
    
    // Check for existing session on app load
    const initializeApp = async () => {
      if (isMounted) {
        await checkSession();
      }
    };
    
    initializeApp();
    
    // Set up auth state change listener with simplified error handling
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      
      console.log('Auth state changed:', event, session?.user?.id);
      
      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        console.log('User signed out or deleted, clearing application state');
        setUser(null);
        setActiveView('dashboard');
        setError(null);
        
        // Clear saved data on logout/deletion
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem(ACTIVE_VIEW_KEY);
            console.log('Cleared saved data on logout');
          } catch (error) {
            console.log('Error clearing saved data:', error);
          }
        }
      } else if (event === 'SIGNED_IN' && session && isMounted) {
        // Handle sign in with timeout protection
        try {
          await handleAuthSession(session);
        } catch (error) {
          console.error('Error handling sign in:', error);
          setLoading(false); // Ensure we don't stay in loading state
        }
      }
    });

    return () => {
      isMounted = false;
      try {
        subscription.unsubscribe();
      } catch (error) {
        console.log('Error unsubscribing from auth changes:', error);
      }
    };
  }, []); // Remove dependency array to prevent re-running

  const checkSession = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Checking session...');
      
      // Simplified session check with shorter timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // Reduced to 3 seconds
      
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      clearTimeout(timeoutId);
      
      if (sessionError) {
        console.error('Session error:', sessionError);
        setError(null); // Don't show error for session issues
        setLoading(false);
        return;
      }

      if (session && session.user) {
        console.log('Session found for user:', session.user.id);
        await handleAuthSession(session);
      } else {
        console.log('No active session found');
        // If no session, clear any saved view and go to dashboard
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem(ACTIVE_VIEW_KEY);
          } catch (error) {
            console.log('Error clearing saved view:', error);
          }
        }
        setActiveView('dashboard');
        setLoading(false);
      }
    } catch (error) {
      console.error('Session check error:', error);
      // Don't show timeout errors to users - just proceed to login
      console.log('Session check failed, proceeding to login screen');
      setError(null);
      setLoading(false);
    }
  };

  const handleAuthSession = async (session: any, attempt: number = 1) => {
    try {
      console.log(`Handling auth session for user ${session.user.id}, attempt ${attempt}`);
      
      let userData = null;
      
      // Try to load user profile with reduced timeout
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000); // Reduced to 2 seconds
        
        const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/user/${session.user.id}`, {
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          userData = await response.json();
          console.log('User profile loaded from server');
        } else {
          throw new Error(`Server responded with status ${response.status}`);
        }
      } catch (fetchError) {
        console.log('Server profile unavailable, using session data:', fetchError.message);
        userData = createUserDataFromSession(session);
      }
      
      // Set user data immediately - no delays
      setUser({
        id: session.user.id,
        email: userData.email || session.user.email!,
        name: userData.name || session.user.email!.split('@')[0],
        companionType: userData.companionType,
        religiousOrder: userData.religiousOrder,
        subcommunity: userData.subcommunity,
        diocese: userData.diocese,
        city: userData.city,
        street: userData.street,
        academicLevel: userData.academicLevel,
        program: userData.program,
        yearLevel: userData.yearLevel,
        semester: userData.semester,
        studentId: userData.studentId,
        profilePicture: userData.profilePicture
      });
      
      setError(null);
      setRetryCount(0);
      setLoading(false);
      
    } catch (error) {
      console.error(`Auth session handling error (attempt ${attempt}):`, error);
      
      // Only retry once to prevent infinite loops
      if (attempt < 2) {
        console.log('Retrying auth session handling...');
        setTimeout(() => handleAuthSession(session, attempt + 1), 1000); // Shorter delay
        return;
      }
      
      // Final fallback - always create user from session
      try {
        const fallbackUser = createUserDataFromSession(session);
        setUser({
          id: session.user.id,
          ...fallbackUser
        });
        console.log('Using fallback user data after retries');
      } catch (fallbackError) {
        console.error('Critical: Cannot create user from session:', fallbackError);
      }
      
      setLoading(false);
    }
  };

  // Helper function to create user data from session
  const createUserDataFromSession = (session: any) => {
    const email = session.user.email;
    const name = session.user.user_metadata?.name || 
                 session.user.user_metadata?.full_name || 
                 email?.split('@')[0] || 
                 'User';
    
    return {
      name,
      email,
      companionType: session.user.user_metadata?.companionType || '',
      religiousOrder: session.user.user_metadata?.religiousOrder || '',
      subcommunity: session.user.user_metadata?.subcommunity || '',
      diocese: session.user.user_metadata?.diocese || '',
      city: session.user.user_metadata?.city || '',
      street: session.user.user_metadata?.street || '',
      academicLevel: session.user.user_metadata?.academicLevel || '',
      program: session.user.user_metadata?.program || '',
      yearLevel: session.user.user_metadata?.yearLevel || '',
      semester: session.user.user_metadata?.semester || '',
      studentId: session.user.user_metadata?.studentId || ''
    };
  };

  const handleLogin = (userData: User) => {
    console.log('User logged in:', userData);
    setUser(userData);
    setError(null);
    // Don't change activeView here - let it stay on current or restored view
  };

  const handleLogout = async () => {
    try {
      console.log('Logging out user...');
      await supabase.auth.signOut();
      setUser(null);
      setActiveView('dashboard');
      setMobileNavOpen(false);
      setError(null);
      
      // Clear saved view on logout
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem(ACTIVE_VIEW_KEY);
          console.log('Cleared saved view on logout');
        } catch (error) {
          console.log('Error clearing saved view:', error);
        }
      }
    } catch (error) {
      console.error('Logout error:', error);
      setError('Failed to sign out properly');
    }
  };

  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
    setError(null);
    checkSession();
  }, []);

  const handleNavClick = useCallback((view: ActiveView) => {
    console.log('Navigating to view:', view);
    setActiveView(view);
    setMobileNavOpen(false);
  }, []);

  const toggleMobileNav = useCallback(() => {
    setMobileNavOpen(prev => !prev);
  }, []);

  const renderContent = () => {
    if (!user) return null;

    switch (activeView) {
      case 'dashboard':
        return <Dashboard 
          userId={user.id} 
          onNavigate={handleNavClick}
        />;
      case 'schedule':
        return <ScheduleManager userId={user.id} user={user} />;
      case 'subcommunity':
        return <SubcommunityManager userId={user.id} />;
      case 'academics':
        return <AcademicsManager userId={user.id} />;
      case 'content':
        return <ContentManager userId={user.id} user={user} />;
      case 'ai-learning':
        return <AILearning userId={user.id} />;
      case 'settings':
        return <Settings user={user} onUserUpdate={setUser} />;
      case 'friends':
        return <FriendsAndGroups userId={user.id} user={user} />;
      default:
        // Invalid view, fallback to dashboard
        console.warn('Invalid view detected, falling back to dashboard:', activeView);
        setActiveView('dashboard');
        return <Dashboard 
          userId={user.id} 
          onNavigate={handleNavClick}
        />;
    }
  };

  // Loading state with Deep Blue Theme
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-primary/5 flex items-center justify-center px-4">
        <div className="text-center max-w-md w-full">
          <div className="relative mb-8">
            <div className="w-20 h-20 bg-gradient-to-r from-primary to-accent rounded-2xl flex items-center justify-center mx-auto shadow-2xl transform rotate-12 animate-float">
              <span className="text-white font-bold text-2xl transform -rotate-12">MA</span>
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full animate-pulse shadow-lg"></div>
            <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-green-400 rounded-full animate-pulse delay-150 shadow-lg"></div>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-primary mb-3">Loading MyArrupeCompanion</h2>
          <p className="text-gray-600 mb-8 text-sm md:text-base px-2">
            {retryCount > 0 ? `Retry attempt ${retryCount}...` : 'Setting up your personalized experience...'}
          </p>
          <div className="flex justify-center">
            <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          </div>
        </div>
      </div>
    );
  }

  // Error state with Deep Blue Theme
  if (error && !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-pink-50 to-orange-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md w-full">
          <div className="w-20 h-20 bg-gradient-to-r from-red-500 to-pink-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
            <AlertCircle className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Connection Issue</h2>
          <p className="text-gray-600 mb-8 text-sm md:text-base px-2">{error}</p>
          <div className="space-y-4">
            <Button onClick={handleRetry} className="gap-2 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 shadow-lg w-full md:w-auto">
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
            <p className="text-sm text-gray-500 px-2">
              If the problem persists, please contact support or try refreshing your browser.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show auth if no user
  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50/50 to-primary/5">
      <Toaster />
      {/* Idle Warning Dialog */}
      <Dialog open={showIdleWarning} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Clock className="w-5 h-5 text-amber-500" />
              Session Timeout Warning
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {`You will be signed out in ${formatCountdown(warningCountdown)} due to inactivity. Click "Stay Signed In" to continue your session.`}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
              <p className="text-sm text-amber-800">
                <span className="font-semibold">Time remaining: </span>
                <span className="text-primary font-mono text-lg">{formatCountdown(warningCountdown)}</span>
              </p>
            </div>
          </div>
          <DialogFooter className="gap-2 flex-col sm:flex-row">
            <Button variant="outline" onClick={handleIdleLogout} className="w-full sm:w-auto order-2 sm:order-1">
              Sign Out Now
            </Button>
            <Button onClick={extendSession} className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 w-full sm:w-auto order-1 sm:order-2">
              Stay Signed In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mobile Navigation Overlay - CLEAN VERSION */}
      {mobileNavOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Error banner for partial functionality */}
      {error && user && (
        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-b border-yellow-200 px-4 py-3">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span className="text-sm text-amber-800 truncate">{error}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setError(null)} className="text-amber-800 hover:bg-amber-100 flex-shrink-0 ml-2">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* CLEAN Header */}
      <header className="bg-gradient-to-r from-primary via-accent to-primary text-white shadow-2xl sticky top-0 z-30">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              {/* Mobile menu button - ONLY on mobile */}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-white hover:bg-white/20 p-2"
                onClick={toggleMobileNav}
              >
                <Menu className="w-5 h-5" />
              </Button>
              
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-lg transform -rotate-12">
                  <span className="text-primary font-bold text-sm transform rotate-12">MA</span>
                </div>
                <div>
                  <h1 className="text-lg font-bold text-white">MyArrupeCompanion</h1>
                  <p className="text-xs text-blue-100 hidden md:block">Welcome back, {user.name}</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white hover:bg-white/20"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline ml-1">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div className="flex">
        {/* Desktop Sidebar - UNCHANGED */}
        <aside className="hidden lg:block w-64 xl:w-72 bg-white/90 backdrop-blur-xl border-r border-primary/10 min-h-[calc(100vh-65px)] p-6 overflow-y-auto shadow-xl">
          <DesktopSidebarContent 
            activeView={activeView}
            onNavClick={handleNavClick}
            user={user}
          />
        </aside>

        {/* Mobile Sidebar - CLEAN VERSION */}
        <aside className={`fixed top-0 left-0 h-full w-64 bg-white z-50 transform transition-transform duration-300 lg:hidden shadow-2xl ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-primary">Menu</h2>
              <Button variant="ghost" size="sm" onClick={() => setMobileNavOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <MobileSidebarContent 
            activeView={activeView}
            onNavClick={handleNavClick}
            user={user}
          />
        </aside>

        {/* CLEAN Main Content */}
        <main className="flex-1 min-h-[calc(100vh-65px)] mobile-clean-content">
          <div className="p-4 w-full">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}

// Desktop Sidebar Content - Updated for companion types
function DesktopSidebarContent({ 
  activeView, 
  onNavClick, 
  user 
}: { 
  activeView: ActiveView;
  onNavClick: (view: ActiveView) => void;
  user: User;
}) {
  const allNavItems = [
    { view: 'dashboard' as ActiveView, icon: Home, label: 'Dashboard' },
    { view: 'schedule' as ActiveView, icon: Calendar, label: 'Schedule' },
    { view: 'subcommunity' as ActiveView, icon: Users, label: 'Subcommunity & Apostolates', jesuitOnly: true },
    { view: 'academics' as ActiveView, icon: Book, label: 'Academics' },
    { view: 'content' as ActiveView, icon: FileText, label: 'Content Hub' },
    { view: 'friends' as ActiveView, icon: Users2, label: 'Friends & Groups' },
    { view: 'ai-learning' as ActiveView, icon: Brain, label: 'AI Learning' },
    { view: 'settings' as ActiveView, icon: SettingsIcon, label: 'Settings' },
  ];

  // Filter navigation items based on companion type
  const navItems = allNavItems.filter(item => {
    if (item.jesuitOnly) {
      return user.companionType === 'jesuit';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <nav className="space-y-2">
        {navItems.map(({ view, icon: Icon, label }) => (
          <Button
            key={view}
            variant={activeView === view ? 'default' : 'ghost'}
            className={`w-full justify-start gap-3 h-11 rounded-xl transition-all duration-200 ${
              activeView === view 
                ? 'bg-gradient-to-r from-primary to-accent text-white shadow-lg transform scale-105' 
                : 'hover:bg-primary/10 hover:scale-105 text-primary hover:text-primary'
            }`}
            onClick={() => onNavClick(view)}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            <span className="truncate text-left text-sm">{label}</span>
            {activeView === view && <Zap className="w-4 h-4 ml-auto opacity-80 flex-shrink-0" />}
          </Button>
        ))}
      </nav>

      {/* User Info */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-primary/5 border border-primary/20 shadow-sm">
        <div className="text-sm">
          <div className="font-semibold text-primary truncate flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <span className="truncate text-sm">{user.name}</span>
          </div>
          <div className="text-xs text-muted-foreground truncate mt-1 pl-10">{user.email}</div>
          {/* Display location based on companion type */}
          {user.companionType === 'jesuit' && user.subcommunity && (
            <div className="text-xs text-primary mt-2 font-medium pl-10">
              📍 {user.subcommunity}
            </div>
          )}
          {user.companionType === 'religious_other' && user.religiousOrder && (
            <div className="text-xs text-primary mt-2 font-medium pl-10">
              ⛪ {user.religiousOrder}
            </div>
          )}
          {user.companionType === 'diocesan' && user.diocese && (
            <div className="text-xs text-primary mt-2 font-medium pl-10">
              🏛️ {user.diocese}
            </div>
          )}
          {user.companionType === 'lay' && user.city && (
            <div className="text-xs text-primary mt-2 font-medium pl-10">
              🏠 {user.city}
            </div>
          )}
        </div>
      </div>

      {/* AI Status */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 shadow-sm">
        <div className="text-sm">
          <div className="font-semibold text-green-800 flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse flex-shrink-0"></div>
            <Brain className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm">AI Assistant Active</span>
          </div>
          <div className="text-xs text-green-600 mt-1 pl-7">
            🧠 Learning from activities
          </div>
        </div>
      </div>
    </div>
  );
}

// CLEAN Mobile Sidebar Content - Updated for companion types
function MobileSidebarContent({ 
  activeView, 
  onNavClick, 
  user 
}: { 
  activeView: ActiveView;
  onNavClick: (view: ActiveView) => void;
  user: User;
}) {
  const allNavItems = [
    { view: 'dashboard' as ActiveView, icon: Home, label: 'Dashboard' },
    { view: 'schedule' as ActiveView, icon: Calendar, label: 'Schedule' },
    { view: 'subcommunity' as ActiveView, icon: Users, label: 'Subcommunity', jesuitOnly: true },
    { view: 'academics' as ActiveView, icon: Book, label: 'Academics' },
    { view: 'content' as ActiveView, icon: FileText, label: 'Content Hub' },
    { view: 'friends' as ActiveView, icon: Users2, label: 'Friends' },
    { view: 'ai-learning' as ActiveView, icon: Brain, label: 'AI Learning' },

    { view: 'settings' as ActiveView, icon: SettingsIcon, label: 'Settings' },
  ];

  // Filter navigation items based on companion type
  const navItems = allNavItems.filter(item => {
    if (item.jesuitOnly) {
      return user.companionType === 'jesuit';
    }
    return true;
  });

  return (
    <div className="p-4 space-y-4">
      <nav className="space-y-2">
        {navItems.map(({ view, icon: Icon, label }) => (
          <Button
            key={view}
            variant={activeView === view ? 'default' : 'ghost'}
            className={`w-full justify-start gap-3 h-10 rounded-lg transition-all text-sm ${
              activeView === view 
                ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md' 
                : 'hover:bg-primary/10 text-primary'
            }`}
            onClick={() => onNavClick(view)}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </Button>
        ))}
      </nav>

      {/* User Info */}
      <div className="p-3 rounded-lg bg-gradient-to-r from-blue-50 to-primary/5 border border-primary/20">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center text-white text-xs font-bold">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-primary">{user.name}</div>
            <div className="text-xs text-muted-foreground">{user.email}</div>
          </div>
        </div>
      </div>

      {/* AI Status */}
      <div className="p-3 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <Brain className="w-4 h-4" />
          <span className="text-sm font-medium text-green-800">AI Assistant Active</span>
        </div>
        <div className="text-xs text-green-600 mt-1 pl-6">
          🧠 Learning from activities
        </div>
      </div>
    </div>
  );
}
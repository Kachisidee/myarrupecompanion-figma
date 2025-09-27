import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Alert, AlertDescription } from './ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { 
  User, 
  Settings as SettingsIcon,
  Save,
  Bell,
  CheckCircle,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Book,
  Brain,
  Shield,
  Info,
  UserCheck,
  GraduationCap,
  Mail,
  Smartphone,
  Globe,
  Zap,
  Star,
  Calendar,
  Users,
  Church,
  Building,
  Home,
  Camera
} from 'lucide-react';
import { supabase } from '../utils/supabase/client';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { ProfilePictureUpload } from './ProfilePictureUpload';

interface SettingsProps {
  user: {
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
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
    profilePicture?: string;
  };
  onUserUpdate: (user: any) => void;
}

export function Settings({ user, onUserUpdate }: SettingsProps) {
  const [displayName, setDisplayName] = useState(user.name || '');
  const [companionType, setCompanionType] = useState(user.companionType || '');
  const [religiousOrder, setReligiousOrder] = useState(user.religiousOrder || '');
  const [subcommunity, setSubcommunity] = useState(user.subcommunity || '');
  const [diocese, setDiocese] = useState(user.diocese || '');
  const [city, setCity] = useState(user.city || '');
  const [street, setStreet] = useState(user.street || '');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [saveMessage, setSaveMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Academic profile fields for better AI extraction
  const [academicLevel, setAcademicLevel] = useState(user.academicLevel || 'not_specified');
  const [program, setProgram] = useState(user.program || 'not_specified');
  const [yearLevel, setYearLevel] = useState(user.yearLevel || '');
  const [semester, setSemester] = useState(user.semester || 'not_specified');
  const [studentId, setStudentId] = useState(user.studentId || '');
  
  // Account deletion states
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Calculate profile completion percentage
  const calculateProfileCompletion = () => {
    let fields = [
      displayName,
      companionType,
      academicLevel !== 'not_specified' ? academicLevel : '',
      program !== 'not_specified' ? program : '',
      yearLevel,
      semester !== 'not_specified' ? semester : '',
      studentId
    ];

    // Add companion-specific fields
    if (companionType === 'jesuit') {
      fields.push(subcommunity);
    } else if (companionType === 'religious_other') {
      fields.push(religiousOrder);
    } else if (companionType === 'diocesan') {
      fields.push(diocese);
    } else if (companionType === 'lay') {
      fields.push(city, street);
    }
    
    const completedFields = fields.filter(field => field && field.trim() !== '').length;
    return Math.round((completedFields / fields.length) * 100);
  };

  const [profileCompletion, setProfileCompletion] = useState(calculateProfileCompletion());

  // Companion type options
  const companionTypes = [
    { value: 'jesuit', label: 'Jesuit' },
    { value: 'religious_other', label: 'Other Religious Order' },
    { value: 'diocesan', label: 'Diocesan Priest' },
    { value: 'lay', label: 'Lay Companion' }
  ];

  const religiousOrders = [
    { value: 'redmptoris', label: 'Redmptoris' },
    { value: 'carmelites', label: 'Carmelites' },
    { value: 'smb', label: 'SMB' },
    { value: 'maianist', label: 'Maianist' },
    { value: 'other', label: 'Other Religious Order' }
  ];

  const subcommunities = [
    'Hannan', 'Rodriguez', 'Tansi', 'Sabonete', 'Mukasa', 
    'Dzama', 'Kavuma', 'Mtima', 'Lungu'
  ];

  // Function to get academic levels based on companion type
  const getAcademicLevels = (companionType: string) => {
    if (companionType === 'lay') {
      return [
        { value: 'not_specified', label: 'Not specified' },
        { value: 'BA', label: 'Bachelor of Arts (BA)' },
        { value: 'BSC', label: 'Bachelor of Science (BSC)' },
        { value: 'MA', label: 'Master of Arts (MA)' },
        { value: 'PhD', label: 'Doctor of Philosophy (PhD)' },
        { value: 'SHORT_COURSES', label: 'Short Courses' }
      ];
    } else {
      return [
        { value: 'not_specified', label: 'Not specified' },
        { value: 'BA', label: 'Bachelor of Arts (BA)' },
        { value: 'MPhil', label: 'Master of Philosophy (MPhil)' },
        { value: 'PDP', label: 'Post Graduate Diploma (PDP)' },
        { value: 'MA', label: 'Master of Arts (MA)' },
        { value: 'PhD', label: 'Doctor of Philosophy (PhD)' },
        { value: 'UG', label: 'Undergraduate Electives' }
      ];
    }
  };

  useEffect(() => {
    setProfileCompletion(calculateProfileCompletion());
  }, [displayName, companionType, religiousOrder, subcommunity, diocese, city, street, academicLevel, program, yearLevel, semester, studentId]);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Update user profile with all information
      const updatedUser = {
        ...user,
        name: displayName,
        companionType,
        religiousOrder,
        subcommunity,
        diocese,
        city,
        street,
        academicLevel: academicLevel === 'not_specified' ? '' : academicLevel,
        program: program === 'not_specified' ? '' : program,
        yearLevel,
        semester: semester === 'not_specified' ? '' : semester,
        studentId
      };
      
      // Save to backend
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/user/${user.id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatedUser)
      });
      
      if (response.ok) {
        onUserUpdate(updatedUser);
        setSaveMessage('Settings saved successfully!');
      } else {
        setSaveMessage('Failed to save some settings. Please try again.');
      }
    } catch (error) {
      console.log('Error saving settings:', error);
      setSaveMessage('Failed to save settings. Please try again.');
    }
    
    setIsLoading(false);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') {
      setDeleteError('Please type "DELETE" to confirm account deletion.');
      return;
    }

    setIsDeleting(true);
    setDeleteError('');

    try {
      console.log('Starting account deletion process for user:', user.id);
      
      // Get the current user's access token for authentication
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.error('Error getting session for deletion:', sessionError);
        setDeleteError('Authentication error. Please try signing out and back in.');
        setIsDeleting(false);
        return;
      }

      let dataDeleted = false;
      let authDeleted = false;

      // Step 1: Delete user data from backend
      try {
        console.log('Deleting user data...');
        const deleteDataResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/delete-user-data/${user.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          }
        });

        if (deleteDataResponse.ok) {
          const dataResult = await deleteDataResponse.json();
          console.log('User data deletion result:', dataResult);
          dataDeleted = true;
        } else {
          const errorText = await deleteDataResponse.text();
          console.error('Error deleting user data:', errorText);
          setDeleteError(`Failed to delete user data: ${errorText}`);
        }
      } catch (dataDeleteError) {
        console.error('Network error deleting user data:', dataDeleteError);
        setDeleteError('Network error occurred while deleting user data.');
      }

      // Step 2: Delete user authentication (this will also sign them out)
      try {
        console.log('Deleting user authentication...');
        const deleteAuthResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/delete-user-auth/${user.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          }
        });

        if (deleteAuthResponse.ok) {
          const authResult = await deleteAuthResponse.json();
          console.log('User auth deletion result:', authResult);
          authDeleted = true;
        } else {
          const errorText = await deleteAuthResponse.text();
          console.error('Error deleting user auth:', errorText);
          // Don't show error for auth deletion as it might succeed even if response is unclear
        }
      } catch (authDeleteError) {
        console.error('Network error deleting user auth:', authDeleteError);
        // Continue anyway as the user might still be deleted
      }

      // Step 3: Clear all localStorage data for this user
      console.log('Clearing localStorage data...');
      const keysToRemove = [
        `courses_${user.id}`,
        `academic_events_${user.id}`,
        `academic_goals_${user.id}`,
        `study_sessions_${user.id}`,
        `study_resources_${user.id}`,
        `active_session_${user.id}`,
        `myarrupecompanion_active_view`,
        `schedule_${user.id}`,
        `documents_${user.id}`,
        `ai_chat_${user.id}`,
        `settings_${user.id}`
      ];

      keysToRemove.forEach(key => {
        try {
          localStorage.removeItem(key);
        } catch (e) {
          console.log(`Could not remove localStorage key: ${key}`, e);
        }
      });

      // Step 4: Sign out from Supabase (in case auth deletion didn't trigger signout)
      try {
        await supabase.auth.signOut();
        console.log('User signed out successfully');
      } catch (signOutError) {
        console.error('Error signing out:', signOutError);
        // Continue anyway as we'll reload the page
      }

      setShowDeleteDialog(false);
      
      // Show appropriate confirmation message
      const message = dataDeleted 
        ? 'Your account and all associated data have been successfully deleted. You will now be redirected to the login page.' 
        : authDeleted 
        ? 'Your account has been deleted, but some data may remain. Please contact support if needed.'
        : 'Account deletion may have been partially successful. Please contact support to verify complete deletion.';
      
      alert(message);
      
      // Force page reload to clear any remaining state and redirect to login
      window.location.href = window.location.origin;
      
    } catch (error) {
      console.error('Unexpected error during account deletion:', error);
      setDeleteError('An unexpected error occurred. Please try again or contact support.');
      setIsDeleting(false);
    }
  };

  const getProfileCompletionBadge = () => {
    if (profileCompletion >= 90) return { variant: 'default' as const, text: 'Complete' };
    if (profileCompletion >= 70) return { variant: 'secondary' as const, text: 'Almost Done' };
    if (profileCompletion >= 50) return { variant: 'outline' as const, text: 'In Progress' };
    return { variant: 'destructive' as const, text: 'Incomplete' };
  };

  // Get companion type display info
  const getCompanionTypeDisplay = () => {
    switch (companionType) {
      case 'jesuit':
        return { icon: Users, label: 'Jesuit', color: 'text-blue-600' };
      case 'religious_other':
        return { icon: Church, label: 'Religious Order', color: 'text-purple-600' };
      case 'diocesan':
        return { icon: Building, label: 'Diocesan Priest', color: 'text-green-600' };
      case 'lay':
        return { icon: Home, label: 'Lay Companion', color: 'text-orange-600' };
      default:
        return { icon: User, label: 'Not Specified', color: 'text-gray-600' };
    }
  };

  const CompanionTypeIcon = getCompanionTypeDisplay().icon;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-primary">Settings</h2>
          <p className="text-muted-foreground">Manage your account and preferences</p>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          <CompanionTypeIcon className="w-4 h-4 mr-2" />
          {getCompanionTypeDisplay().label}
        </Badge>
      </div>

      {/* Profile Completion Progress */}
      <Card className="shadow-lg border-primary/10">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Profile Completion</span>
            <span className="text-sm text-muted-foreground">{profileCompletion}%</span>
          </div>
          <Progress value={profileCompletion} className="h-2" />
          {profileCompletion < 100 && (
            <p className="text-xs text-muted-foreground mt-2">
              Complete your profile to get personalized AI recommendations
            </p>
          )}
        </CardContent>
      </Card>

      {/* Save Message */}
      {saveMessage && (
        <Alert className={saveMessage.includes('success') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className={saveMessage.includes('success') ? 'text-green-800' : 'text-red-800'}>
            {saveMessage}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile" className="gap-2">
            <UserCheck className="w-4 h-4" />
            <span className="hidden sm:inline">Profile</span>
          </TabsTrigger>
          <TabsTrigger value="academic" className="gap-2">
            <GraduationCap className="w-4 h-4" />
            <span className="hidden sm:inline">Academic</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="w-4 h-4" />
            <span className="hidden sm:inline">Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="account" className="gap-2">
            <Shield className="w-4 h-4" />
            <span className="hidden sm:inline">Account</span>
          </TabsTrigger>
        </TabsList>

        {/* Profile Settings Tab */}
        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Profile Information */}
            <Card className="shadow-lg border-primary/10">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <UserCheck className="w-5 h-5" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="displayName" className="text-sm font-medium">Display Name</Label>
                  <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your display name"
                    className="h-11"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      value={user.email}
                      disabled
                      className="pl-10 h-11 bg-muted"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="companionType" className="text-sm font-medium">Companion Type</Label>
                  <Select value={companionType} onValueChange={setCompanionType}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select Companion Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {companionTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Companion-specific fields */}
                {companionType === 'jesuit' && (
                  <div className="space-y-2">
                    <Label htmlFor="subcommunity" className="text-sm font-medium">Subcommunity</Label>
                    <Select value={subcommunity} onValueChange={setSubcommunity}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select Subcommunity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Subcommunity</SelectItem>
                        {subcommunities.map(sub => (
                          <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {companionType === 'religious_other' && (
                  <div className="space-y-2">
                    <Label htmlFor="religiousOrder" className="text-sm font-medium">Religious Order</Label>
                    <Select value={religiousOrder} onValueChange={setReligiousOrder}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select Religious Order" />
                      </SelectTrigger>
                      <SelectContent>
                        {religiousOrders.map(order => (
                          <SelectItem key={order.value} value={order.value}>{order.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {companionType === 'diocesan' && (
                  <div className="space-y-2">
                    <Label htmlFor="diocese" className="text-sm font-medium">Diocese</Label>
                    <Input
                      id="diocese"
                      value={diocese}
                      onChange={(e) => setDiocese(e.target.value)}
                      placeholder="Enter your diocese"
                      className="h-11"
                    />
                  </div>
                )}

                {companionType === 'lay' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-sm font-medium">City</Label>
                      <Input
                        id="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Enter your city"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="street" className="text-sm font-medium">Street Address</Label>
                      <Input
                        id="street"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="Enter your street address"
                        className="h-11"
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Profile Stats */}
            <Card className="shadow-lg border-primary/10">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Info className="w-5 h-5" />
                  Account Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">Account Type</p>
                    <Badge variant="secondary" className="font-medium">
                      {getCompanionTypeDisplay().label}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">Profile Status</p>
                    <Badge variant={getProfileCompletionBadge().variant}>
                      {getProfileCompletionBadge().text}
                    </Badge>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Email System</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Active
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">AI Assistant</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Active
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Google Integration</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Ready
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Academic Profile Tab */}
        <TabsContent value="academic" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Academic Details */}
            <Card className="shadow-lg border-primary/10">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Book className="w-5 h-5" />
                  Academic Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="academicLevel" className="text-sm font-medium">Academic Level</Label>
                    <Select value={academicLevel} onValueChange={setAcademicLevel}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select Academic Level" />
                      </SelectTrigger>
                      <SelectContent>
                        {getAcademicLevels(companionType).map(level => (
                          <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="program" className="text-sm font-medium">
                      {companionType === 'lay' ? 'Program Name' : 'Program Code'}
                    </Label>
                    {companionType === 'lay' ? (
                      <Input
                        id="program"
                        value={program === 'not_specified' ? '' : program}
                        onChange={(e) => setProgram(e.target.value || 'not_specified')}
                        placeholder="Enter your program name"
                        className="h-11"
                      />
                    ) : (
                      <Select value={program} onValueChange={setProgram}>
                        <SelectTrigger className="h-11">
                          <SelectValue placeholder="Select Program" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="not_specified">Not specified</SelectItem>
                          <SelectItem value="Aph">Aph (BA Philosophy)</SelectItem>
                          <SelectItem value="PUG">PUG (MPhil)</SelectItem>
                          <SelectItem value="PDP">PDP (Post Graduate Diploma)</SelectItem>
                          <SelectItem value="P/G">P/G (MA/PhD)</SelectItem>
                          <SelectItem value="U/G">U/G (Undergraduate Electives)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="yearLevel" className="text-sm font-medium">Year/Semester Level</Label>
                    <Input
                      id="yearLevel"
                      value={yearLevel}
                      onChange={(e) => setYearLevel(e.target.value)}
                      placeholder="e.g., Year 1, Semester 2"
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="semester" className="text-sm font-medium">Current Semester</Label>
                    <Select value={semester} onValueChange={setSemester}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select Semester" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_specified">Not specified</SelectItem>
                        <SelectItem value="semester_1_2024">Semester 1, 2024</SelectItem>
                        <SelectItem value="semester_2_2024">Semester 2, 2024</SelectItem>
                        <SelectItem value="semester_1_2025">Semester 1, 2025</SelectItem>
                        <SelectItem value="semester_2_2025">Semester 2, 2025</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="studentId" className="text-sm font-medium">Student ID</Label>
                  <Input
                    id="studentId"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="Enter your student ID"
                    className="h-11"
                  />
                </div>
              </CardContent>
            </Card>

            {/* AI Learning Enhancement */}
            <Card className="shadow-lg border-primary/10">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Brain className="w-5 h-5" />
                  AI Learning Enhancement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-gradient-to-r from-blue-50 to-primary/5 border border-primary/20">
                  <h4 className="font-semibold text-primary mb-2">Academic Profile Benefits</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Personalized study recommendations</li>
                    <li>• Academic calendar integration</li>
                    <li>• Semester-specific planning</li>
                    <li>• Program-relevant resources</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Profile AI Score</span>
                    <Badge variant="outline" className={profileCompletion >= 80 ? "text-green-600 border-green-600" : "text-yellow-600 border-yellow-600"}>
                      {profileCompletion >= 80 ? "Excellent" : "Good"}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Learning Optimization</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Active
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card className="shadow-lg border-primary/10">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-primary">
                <Bell className="w-5 h-5" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="space-y-1">
                    <div className="font-medium">Email Notifications</div>
                    <div className="text-sm text-muted-foreground">
                      Receive weekly summaries and important updates via email
                    </div>
                  </div>
                  <Switch
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="space-y-1">
                    <div className="font-medium">Push Notifications</div>
                    <div className="text-sm text-muted-foreground">
                      Get notified about scheduled activities and reminders
                    </div>
                  </div>
                  <Switch
                    checked={pushNotifications}
                    onCheckedChange={setPushNotifications}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-semibold">Notification Schedule</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <div className="font-medium text-primary">Weekly Summary</div>
                    <div className="text-muted-foreground">Every Sunday at 6:00 PM</div>
                  </div>
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <div className="font-medium text-primary">Daily Reminders</div>
                    <div className="text-muted-foreground">30 minutes before activities</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Account Tab */}
        <TabsContent value="account" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Account Management */}
            <Card className="shadow-lg border-primary/10">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Shield className="w-5 h-5" />
                  Account Management
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Account Status</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Active
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Data Sync</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Enabled
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Backup Status</span>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Up to Date
                    </Badge>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Button variant="outline" className="w-full gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Refresh Account Data
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Danger Zone */}
            <Card className="shadow-lg border-red-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-red-600">
                  <AlertTriangle className="w-5 h-5" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                  <div className="font-medium text-red-800 mb-2">Delete Account</div>
                  <div className="text-sm text-red-600 mb-4">
                    This action cannot be undone. All your data will be permanently deleted.
                  </div>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => setShowDeleteDialog(true)}
                    className="gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Account
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleSave} 
          disabled={isLoading}
          className="gap-2 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
        >
          {isLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {isLoading ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {/* Delete Account Dialog - Fixed DOM nesting */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Account
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm text-red-800 font-medium mb-2">
                ⚠️ This action will permanently delete:
              </p>
              <ul className="text-xs text-red-700 space-y-1 ml-4">
                <li>• Your user profile and account</li>
                <li>• All schedule and calendar data</li>
                <li>• Academic information and courses</li>
                <li>• Documents and AI chat history</li>
                <li>• Settings and preferences</li>
                <li>• Apostolate and subcommunity data</li>
              </ul>
              <p className="text-xs text-red-600 mt-2 font-medium">
                This action cannot be undone.
              </p>
            </div>
            
            {deleteError && (
              <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-red-800">
                  {deleteError}
                </AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="deleteConfirmation" className="text-sm font-medium">
                Type "DELETE" to confirm account deletion:
              </Label>
              <Input
                id="deleteConfirmation"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="DELETE"
                className="font-mono"
                disabled={isDeleting}
              />
              <p className="text-xs text-muted-foreground">
                This must match exactly: DELETE
              </p>
            </div>
            
            {isDeleting && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                  <span className="text-sm text-blue-800">
                    Deleting your account and all data... Please wait.
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowDeleteDialog(false);
                setDeleteConfirmation('');
                setDeleteError('');
              }}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteAccount}
              disabled={isDeleting || deleteConfirmation !== 'DELETE'}
              className="gap-2"
            >
              {isDeleting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              {isDeleting ? 'Deleting...' : 'Delete Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
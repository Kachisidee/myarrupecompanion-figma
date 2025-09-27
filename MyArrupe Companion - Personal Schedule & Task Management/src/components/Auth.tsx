import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { 
  Loader2, 
  Mail, 
  Lock, 
  User, 
  AlertCircle, 
  CheckCircle, 
  GraduationCap,
  Users,
  ArrowRight,
  ArrowLeft,
  Star,
  BookOpen,
  Building,
  Calendar
} from 'lucide-react';
import { supabase } from '../utils/supabase/client';
import { projectId, publicAnonKey } from '../utils/supabase/info';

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

interface AuthProps {
  onLogin: (user: User) => void;
}

export function Auth({ onLogin }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [signupStep, setSignupStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    // Basic Information
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    
    // Companion Information
    companionType: '',
    religiousOrder: '',
    subcommunity: '',
    diocese: '',
    city: '',
    street: '',
    
    // Academic Information
    academicLevel: '',
    program: '',
    yearLevel: '',
    semester: '',
    studentId: ''
  });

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

  const getAcademicLevels = (companionType: string) => {
    if (companionType === 'lay') {
      return [
        { value: 'BA', label: 'Bachelor of Arts (BA)' },
        { value: 'BSC', label: 'Bachelor of Science (BSC)' },
        { value: 'MA', label: 'Master of Arts (MA)' },
        { value: 'PhD', label: 'Doctor of Philosophy (PhD)' },
        { value: 'SHORT_COURSES', label: 'Short Courses' }
      ];
    } else {
      return [
        { value: 'BA', label: 'Bachelor of Arts (BA)' },
        { value: 'MPhil', label: 'Master of Philosophy (MPhil)' },
        { value: 'PDP', label: 'Post Graduate Diploma (PDP)' },
        { value: 'MA', label: 'Master of Arts (MA)' },
        { value: 'PhD', label: 'Doctor of Philosophy (PhD)' },
        { value: 'UG', label: 'Undergraduate Electives' }
      ];
    }
  };

  const programs = [
    { value: 'Aph', label: 'Aph (BA Philosophy)' },
    { value: 'PUG', label: 'PUG (MPhil)' },
    { value: 'PDP', label: 'PDP (Post Graduate Diploma)' },
    { value: 'P/G', label: 'P/G (MA/PhD)' },
    { value: 'U/G', label: 'U/G (Undergraduate Electives)' }
  ];

  const semesters = [
    { value: 'Semester 1', label: 'Semester 1' },
    { value: 'Semester 2', label: 'Semester 2' },
    { value: 'Semester 3', label: 'Semester 3' }
  ];

  // Calculate signup completion percentage
  const calculateSignupCompletion = () => {
    const step1Fields = [formData.name, formData.email, formData.password, formData.confirmPassword];
    
    // Step 2 fields depend on companion type
    let step2Fields = [formData.companionType];
    if (formData.companionType === 'jesuit') {
      step2Fields.push(formData.subcommunity);
    } else if (formData.companionType === 'religious_other') {
      step2Fields.push(formData.religiousOrder);
    } else if (formData.companionType === 'diocesan') {
      step2Fields.push(formData.diocese);
    } else if (formData.companionType === 'lay') {
      step2Fields.push(formData.city, formData.street);
    }
    
    const step3Fields = [formData.academicLevel, formData.program, formData.yearLevel, formData.semester];
    
    const step1Completion = step1Fields.filter(field => field && field.trim() !== '').length / step1Fields.length;
    const step2Completion = step2Fields.filter(field => field && field.trim() !== '').length / step2Fields.length;
    const step3Completion = step3Fields.filter(field => field && field.trim() !== '').length / step3Fields.length;
    
    if (signupStep === 1) return step1Completion * 100;
    if (signupStep === 2) return (step1Completion + step2Completion) * 50;
    return (step1Completion + step2Completion + step3Completion) * 33.33;
  };

  useEffect(() => {
    // Check if user is already logged in
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (session && session.user) {
        // Get user profile from server
        const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/user/${session.user.id}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const userData = await response.json();
          onLogin({
            id: session.user.id,
            email: session.user.email!,
            name: userData.name || session.user.email!.split('@')[0],
            subcommunity: userData.subcommunity,
            academicLevel: userData.academicLevel,
            program: userData.program,
            yearLevel: userData.yearLevel,
            semester: userData.semester,
            studentId: userData.studentId
          });
        }
      }
    } catch (error) {
      console.log('Session check error:', error);
    }
  };

  const validateAJUEmail = (email: string): boolean => {
    // Allow super admin email
    if (email === 'eberechukwusj@gmail.com') {
      return true;
    }
    // Regular AJU email validation
    return email.endsWith('@aju.ac.zw') || email.endsWith('@student.aju.ac.zw') || email.endsWith('@staff.aju.ac.zw');
  };

  const validateStep1 = (): boolean => {
    if (!formData.name.trim()) {
      setError('Please enter your full name');
      return false;
    }
    if (!validateAJUEmail(formData.email)) {
      setError('Please use your AJU email address (@aju.ac.zw, @student.aju.ac.zw, or @staff.aju.ac.zw)');
      return false;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!formData.companionType) {
      setError('Please select your companion type');
      return false;
    }
    
    if (formData.companionType === 'jesuit' && !formData.subcommunity) {
      setError('Please select your subcommunity');
      return false;
    }
    
    if (formData.companionType === 'religious_other' && !formData.religiousOrder) {
      setError('Please select your religious order');
      return false;
    }
    
    if (formData.companionType === 'diocesan' && !formData.diocese) {
      setError('Please enter your diocese');
      return false;
    }
    
    if (formData.companionType === 'lay' && (!formData.city || !formData.street)) {
      setError('Please enter your city and street');
      return false;
    }
    
    return true;
  };

  const validateStep3 = (): boolean => {
    if (!formData.academicLevel) {
      setError('Please select your academic level');
      return false;
    }
    if (!formData.program) {
      setError('Please select your program');
      return false;
    }
    if (!formData.yearLevel.trim()) {
      setError('Please enter your year/semester level');
      return false;
    }
    if (!formData.semester) {
      setError('Please select your current semester');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setError('');
    
    if (signupStep === 1 && validateStep1()) {
      setSignupStep(2);
    } else if (signupStep === 2 && validateStep2()) {
      setSignupStep(3);
    }
  };

  const handlePrevStep = () => {
    setError('');
    if (signupStep > 1) {
      setSignupStep(signupStep - 1);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Final validation
    if (!validateStep1() || !validateStep2() || !validateStep3()) {
      setLoading(false);
      return;
    }

    try {
      // Create user account via server with all academic information
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/auth/signup`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          companionType: formData.companionType,
          religiousOrder: formData.religiousOrder || '',
          subcommunity: formData.subcommunity || '',
          diocese: formData.diocese || '',
          city: formData.city || '',
          street: formData.street || '',
          academicLevel: formData.academicLevel,
          program: formData.program,
          yearLevel: formData.yearLevel,
          semester: formData.semester,
          studentId: formData.studentId || '' // Optional field
        })
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess('Account created successfully! You can now sign in with your complete profile.');
        setMode('login');
        setSignupStep(1);
        setFormData({ 
          email: formData.email, 
          password: '', 
          confirmPassword: '', 
          name: '', 
          companionType: '',
          religiousOrder: '',
          subcommunity: '',
          diocese: '',
          city: '',
          street: '',
          academicLevel: '',
          program: '',
          yearLevel: '',
          semester: '',
          studentId: ''
        });
      } else {
        setError(result.error || 'Failed to create account');
      }
    } catch (error) {
      console.log('Signup error:', error);
      setError('Failed to create account. Please try again.');
    }

    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!validateAJUEmail(formData.email)) {
      setError('Please use your AJU email address');
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password
      });

      if (error) {
        setError(error.message);
      } else if (data.session) {
        // Get user profile with academic information
        const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/user/${data.session.user.id}`, {
          headers: {
            'Authorization': `Bearer ${data.session.access_token}`,
            'Content-Type': 'application/json'
          }
        });

        let userData = { 
          name: data.session.user.email!.split('@')[0], 
          companionType: '',
          religiousOrder: '',
          subcommunity: '',
          diocese: '',
          city: '',
          street: '',
          academicLevel: '',
          program: '',
          yearLevel: '',
          semester: '',
          studentId: ''
        };
        
        if (response.ok) {
          userData = await response.json();
        }

        onLogin({
          id: data.session.user.id,
          email: data.session.user.email!,
          name: userData.name,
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
          studentId: userData.studentId
        });
      }
    } catch (error) {
      console.log('Login error:', error);
      setError('Failed to sign in. Please try again.');
    }

    setLoading(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const renderSignupStep1 = () => (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="font-semibold text-primary flex items-center justify-center gap-2">
          <User className="w-5 h-5" />
          Basic Information
        </h3>
        <p className="text-sm text-muted-foreground">Tell us about yourself</p>
      </div>

      <div>
        <Label htmlFor="name">Full Name</Label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="name"
            type="text"
            placeholder="Enter your full name"
            value={formData.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            className="pl-10"
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="email">AJU Email Address</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="email"
            type="email"
            placeholder="your.name@aju.ac.zw"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="pl-10"
            required
          />
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Use your official AJU email address
        </p>
      </div>

      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            className="pl-10"
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="confirmPassword">Confirm Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
            className="pl-10"
            required
          />
        </div>
      </div>
    </div>
  );

  const renderSignupStep2 = () => (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="font-semibold text-primary flex items-center justify-center gap-2">
          <Users className="w-5 h-5" />
          Community Information
        </h3>
        <p className="text-sm text-muted-foreground">Tell us about your companion type</p>
      </div>

      <div>
        <Label htmlFor="companionType">Companion Type</Label>
        <Select value={formData.companionType} onValueChange={(value) => handleInputChange('companionType', value)}>
          <SelectTrigger className="h-11">
            <SelectValue placeholder="Select your companion type" />
          </SelectTrigger>
          <SelectContent>
            {companionTypes.map(type => (
              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Conditional fields based on companion type */}
      {formData.companionType === 'jesuit' && (
        <div>
          <Label htmlFor="subcommunity">Subcommunity</Label>
          <Select value={formData.subcommunity} onValueChange={(value) => handleInputChange('subcommunity', value)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select your subcommunity" />
            </SelectTrigger>
            <SelectContent>
              {subcommunities.map(sub => (
                <SelectItem key={sub} value={sub}>{sub}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            Your Jesuit subcommunity for activities and duties
          </p>
        </div>
      )}

      {formData.companionType === 'religious_other' && (
        <div>
          <Label htmlFor="religiousOrder">Religious Order</Label>
          <Select value={formData.religiousOrder} onValueChange={(value) => handleInputChange('religiousOrder', value)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select your religious order" />
            </SelectTrigger>
            <SelectContent>
              {religiousOrders.map(order => (
                <SelectItem key={order.value} value={order.value}>{order.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            Your religious community or order
          </p>
        </div>
      )}

      {formData.companionType === 'diocesan' && (
        <div>
          <Label htmlFor="diocese">Diocese</Label>
          <Input
            id="diocese"
            type="text"
            placeholder="Enter your diocese name"
            value={formData.diocese}
            onChange={(e) => handleInputChange('diocese', e.target.value)}
            className="h-11"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            The diocese you belong to
          </p>
        </div>
      )}

      {formData.companionType === 'lay' && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="city">City</Label>
            <Input
              id="city"
              type="text"
              placeholder="Enter your city"
              value={formData.city}
              onChange={(e) => handleInputChange('city', e.target.value)}
              className="h-11"
              required
            />
          </div>
          <div>
            <Label htmlFor="street">Street Address</Label>
            <Input
              id="street"
              type="text"
              placeholder="Enter your street address"
              value={formData.street}
              onChange={(e) => handleInputChange('street', e.target.value)}
              className="h-11"
              required
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Your residential address for location-based services
          </p>
        </div>
      )}

      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <h4 className="font-medium text-primary mb-2">Why we need this information:</h4>
        <ul className="text-sm text-muted-foreground space-y-1">
          {formData.companionType === 'jesuit' && (
            <>
              <li>• 👥 Find your subcommunity activities and meetings</li>
              <li>• 🍳 Track cooking and cleaning duties</li>
              <li>• 📅 Get relevant schedule updates</li>
              <li>• 🤝 Connect with your community members</li>
            </>
          )}
          {formData.companionType === 'religious_other' && (
            <>
              <li>• ⛪ Connect with your religious community</li>
              <li>• 📅 Get relevant liturgical schedules</li>
              <li>• 🤝 Find community-specific activities</li>
            </>
          )}
          {formData.companionType === 'diocesan' && (
            <>
              <li>• 🏛️ Connect with diocesan activities</li>
              <li>• 📅 Track diocesan events and schedules</li>
              <li>• 👨‍💼 Find pastoral duties and assignments</li>
            </>
          )}
          {formData.companionType === 'lay' && (
            <>
              <li>• 🏠 Get location-relevant information</li>
              <li>• 📍 Find nearby campus activities</li>
              <li>• 🚗 Optimize travel and scheduling</li>
            </>
          )}
          {!formData.companionType && (
            <li>• 🎯 Customize your experience based on your role</li>
          )}
        </ul>
      </div>
    </div>
  );

  const renderSignupStep3 = () => (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="font-semibold text-primary flex items-center justify-center gap-2">
          <GraduationCap className="w-5 h-5" />
          Academic Profile
        </h3>
        <p className="text-sm text-muted-foreground">Help our AI understand your academic needs</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="academicLevel">Academic Level</Label>
          <Select value={formData.academicLevel} onValueChange={(value) => handleInputChange('academicLevel', value)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select Level" />
            </SelectTrigger>
            <SelectContent>
              {getAcademicLevels(formData.companionType).map(level => (
                <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="program">
            {formData.companionType === 'lay' ? 'Program Name' : 'Program Code'}
          </Label>
          {formData.companionType === 'lay' ? (
            <Input
              id="program"
              type="text"
              placeholder="Enter your program name"
              value={formData.program}
              onChange={(e) => handleInputChange('program', e.target.value)}
              className="h-11"
              required
            />
          ) : (
            <Select value={formData.program} onValueChange={(value) => handleInputChange('program', value)}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select Program" />
              </SelectTrigger>
              <SelectContent>
                {programs.map(prog => (
                  <SelectItem key={prog.value} value={prog.value}>{prog.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="yearLevel">Year/Semester Level</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="yearLevel"
              type="text"
              placeholder="e.g., Year 1, Semester 2"
              value={formData.yearLevel}
              onChange={(e) => handleInputChange('yearLevel', e.target.value)}
              className="pl-10"
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="semester">Current Semester</Label>
          <Select value={formData.semester} onValueChange={(value) => handleInputChange('semester', value)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select Semester" />
            </SelectTrigger>
            <SelectContent>
              {semesters.map(sem => (
                <SelectItem key={sem.value} value={sem.value}>{sem.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="studentId">Student ID (Optional)</Label>
        <div className="relative">
          <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="studentId"
            type="text"
            placeholder="Your student ID number"
            value={formData.studentId}
            onChange={(e) => handleInputChange('studentId', e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h4 className="font-medium text-green-800 mb-2 flex items-center gap-2">
          <Star className="w-4 h-4" />
          Enhanced AI Features
        </h4>
        <ul className="text-sm text-green-700 space-y-1">
          <li>• 🎓 Automatic course recognition and filtering</li>
          <li>• 📚 Personalized timetable extraction</li>
          <li>• 📄 Smart document processing for your level</li>
          <li>• 💡 Academic recommendations and insights</li>
        </ul>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-primary rounded-full flex items-center justify-center">
            <span className="text-white font-bold text-xl">MA</span>
          </div>
          <CardTitle className="text-xl md:text-2xl text-primary">
            {mode === 'login' ? 'Welcome Back' : 'Join MyArrupeCompanion'}
          </CardTitle>
          <p className="text-sm md:text-base text-muted-foreground">
            {mode === 'login' 
              ? 'Sign in to access your personal assistant' 
              : 'Create your complete academic profile'
            }
          </p>
          
          {mode === 'signup' && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-primary">Profile Setup</span>
                <Badge variant="secondary">
                  Step {signupStep} of 3
                </Badge>
              </div>
              <Progress value={calculateSignupCompletion()} className="h-2" />
            </div>
          )}
        </CardHeader>
        
        <CardContent>
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">AJU Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="your.name@aju.ac.zw"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="border-green-200 bg-green-50 text-green-700">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign In
              </Button>
            </form>
          ) : (
            <div>
              {signupStep === 1 && renderSignupStep1()}
              {signupStep === 2 && renderSignupStep2()}
              {signupStep === 3 && renderSignupStep3()}

              {error && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex justify-between mt-6">
                {signupStep > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrevStep}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </Button>
                )}
                
                <div className="flex-1"></div>
                
                {signupStep < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNextStep}
                    className="gap-2"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSignup}
                    disabled={loading}
                    className="gap-2"
                  >
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Account
                    <CheckCircle className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          <Separator className="my-4" />

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
                setSuccess('');
                setSignupStep(1);
              }}
              className="text-sm text-primary hover:underline"
            >
              {mode === 'login' 
                ? "Don't have an account? Sign up" 
                : 'Already have an account? Sign in'
              }
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
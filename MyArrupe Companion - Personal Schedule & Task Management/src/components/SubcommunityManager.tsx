import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';
import { Users, Plus, Calendar, Clock, MapPin, Utensils, Church, Trash2, Edit2, Loader2, CalendarPlus, BookOpen, AlertCircle, CheckCircle2, DollarSign, Receipt, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface Apostolate {
  id: string;
  name: string;
  description: string;
  schedule: string[];
  location?: string;
  responsible?: string;
  startTime?: string;
  endTime?: string;
  recurring?: boolean;
  recurringDays?: string[];
}

interface SubcommunityActivity {
  id: string;
  subcommunity: string;
  activity: string;
  date: string;
  time: string;
  endTime?: string;
  type: 'mass_animation' | 'dish_washing' | 'cleaning' | 'social_event' | 'prayer_session' | 'community_service' | 'evening_prayer' | 'community_mass' | 'recollection' | 'custom';
  customType?: string;
  location?: string;
  description?: string;
  recurring?: boolean;
  recurringPattern?: 'weekly' | 'monthly' | 'daily';
  scheduledToCalendar?: boolean;
}

interface ScheduleItem {
  id: string;
  title: string;
  type: 'apostolate' | 'academic' | 'subcommunity' | 'personal' | 'community';
  date: string;
  startTime: string;
  endTime?: string;
  subcommunity?: string;
  description?: string;
  recurring?: string;
  recurringDays?: string[];
}

interface PersonaliaEntry {
  id: string;
  amount: number;
  description: string;
  category: 'food' | 'transport' | 'academic' | 'personal' | 'other';
  date: string;
  type: 'expense' | 'income';
}

interface PersonaliaData {
  monthlyAllowance: number;
  currentMonth: string;
  entries: PersonaliaEntry[];
  totalSpent: number;
  remaining: number;
}

interface SubcommunityManagerProps {
  userId: string;
}

export function SubcommunityManager({ userId }: SubcommunityManagerProps) {
  const [apostolates, setApostolates] = useState<Apostolate[]>([]);
  const [activities, setActivities] = useState<SubcommunityActivity[]>([]);
  const [selectedSubcommunity, setSelectedSubcommunity] = useState<string>('');
  const [isAddApostolateOpen, setIsAddApostolateOpen] = useState(false);
  const [isAddActivityOpen, setIsAddActivityOpen] = useState(false);
  const [isScheduleToCalendarOpen, setIsScheduleToCalendarOpen] = useState(false);
  const [selectedItemForScheduling, setSelectedItemForScheduling] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [error, setError] = useState('');
  
  // Personalia state
  const [personaliaData, setPersonaliaData] = useState<PersonaliaData>({
    monthlyAllowance: 0,
    currentMonth: new Date().toISOString().slice(0, 7), // YYYY-MM format
    entries: [],
    totalSpent: 0,
    remaining: 0
  });
  const [isAddPersonaliaOpen, setIsAddPersonaliaOpen] = useState(false);
  const [isSetAllowanceOpen, setIsSetAllowanceOpen] = useState(false);
  const [newPersonaliaEntry, setNewPersonaliaEntry] = useState({
    amount: '',
    description: '',
    category: 'other' as const,
    type: 'expense' as const
  });
  const [success, setSuccess] = useState('');

  const subcommunities = [
    'Hannan', 'Rodriguez', 'Tansi', 'Sabonete', 'Mukasa', 
    'Dzama', 'Kavuma', 'Mtima', 'Lungu'
  ];

  const daysOfWeek = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 
    'Friday', 'Saturday', 'Sunday'
  ];

  const activityTypes = [
    { value: 'mass_animation', label: 'Mass Animation', icon: <Church className="w-4 h-4" />, color: 'bg-blue-100 text-blue-800' },
    { value: 'dish_washing', label: 'Dish Washing (Wednesday Socials)', icon: <Utensils className="w-4 h-4" />, color: 'bg-orange-100 text-orange-800' },
    { value: 'cleaning', label: 'Saturday Cleaning', icon: <Trash2 className="w-4 h-4" />, color: 'bg-yellow-100 text-yellow-800' },
    { value: 'evening_prayer', label: 'Evening Prayer', icon: <Church className="w-4 h-4" />, color: 'bg-indigo-100 text-indigo-800' },
    { value: 'community_mass', label: 'Community Mass', icon: <Church className="w-4 h-4" />, color: 'bg-purple-100 text-purple-800' },
    { value: 'recollection', label: 'Recollection', icon: <BookOpen className="w-4 h-4" />, color: 'bg-teal-100 text-teal-800' },
    { value: 'social_event', label: 'Social Event', icon: <Users className="w-4 h-4" />, color: 'bg-pink-100 text-pink-800' },
    { value: 'prayer_session', label: 'Prayer Session', icon: <Church className="w-4 h-4" />, color: 'bg-violet-100 text-violet-800' },
    { value: 'community_service', label: 'Community Service', icon: <Users className="w-4 h-4" />, color: 'bg-green-100 text-green-800' },
    { value: 'custom', label: 'Custom Activity', icon: <Plus className="w-4 h-4" />, color: 'bg-gray-100 text-gray-800' }
  ];

  const personaliaCategories = [
    { value: 'food', label: 'Food & Dining', icon: <Utensils className="w-4 h-4" />, color: 'bg-orange-100 text-orange-800' },
    { value: 'transport', label: 'Transport', icon: <Calendar className="w-4 h-4" />, color: 'bg-blue-100 text-blue-800' },
    { value: 'academic', label: 'Academic Materials', icon: <BookOpen className="w-4 h-4" />, color: 'bg-green-100 text-green-800' },
    { value: 'personal', label: 'Personal Care', icon: <Users className="w-4 h-4" />, color: 'bg-purple-100 text-purple-800' },
    { value: 'other', label: 'Other', icon: <DollarSign className="w-4 h-4" />, color: 'bg-gray-100 text-gray-800' }
  ];

  const [newApostolate, setNewApostolate] = useState({
    name: '',
    description: '',
    schedule: [] as string[],
    location: '',
    responsible: '',
    startTime: '',
    endTime: '',
    recurring: false,
    recurringDays: [] as string[]
  });

  const [newActivity, setNewActivity] = useState({
    subcommunity: '',
    activity: '',
    date: '',
    time: '',
    endTime: '',
    type: 'mass_animation' as const,
    customType: '',
    location: '',
    description: '',
    recurring: false,
    recurringPattern: 'weekly' as const
  });

  const [scheduleForm, setScheduleForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    recurring: 'none',
    recurringDays: [] as string[],
    description: ''
  });

  useEffect(() => {
    if (userId) {
      loadData();
    }
  }, [userId]);

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      // Load apostolates
      const apostolatesResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/apostolates/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (apostolatesResponse.ok) {
        const apostolatesData = await apostolatesResponse.json();
        setApostolates(Array.isArray(apostolatesData) ? apostolatesData : []);
      } else {
        setApostolates([]);
      }

      // Load activities from schedule (filtered by subcommunity type)
      const scheduleResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (scheduleResponse.ok) {
        const scheduleData = await scheduleResponse.json();
        // Filter schedule items that are subcommunity activities
        const subcommunityActivities = scheduleData.filter((item: any) => 
          item.type === 'subcommunity' || item.type === 'community'
        ).map((item: any) => ({
          id: item.id,
          subcommunity: item.subcommunity || 'General',
          activity: item.title,
          date: item.date,
          time: item.startTime,
          endTime: item.endTime,
          type: item.activityType || 'custom',
          location: item.location,
          description: item.description,
          recurring: item.recurring && item.recurring !== 'none',
          recurringPattern: item.recurring === 'daily' ? 'daily' : item.recurring === 'weekly' ? 'weekly' : 'monthly',
          scheduledToCalendar: true
        }));
        setActivities(subcommunityActivities);
      } else {
        setActivities([]);
      }

      // Load Personalia data
      await loadPersonaliaData();

    } catch (error) {
      console.log('Error loading data:', error);
      setError('Failed to load data. Please try again.');
      setApostolates([]);
      setActivities([]);
    }

    setLoading(false);
  };

  // Personalia Functions
  const loadPersonaliaData = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/personalia/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPersonaliaData(data);
      }
    } catch (error) {
      console.log('Error loading personalia data:', error);
    }
  };

  const handleSetMonthlyAllowance = async (allowance: number) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/personalia/${userId}/allowance`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          allowance, 
          month: personaliaData.currentMonth 
        })
      });

      if (response.ok) {
        const updatedData = await response.json();
        setPersonaliaData(updatedData);
        setIsSetAllowanceOpen(false);
        setSuccess('Monthly allowance set successfully!');
        trackUserActivity('allowance_set', { allowance, month: personaliaData.currentMonth });
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to set allowance');
      }
    } catch (error) {
      console.log('Error setting allowance:', error);
      setError('Failed to set allowance. Please try again.');
    }

    setSaving(false);
  };

  const handleAddPersonaliaEntry = async () => {
    if (!newPersonaliaEntry.amount || !newPersonaliaEntry.description.trim()) {
      setError('Please fill in amount and description');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const entry: PersonaliaEntry = {
        id: Date.now().toString(),
        amount: parseFloat(newPersonaliaEntry.amount),
        description: newPersonaliaEntry.description,
        category: newPersonaliaEntry.category,
        type: newPersonaliaEntry.type,
        date: new Date().toISOString().split('T')[0]
      };

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/personalia/${userId}/entry`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(entry)
      });

      if (response.ok) {
        const updatedData = await response.json();
        setPersonaliaData(updatedData);
        setNewPersonaliaEntry({
          amount: '',
          description: '',
          category: 'other',
          type: 'expense'
        });
        setIsAddPersonaliaOpen(false);
        setSuccess(`${entry.type === 'expense' ? 'Expense' : 'Income'} recorded successfully!`);
        trackUserActivity('personalia_entry_added', { 
          type: entry.type, 
          category: entry.category, 
          amount: entry.amount 
        });
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to add entry');
      }
    } catch (error) {
      console.log('Error adding personalia entry:', error);
      setError('Failed to add entry. Please try again.');
    }

    setSaving(false);
  };

  const handleAddApostolate = async () => {
    if (!newApostolate.name.trim()) {
      setError('Please enter an apostolate name');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/apostolates/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newApostolate)
      });

      if (response.ok) {
        const result = await response.json();
        setApostolates(Array.isArray(result.apostolates) ? result.apostolates : [...apostolates, { id: Date.now().toString(), ...newApostolate }]);
        setNewApostolate({
          name: '',
          description: '',
          schedule: [],
          location: '',
          responsible: '',
          startTime: '',
          endTime: '',
          recurring: false,
          recurringDays: []
        });
        setIsAddApostolateOpen(false);
        setSuccess('Apostolate added successfully!');
        
        // Track user activity for AI learning
        trackUserActivity('apostolate_created', { apostolate: newApostolate.name });
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to add apostolate');
      }
    } catch (error) {
      console.log('Error adding apostolate:', error);
      setError('Failed to add apostolate. Please try again.');
    }

    setSaving(false);
  };

  const handleAddActivity = async () => {
    if (!newActivity.activity.trim() || !newActivity.subcommunity || !newActivity.date || !newActivity.time) {
      setError('Please fill in all required fields (Activity, Subcommunity, Date, Time)');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      // Create schedule item directly
      const scheduleItem: ScheduleItem = {
        id: Date.now().toString(),
        title: newActivity.activity,
        type: 'subcommunity',
        date: newActivity.date,
        startTime: newActivity.time,
        endTime: newActivity.endTime || undefined,
        subcommunity: newActivity.subcommunity,
        description: newActivity.description || undefined,
        recurring: newActivity.recurring ? newActivity.recurringPattern : 'none',
        recurringDays: newActivity.recurring ? [new Date(newActivity.date).toLocaleDateString('en', { weekday: 'long' })] : undefined,
        ...{ 
          activityType: newActivity.type,
          location: newActivity.location || undefined,
          customType: newActivity.type === 'custom' ? newActivity.customType : undefined
        }
      };

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(scheduleItem)
      });

      if (response.ok) {
        // Add to local activities state
        const newActivityItem: SubcommunityActivity = {
          id: scheduleItem.id,
          subcommunity: newActivity.subcommunity,
          activity: newActivity.activity,
          date: newActivity.date,
          time: newActivity.time,
          endTime: newActivity.endTime,
          type: newActivity.type,
          customType: newActivity.type === 'custom' ? newActivity.customType : undefined,
          location: newActivity.location,
          description: newActivity.description,
          recurring: newActivity.recurring,
          recurringPattern: newActivity.recurringPattern,
          scheduledToCalendar: true
        };

        setActivities([...activities, newActivityItem]);
        
        setNewActivity({
          subcommunity: '',
          activity: '',
          date: '',
          time: '',
          endTime: '',
          type: 'mass_animation',
          customType: '',
          location: '',
          description: '',
          recurring: false,
          recurringPattern: 'weekly'
        });
        setIsAddActivityOpen(false);
        setSuccess('Activity added to your schedule successfully!');
        
        // Track user activity for AI learning
        trackUserActivity('activity_created', { 
          subcommunity: newActivity.subcommunity, 
          type: newActivity.type 
        });
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to add activity to schedule');
      }
    } catch (error) {
      console.log('Error adding activity:', error);
      setError('Failed to add activity. Please try again.');
    }

    setSaving(false);
  };

  const calculatePersonaliaStats = () => {
    const totalExpenses = personaliaData.entries
      .filter(entry => entry.type === 'expense')
      .reduce((sum, entry) => sum + entry.amount, 0);
    
    const totalIncome = personaliaData.entries
      .filter(entry => entry.type === 'income')
      .reduce((sum, entry) => sum + entry.amount, 0);

    const totalSpent = totalExpenses - totalIncome;
    const remaining = personaliaData.monthlyAllowance - totalSpent;

    return { totalSpent, remaining, totalExpenses, totalIncome };
  };

  const getCategoryInfo = (category: string) => {
    return personaliaCategories.find(cat => cat.value === category) || 
           { label: category, color: 'bg-gray-100 text-gray-800', icon: <DollarSign className="w-4 h-4" /> };
  };

  const trackUserActivity = async (action: string, data: any) => {
    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/track-activity/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action, data, timestamp: new Date().toISOString() })
      });
    } catch (error) {
      console.log('Error tracking activity:', error);
    }
  };

  const clearMessages = () => {
    setTimeout(() => {
      setError('');
      setSuccess('');
    }, 5000);
  };

  useEffect(() => {
    if (error || success) {
      clearMessages();
    }
  }, [error, success]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <h2 className="text-xl md:text-2xl font-bold text-primary">Loading Subcommunity Data...</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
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
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl md:text-2xl font-bold text-primary">Subcommunity & Apostolates</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <Dialog open={isAddApostolateOpen} onOpenChange={setIsAddApostolateOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2 w-full sm:w-auto">
                <Plus className="w-4 h-4" />
                Add Apostolate
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Apostolate</DialogTitle>
                <DialogDescription>
                  Create a new apostolate with schedule, location, and responsibilities. Fields marked with * are required.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="apostolate-name">Name *</Label>
                  <Input
                    id="apostolate-name"
                    value={newApostolate.name}
                    onChange={(e) => setNewApostolate({...newApostolate, name: e.target.value})}
                    placeholder="e.g., Prison Ministry, Youth Outreach"
                  />
                </div>
                <div>
                  <Label htmlFor="apostolate-description">Description</Label>
                  <Textarea
                    id="apostolate-description"
                    value={newApostolate.description}
                    onChange={(e) => setNewApostolate({...newApostolate, description: e.target.value})}
                    placeholder="Describe your apostolate responsibilities"
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="apostolate-location">Location</Label>
                  <Input
                    id="apostolate-location"
                    value={newApostolate.location}
                    onChange={(e) => setNewApostolate({...newApostolate, location: e.target.value})}
                    placeholder="Where does this apostolate take place?"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start-time">Start Time</Label>
                    <Input
                      id="start-time"
                      type="time"
                      value={newApostolate.startTime}
                      onChange={(e) => setNewApostolate({...newApostolate, startTime: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="end-time">End Time</Label>
                    <Input
                      id="end-time"
                      type="time"
                      value={newApostolate.endTime}
                      onChange={(e) => setNewApostolate({...newApostolate, endTime: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <Label>Days of the Week</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {daysOfWeek.map(day => (
                      <div key={day} className="flex items-center space-x-2">
                        <Checkbox
                          id={`day-${day}`}
                          checked={newApostolate.schedule.includes(day)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setNewApostolate({
                                ...newApostolate,
                                schedule: [...newApostolate.schedule, day]
                              });
                            } else {
                              setNewApostolate({
                                ...newApostolate,
                                schedule: newApostolate.schedule.filter(d => d !== day)
                              });
                            }
                          }}
                        />
                        <Label htmlFor={`day-${day}`} className="text-sm">{day}</Label>
                      </div>
                    ))}
                  </div>
                </div>
                <Button onClick={handleAddApostolate} className="w-full" disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Add Apostolate
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddActivityOpen} onOpenChange={setIsAddActivityOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto">
                <Plus className="w-4 h-4" />
                Add Activity
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Subcommunity Activity</DialogTitle>
                <DialogDescription>
                  Schedule a new subcommunity activity. Choose the type, date, and time for your activity.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="activity-subcommunity">Subcommunity *</Label>
                  <Select 
                    value={newActivity.subcommunity} 
                    onValueChange={(value) => setNewActivity({...newActivity, subcommunity: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subcommunity" />
                    </SelectTrigger>
                    <SelectContent>
                      {subcommunities.map(sub => (
                        <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="activity-type">Activity Type *</Label>
                  <Select 
                    value={newActivity.type} 
                    onValueChange={(value: any) => setNewActivity({...newActivity, type: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {activityTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            {type.icon}
                            {type.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {newActivity.type === 'custom' && (
                  <div>
                    <Label htmlFor="custom-type">Custom Activity Type *</Label>
                    <Input
                      id="custom-type"
                      value={newActivity.customType}
                      onChange={(e) => setNewActivity({...newActivity, customType: e.target.value})}
                      placeholder="Enter custom activity type"
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="activity-name">Activity Name *</Label>
                  <Input
                    id="activity-name"
                    value={newActivity.activity}
                    onChange={(e) => setNewActivity({...newActivity, activity: e.target.value})}
                    placeholder="e.g., Evening Prayer Session, Saturday Cleaning"
                  />
                </div>

                <div>
                  <Label htmlFor="activity-date">Date *</Label>
                  <Input
                    id="activity-date"
                    type="date"
                    value={newActivity.date}
                    onChange={(e) => setNewActivity({...newActivity, date: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="activity-time">Start Time *</Label>
                    <Input
                      id="activity-time"
                      type="time"
                      value={newActivity.time}
                      onChange={(e) => setNewActivity({...newActivity, time: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="activity-end-time">End Time</Label>
                    <Input
                      id="activity-end-time"
                      type="time"
                      value={newActivity.endTime}
                      onChange={(e) => setNewActivity({...newActivity, endTime: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="activity-location">Location</Label>
                  <Input
                    id="activity-location"
                    value={newActivity.location}
                    onChange={(e) => setNewActivity({...newActivity, location: e.target.value})}
                    placeholder="Where will this activity take place?"
                  />
                </div>

                <div>
                  <Label htmlFor="activity-description">Description</Label>
                  <Textarea
                    id="activity-description"
                    value={newActivity.description}
                    onChange={(e) => setNewActivity({...newActivity, description: e.target.value})}
                    placeholder="Additional details about the activity"
                    rows={2}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="activity-recurring"
                    checked={newActivity.recurring}
                    onCheckedChange={(checked) => setNewActivity({...newActivity, recurring: !!checked})}
                  />
                  <Label htmlFor="activity-recurring" className="text-sm">
                    Make this a recurring activity
                  </Label>
                </div>

                {newActivity.recurring && (
                  <div>
                    <Label htmlFor="recurring-pattern">Recurring Pattern</Label>
                    <Select 
                      value={newActivity.recurringPattern} 
                      onValueChange={(value: any) => setNewActivity({...newActivity, recurringPattern: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button onClick={handleAddActivity} className="w-full" disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Add Activity
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="subcommunities" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="subcommunities">Subcommunities</TabsTrigger>
          <TabsTrigger value="personalia">Personalia</TabsTrigger>
          <TabsTrigger value="apostolates">Apostolates</TabsTrigger>
        </TabsList>

        {/* Personalia Tab Content */}
        <TabsContent value="personalia" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Monthly Summary */}
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Wallet className="w-5 h-5" />
                  Monthly Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Monthly Allowance</span>
                    <span className="font-semibold text-lg text-primary">
                      ${personaliaData.monthlyAllowance.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Spent</span>
                    <span className="font-semibold text-red-600">
                      -${calculatePersonaliaStats().totalSpent.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-t pt-2">
                    <span className="text-sm text-muted-foreground">Remaining</span>
                    <span className={`font-bold text-lg ${calculatePersonaliaStats().remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${calculatePersonaliaStats().remaining.toFixed(2)}
                    </span>
                  </div>
                </div>
                
                {personaliaData.monthlyAllowance > 0 && (
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className={`h-3 rounded-full transition-all duration-300 ${calculatePersonaliaStats().remaining >= 0 ? 'bg-green-500' : 'bg-red-500'}`}
                      style={{ 
                        width: `${Math.min(100, Math.max(0, (calculatePersonaliaStats().remaining / personaliaData.monthlyAllowance) * 100))}%` 
                      }}
                    ></div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Dialog open={isSetAllowanceOpen} onOpenChange={setIsSetAllowanceOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="flex-1">
                        <DollarSign className="w-4 h-4 mr-1" />
                        Set Allowance
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Set Monthly Allowance</DialogTitle>
                        <DialogDescription>
                          Set your monthly allowance to track your personalia budget and expenses.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Monthly Allowance Amount</Label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Enter monthly allowance"
                            defaultValue={personaliaData.monthlyAllowance.toString()}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                const target = e.target as HTMLInputElement;
                                handleSetMonthlyAllowance(parseFloat(target.value) || 0);
                              }
                            }}
                          />
                        </div>
                        <Button 
                          onClick={(e) => {
                            const input = (e.target as HTMLElement).parentElement?.querySelector('input') as HTMLInputElement;
                            handleSetMonthlyAllowance(parseFloat(input?.value) || 0);
                          }}
                          className="w-full"
                          disabled={saving}
                        >
                          {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                          Set Allowance
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={isAddPersonaliaOpen} onOpenChange={setIsAddPersonaliaOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="flex-1">
                        <Plus className="w-4 h-4 mr-1" />
                        Add Entry
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Personalia Entry</DialogTitle>
                        <DialogDescription>
                          Record a new expense or income entry to track your personalia budget.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Type</Label>
                            <Select 
                              value={newPersonaliaEntry.type} 
                              onValueChange={(value: 'expense' | 'income') => 
                                setNewPersonaliaEntry({...newPersonaliaEntry, type: value})
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="expense">
                                  <div className="flex items-center gap-2">
                                    <TrendingDown className="w-4 h-4 text-red-500" />
                                    Expense
                                  </div>
                                </SelectItem>
                                <SelectItem value="income">
                                  <div className="flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-green-500" />
                                    Income
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Amount *</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={newPersonaliaEntry.amount}
                              onChange={(e) => setNewPersonaliaEntry({...newPersonaliaEntry, amount: e.target.value})}
                              placeholder="0.00"
                            />
                          </div>
                        </div>

                        <div>
                          <Label>Category</Label>
                          <Select 
                            value={newPersonaliaEntry.category} 
                            onValueChange={(value: any) => setNewPersonaliaEntry({...newPersonaliaEntry, category: value})}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {personaliaCategories.map(category => (
                                <SelectItem key={category.value} value={category.value}>
                                  <div className="flex items-center gap-2">
                                    {category.icon}
                                    {category.label}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Description *</Label>
                          <Input
                            value={newPersonaliaEntry.description}
                            onChange={(e) => setNewPersonaliaEntry({...newPersonaliaEntry, description: e.target.value})}
                            placeholder="What was this for?"
                          />
                        </div>

                        <Button onClick={handleAddPersonaliaEntry} className="w-full" disabled={saving}>
                          {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                          Add {newPersonaliaEntry.type === 'expense' ? 'Expense' : 'Income'}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>

            {/* Recent Entries */}
            <Card className="card-elegant lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Receipt className="w-5 h-5" />
                  Recent Entries
                </CardTitle>
              </CardHeader>
              <CardContent>
                {personaliaData.entries.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Receipt className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No entries yet</p>
                    <p className="text-sm">Start tracking your personalia by adding your first entry</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {personaliaData.entries
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map((entry) => {
                        const categoryInfo = getCategoryInfo(entry.category);
                        return (
                          <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${categoryInfo.color}`}>
                                {categoryInfo.icon}
                              </div>
                              <div>
                                <div className="font-medium">{entry.description}</div>
                                <div className="text-sm text-muted-foreground flex items-center gap-2">
                                  <Badge variant="outline" className={categoryInfo.color}>
                                    {categoryInfo.label}
                                  </Badge>
                                  <span>{new Date(entry.date).toLocaleDateString()}</span>
                                </div>
                              </div>
                            </div>
                            <div className={`font-semibold ${entry.type === 'expense' ? 'text-red-600' : 'text-green-600'}`}>
                              {entry.type === 'expense' ? '-' : '+'}${entry.amount.toFixed(2)}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Subcommunities Tab Content */}
        <TabsContent value="subcommunities" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subcommunities.map(subcommunity => (
              <Card key={subcommunity} className="card-elegant hover:shadow-lg transition-all duration-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <Users className="w-5 h-5" />
                    {subcommunity}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground">
                      Active Activities: {activities.filter(a => a.subcommunity === subcommunity).length}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Upcoming: {activities.filter(a => a.subcommunity === subcommunity && new Date(a.date) >= new Date()).length}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Apostolates Tab Content */}
        <TabsContent value="apostolates" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {apostolates.length === 0 ? (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                <Church className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No apostolates yet</p>
                <p className="text-sm">Add your first apostolate to get started</p>
              </div>
            ) : (
              apostolates.map(apostolate => (
                <Card key={apostolate.id} className="card-elegant hover:shadow-lg transition-all duration-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-primary">
                      <Church className="w-5 h-5" />
                      {apostolate.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {apostolate.description && (
                        <p className="text-sm text-muted-foreground">{apostolate.description}</p>
                      )}
                      {apostolate.location && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          {apostolate.location}
                        </div>
                      )}
                      {apostolate.schedule.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {apostolate.schedule.map(day => (
                            <Badge key={day} variant="secondary" className="text-xs">
                              {day.slice(0, 3)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
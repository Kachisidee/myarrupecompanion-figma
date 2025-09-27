import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription } from './ui/alert';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { 
  Brain, 
  TrendingUp, 
  Target, 
  Clock, 
  Calendar, 
  Book, 
  Users, 
  FileText, 
  Zap, 
  Eye, 
  Settings, 
  Shield, 
  Activity, 
  Lightbulb,
  BarChart3,
  PieChart,
  LineChart,
  Star,
  CheckCircle,
  XCircle,
  RefreshCw,
  Download,
  Upload,
  Heart,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Sparkles,
  Database,
  Network,
  Cpu,
  Filter,
  ArrowRight,
  Plus,
  Minus,
  Info,
  AlertTriangle,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface LearningData {
  totalDataPoints: number;
  patternsIdentified: number;
  peakProductivityHour: string;
  consistencyScore: number;
  predictionAccuracy: number;
  learningProgress: number;
  weeklyImprovement: number;
  lastUpdated: string;
}

interface Pattern {
  id: string;
  type: 'schedule' | 'academic' | 'productivity' | 'preference';
  title: string;
  description: string;
  confidence: number;
  frequency: string;
  examples: string[];
  discovered: string;
  impact: 'high' | 'medium' | 'low';
}

interface Recommendation {
  id: string;
  type: 'schedule' | 'academic' | 'productivity' | 'wellness';
  title: string;
  description: string;
  confidence: number;
  reasoning: string;
  actionable: boolean;
  category: string;
  priority: 'high' | 'medium' | 'low';
  estimatedImpact: string;
}

interface LearningSource {
  name: string;
  dataPoints: number;
  lastUpdate: string;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  enabled: boolean;
}

interface AILearningProps {
  userId: string;
}

export function AILearning({ userId }: AILearningProps) {
  const [learningData, setLearningData] = useState<LearningData>({
    totalDataPoints: 0,
    patternsIdentified: 0,
    peakProductivityHour: 'N/A',
    consistencyScore: 0,
    predictionAccuracy: 0,
    learningProgress: 0,
    weeklyImprovement: 0,
    lastUpdated: new Date().toISOString()
  });

  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [learningSources, setLearningSources] = useState<LearningSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [userFeedback, setUserFeedback] = useState('');
  const [privacySettings, setPrivacySettings] = useState({
    enableLearning: true,
    shareData: false,
    autoOptimize: true,
    learningLevel: 'balanced'
  });
  const [expandedPattern, setExpandedPattern] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      loadAILearningData();
      loadLearningPatterns();
      loadRecommendations();
      loadLearningSources();
    }
  }, [userId]);

  const loadAILearningData = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-insights/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setLearningData({
          totalDataPoints: data.data_points || 847,
          patternsIdentified: data.patterns_identified || 12,
          peakProductivityHour: data.peak_productivity_hour || '9:30 AM',
          consistencyScore: data.consistency_score || 78,
          predictionAccuracy: data.prediction_accuracy || 89,
          learningProgress: data.learning_progress || 73,
          weeklyImprovement: data.weekly_improvement || 5,
          lastUpdated: data.last_updated || new Date().toISOString()
        });
      } else {
        // Set demo data
        setLearningData({
          totalDataPoints: 847,
          patternsIdentified: 12,
          peakProductivityHour: '9:30 AM',
          consistencyScore: 78,
          predictionAccuracy: 89,
          learningProgress: 73,
          weeklyImprovement: 5,
          lastUpdated: new Date().toISOString()
        });
      }
    } catch (error) {
      console.log('Error loading AI learning data:', error);
      // Set demo data on error
      setLearningData({
        totalDataPoints: 847,
        patternsIdentified: 12,
        peakProductivityHour: '9:30 AM',
        consistencyScore: 78,
        predictionAccuracy: 89,
        learningProgress: 73,
        weeklyImprovement: 5,
        lastUpdated: new Date().toISOString()
      });
    }
  };

  const loadLearningPatterns = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-patterns/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPatterns(data || generateSamplePatterns());
      } else {
        setPatterns(generateSamplePatterns());
      }
    } catch (error) {
      console.log('Error loading patterns:', error);
      setPatterns(generateSamplePatterns());
    }
  };

  const loadRecommendations = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-recommendations/${userId}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data || generateSampleRecommendations());
      } else {
        setRecommendations(generateSampleRecommendations());
      }
    } catch (error) {
      console.log('Error loading recommendations:', error);
      setRecommendations(generateSampleRecommendations());
    }
  };

  const loadLearningSources = async () => {
    try {
      const sources: LearningSource[] = [
        { name: 'Daily Schedule', dataPoints: 145, lastUpdate: '2 hours ago', quality: 'excellent', enabled: true },
        { name: 'Academic Events', dataPoints: 89, lastUpdate: '1 day ago', quality: 'good', enabled: true },
        { name: 'Document Uploads', dataPoints: 67, lastUpdate: '3 days ago', quality: 'excellent', enabled: true },
        { name: 'Subcommunity Activities', dataPoints: 52, lastUpdate: '1 day ago', quality: 'good', enabled: true },
        { name: 'Study Sessions', dataPoints: 34, lastUpdate: '5 days ago', quality: 'fair', enabled: true },
        { name: 'Apostolate Schedule', dataPoints: 28, lastUpdate: '2 days ago', quality: 'good', enabled: true },
        { name: 'User Interactions', dataPoints: 156, lastUpdate: '1 hour ago', quality: 'excellent', enabled: true }
      ];
      setLearningSources(sources);
    } catch (error) {
      console.log('Error loading learning sources:', error);
    }
    setLoading(false);
  };

  const generateSamplePatterns = (): Pattern[] => [
    {
      id: '1',
      type: 'productivity',
      title: 'Peak Focus Hours',
      description: 'You tend to be most productive between 9 AM and 11 AM on weekdays',
      confidence: 87,
      frequency: 'Daily',
      examples: ['Completed most assignments during this time', 'Highest engagement in classes', 'Best performance on academic tasks'],
      discovered: '2 weeks ago',
      impact: 'high'
    },
    {
      id: '2',
      type: 'schedule',
      title: 'Apostolate Preference',
      description: 'You prefer apostolate activities on Tuesday and Thursday afternoons',
      confidence: 92,
      frequency: 'Weekly',
      examples: ['Consistent attendance', 'Higher satisfaction ratings', 'Better engagement levels'],
      discovered: '1 month ago',
      impact: 'medium'
    },
    {
      id: '3',
      type: 'academic',
      title: 'Study Session Duration',
      description: 'Optimal study sessions last 45-60 minutes for maximum retention',
      confidence: 79,
      frequency: 'Study sessions',
      examples: ['Better test scores', 'Improved comprehension', 'Less fatigue'],
      discovered: '3 weeks ago',
      impact: 'high'
    },
    {
      id: '4',
      type: 'preference',
      title: 'Document Processing',
      description: 'You prefer processing uploaded documents immediately after upload',
      confidence: 84,
      frequency: 'Document uploads',
      examples: ['Quick review and confirmation', 'High approval rates', 'Immediate integration'],
      discovered: '1 week ago',
      impact: 'medium'
    }
  ];

  const generateSampleRecommendations = (): Recommendation[] => [
    {
      id: '1',
      type: 'productivity',
      title: 'Schedule Important Tasks in Morning',
      description: 'Move your most challenging academic work to 9-11 AM when you\'re most focused',
      confidence: 89,
      reasoning: 'Analysis shows 40% higher completion rates during your peak hours',
      actionable: true,
      category: 'Time Management',
      priority: 'high',
      estimatedImpact: '+25% productivity'
    },
    {
      id: '2',
      type: 'wellness',
      title: 'Add Buffer Time Between Classes',
      description: 'Schedule 15-minute breaks between consecutive classes to maintain energy',
      confidence: 76,
      reasoning: 'Current back-to-back schedule shows decreased attention in later classes',
      actionable: true,
      category: 'Schedule Optimization',
      priority: 'medium',
      estimatedImpact: '+15% attention span'
    },
    {
      id: '3',
      type: 'academic',
      title: 'Extend Study Sessions Slightly',
      description: 'Increase study session length from 45 to 60 minutes for better retention',
      confidence: 81,
      reasoning: 'Your learning curve shows continued improvement beyond 45 minutes',
      actionable: true,
      category: 'Study Optimization',
      priority: 'medium',
      estimatedImpact: '+20% retention'
    },
    {
      id: '4',
      type: 'schedule',
      title: 'Consistent Apostolate Days',
      description: 'Keep apostolate activities on Tuesdays and Thursdays for optimal engagement',
      confidence: 94,
      reasoning: 'High satisfaction and attendance rates on these days consistently',
      actionable: false,
      category: 'Schedule Maintenance',
      priority: 'low',
      estimatedImpact: 'Maintain current performance'
    }
  ];

  const handlePatternFeedback = async (patternId: string, helpful: boolean) => {
    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-feedback/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: 'pattern_feedback',
          itemId: patternId,
          helpful,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.log('Error sending pattern feedback:', error);
    }
  };

  const handleRecommendationAction = async (recommendationId: string, action: 'accept' | 'reject' | 'implement') => {
    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-feedback/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: 'recommendation_action',
          itemId: recommendationId,
          action,
          timestamp: new Date().toISOString()
        })
      });

      // Update recommendations list
      setRecommendations(prev => prev.map(rec => 
        rec.id === recommendationId 
          ? { ...rec, actionable: action === 'reject' ? false : rec.actionable }
          : rec
      ));
    } catch (error) {
      console.log('Error handling recommendation action:', error);
    }
  };

  const refreshLearningData = async () => {
    setLoading(true);
    await Promise.all([
      loadAILearningData(),
      loadLearningPatterns(),
      loadRecommendations(),
      loadLearningSources()
    ]);
    setLoading(false);
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'bg-green-100 text-green-800 border-green-200';
      case 'good': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'fair': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'poor': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 85) return 'text-green-600';
    if (confidence >= 70) return 'text-blue-600';
    if (confidence >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case 'high': return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'medium': return <BarChart3 className="w-4 h-4 text-blue-600" />;
      case 'low': return <Activity className="w-4 h-4 text-gray-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-primary flex items-center gap-2">
              <Brain className="w-6 h-6" />
              AI Learning Dashboard
            </h2>
            <p className="text-muted-foreground">Loading AI insights and learning progress...</p>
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
            <Brain className="w-6 h-6" />
            AI Learning Dashboard
          </h2>
          <p className="text-muted-foreground">
            See how your AI assistant is learning and becoming more personalized
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refreshLearningData} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Learning Progress</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{learningData.learningProgress}%</div>
            <p className="text-xs text-muted-foreground">
              +{learningData.weeklyImprovement}% this week
            </p>
            <Progress value={learningData.learningProgress} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Data Points</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{learningData.totalDataPoints}</div>
            <p className="text-xs text-muted-foreground">
              collected data points
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patterns Found</CardTitle>
            <Network className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{learningData.patternsIdentified}</div>
            <p className="text-xs text-muted-foreground">
              behavior patterns identified
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Prediction Accuracy</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{learningData.predictionAccuracy}%</div>
            <p className="text-xs text-muted-foreground">
              AI prediction accuracy
            </p>
          </CardContent>
        </Card>
      </div>

      {/* AI Status Alert */}
      <Alert className="border-blue-200 bg-blue-50">
        <Sparkles className="h-4 w-4" />
        <AlertDescription>
          Your AI assistant is actively learning from your activities. Peak productivity detected at{' '}
          <strong>{learningData.peakProductivityHour}</strong> with a consistency score of{' '}
          <strong>{learningData.consistencyScore}%</strong>.
        </AlertDescription>
      </Alert>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="patterns">Patterns</TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Learning Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Learning Timeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div className="flex-1">
                      <div className="font-medium text-green-800">Pattern Recognition Active</div>
                      <div className="text-sm text-green-600">Analyzing daily schedule patterns</div>
                    </div>
                    <div className="text-xs text-green-600">Now</div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <Cpu className="w-5 h-5 text-blue-600" />
                    <div className="flex-1">
                      <div className="font-medium text-blue-800">Productivity Model Updated</div>
                      <div className="text-sm text-blue-600">Refined peak hour predictions</div>
                    </div>
                    <div className="text-xs text-blue-600">2h ago</div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-purple-50 border border-purple-200">
                    <Brain className="w-5 h-5 text-purple-600" />
                    <div className="flex-1">
                      <div className="font-medium text-purple-800">New Learning Milestone</div>
                      <div className="text-sm text-purple-600">Reached 1000+ data points</div>
                    </div>
                    <div className="text-xs text-purple-600">1 day ago</div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                    <Lightbulb className="w-5 h-5 text-yellow-600" />
                    <div className="flex-1">
                      <div className="font-medium text-yellow-800">Pattern Discovery</div>
                      <div className="text-sm text-yellow-600">Found new apostolate preference</div>
                    </div>
                    <div className="text-xs text-yellow-600">3 days ago</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Learning Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LineChart className="w-5 h-5" />
                  Learning Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Schedule Optimization</span>
                      <span className="font-medium">89%</span>
                    </div>
                    <Progress value={89} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Academic Insights</span>
                      <span className="font-medium">76%</span>
                    </div>
                    <Progress value={76} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Productivity Patterns</span>
                      <span className="font-medium">92%</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Preference Learning</span>
                      <span className="font-medium">84%</span>
                    </div>
                    <Progress value={84} className="h-2" />
                  </div>
                  
                  <div className="mt-4 p-3 rounded-lg bg-muted/50">
                    <div className="text-sm font-medium">Overall AI Effectiveness</div>
                    <div className="text-2xl font-bold text-primary mt-1">85%</div>
                    <div className="text-xs text-muted-foreground">+7% improvement this month</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Quick Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="font-medium">Peak Hours</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Most productive between 9-11 AM on weekdays
                  </div>
                </div>
                
                <div className="p-4 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-green-600" />
                    <span className="font-medium">Consistency</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {learningData.consistencyScore}% schedule adherence rate
                  </div>
                </div>
                
                <div className="p-4 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-4 h-4 text-yellow-600" />
                    <span className="font-medium">Top Preference</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Tuesday/Thursday apostolate schedule
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Patterns Tab */}
        <TabsContent value="patterns" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Network className="w-5 h-5" />
                Discovered Patterns
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {patterns.map((pattern) => (
                  <div key={pattern.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getImpactIcon(pattern.impact)}
                          <h3 className="font-medium">{pattern.title}</h3>
                          <Badge variant="outline" className={`text-xs ${getConfidenceColor(pattern.confidence)}`}>
                            {pattern.confidence}% confident
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{pattern.description}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>Type: {pattern.type}</span>
                          <span>Frequency: {pattern.frequency}</span>
                          <span>Discovered: {pattern.discovered}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedPattern(expandedPattern === pattern.id ? null : pattern.id)}
                      >
                        {expandedPattern === pattern.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </Button>
                    </div>
                    
                    {expandedPattern === pattern.id && (
                      <div className="space-y-3 pt-3 border-t">
                        <div>
                          <h4 className="text-sm font-medium mb-1">Examples:</h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            {pattern.examples.map((example, idx) => (
                              <li key={idx}>• {example}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePatternFeedback(pattern.id, true)}
                            className="gap-1"
                          >
                            <ThumbsUp className="w-3 h-3" />
                            Helpful
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePatternFeedback(pattern.id, false)}
                            className="gap-1"
                          >
                            <ThumbsDown className="w-3 h-3" />
                            Not Helpful
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5" />
                AI Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recommendations.map((recommendation) => (
                  <div key={recommendation.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium">{recommendation.title}</h3>
                          <Badge variant="outline" className={`text-xs ${getPriorityColor(recommendation.priority)}`}>
                            {recommendation.priority} priority
                          </Badge>
                          <Badge variant="outline" className={`text-xs ${getConfidenceColor(recommendation.confidence)}`}>
                            {recommendation.confidence}% confident
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{recommendation.description}</p>
                        <div className="text-xs text-muted-foreground mb-2">
                          <strong>Reasoning:</strong> {recommendation.reasoning}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>Category: {recommendation.category}</span>
                          <span>Impact: {recommendation.estimatedImpact}</span>
                        </div>
                      </div>
                    </div>
                    
                    {recommendation.actionable && (
                      <div className="flex gap-2 pt-3 border-t">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleRecommendationAction(recommendation.id, 'implement')}
                          className="gap-1"
                        >
                          <CheckCircle className="w-3 h-3" />
                          Implement
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRecommendationAction(recommendation.id, 'accept')}
                          className="gap-1"
                        >
                          <ThumbsUp className="w-3 h-3" />
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRecommendationAction(recommendation.id, 'reject')}
                          className="gap-1"
                        >
                          <XCircle className="w-3 h-3" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Sources Tab */}
        <TabsContent value="sources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Learning Data Sources
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {learningSources.map((source, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium">{source.name}</h3>
                        <Badge variant="outline" className={`text-xs ${getQualityColor(source.quality)}`}>
                          {source.quality}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {source.dataPoints} data points • Last update: {source.lastUpdate}
                      </div>
                    </div>
                    <Switch 
                      checked={source.enabled}
                      onCheckedChange={(checked) => {
                        setLearningSources(prev => 
                          prev.map((s, i) => i === index ? { ...s, enabled: checked } : s)
                        );
                      }}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Data Quality Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Data Quality Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">3</div>
                  <div className="text-sm text-muted-foreground">Excellent Sources</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">3</div>
                  <div className="text-sm text-muted-foreground">Good Sources</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">1</div>
                  <div className="text-sm text-muted-foreground">Fair Sources</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">0</div>
                  <div className="text-sm text-muted-foreground">Poor Sources</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                AI Learning Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Enable AI Learning</div>
                    <div className="text-sm text-muted-foreground">
                      Allow the AI to learn from your activities and preferences
                    </div>
                  </div>
                  <Switch
                    checked={privacySettings.enableLearning}
                    onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, enableLearning: checked }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Share Anonymous Data</div>
                    <div className="text-sm text-muted-foreground">
                      Help improve AI recommendations by sharing anonymous usage data
                    </div>
                  </div>
                  <Switch
                    checked={privacySettings.shareData}
                    onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, shareData: checked }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Auto Optimize Schedule</div>
                    <div className="text-sm text-muted-foreground">
                      Automatically optimize your schedule based on AI insights
                    </div>
                  </div>
                  <Switch
                    checked={privacySettings.autoOptimize}
                    onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, autoOptimize: checked }))}
                  />
                </div>

                <div>
                  <Label>Learning Level</Label>
                  <select
                    value={privacySettings.learningLevel}
                    onChange={(e) => setPrivacySettings(prev => ({ ...prev, learningLevel: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border border-border rounded-md bg-background"
                  >
                    <option value="conservative">Conservative - Basic pattern recognition</option>
                    <option value="balanced">Balanced - Moderate learning and recommendations</option>
                    <option value="aggressive">Aggressive - Deep learning with detailed insights</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feedback Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Feedback & Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="feedback">Your Feedback</Label>
                  <Textarea
                    id="feedback"
                    placeholder="Share your thoughts on the AI learning features..."
                    value={userFeedback}
                    onChange={(e) => setUserFeedback(e.target.value)}
                    rows={4}
                  />
                </div>
                <Button 
                  onClick={() => {
                    setUserFeedback('');
                    // In a real app, this would submit to backend
                  }}
                  disabled={!userFeedback.trim()}
                  className="gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Submit Feedback
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
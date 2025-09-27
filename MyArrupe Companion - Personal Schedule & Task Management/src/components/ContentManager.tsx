import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { toast } from 'sonner@2.0.3';
import { 
  Upload, 
  FileText, 
  Brain, 
  Calendar, 
  Book, 
  Users, 
  Clock, 
  MapPin, 
  Plus,
  Loader2,
  CheckCircle,
  AlertCircle,
  Trash2,
  ArrowRight,
  Link as LinkIcon,
  StickyNote,
  Search,
  Filter,
  Download,
  Eye,
  Share2,
  User,
  Tag,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  Archive,
  FolderOpen
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { supabase } from '../utils/supabase/client';

// Document Processing Types
interface ExtractedCourse {
  id: string;
  courseName: string;
  courseCode?: string;
  academicLevel: 'Aph' | 'Pdp' | 'Pug' | 'MA' | 'PHD' | 'Electives';
  lecturer?: string;
  classes?: string[];
  timeSlots?: TimeSlot[];
  confidence: number;
}

interface TimeSlot {
  day: string;
  startTime: string;
  endTime: string;
  location?: string;
  type?: 'lecture' | 'tutorial' | 'practical' | 'seminar';
}

interface ExtractedTimetableItem {
  id: string;
  courseName: string;
  day: string;
  startTime: string;
  endTime: string;
  location?: string;
  academicLevel?: 'Aph' | 'Pdp' | 'Pug' | 'MA' | 'PHD' | 'Electives';
  lecturer?: string;
  type?: 'lecture' | 'tutorial' | 'practical' | 'seminar';
  confidence: number;
}

interface ProcessedDocument {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadDate: string;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  extractedCourses: ExtractedCourse[];
  extractedTimetableItems: ExtractedTimetableItem[];
  error?: string;
  progress: number;
}

// Resource Management Types
interface Resource {
  id: string;
  title: string;
  description: string;
  type: 'book' | 'link' | 'document' | 'note';
  content: string;
  tags: string[];
  isPublic: boolean;
  authorId: string;
  authorName: string;
  createdAt: string;
  lastAccessedAt: string;
  accessCount: number;
  downloads: number;
}

interface ContentManagerProps {
  userId: string;
  user?: {
    name: string;
    email: string;
    subcommunity?: string;
  };
}

export function ContentManager({ userId, user }: ContentManagerProps) {
  // Document Processing State
  const [documents, setDocuments] = useState<ProcessedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<ExtractedCourse | null>(null);
  const [selectedTimetableItem, setSelectedTimetableItem] = useState<ExtractedTimetableItem | null>(null);
  const [showAddCourseDialog, setShowAddCourseDialog] = useState(false);
  const [showAddTimetableDialog, setShowAddTimetableDialog] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Resource Management State
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  const [newResource, setNewResource] = useState({
    title: '',
    description: '',
    type: 'note' as const,
    content: '',
    tags: '',
    isPublic: true
  });

  // Active tab state
  const [activeTab, setActiveTab] = useState('processing');

  // Load resources on component mount
  useEffect(() => {
    loadResources();
  }, []);

  // Document Processing Functions
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);

    for (const file of Array.from(files)) {
      const docId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const newDoc: ProcessedDocument = {
        id: docId,
        name: file.name,
        type: file.type || 'unknown',
        size: formatFileSize(file.size),
        uploadDate: new Date().toISOString(),
        status: 'uploading',
        extractedCourses: [],
        extractedTimetableItems: [],
        progress: 0
      };

      setDocuments(prev => [...prev, newDoc]);
      await processDocument(newDoc, file);
    }

    setIsUploading(false);
    event.target.value = '';
  };

  const processDocument = async (doc: ProcessedDocument, file: File) => {
    try {
      // Update status to processing
      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { ...d, status: 'processing' as const, progress: 20 } : d
      ));

      // Read file content
      const fileContent = await readFileContent(file);
      
      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { ...d, progress: 40 } : d
      ));

      // Process with AI for academic extraction
      const session = await supabase.auth.getSession();
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-process-academic-document/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: doc.id,
          documentName: doc.name,
          content: fileContent,
          fileType: doc.type,
          extractionFocus: 'academic',
          userContext: {
            userId: userId,
            name: user?.name || '',
            email: user?.email || '',
            subcommunity: user?.subcommunity || ''
          }
        })
      });

      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { ...d, progress: 70 } : d
      ));

      if (response.ok) {
        const result = await response.json();
        
        // Process extracted courses
        const extractedCourses: ExtractedCourse[] = (result.extractedCourses || []).map((course: any, index: number) => ({
          id: `course_${doc.id}_${index}`,
          courseName: course.courseName || course.name || 'Unnamed Course',
          courseCode: course.courseCode || course.code,
          academicLevel: course.academicLevel || 'Electives',
          lecturer: course.lecturer || course.instructor || course.teacher,
          classes: course.classes || [],
          timeSlots: course.timeSlots || [],
          confidence: course.confidence || 0.8
        }));

        // Process extracted timetable items
        const extractedTimetableItems: ExtractedTimetableItem[] = (result.extractedTimetableItems || []).map((item: any, index: number) => ({
          id: `timetable_${doc.id}_${index}`,
          courseName: item.courseName || item.course || 'Unnamed Course',
          day: item.day || 'Monday',
          startTime: item.startTime || item.time || '09:00',
          endTime: item.endTime || '10:00',
          location: item.location || item.venue,
          academicLevel: item.academicLevel,
          lecturer: item.lecturer || item.instructor,
          type: item.type || 'lecture',
          confidence: item.confidence || 0.8
        }));

        setDocuments(prev => prev.map(d => 
          d.id === doc.id ? { 
            ...d, 
            status: 'completed' as const, 
            extractedCourses,
            extractedTimetableItems,
            progress: 100 
          } : d
        ));

        // Show success notification
        const totalItems = extractedCourses.length + extractedTimetableItems.length;
        if (totalItems > 0) {
          toast.success('Document processed successfully!', {
            description: `Found ${extractedCourses.length} courses and ${extractedTimetableItems.length} timetable items in "${doc.name}".`,
          });
        } else {
          toast.info('Document processed', {
            description: `No academic information found in "${doc.name}". Try uploading a different document.`,
          });
        }

      } else {
        throw new Error('Failed to process document');
      }

    } catch (error) {
      console.error('Document processing error:', error);
      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { 
          ...d, 
          status: 'error' as const, 
          error: 'Failed to process document. Please try again.',
          progress: 0,
          extractedCourses: [],
          extractedTimetableItems: []
        } : d
      ));
    }
  };

  const readFileContent = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          // For binary files, convert to base64
          const arrayBuffer = reader.result as ArrayBuffer;
          const bytes = new Uint8Array(arrayBuffer);
          const binary = bytes.reduce((data, byte) => data + String.fromCharCode(byte), '');
          resolve(btoa(binary));
        }
      };
      
      reader.onerror = () => reject(reader.error);
      
      if (file.type.startsWith('text/') || file.name.endsWith('.txt')) {
        reader.readAsText(file);
      } else {
        reader.readAsArrayBuffer(file);
      }
    });
  };

  // Resource Management Functions
  const loadResources = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const session = await supabase.auth.getSession();
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/resources`, {
        headers: session.data.session?.access_token ? {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        } : {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setResources(data);
      } else {
        setError('Failed to load resources');
      }
    } catch (error) {
      console.error('Error loading resources:', error);
      setError('Failed to load resources');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateResource = async () => {
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        setError('Authentication required');
        return;
      }

      const tagsArray = newResource.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/resources`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...newResource,
          tags: tagsArray
        })
      });

      if (response.ok) {
        setShowCreateModal(false);
        setNewResource({
          title: '',
          description: '',
          type: 'note',
          content: '',
          tags: '',
          isPublic: true
        });
        loadResources();
        toast.success('Resource created successfully!');
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to create resource');
      }
    } catch (error) {
      console.error('Error creating resource:', error);
      setError('Failed to create resource');
    }
  };

  const handleAccessResource = async (resourceId: string) => {
    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/resources/${resourceId}/access`, {
        method: 'POST'
      });
    } catch (error) {
      console.error('Error tracking resource access:', error);
    }
  };

  // Add Course/Timetable Functions
  const handleAddCourse = (course: ExtractedCourse) => {
    setSelectedCourse(course);
    setShowAddCourseDialog(true);
  };

  const handleAddTimetableItem = (item: ExtractedTimetableItem) => {
    setSelectedTimetableItem(item);
    setShowAddTimetableDialog(true);
  };

  const addCourseToDatabase = async () => {
    if (!selectedCourse) return;
    
    setIsAdding(true);
    
    try {
      const payload = {
        code: selectedCourse.courseCode || selectedCourse.courseName.substring(0, 6).toUpperCase(),
        title: selectedCourse.courseName,
        academicLevel: selectedCourse.academicLevel,
        lecturer: selectedCourse.lecturer || 'TBA',
        description: selectedCourse.classes?.join(', ') || '',
        timeSlots: selectedCourse.timeSlots || [],
        source: 'document_extraction'
      };

      const session = await supabase.auth.getSession();
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/courses/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        toast.success('Course added successfully!', {
          description: `"${selectedCourse.courseName}" has been added to your courses.`,
        });
        setShowAddCourseDialog(false);
        setSelectedCourse(null);
      } else {
        throw new Error('Failed to add course');
      }

    } catch (error) {
      console.error('Error adding course:', error);
      toast.error('Failed to add course', {
        description: 'Please try again or contact support if the problem persists.',
      });
    }

    setIsAdding(false);
  };

  const addTimetableItemToDatabase = async () => {
    if (!selectedTimetableItem) return;
    
    setIsAdding(true);
    
    try {
      const payload = {
        title: selectedTimetableItem.courseName,
        type: 'academic',
        day: selectedTimetableItem.day,
        startTime: selectedTimetableItem.startTime,
        endTime: selectedTimetableItem.endTime,
        location: selectedTimetableItem.location,
        academicLevel: selectedTimetableItem.academicLevel,
        lecturer: selectedTimetableItem.lecturer,
        courseType: selectedTimetableItem.type,
        source: 'timetable_extraction'
      };

      const session = await supabase.auth.getSession();
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        toast.success('Added to timetable!', {
          description: `"${selectedTimetableItem.courseName}" has been added to your class timetable.`,
        });
        setShowAddTimetableDialog(false);
        setSelectedTimetableItem(null);
      } else {
        throw new Error('Failed to add to timetable');
      }

    } catch (error) {
      console.error('Error adding timetable item:', error);
      toast.error('Failed to add to timetable', {
        description: 'Please try again or contact support if the problem persists.',
      });
    }

    setIsAdding(false);
  };

  // Utility Functions
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getAcademicLevelBadgeColor = (level: string) => {
    switch (level) {
      case 'Aph': return 'bg-blue-100 text-blue-800';
      case 'Pdp': return 'bg-green-100 text-green-800';
      case 'Pug': return 'bg-purple-100 text-purple-800';
      case 'MA': return 'bg-orange-100 text-orange-800';
      case 'PHD': return 'bg-red-100 text-red-800';
      case 'Electives': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTimeSlotTypeColor = (type: string) => {
    switch (type) {
      case 'lecture': return 'bg-blue-100 text-blue-800';
      case 'tutorial': return 'bg-green-100 text-green-800';
      case 'practical': return 'bg-yellow-100 text-yellow-800';
      case 'seminar': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'book': return <Book className="w-5 h-5" />;
      case 'link': return <LinkIcon className="w-5 h-5" />;
      case 'document': return <FileText className="w-5 h-5" />;
      case 'note': return <StickyNote className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  const getResourceTypeColor = (type: string) => {
    switch (type) {
      case 'book': return 'bg-blue-100 text-blue-800';
      case 'link': return 'bg-green-100 text-green-800';
      case 'document': return 'bg-purple-100 text-purple-800';
      case 'note': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const deleteDocument = (docId: string) => {
    setDocuments(prev => prev.filter(d => d.id !== docId));
  };

  const filteredResources = resources.filter(resource => {
    const matchesSearch = 
      resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resource.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resource.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (filterType === 'all') return matchesSearch;
    if (filterType === 'mine') return matchesSearch && resource.authorId === userId;
    return matchesSearch && resource.type === filterType;
  });

  const myResources = resources.filter(r => r.authorId === userId);
  const publicResources = resources.filter(r => r.isPublic && r.authorId !== userId);
  const isValidUrl = (string: string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading content...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-primary mb-2 flex items-center justify-center gap-3">
          <Archive className="w-8 h-8" />
          Content Management Hub
        </h1>
        <p className="text-muted-foreground">
          Process academic documents and share study resources with AI-powered extraction
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="processing" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Document Processing
          </TabsTrigger>
          <TabsTrigger value="resources" className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            Resource Library
          </TabsTrigger>
        </TabsList>

        {/* Document Processing Tab */}
        <TabsContent value="processing" className="space-y-6">
          {/* Upload Section */}
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-primary" />
                Upload Academic Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border-2 border-dashed border-primary/20 rounded-lg p-8 text-center hover:border-primary/40 transition-colors">
                  <Upload className="w-12 h-12 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">Drop files here or click to upload</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Upload academic timetables, course lists, or syllabi. Supports: PDF, Word documents, text files, images
                  </p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                    disabled={isUploading}
                  />
                  <label htmlFor="file-upload">
                    <Button 
                      className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                      disabled={isUploading}
                      asChild
                    >
                      <span>
                        {isUploading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4 mr-2" />
                            Choose Files
                          </>
                        )}
                      </span>
                    </Button>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Documents List */}
          {documents.length > 0 && (
            <div className="space-y-4">
              {documents.map((doc) => (
                <Card key={doc.id} className="border-primary/10">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-primary" />
                        <div>
                          <h3 className="font-semibold">{doc.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {doc.size} • {new Date(doc.uploadDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.status === 'processing' && (
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span className="text-sm text-primary">Processing...</span>
                          </div>
                        )}
                        {doc.status === 'completed' && (
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Completed
                          </Badge>
                        )}
                        {doc.status === 'error' && (
                          <Badge className="bg-red-100 text-red-800">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Error
                          </Badge>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => deleteDocument(doc.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    {doc.status === 'processing' && (
                      <Progress value={doc.progress} className="w-full" />
                    )}
                  </CardHeader>

                  <CardContent>
                    {doc.status === 'error' && (
                      <Alert className="mb-4">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription>{doc.error}</AlertDescription>
                      </Alert>
                    )}

                    {doc.status === 'completed' && (doc.extractedCourses.length > 0 || doc.extractedTimetableItems.length > 0) && (
                      <div className="space-y-6">
                        {/* Extracted Courses Section */}
                        {doc.extractedCourses.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="font-semibold flex items-center gap-2">
                              <Book className="w-4 h-4 text-primary" />
                              Extracted Courses ({doc.extractedCourses.length} found)
                            </h4>
                            
                            <div className="grid gap-3 sm:grid-cols-2">
                              {doc.extractedCourses.map((course) => (
                                <div key={course.id} className="border border-primary/20 rounded-lg p-4 bg-gradient-to-br from-white to-primary/5 hover:shadow-md transition-all">
                                  <div className="space-y-3">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <h5 className="font-medium text-primary mb-2">{course.courseName}</h5>
                                        <div className="flex flex-wrap gap-2 mb-2">
                                          <Badge className={getAcademicLevelBadgeColor(course.academicLevel)}>
                                            {course.academicLevel}
                                          </Badge>
                                          {course.courseCode && (
                                            <Badge variant="outline" className="text-xs">
                                              {course.courseCode}
                                            </Badge>
                                          )}
                                          <Badge variant="outline" className="text-xs">
                                            {Math.round(course.confidence * 100)}% confidence
                                          </Badge>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {course.lecturer && (
                                      <div className="text-sm text-muted-foreground">
                                        <Users className="w-3 h-3 inline mr-1" />
                                        Lecturer: {course.lecturer}
                                      </div>
                                    )}
                                    
                                    {course.classes && course.classes.length > 0 && (
                                      <div className="text-sm text-muted-foreground">
                                        <span className="font-medium">Classes: </span>
                                        {course.classes.join(', ')}
                                      </div>
                                    )}
                                    
                                    <Button 
                                      size="sm" 
                                      className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                                      onClick={() => handleAddCourse(course)}
                                    >
                                      <Plus className="w-4 h-4 mr-1" />
                                      Add Course
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Extracted Timetable Items Section */}
                        {doc.extractedTimetableItems.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="font-semibold flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-primary" />
                              Timetable Items ({doc.extractedTimetableItems.length} found)
                            </h4>
                            
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {doc.extractedTimetableItems.map((item) => (
                                <div key={item.id} className="border border-accent/20 rounded-lg p-3 bg-gradient-to-br from-white to-accent/5 hover:shadow-md transition-all">
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between">
                                      <h6 className="font-medium text-sm text-primary">{item.courseName}</h6>
                                      <Badge variant="outline" className="text-xs">
                                        {Math.round(item.confidence * 100)}%
                                      </Badge>
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-1">
                                      <Badge className="text-xs bg-blue-100 text-blue-800">
                                        {item.day}
                                      </Badge>
                                      {item.type && (
                                        <Badge className={`text-xs ${getTimeSlotTypeColor(item.type)}`}>
                                          {item.type}
                                        </Badge>
                                      )}
                                      {item.academicLevel && (
                                        <Badge className={`text-xs ${getAcademicLevelBadgeColor(item.academicLevel)}`}>
                                          {item.academicLevel}
                                        </Badge>
                                      )}
                                    </div>
                                    
                                    <div className="text-xs text-muted-foreground space-y-1">
                                      <div className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {item.startTime} - {item.endTime}
                                      </div>
                                      {item.location && (
                                        <div className="flex items-center gap-1">
                                          <MapPin className="w-3 h-3" />
                                          {item.location}
                                        </div>
                                      )}
                                      {item.lecturer && (
                                        <div className="flex items-center gap-1">
                                          <Users className="w-3 h-3" />
                                          {item.lecturer}
                                        </div>
                                      )}
                                    </div>
                                    
                                    <Button 
                                      size="sm" 
                                      className="w-full text-xs bg-gradient-to-r from-accent to-primary hover:from-accent/90 hover:to-primary/90"
                                      onClick={() => handleAddTimetableItem(item)}
                                    >
                                      <Plus className="w-3 h-3 mr-1" />
                                      Add to Timetable
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {doc.status === 'completed' && doc.extractedCourses.length === 0 && doc.extractedTimetableItems.length === 0 && (
                      <Alert>
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription>
                          No academic information could be extracted from this document. The document might not contain recognizable course or timetable information for the academic levels: Aph, Pdp, Pug, MA, PHD, or Electives.
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Resource Library Tab */}
        <TabsContent value="resources" className="space-y-6">
          {/* Header with Add Resource Button */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-primary flex items-center gap-2">
                <Book className="w-6 h-6" />
                Resource Library
              </h2>
              <p className="text-muted-foreground">
                Share and discover study materials, books, links, and notes
              </p>
            </div>
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-primary to-accent">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Resource
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Resource</DialogTitle>
                  <DialogDescription>
                    Share study materials, books, links, or notes with the community.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Resource title"
                    value={newResource.title}
                    onChange={(e) => setNewResource(prev => ({ ...prev, title: e.target.value }))}
                  />
                  <Textarea
                    placeholder="Description"
                    value={newResource.description}
                    onChange={(e) => setNewResource(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                  <Select 
                    value={newResource.type} 
                    onValueChange={(value: any) => setNewResource(prev => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Resource type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="note">Study Note</SelectItem>
                      <SelectItem value="book">Book/PDF</SelectItem>
                      <SelectItem value="link">Web Link</SelectItem>
                      <SelectItem value="document">Document</SelectItem>
                    </SelectContent>
                  </Select>
                  <Textarea
                    placeholder={
                      newResource.type === 'link' ? 'Enter URL' :
                      newResource.type === 'book' ? 'Book details or link to download' :
                      'Content, notes, or details'
                    }
                    value={newResource.content}
                    onChange={(e) => setNewResource(prev => ({ ...prev, content: e.target.value }))}
                    rows={4}
                  />
                  <Input
                    placeholder="Tags (comma separated)"
                    value={newResource.tags}
                    onChange={(e) => setNewResource(prev => ({ ...prev, tags: e.target.value }))}
                  />
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="isPublic"
                      checked={newResource.isPublic}
                      onChange={(e) => setNewResource(prev => ({ ...prev, isPublic: e.target.checked }))}
                      className="rounded"
                    />
                    <label htmlFor="isPublic" className="text-sm">
                      Make this resource public (visible to all users)
                    </label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateResource}
                    disabled={!newResource.title.trim() || !newResource.content.trim()}
                  >
                    Add Resource
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{resources.length}</div>
                  <div className="text-xs text-muted-foreground">Total Resources</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{myResources.length}</div>
                  <div className="text-xs text-muted-foreground">My Resources</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{publicResources.length}</div>
                  <div className="text-xs text-muted-foreground">Shared Resources</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">
                    {resources.reduce((sum, r) => sum + (r.accessCount || 0), 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">Total Views</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Resource Tabs */}
          <Tabs defaultValue="all" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">All Resources</TabsTrigger>
              <TabsTrigger value="mine">My Resources</TabsTrigger>
              <TabsTrigger value="shared">Shared Resources</TabsTrigger>
            </TabsList>

            {/* Search and Filter */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        placeholder="Search resources..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-full md:w-48">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Filter" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="note">Study Notes</SelectItem>
                      <SelectItem value="book">Books</SelectItem>
                      <SelectItem value="link">Links</SelectItem>
                      <SelectItem value="document">Documents</SelectItem>
                      <SelectItem value="mine">My Resources</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <TabsContent value="all" className="space-y-4">
              <ResourcesList resources={filteredResources} onAccess={handleAccessResource} currentUserId={userId} />
            </TabsContent>

            <TabsContent value="mine" className="space-y-4">
              <ResourcesList resources={myResources.filter(r => 
                r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                r.description.toLowerCase().includes(searchTerm.toLowerCase())
              )} onAccess={handleAccessResource} currentUserId={userId} />
            </TabsContent>

            <TabsContent value="shared" className="space-y-4">
              <ResourcesList resources={publicResources.filter(r => 
                r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                r.description.toLowerCase().includes(searchTerm.toLowerCase())
              )} onAccess={handleAccessResource} currentUserId={userId} />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>

      {/* Add Course Dialog */}
      <Dialog open={showAddCourseDialog} onOpenChange={setShowAddCourseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Course</DialogTitle>
            <DialogDescription>
              Add "{selectedCourse?.courseName}" to your course list. You can provide additional details later in the Academics section.
            </DialogDescription>
          </DialogHeader>
          {selectedCourse && (
            <div className="space-y-4">
              <div className="p-4 bg-primary/5 rounded-lg">
                <h4 className="font-medium text-primary">{selectedCourse.courseName}</h4>
                <div className="flex gap-2 mt-2">
                  <Badge className={getAcademicLevelBadgeColor(selectedCourse.academicLevel)}>
                    {selectedCourse.academicLevel}
                  </Badge>
                  {selectedCourse.courseCode && (
                    <Badge variant="outline">{selectedCourse.courseCode}</Badge>
                  )}
                </div>
                {selectedCourse.lecturer && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Lecturer: {selectedCourse.lecturer}
                  </p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddCourseDialog(false)}>
              Cancel
            </Button>
            <Button onClick={addCourseToDatabase} disabled={isAdding}>
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Course'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Timetable Dialog */}
      <Dialog open={showAddTimetableDialog} onOpenChange={setShowAddTimetableDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to Timetable</DialogTitle>
            <DialogDescription>
              Add "{selectedTimetableItem?.courseName}" to your class timetable.
            </DialogDescription>
          </DialogHeader>
          {selectedTimetableItem && (
            <div className="space-y-4">
              <div className="p-4 bg-accent/5 rounded-lg">
                <h4 className="font-medium text-primary">{selectedTimetableItem.courseName}</h4>
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <span className="text-sm text-muted-foreground">Day & Time:</span>
                    <p className="text-sm font-medium">{selectedTimetableItem.day}, {selectedTimetableItem.startTime} - {selectedTimetableItem.endTime}</p>
                  </div>
                  {selectedTimetableItem.location && (
                    <div>
                      <span className="text-sm text-muted-foreground">Location:</span>
                      <p className="text-sm font-medium">{selectedTimetableItem.location}</p>
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-3">
                  <Badge className="text-xs bg-blue-100 text-blue-800">{selectedTimetableItem.day}</Badge>
                  {selectedTimetableItem.type && (
                    <Badge className={`text-xs ${getTimeSlotTypeColor(selectedTimetableItem.type)}`}>
                      {selectedTimetableItem.type}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddTimetableDialog(false)}>
              Cancel
            </Button>
            <Button onClick={addTimetableItemToDatabase} disabled={isAdding}>
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add to Timetable'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Resource List Component
function ResourcesList({ 
  resources, 
  onAccess, 
  currentUserId 
}: { 
  resources: Resource[];
  onAccess: (id: string) => void;
  currentUserId: string;
}) {
  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'book': return <Book className="w-5 h-5" />;
      case 'link': return <LinkIcon className="w-5 h-5" />;
      case 'document': return <FileText className="w-5 h-5" />;
      case 'note': return <StickyNote className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  const getResourceTypeColor = (type: string) => {
    switch (type) {
      case 'book': return 'bg-blue-100 text-blue-800';
      case 'link': return 'bg-green-100 text-green-800';
      case 'document': return 'bg-purple-100 text-purple-800';
      case 'note': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isValidUrl = (string: string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  if (resources.length === 0) {
    return (
      <div className="text-center py-8">
        <Book className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg font-semibold mb-2">No resources found</h3>
        <p className="text-muted-foreground">Try adjusting your search or filters</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {resources.map((resource) => (
        <Card key={resource.id} className="hover:shadow-lg transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg ${getResourceTypeColor(resource.type)}`}>
                    {getResourceIcon(resource.type)}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{resource.title}</h3>
                      <Badge variant="outline" className={getResourceTypeColor(resource.type)}>
                        {resource.type}
                      </Badge>
                      {!resource.isPublic && (
                        <Badge variant="secondary" className="text-xs">Private</Badge>
                      )}
                    </div>
                    
                    <p className="text-muted-foreground">{resource.description}</p>
                    
                    {resource.type === 'link' && isValidUrl(resource.content) ? (
                      <a
                        href={resource.content}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                        onClick={() => onAccess(resource.id)}
                      >
                        <ExternalLink className="w-4 h-4" />
                        Open Link
                      </a>
                    ) : (
                      <div className="bg-gray-50 rounded-lg p-3 max-h-32 overflow-y-auto">
                        <p className="text-sm whitespace-pre-wrap">{resource.content}</p>
                      </div>
                    )}
                    
                    {resource.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {resource.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            <Tag className="w-3 h-3 mr-1" />
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {resource.authorName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(resource.createdAt).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {resource.accessCount || 0} views
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onAccess(resource.id)}
                >
                  <Eye className="w-4 h-4 mr-1" />
                  View
                </Button>
                {resource.type === 'link' && isValidUrl(resource.content) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onAccess(resource.id);
                      window.open(resource.content, '_blank');
                    }}
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Open
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
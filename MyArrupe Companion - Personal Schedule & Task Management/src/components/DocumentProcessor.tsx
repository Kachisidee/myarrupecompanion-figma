import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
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
  ArrowRight
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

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

interface DocumentProcessorProps {
  userId: string;
  user?: {
    name: string;
    email: string;
    subcommunity?: string;
  };
}

export function DocumentProcessor({ userId, user }: DocumentProcessorProps) {
  const [documents, setDocuments] = useState<ProcessedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<ExtractedCourse | null>(null);
  const [selectedTimetableItem, setSelectedTimetableItem] = useState<ExtractedTimetableItem | null>(null);
  const [showAddCourseDialog, setShowAddCourseDialog] = useState(false);
  const [showAddTimetableDialog, setShowAddTimetableDialog] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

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
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-process-academic-document/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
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

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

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

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/courses/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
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

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/schedule/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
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



  const deleteDocument = (docId: string) => {
    setDocuments(prev => prev.filter(d => d.id !== docId));
  };

  const retryProcessing = async (doc: ProcessedDocument) => {
    // Reset document status and retry
    setDocuments(prev => prev.map(d => 
      d.id === doc.id ? { 
        ...d, 
        status: 'processing' as const, 
        error: undefined, 
        progress: 0,
        extractedCourses: [],
        extractedTimetableItems: []
      } : d
    ));

    // Note: We need the original file to retry, which we don't have
    // For now, just show an error message
    setTimeout(() => {
      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { 
          ...d, 
          status: 'error' as const, 
          error: 'Please re-upload the document to retry processing.',
          progress: 0
        } : d
      ));
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-primary mb-2">Academic Document Processor</h1>
        <p className="text-muted-foreground">
          Upload academic documents to extract courses (Aph, Pdp, Pug, MA, PHD, Electives), class information, lecturers, and timetables
        </p>
      </div>

      {/* Upload Section */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            Upload Documents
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
                    <AlertDescription>
                      {doc.error}
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="ml-2"
                        onClick={() => retryProcessing(doc)}
                      >
                        Retry
                      </Button>
                    </AlertDescription>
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

      {/* Add Course Dialog */}
      <Dialog open={showAddCourseDialog} onOpenChange={setShowAddCourseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Course</DialogTitle>
            <DialogDescription>
              Add "{selectedCourse?.courseName}" to your course list. You can provide additional details later.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedCourse && (
              <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Book className="w-5 h-5 text-primary" />
                    <h4 className="font-medium text-primary">{selectedCourse.courseName}</h4>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    <Badge className={getAcademicLevelBadgeColor(selectedCourse.academicLevel)}>
                      {selectedCourse.academicLevel}
                    </Badge>
                    {selectedCourse.courseCode && (
                      <Badge variant="outline">
                        {selectedCourse.courseCode}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {Math.round(selectedCourse.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  
                  {selectedCourse.lecturer && (
                    <div className="text-sm text-muted-foreground">
                      <Users className="w-4 h-4 inline mr-1" />
                      Lecturer: {selectedCourse.lecturer}
                    </div>
                  )}
                  
                  {selectedCourse.classes && selectedCourse.classes.length > 0 && (
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium">Classes: </span>
                      {selectedCourse.classes.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddCourseDialog(false)} disabled={isAdding}>
              Cancel
            </Button>
            <Button 
              onClick={addCourseToDatabase} 
              disabled={isAdding}
              className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Course
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Timetable Item Dialog */}
      <Dialog open={showAddTimetableDialog} onOpenChange={setShowAddTimetableDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to Timetable</DialogTitle>
            <DialogDescription>
              Add "{selectedTimetableItem?.courseName}" to your class timetable.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedTimetableItem && (
              <div className="p-4 bg-gradient-to-br from-accent/5 to-primary/5 rounded-lg border border-accent/20">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    <h4 className="font-medium text-primary">{selectedTimetableItem.courseName}</h4>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    <Badge className="bg-blue-100 text-blue-800">
                      {selectedTimetableItem.day}
                    </Badge>
                    {selectedTimetableItem.type && (
                      <Badge className={getTimeSlotTypeColor(selectedTimetableItem.type)}>
                        {selectedTimetableItem.type}
                      </Badge>
                    )}
                    {selectedTimetableItem.academicLevel && (
                      <Badge className={getAcademicLevelBadgeColor(selectedTimetableItem.academicLevel)}>
                        {selectedTimetableItem.academicLevel}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {Math.round(selectedTimetableItem.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  
                  <div className="text-sm text-muted-foreground space-y-1">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      {selectedTimetableItem.startTime} - {selectedTimetableItem.endTime}
                    </div>
                    {selectedTimetableItem.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {selectedTimetableItem.location}
                      </div>
                    )}
                    {selectedTimetableItem.lecturer && (
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        {selectedTimetableItem.lecturer}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddTimetableDialog(false)} disabled={isAdding}>
              Cancel
            </Button>
            <Button 
              onClick={addTimetableItemToDatabase} 
              disabled={isAdding}
              className="bg-gradient-to-r from-accent to-primary hover:from-accent/90 hover:to-primary/90"
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add to Timetable
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Empty State */}
      {documents.length === 0 && !isUploading && (
        <Card className="border-dashed border-primary/20">
          <CardContent className="text-center py-12">
            <FileText className="w-16 h-16 text-primary/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No documents uploaded yet</h3>
            <p className="text-muted-foreground">
              Upload your academic timetables, course lists, or syllabi to extract course information and class schedules
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertDescription } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  Book, 
  Link as LinkIcon, 
  FileText, 
  StickyNote,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Share2,
  Calendar,
  User,
  Tag,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { projectId } from '../utils/supabase/info';
import { supabase } from '../utils/supabase/client';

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

interface ResourceManagerProps {
  userId: string;
  user: any;
}

export function ResourceManager({ userId, user }: ResourceManagerProps) {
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

  useEffect(() => {
    loadResources();
  }, []);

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
          <p className="text-muted-foreground">Loading resources...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
            <Book className="w-8 h-8" />
            Resource Library
          </h1>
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

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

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
    </div>
  );
}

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
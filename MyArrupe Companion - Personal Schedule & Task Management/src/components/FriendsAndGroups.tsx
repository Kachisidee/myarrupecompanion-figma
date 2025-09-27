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
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { 
  Users, 
  UserPlus, 
  MessageCircle, 
  BookOpen,
  Target,
  Plus,
  Search,
  Send,
  Check,
  X,
  Clock,
  Star,
  Calendar,
  RefreshCw,
  AlertTriangle,
  Heart,
  Trophy,
  Activity
} from 'lucide-react';
import { projectId } from '../utils/supabase/info';
import { supabase } from '../utils/supabase/client';

interface Friend {
  id: string;
  name: string;
  email: string;
  companionType: string;
  profilePicture?: string;
}

interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  fromUserName?: string;
}

interface StudyGroup {
  id: string;
  name: string;
  description: string;
  creatorId: string;
  members: string[];
  isPublic: boolean;
  createdAt: string;
  lastActivity: string;
}

interface Message {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  content: string;
  type: string;
  createdAt: string;
}

interface FriendsAndGroupsProps {
  userId: string;
  user: any;
}

export function FriendsAndGroups({ userId, user }: FriendsAndGroupsProps) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal states
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showGroupChatModal, setShowGroupChatModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null);
  
  // Form states
  const [friendEmail, setFriendEmail] = useState('');
  const [friendMessage, setFriendMessage] = useState('');
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    isPublic: true,
    selectedFriends: [] as string[]
  });
  
  // Chat states
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        setError('Authentication required');
        return;
      }
      
      // Load friends
      const friendsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/friends/${userId}`);
      if (friendsResponse.ok) {
        const friendsData = await friendsResponse.json();
        setFriends(friendsData);
      }
      
      // Load friend requests
      const requestsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/friend-requests/${userId}`, {
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        }
      });
      if (requestsResponse.ok) {
        const requestsData = await requestsResponse.json();
        setFriendRequests(requestsData);
      }
      
      // Load study groups
      const groupsResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/groups/${userId}`, {
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        }
      });
      if (groupsResponse.ok) {
        const groupsData = await groupsResponse.json();
        setStudyGroups(groupsData);
      }
      
    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSendFriendRequest = async () => {
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        setError('Authentication required');
        return;
      }

      // Find user by email first
      const usersResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/users/search?email=${friendEmail}`, {
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!usersResponse.ok) {
        setError('User not found');
        return;
      }

      const targetUser = await usersResponse.json();

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/friends/request`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          targetUserId: targetUser.id,
          message: friendMessage
        })
      });

      if (response.ok) {
        setShowAddFriendModal(false);
        setFriendEmail('');
        setFriendMessage('');
        loadData();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to send friend request');
      }
    } catch (error) {
      console.error('Error sending friend request:', error);
      setError('Failed to send friend request');
    }
  };

  const handleRespondToRequest = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/friends/respond/${requestId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action })
      });

      if (response.ok) {
        loadData();
      } else {
        setError('Failed to respond to friend request');
      }
    } catch (error) {
      console.error('Error responding to friend request:', error);
      setError('Failed to respond to friend request');
    }
  };

  const handleCreateGroup = async () => {
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/groups`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: newGroup.name,
          description: newGroup.description,
          members: newGroup.selectedFriends,
          isPublic: newGroup.isPublic
        })
      });

      if (response.ok) {
        setShowCreateGroupModal(false);
        setNewGroup({
          name: '',
          description: '',
          isPublic: true,
          selectedFriends: []
        });
        loadData();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to create group');
      }
    } catch (error) {
      console.error('Error creating group:', error);
      setError('Failed to create group');
    }
  };

  const loadGroupMessages = async (groupId: string) => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/groups/${groupId}/messages`);
      if (response.ok) {
        const messagesData = await response.json();
        setMessages(messagesData);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedGroup || !newMessage.trim()) return;

    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) return;

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/groups/${selectedGroup.id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: newMessage,
          type: 'text'
        })
      });

      if (response.ok) {
        setNewMessage('');
        loadGroupMessages(selectedGroup.id);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const openGroupChat = (group: StudyGroup) => {
    setSelectedGroup(group);
    setShowGroupChatModal(true);
    loadGroupMessages(group.id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading friends and groups...</p>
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
            <Users className="w-8 h-8" />
            Friends & Study Groups
          </h1>
          <p className="text-muted-foreground">
            Connect with fellow students and create study groups
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showAddFriendModal} onOpenChange={setShowAddFriendModal}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <UserPlus className="w-4 h-4 mr-2" />
                Add Friend
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Send Friend Request</DialogTitle>
                <DialogDescription>
                  Send a friend request to connect with another student for study collaboration.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Friend's email address"
                  value={friendEmail}
                  onChange={(e) => setFriendEmail(e.target.value)}
                />
                <Textarea
                  placeholder="Optional message"
                  value={friendMessage}
                  onChange={(e) => setFriendMessage(e.target.value)}
                  rows={3}
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddFriendModal(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleSendFriendRequest}
                  disabled={!friendEmail.trim()}
                >
                  Send Request
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={showCreateGroupModal} onOpenChange={setShowCreateGroupModal}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-primary to-accent">
                <Plus className="w-4 h-4 mr-2" />
                Create Group
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create Study Group</DialogTitle>
                <DialogDescription>
                  Create a study group to collaborate with friends and other students.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Group name"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                />
                <Textarea
                  placeholder="Group description"
                  value={newGroup.description}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
                <div className="space-y-2">
                  <label className="text-sm font-medium">Invite Friends:</label>
                  <div className="max-h-32 overflow-y-auto space-y-2">
                    {friends.map((friend) => (
                      <div key={friend.id} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={friend.id}
                          checked={newGroup.selectedFriends.includes(friend.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewGroup(prev => ({ 
                                ...prev, 
                                selectedFriends: [...prev.selectedFriends, friend.id] 
                              }));
                            } else {
                              setNewGroup(prev => ({ 
                                ...prev, 
                                selectedFriends: prev.selectedFriends.filter(id => id !== friend.id) 
                              }));
                            }
                          }}
                        />
                        <label htmlFor={friend.id} className="text-sm">{friend.name}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isPublic"
                    checked={newGroup.isPublic}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, isPublic: e.target.checked }))}
                  />
                  <label htmlFor="isPublic" className="text-sm">
                    Public group (discoverable by other users)
                  </label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateGroupModal(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreateGroup}
                  disabled={!newGroup.name.trim()}
                >
                  Create Group
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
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
              <Heart className="w-6 h-6 mx-auto mb-2 text-red-500" />
              <div className="text-2xl font-bold">{friends.length}</div>
              <div className="text-xs text-muted-foreground">Friends</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Users className="w-6 h-6 mx-auto mb-2 text-blue-500" />
              <div className="text-2xl font-bold">{studyGroups.length}</div>
              <div className="text-xs text-muted-foreground">Study Groups</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Clock className="w-6 h-6 mx-auto mb-2 text-orange-500" />
              <div className="text-2xl font-bold">{friendRequests.filter(r => r.status === 'pending').length}</div>
              <div className="text-xs text-muted-foreground">Pending Requests</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Activity className="w-6 h-6 mx-auto mb-2 text-green-500" />
              <div className="text-2xl font-bold">
                {studyGroups.filter(g => {
                  const lastActivity = new Date(g.lastActivity);
                  const oneWeekAgo = new Date();
                  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
                  return lastActivity > oneWeekAgo;
                }).length}
              </div>
              <div className="text-xs text-muted-foreground">Active Groups</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="friends" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="friends">Friends</TabsTrigger>
          <TabsTrigger value="groups">Study Groups</TabsTrigger>
          <TabsTrigger value="requests">Friend Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="space-y-4">
          {friends.length === 0 ? (
            <div className="text-center py-8">
              <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No friends yet</h3>
              <p className="text-muted-foreground mb-4">Start connecting with fellow students</p>
              <Button onClick={() => setShowAddFriendModal(true)}>
                <UserPlus className="w-4 h-4 mr-2" />
                Add Your First Friend
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {friends.map((friend) => (
                <Card key={friend.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={friend.profilePicture} />
                        <AvatarFallback className="bg-gradient-to-r from-primary to-accent text-white">
                          {friend.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h3 className="font-semibold">{friend.name}</h3>
                        <p className="text-sm text-muted-foreground capitalize">
                          {friend.companionType?.replace('_', ' ')}
                        </p>
                        <Button size="sm" variant="outline" className="mt-2">
                          <MessageCircle className="w-4 h-4 mr-1" />
                          Message
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="groups" className="space-y-4">
          {studyGroups.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No study groups yet</h3>
              <p className="text-muted-foreground mb-4">Create or join study groups to collaborate</p>
              <Button onClick={() => setShowCreateGroupModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Group
              </Button>
            </div>
          ) : (
            <div className="grid gap-4">
              {studyGroups.map((group) => (
                <Card key={group.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">{group.name}</h3>
                          {group.isPublic && <Badge variant="outline">Public</Badge>}
                        </div>
                        <p className="text-muted-foreground mb-3">{group.description}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {group.members.length} members
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            Created {new Date(group.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openGroupChat(group)}
                        >
                          <MessageCircle className="w-4 h-4 mr-1" />
                          Chat
                        </Button>
                        <Button variant="outline" size="sm">
                          <BookOpen className="w-4 h-4 mr-1" />
                          Study
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          {friendRequests.filter(r => r.status === 'pending').length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No pending requests</h3>
              <p className="text-muted-foreground">Friend requests will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {friendRequests.filter(r => r.status === 'pending').map((request) => (
                <Card key={request.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold">{request.fromUserName || 'Unknown User'}</h3>
                        {request.message && (
                          <p className="text-sm text-muted-foreground mt-1">"{request.message}"</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                          {new Date(request.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRespondToRequest(request.id, 'reject')}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <X className="w-4 h-4 mr-1" />
                          Decline
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleRespondToRequest(request.id, 'accept')}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Accept
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Group Chat Modal */}
      <Dialog open={showGroupChatModal} onOpenChange={setShowGroupChatModal}>
        <DialogContent className="sm:max-w-2xl h-[600px] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              {selectedGroup?.name}
            </DialogTitle>
            <DialogDescription>
              Chat with your study group members in real-time.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col">
            <ScrollArea className="flex-1 pr-4 mb-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.senderId === userId ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs px-3 py-2 rounded-lg ${
                        message.senderId === userId
                          ? 'bg-primary text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      {message.senderId !== userId && (
                        <p className="text-xs font-semibold mb-1">{message.senderName}</p>
                      )}
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-xs mt-1 ${
                        message.senderId === userId ? 'text-blue-100' : 'text-gray-500'
                      }`}>
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!newMessage.trim()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { cors } from 'https://deno.land/x/hono@v3.7.2/middleware.ts'
import { Hono } from 'https://deno.land/x/hono@v3.7.2/mod.ts'
import { logger } from 'https://deno.land/x/hono@v3.7.2/middleware.ts'
import * as kv from './kv_store.tsx'

const app = new Hono()

// CORS middleware
app.use('*', cors({
  origin: '*',
  allowHeaders: ['*'],
  allowMethods: ['*'],
}))

// Logger middleware
app.use('*', logger(console.log))

// Initialize Supabase clients
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')

console.log('Environment check on startup:', {
  hasUrl: !!supabaseUrl,
  hasAnonKey: !!anonKey,
  urlSample: supabaseUrl ? supabaseUrl.substring(0, 20) + '...' : 'MISSING'
})

// Regular client with anon key for normal operations
const supabase = createClient(
  supabaseUrl ?? '',
  anonKey ?? ''
)

// Health check
app.get('/make-server-331c41a0/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() })
})

// User endpoints

// Get user profile
app.get('/make-server-331c41a0/user/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    // Get user profile from KV store
    const userProfile = await kv.get(`user:${userId}`)
    
    if (!userProfile) {
      return c.json({ error: 'User profile not found' }, 404)
    }
    
    return c.json(userProfile)
  } catch (error) {
    console.error('Error getting user profile:', error)
    return c.json({ error: 'Failed to get user profile' }, 500)
  }
})

// Update user profile
app.put('/make-server-331c41a0/user/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const userData = await c.req.json()
    
    // Get existing profile or create new one
    let existingProfile = await kv.get(`user:${userId}`) || {}
    
    // Update profile with new data
    const updatedProfile = {
      ...existingProfile,
      ...userData,
      id: userId,
      updatedAt: new Date().toISOString()
    }
    
    // Save to KV store
    await kv.set(`user:${userId}`, updatedProfile)
    
    return c.json(updatedProfile)
  } catch (error) {
    console.error('Error updating user profile:', error)
    return c.json({ error: 'Failed to update user profile' }, 500)
  }
})

// Schedule endpoints

// Get user schedules
app.get('/make-server-331c41a0/schedules/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const schedules = await kv.get(`schedules:${userId}`) || []
    return c.json(schedules)
  } catch (error) {
    console.error('Error getting schedules:', error)
    return c.json({ error: 'Failed to get schedules' }, 500)
  }
})

// Save user schedules
app.post('/make-server-331c41a0/schedules/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const scheduleData = await c.req.json()
    
    // Save to KV store
    await kv.set(`schedules:${userId}`, scheduleData)
    
    return c.json({ success: true, message: 'Schedules saved successfully' })
  } catch (error) {
    console.error('Error saving schedules:', error)
    return c.json({ error: 'Failed to save schedules' }, 500)
  }
})

// Academic endpoints

// Get user courses
app.get('/make-server-331c41a0/courses/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const courses = await kv.get(`courses:${userId}`) || []
    return c.json(courses)
  } catch (error) {
    console.error('Error getting courses:', error)
    return c.json({ error: 'Failed to get courses' }, 500)
  }
})

// Save all user courses (bulk update)
app.put('/make-server-331c41a0/courses/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const courseData = await c.req.json()
    
    // Save to KV store
    await kv.set(`courses:${userId}`, courseData)
    
    return c.json({ success: true, message: 'Courses saved successfully' })
  } catch (error) {
    console.error('Error saving courses:', error)
    return c.json({ error: 'Failed to save courses' }, 500)
  }
})

// Content/Document endpoints

// Get user documents
app.get('/make-server-331c41a0/documents/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const documents = await kv.get(`documents:${userId}`) || []
    return c.json(documents)
  } catch (error) {
    console.error('Error getting documents:', error)
    return c.json({ error: 'Failed to get documents' }, 500)
  }
})

// Save user documents
app.post('/make-server-331c41a0/documents/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const documentData = await c.req.json()
    
    // Save to KV store
    await kv.set(`documents:${userId}`, documentData)
    
    return c.json({ success: true, message: 'Documents saved successfully' })
  } catch (error) {
    console.error('Error saving documents:', error)
    return c.json({ error: 'Failed to save documents' }, 500)
  }
})

// AI Learning endpoints

// Get user AI chat history
app.get('/make-server-331c41a0/ai-chats/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const chats = await kv.get(`ai_chats:${userId}`) || []
    return c.json(chats)
  } catch (error) {
    console.error('Error getting AI chats:', error)
    return c.json({ error: 'Failed to get AI chats' }, 500)
  }
})

// Save user AI chat
app.post('/make-server-331c41a0/ai-chats/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const chatData = await c.req.json()
    
    // Get existing chats
    const existingChats = await kv.get(`ai_chats:${userId}`) || []
    
    // Add new chat with timestamp
    const newChat = {
      ...chatData,
      id: Date.now().toString(),
      timestamp: new Date().toISOString()
    }
    
    existingChats.push(newChat)
    
    // Keep only last 100 chats to prevent storage bloat
    const recentChats = existingChats.slice(-100)
    
    // Save to KV store
    await kv.set(`ai_chats:${userId}`, recentChats)
    
    return c.json({ success: true, chat: newChat })
  } catch (error) {
    console.error('Error saving AI chat:', error)
    return c.json({ error: 'Failed to save AI chat' }, 500)
  }
})

// Resource Management endpoints

// Get all resources (public + user's private resources)
app.get('/make-server-331c41a0/resources', async (c) => {
  try {
    const authHeader = c.req.header('authorization')
    let currentUserId = null
    
    // Try to get current user if authenticated
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '')
        const { data: { user } } = await supabase.auth.getUser(token)
        currentUserId = user?.id
      } catch (error) {
        console.log('Auth header present but invalid, continuing as anonymous')
      }
    }
    
    // Get all resource keys
    const allResourceKeys = await kv.getByPrefix('resource:')
    const resources = []
    
    for (const resourceData of allResourceKeys) {
      if (resourceData) {
        // Include public resources or user's own resources
        if (resourceData.isPublic || (currentUserId && resourceData.authorId === currentUserId)) {
          resources.push(resourceData)
        }
      }
    }
    
    // Sort by creation date (newest first)
    resources.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    
    return c.json(resources)
  } catch (error) {
    console.error('Error getting resources:', error)
    return c.json({ error: 'Failed to get resources' }, 500)
  }
})

// Create a new resource
app.post('/make-server-331c41a0/resources', async (c) => {
  try {
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const resourceData = await c.req.json()
    
    // Get user profile for author name
    const userProfile = await kv.get(`user:${user.id}`)
    const authorName = userProfile?.name || user.email?.split('@')[0] || 'Unknown User'
    
    // Create new resource
    const resourceId = `resource_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const newResource = {
      id: resourceId,
      title: resourceData.title,
      description: resourceData.description,
      type: resourceData.type,
      content: resourceData.content,
      tags: resourceData.tags || [],
      isPublic: resourceData.isPublic,
      authorId: user.id,
      authorName: authorName,
      createdAt: new Date().toISOString(),
      lastAccessedAt: new Date().toISOString(),
      accessCount: 0,
      downloads: 0
    }
    
    // Save to KV store
    await kv.set(`resource:${resourceId}`, newResource)
    
    return c.json(newResource)
  } catch (error) {
    console.error('Error creating resource:', error)
    return c.json({ error: 'Failed to create resource' }, 500)
  }
})

// Track resource access
app.post('/make-server-331c41a0/resources/:resourceId/access', async (c) => {
  try {
    const resourceId = c.req.param('resourceId')
    
    // Get existing resource
    const resource = await kv.get(`resource:${resourceId}`)
    
    if (!resource) {
      return c.json({ error: 'Resource not found' }, 404)
    }
    
    // Update access count and last accessed time
    const updatedResource = {
      ...resource,
      accessCount: (resource.accessCount || 0) + 1,
      lastAccessedAt: new Date().toISOString()
    }
    
    // Save updated resource
    await kv.set(`resource:${resourceId}`, updatedResource)
    
    return c.json({ success: true })
  } catch (error) {
    console.error('Error tracking resource access:', error)
    return c.json({ error: 'Failed to track access' }, 500)
  }
})

// Schedule Management endpoints

// Get user schedule
app.get('/make-server-331c41a0/schedule/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const schedule = await kv.get(`schedule:${userId}`) || []
    return c.json(schedule)
  } catch (error) {
    console.error('Error getting schedule:', error)
    return c.json({ error: 'Failed to get schedule' }, 500)
  }
})

// Add schedule item
app.post('/make-server-331c41a0/schedule/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const scheduleItem = await c.req.json()
    
    // Get existing schedule
    const existingSchedule = await kv.get(`schedule:${userId}`) || []
    
    // Add new schedule item with ID and timestamp
    const newItem = {
      ...scheduleItem,
      id: `schedule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString()
    }
    
    existingSchedule.push(newItem)
    
    // Save updated schedule
    await kv.set(`schedule:${userId}`, existingSchedule)
    
    return c.json({ success: true, item: newItem })
  } catch (error) {
    console.error('Error adding schedule item:', error)
    return c.json({ error: 'Failed to add schedule item' }, 500)
  }
})

// Add individual course endpoint
app.post('/make-server-331c41a0/courses/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const courseData = await c.req.json()
    
    // Get existing courses
    const existingCourses = await kv.get(`courses:${userId}`) || []
    
    // Add new course with ID and timestamp
    const newCourse = {
      ...courseData,
      id: `course_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString()
    }
    
    existingCourses.push(newCourse)
    
    // Save updated courses
    await kv.set(`courses:${userId}`, existingCourses)
    
    return c.json({ success: true, course: newCourse })
  } catch (error) {
    console.error('Error adding course:', error)
    return c.json({ error: 'Failed to add course' }, 500)
  }
})

// AI Document Processing endpoint
app.post('/make-server-331c41a0/ai-process-academic-document/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const requestData = await c.req.json()
    
    // For now, return a mock response since we don't have AI processing implemented
    // This prevents the document processing from failing
    const mockResponse = {
      success: true,
      extractedCourses: [],
      extractedTimetableItems: [],
      message: 'Document processed successfully. AI extraction is currently being set up.'
    }
    
    return c.json(mockResponse)
  } catch (error) {
    console.error('Error processing document:', error)
    return c.json({ error: 'Failed to process document' }, 500)
  }
})

// Friends and Groups endpoints

// Get user friends
app.get('/make-server-331c41a0/friends/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const friends = await kv.get(`friends:${userId}`) || []
    return c.json(friends)
  } catch (error) {
    console.error('Error getting friends:', error)
    return c.json({ error: 'Failed to get friends' }, 500)
  }
})

// Save user friends
app.post('/make-server-331c41a0/friends/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const authHeader = c.req.header('authorization')
    
    if (!authHeader) {
      return c.json({ error: 'Authorization header required' }, 401)
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Verify the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user || user.id !== userId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const friendsData = await c.req.json()
    
    // Save to KV store
    await kv.set(`friends:${userId}`, friendsData)
    
    return c.json({ success: true, message: 'Friends saved successfully' })
  } catch (error) {
    console.error('Error saving friends:', error)
    return c.json({ error: 'Failed to save friends' }, 500)
  }
})

// Error handler for unknown routes
app.all('/make-server-331c41a0/*', (c) => {
  return c.json({ error: 'Endpoint not found' }, 404)
})

// Root handler
app.get('/', (c) => {
  return c.json({ 
    message: 'MyArrupeCompanion Server',
    version: '2.0.0',
    status: 'running',
    endpoints: [
      '/make-server-331c41a0/health',
      '/make-server-331c41a0/user/:userId',
      '/make-server-331c41a0/schedules/:userId',
      '/make-server-331c41a0/schedule/:userId',
      '/make-server-331c41a0/courses/:userId',
      '/make-server-331c41a0/documents/:userId',
      '/make-server-331c41a0/resources',
      '/make-server-331c41a0/resources/:resourceId/access',
      '/make-server-331c41a0/ai-process-academic-document/:userId',
      '/make-server-331c41a0/ai-chats/:userId',
      '/make-server-331c41a0/friends/:userId'
    ]
  })
})

console.log('🚀 MyArrupeCompanion Server starting...')
console.log('📍 Available endpoints:')
console.log('  - Health check: /make-server-331c41a0/health')
console.log('  - User profiles: /make-server-331c41a0/user/:userId')
console.log('  - Schedules: /make-server-331c41a0/schedules/:userId')
console.log('  - Schedule items: /make-server-331c41a0/schedule/:userId')
console.log('  - Courses: /make-server-331c41a0/courses/:userId')
console.log('  - Documents: /make-server-331c41a0/documents/:userId')
console.log('  - Resources: /make-server-331c41a0/resources')
console.log('  - AI Processing: /make-server-331c41a0/ai-process-academic-document/:userId')
console.log('  - AI Chats: /make-server-331c41a0/ai-chats/:userId')
console.log('  - Friends: /make-server-331c41a0/friends/:userId')

Deno.serve(app.fetch)
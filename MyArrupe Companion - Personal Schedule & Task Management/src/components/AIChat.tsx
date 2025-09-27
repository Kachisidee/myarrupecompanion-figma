import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { 
  Brain, 
  Send, 
  X, 
  User, 
  Bot, 
  Loader2, 
  RefreshCw, 
  MessageSquare,
  Sparkles,
  BookOpen,
  Calculator,
  Lightbulb,
  Clock,
  Target,
  TrendingUp,
  FileText,
  Copy,
  ThumbsUp,
  ThumbsDown,
  MoreHorizontal,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  type?: 'text' | 'suggestion' | 'action';
  metadata?: {
    confidence?: number;
    sources?: string[];
    actionType?: string;
  };
}

interface AIChatProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
  context?: 'academic' | 'schedule' | 'general';
}

// Alternative interface for backward compatibility
interface AIChatLegacyProps {
  userId: string;
  onClose: () => void;
}

export function AIChat({ userId, isOpen, onClose, initialPrompt, context = 'general' }: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('modal-open');
      // Focus input when chat opens
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    } else {
      document.body.classList.remove('modal-open');
    }

    return () => {
      document.body.classList.remove('modal-open');
    };
  }, [isOpen]);

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Load chat history on open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      loadChatHistory();
      
      // Send initial prompt if provided
      if (initialPrompt) {
        setInputMessage(initialPrompt);
      }
    }
  }, [isOpen, initialPrompt]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ 
      behavior: 'smooth',
      block: 'end'
    });
  };

  const loadChatHistory = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-chat-history/${userId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const history = await response.json();
        setMessages(history.slice(-10) || []); // Load last 10 messages
      } else {
        // Load from localStorage as fallback
        const localHistory = localStorage.getItem(`ai_chat_${userId}`);
        if (localHistory) {
          const parsed = JSON.parse(localHistory);
          setMessages(parsed.slice(-10) || []);
        } else {
          // Show welcome message
          setMessages([{
            id: 'welcome',
            role: 'assistant',
            content: getWelcomeMessage(context),
            timestamp: new Date().toISOString(),
            type: 'text'
          }]);
        }
      }
    } catch (error) {
      console.log('Error loading chat history:', error);
      // Show welcome message on error
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: getWelcomeMessage(context),
        timestamp: new Date().toISOString(),
        type: 'text'
      }]);
    }
  };

  const getWelcomeMessage = (context: string) => {
    switch (context) {
      case 'academic':
        return "Hi! I'm your academic AI assistant. I can help you with study planning, assignment organization, research guidance, and academic goal setting. What would you like to work on today?";
      case 'schedule':
        return "Hello! I'm here to help you optimize your schedule and manage your time effectively. I can suggest better time slots, help with planning, and identify scheduling conflicts. How can I assist you?";
      default:
        return "Welcome to your AI assistant! I'm here to help you with academics, scheduling, productivity tips, and general questions about your university life. What can I help you with today?";
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toISOString(),
      type: 'text'
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputMessage('');
    setIsLoading(true);
    setIsTyping(true);
    setError(null);

    try {
      // Save to localStorage immediately
      localStorage.setItem(`ai_chat_${userId}`, JSON.stringify(newMessages));

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-chat/${userId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: userMessage.content,
            context: context,
            history: newMessages.slice(-5) // Send last 5 messages for context
          })
        }
      );

      setIsTyping(false);

      if (response.ok) {
        const aiResponse = await response.json();
        
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: aiResponse.content || aiResponse.message || "I'm here to help! Could you please rephrase your question?",
          timestamp: new Date().toISOString(),
          type: 'text',
          metadata: {
            confidence: aiResponse.confidence || 0.8,
            sources: aiResponse.sources || [],
            actionType: aiResponse.actionType
          }
        };

        const updatedMessages = [...newMessages, assistantMessage];
        setMessages(updatedMessages);
        
        // Save updated messages
        localStorage.setItem(`ai_chat_${userId}`, JSON.stringify(updatedMessages));
        
        // Save to backend (non-blocking)
        try {
          await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/ai-chat-save/${userId}`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ messages: updatedMessages.slice(-20) }) // Save last 20 messages
            }
          );
        } catch (saveError) {
          console.log('Failed to save to backend, using localStorage:', saveError);
        }
        
      } else {
        // Fallback AI response
        const fallbackMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: generateFallbackResponse(userMessage.content, context),
          timestamp: new Date().toISOString(),
          type: 'text'
        };

        const updatedMessages = [...newMessages, fallbackMessage];
        setMessages(updatedMessages);
        localStorage.setItem(`ai_chat_${userId}`, JSON.stringify(updatedMessages));
      }
    } catch (error) {
      console.log('Error sending message:', error);
      setError('Failed to send message. Please try again.');
      
      // Generate fallback response
      const localFallbackMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: generateFallbackResponse(userMessage.content, context),
        timestamp: new Date().toISOString(),
        type: 'text'
      };

      const updatedMessages = [...newMessages, localFallbackMessage];
      setMessages(updatedMessages);
      localStorage.setItem(`ai_chat_${userId}`, JSON.stringify(updatedMessages));
    }

    setIsLoading(false);
    setIsTyping(false);
  };

  const generateFallbackResponse = (userMessage: string, context: string) => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('study') || lowerMessage.includes('exam') || lowerMessage.includes('assignment')) {
      return "I'd be happy to help with your studies! Here are some general tips: break large tasks into smaller chunks, use active recall techniques, and create a consistent study schedule. For specific academic help, I recommend consulting with your professors during office hours.";
    }
    
    if (lowerMessage.includes('schedule') || lowerMessage.includes('time') || lowerMessage.includes('plan')) {
      return "For better time management, try the Pomodoro Technique (25-minute focused work sessions), prioritize tasks by deadline and importance, and build in buffer time for unexpected delays. Would you like me to help you organize a specific part of your schedule?";
    }
    
    if (lowerMessage.includes('goal') || lowerMessage.includes('target') || lowerMessage.includes('achieve')) {
      return "Setting clear, achievable goals is crucial for success! Try using the SMART framework: Specific, Measurable, Achievable, Relevant, and Time-bound. Break larger goals into smaller milestones and track your progress regularly.";
    }
    
    return "I'm here to help with your academic and scheduling needs! While I can't process your specific request right now, I can offer general guidance on study techniques, time management, goal setting, and productivity tips. What specific area would you like to focus on?";
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    if (confirm('Are you sure you want to clear the chat history?')) {
      setMessages([{
        id: 'welcome-new',
        role: 'assistant',
        content: getWelcomeMessage(context),
        timestamp: new Date().toISOString(),
        type: 'text'
      }]);
      localStorage.removeItem(`ai_chat_${userId}`);
    }
  };

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    // Could add a toast notification here
  };

  const getQuickSuggestions = () => {
    switch (context) {
      case 'academic':
        return [
          "Help me plan my study schedule",
          "How can I improve my research skills?",
          "What are effective note-taking strategies?",
          "How do I manage multiple assignments?"
        ];
      case 'schedule':
        return [
          "Optimize my weekly schedule",
          "Find time for study sessions",
          "Balance academics and activities",
          "Help with time management"
        ];
      default:
        return [
          "How can I be more productive?",
          "Help me set academic goals",
          "Suggest study techniques",
          "Time management tips"
        ];
    }
  };

  if (!isOpen) {
    return null;
  }

  try {
    return (
      <div 
        className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4 ai-chat-modal"
        style={{ 
          backdropFilter: 'blur(8px)',
          zIndex: 9999,
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div 
          className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl flex flex-col"
          style={{ 
            maxHeight: 'calc(100vh - 2rem)',
            height: 'min(700px, calc(100vh - 2rem))', // Fixed height for better control
            zIndex: 10000,
            position: 'relative'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header - Fixed */}
          <div className="flex-shrink-0 p-6 border-b border-gray-200 bg-white rounded-t-2xl">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <Brain className="w-4 h-4 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">AI Assistant</h3>
                  <p className="text-sm text-gray-600">
                    {context === 'academic' ? 'Academic Helper' : 
                     context === 'schedule' ? 'Schedule Optimizer' : 
                     'General Assistant'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMinimized(!isMinimized)}
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={clearChat}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={onClose}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Chat Content - Scrollable */}
          {!isMinimized && (
            <>
              {/* Messages Area - Flexible and Scrollable with Elegant Scrollbar */}
              <div className="flex-1 overflow-hidden bg-gray-50 flex flex-col">
                <div 
                  ref={chatContainerRef}
                  className="flex-1 overflow-y-auto px-6 py-4 space-y-4 ai-chat-messages ai-chat-scroll"
                  style={{
                    scrollBehavior: 'smooth',
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain'
                  }}
                >
                  {messages.length === 0 && (
                    <div className="text-center py-8">
                      <Brain className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                      <h3 className="font-medium mb-2 text-gray-900">AI Assistant Ready</h3>
                      <p className="text-gray-600 text-sm mb-4">
                        Ask me anything about academics, scheduling, or productivity!
                      </p>
                    </div>
                  )}

                  {messages.map((message) => (
                    <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {message.role === 'assistant' && (
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                          <Bot className="w-4 h-4 text-primary-foreground" />
                        </div>
                      )}
                      
                      <div className={`max-w-[80%] ${message.role === 'user' ? 'order-first' : ''}`}>
                        <div className={`p-3 rounded-lg ${
                          message.role === 'user' 
                            ? 'bg-primary text-white ml-auto' 
                            : 'bg-white border border-gray-200 shadow-sm'
                        }`}>
                          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                          
                          {message.metadata?.confidence && message.role === 'assistant' && (
                            <div className="mt-2 flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {Math.round(message.metadata.confidence * 100)}% confident
                              </Badge>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-500">
                            {new Date(message.timestamp).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                          
                          {message.role === 'assistant' && (
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyMessage(message.content)}
                                className="h-6 w-6 p-0 hover:bg-gray-100"
                                title="Copy message"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 hover:bg-green-50 hover:text-green-600"
                                title="Helpful"
                              >
                                <ThumbsUp className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 hover:bg-red-50 hover:text-red-600"
                                title="Not helpful"
                              >
                                <ThumbsDown className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {message.role === 'user' && (
                        <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                          <User className="w-4 h-4 text-gray-600" />
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Typing indicator */}
                  {isTyping && (
                    <div className="flex gap-3 justify-start">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <Bot className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <div className="bg-white border border-gray-200 p-3 rounded-lg shadow-sm">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Error message */}
                  {error && (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertDescription className="text-red-700">
                        {error}
                      </AlertDescription>
                    </Alert>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Quick suggestions (shown when no messages) */}
                {messages.length <= 1 && !isLoading && (
                  <div className="px-6 pb-4 bg-gray-50 border-t border-gray-100">
                    <div className="text-sm font-medium mb-3 text-gray-700">Quick suggestions:</div>
                    <div className="flex flex-wrap gap-2">
                      {getQuickSuggestions().map((suggestion, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          onClick={() => setInputMessage(suggestion)}
                          className="text-xs hover:bg-primary/5 hover:border-primary/20 transition-colors"
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Input Area - Fixed */}
              <div className="flex-shrink-0 p-6 border-t border-gray-200 bg-white rounded-b-2xl">
                <div className="flex gap-2">
                  <Input
                    ref={inputRef}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask me anything about academics, scheduling, or productivity..."
                    className="flex-1 border-gray-300 focus:border-primary focus:ring-primary/20"
                    disabled={isLoading}
                    maxLength={1000}
                  />
                  <Button 
                    onClick={sendMessage} 
                    disabled={!inputMessage.trim() || isLoading}
                    className="gap-2 bg-primary hover:bg-primary/90"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span>Press Enter to send, Shift+Enter for new line</span>
                  <span className={inputMessage.length > 900 ? 'text-amber-600' : ''}>{inputMessage.length}/1000</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error rendering AIChat:', error);
    return (
      <div 
        className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4"
        style={{ zIndex: 9999 }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">AI Assistant Error</h3>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Alert className="border-red-200 bg-red-50">
            <AlertDescription className="text-red-700">
              Sorry, there was an error loading the AI assistant. Please try refreshing the page.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }
}
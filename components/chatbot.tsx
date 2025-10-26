"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, X, Send, Bot, User, Train } from "lucide-react";
import { toast } from "sonner";
import RailMadadLogo from "@/components/ui/rail-madad-logo";

// Helper function to generate session ID
const generateSessionId = () => {
  return `sess_${Date.now()}_${Math.random().toString(36).substring(2)}`;
};

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
  suggestions?: string[];
}

interface ChatbotProps {
  className?: string;
}

export default function Chatbot({ className = "" }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId] = useState(() => generateSessionId());
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      text: "🚂 Welcome to Rail Madad AI Assistant!\n\nI'm here to help you with:\n• Filing railway complaints\n• Tracking complaint status\n• Railway information & FAQs\n• General support\n\nHow can I assist you today?",
      sender: "bot",
      timestamp: new Date(),
      suggestions: [
        "How to file a complaint",
        "Check complaint status", 
        "Railway helpline numbers",
        "Refund process"
      ]
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: "user",
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chatbot/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: 'include', // Include cookies for authentication
        body: JSON.stringify({ 
          message: text.trim(),
          sessionId: sessionId,
          context: messages.slice(-3).map(m => `${m.sender}: ${m.text}`).join('\n'),
          previousMessages: messages.slice(-5).map(m => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
            timestamp: m.timestamp.toISOString()
          }))
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.message,
        sender: "bot",
        timestamp: new Date(),
        suggestions: data.suggestions,
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Chat error:", error);
      
      // Check if it's an authentication error
      if (error instanceof Error && error.message.includes('401')) {
        const authErrorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: "Please log in to use the AI assistant. You need to be authenticated to access complaint information and personalized support.",
          sender: "bot",
          timestamp: new Date(),
          suggestions: ["Login", "Sign up", "Contact support"]
        };
        setMessages(prev => [...prev, authErrorMessage]);
        toast.error("Please log in to continue.");
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: "I'm sorry, I'm having trouble responding right now. Please try again later or contact our support team for assistance.",
          sender: "bot",
          timestamp: new Date(),
          suggestions: ["Contact support", "Try again", "File complaint directly"]
        };
        setMessages(prev => [...prev, errorMessage]);
        toast.error("Failed to send message. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  if (!isOpen) {
    return (
      <div className={`fixed bottom-6 right-6 z-50 ${className}`}>
        <Button
          onClick={() => setIsOpen(true)}
          size="lg"
          className="h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 p-0 overflow-hidden border-2 border-white/20"
          title="Rail Madad AI Assistant"
        >
          <RailMadadLogo size="lg" className="scale-110" />
        </Button>
      </div>
    );
  }

  return (
    <div className={`fixed bottom-6 right-6 z-50 ${className}`}>
      <Card className="w-96 h-[500px] shadow-2xl border-2">
        <CardHeader className="pb-3 bg-gradient-to-r from-blue-600 to-orange-500 text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Rail Madad Logo */}
              <div className="h-10 w-10 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 p-1">
                <RailMadadLogo size="md" className="scale-125" />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold">
                  Rail Madad AI Assistant
                </CardTitle>
                <p className="text-xs opacity-90">Always here to help</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 p-0 hover:bg-white/20 text-white"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0 h-full flex flex-col">
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <div key={message.id}>
                  <div
                    className={`flex items-start gap-2 ${
                      message.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {message.sender === "bot" && (
                      <div className="h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1 overflow-hidden">
                        <RailMadadLogo size="sm" className="scale-110" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] p-3 rounded-lg text-sm ${
                        message.sender === "user"
                          ? "bg-primary text-primary-foreground ml-auto"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.text}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {message.timestamp.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    {message.sender === "user" && (
                      <div className="h-6 w-6 bg-secondary rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <User className="h-3 w-3" />
                      </div>
                    )}
                  </div>
                  
                  {/* Suggestions */}
                  {message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {message.suggestions.map((suggestion, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          className="text-xs h-7 rounded-full"
                          onClick={() => handleSuggestionClick(suggestion)}
                          disabled={isLoading}
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              {isLoading && (
                <div className="flex items-start gap-2">
                  <div className="h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <RailMadadLogo size="sm" className="scale-110 animate-pulse" />
                  </div>
                  <div className="bg-muted text-muted-foreground p-3 rounded-lg">
                    <div className="flex gap-1">
                      <div className="h-2 w-2 bg-current rounded-full animate-pulse" />
                      <div className="h-2 w-2 bg-current rounded-full animate-pulse delay-100" />
                      <div className="h-2 w-2 bg-current rounded-full animate-pulse delay-200" />
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input area */}
          <div className="border-t p-3">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Type your message..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button 
                type="submit" 
                size="sm" 
                disabled={isLoading || !inputMessage.trim()}
                className="px-3"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              🇮🇳 Rail Madad AI • Powered by Google Gemini
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
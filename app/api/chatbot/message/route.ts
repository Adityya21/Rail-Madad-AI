import { NextRequest, NextResponse } from "next/server";
import { AIService } from "@/lib/ai";
import { EnhancedChatbotService, ChatContext } from "@/lib/enhanced-chatbot";
import { UserTrackingService } from "@/lib/user-tracking";
import { withApiAuth } from "@/lib/api-auth";
import { db } from "@/db";
import { aiLogs } from "@/db/schema";
import { z } from "zod";

const chatMessageSchema = z.object({
  message: z.string().min(1, "Message cannot be empty"),
  sessionId: z.string().min(1, "Session ID is required"),
  userId: z.string().optional(),
  context: z.string().optional(),
  previousMessages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
    timestamp: z.string()
  })).optional(),
});

export async function POST(request: NextRequest) {
  return withApiAuth(request, async (authedRequest, user) => {
    const startTime = Date.now();
    
    try {
      const body = await authedRequest.json();
      const { message, sessionId, context, previousMessages } = chatMessageSchema.parse(body);
      
      const userId = user.id;
      const userRole = user.role;
    
    const userAgent = request.headers.get('user-agent') || 'Unknown';
    
    // Track the chat interaction attempt
    if (sessionId) {
      await UserTrackingService.trackEvent({
        sessionId,
        userId,
        eventType: "page_visit",
        routePath: "/api/chatbot/message",
        userAgent,
        metadata: {
          source: "chatbot",
          messageLength: message.length,
          hasContext: !!context
        }
      });
    }
    
    // Create chat context with user role for filtering
    const chatContext: ChatContext = {
      sessionId,
      userId,
      userRole,
      previousMessages
    };
    
    try {
      // Use enhanced chatbot service
      const response = await EnhancedChatbotService.processMessage(message, chatContext);
      
      // Log successful interaction to AI logs for backward compatibility
      await db.insert(aiLogs).values({
        requestType: 'enhanced_chat',
        requestPayload: {
          message,
          sessionId,
          userId,
          context,
          userAgent,
          actionType: response.actionType
        },
        responsePayload: {
          message: response.message,
          suggestions: response.suggestions,
          actionType: response.actionType,
          complaintData: response.complaintData
        },
        status: 'success',
        processingTimeMs: Date.now() - startTime,
      });

      // Track performance
      await UserTrackingService.trackPerformance({
        route: "/api/chatbot/message",
        method: "POST",
        responseTime: Date.now() - startTime,
        statusCode: 200,
        userId
      });
      
      return NextResponse.json({
        success: true,
        ...response
      });
      
    } catch (chatbotError) {
      console.error('Enhanced chatbot error:', chatbotError);
      
      // Log enhanced chatbot error
      await db.insert(aiLogs).values({
        requestType: 'enhanced_chat',
        requestPayload: {
          message,
          sessionId,
          userId,
          context,
          userAgent,
        },
        status: 'error',
        errorMessage: chatbotError instanceof Error ? chatbotError.message : 'Unknown enhanced chatbot error',
        processingTimeMs: Date.now() - startTime,
      });
      
      // Fallback to basic AI service
      try {
        console.log('Falling back to basic AI service...');
        const fallbackResponse = await AIService.chatResponse(message, context);
        
        await UserTrackingService.trackPerformance({
          route: "/api/chatbot/message",
          method: "POST",
          responseTime: Date.now() - startTime,
          statusCode: 200,
          userId
        });
        
        return NextResponse.json({
          success: true,
          ...fallbackResponse,
          actionType: 'general_help',
          fallback: true
        });
      } catch (fallbackError) {
        console.error('Fallback AI service also failed:', fallbackError);
        
        // Final graceful fallback
        const finalFallback = {
          message: "I apologize, but I'm experiencing technical difficulties. Please try again in a moment, or contact our support team for immediate assistance at 139.",
          suggestions: ["Try again", "Contact support at 139", "File a complaint", "Visit railway website"],
          actionType: 'general_help',
          error: true
        };
        
        return NextResponse.json({
          success: true,
          ...finalFallback
        });
      }
    }
    
  } catch (error) {
    console.error('Chatbot API error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }
    
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  });
}

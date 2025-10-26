/**
 * Enhanced Chatbot Service with Complaint ID Lookup
 * Integrates with Gemini AI and complaint management system
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from "@/db";
import { chatInteractions, complaints, users } from "@/db/schema";
import { isValidComplaintId } from "@/lib/complaint-id-generator";
import { UserTrackingService } from "@/lib/user-tracking";
import { eq, and } from "drizzle-orm";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

export interface EnhancedChatResponse {
  message: string;
  suggestions?: string[];
  complaintData?: any;
  actionType?: 'complaint_lookup' | 'general_help' | 'complaint_guidance';
  metadata?: Record<string, any>;
}

export interface ChatContext {
  sessionId: string;
  userId?: string;
  userRole?: string;
  previousMessages?: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }>;
}

export class EnhancedChatbotService {
  private static model = genAI?.getGenerativeModel({ model: 'gemini-pro' });

  /**
   * Process chat message with complaint ID detection and lookup
   */
  static async processMessage(
    userMessage: string,
    context: ChatContext
  ): Promise<EnhancedChatResponse> {
    const startTime = Date.now();

    try {
      // 1. Detect if message contains complaint ID
      const complaintId = this.extractComplaintId(userMessage);
      
      if (complaintId) {
        return await this.handleComplaintLookup(complaintId, userMessage, context, startTime);
      }

      // 2. Check for complaint-related intents
      const intent = this.detectIntent(userMessage);

      // 3. Generate contextual AI response
      const response = await this.generateAIResponse(userMessage, context, intent);

      // 4. Log the interaction
      await this.logChatInteraction(
        context.sessionId,
        context.userId,
        'user',
        userMessage,
        intent,
        Date.now() - startTime
      );

      await this.logChatInteraction(
        context.sessionId,
        context.userId,
        'bot',
        response.message,
        intent,
        Date.now() - startTime
      );

      return response;

    } catch (error) {
      console.error('Enhanced chatbot error:', error);
      
      // Log error interaction
      await this.logChatInteraction(
        context.sessionId,
        context.userId,
        'bot',
        'I apologize for the technical difficulty. Please try again.',
        'error',
        Date.now() - startTime
      );

      return {
        message: "I apologize, but I'm experiencing technical difficulties. Please try again in a moment, or contact our support team for immediate assistance.",
        suggestions: ["Try again", "Contact support", "File a complaint"],
        actionType: 'general_help'
      };
    }
  }

  /**
   * Handle complaint ID lookup and status checking
   */
  private static async handleComplaintLookup(
    complaintId: string,
    userMessage: string,
    context: ChatContext,
    startTime: number
  ): Promise<EnhancedChatResponse> {
    try {
      // Validate complaint ID format
      if (!isValidComplaintId(complaintId)) {
        return {
          message: `The complaint ID "${complaintId}" doesn't appear to be in the correct format. Rail Madad complaint IDs follow the format RM-YYYY-XXXXXX (e.g., RM-2025-000001). Please check your complaint ID and try again.`,
          suggestions: ["Check complaint ID format", "File a new complaint", "Contact support"],
          actionType: 'complaint_lookup',
          metadata: { invalidComplaintId: complaintId }
        };
      }

      // Fetch complaint details with role-based filtering
      let complaintQuery = db
        .select({
          id: complaints.id,
          complaintId: complaints.complaintId,
          title: complaints.title,
          description: complaints.description,
          category: complaints.category,
          priority: complaints.priority,
          status: complaints.status,
          userId: complaints.userId,
          createdAt: complaints.createdAt,
          updatedAt: complaints.updatedAt,
          resolvedAt: complaints.resolvedAt,
          userFirstName: users.firstName,
          userLastName: users.lastName
        })
        .from(complaints)
        .leftJoin(users, eq(complaints.userId, users.id))
        .where(eq(complaints.complaintId, complaintId));

      // If passenger, only show their own complaints
      if (context.userRole === 'passenger' && context.userId) {
        // Use 'and' to combine with existing where clause
        complaintQuery = db
          .select({
            id: complaints.id,
            complaintId: complaints.complaintId,
            title: complaints.title,
            description: complaints.description,
            category: complaints.category,
            priority: complaints.priority,
            status: complaints.status,
            userId: complaints.userId,
            createdAt: complaints.createdAt,
            updatedAt: complaints.updatedAt,
            resolvedAt: complaints.resolvedAt,
            userFirstName: users.firstName,
            userLastName: users.lastName
          })
          .from(complaints)
          .leftJoin(users, eq(complaints.userId, users.id))
          .where(
            and(
              eq(complaints.complaintId, complaintId),
              eq(complaints.userId, context.userId)
            )
          );
      }
      
      const complaintData = await complaintQuery.limit(1);

      if (complaintData.length === 0) {
        // Check if it's a passenger trying to access someone else's complaint
        if (context.userRole === 'passenger') {
          const notFoundMessage = `I couldn't find a complaint with ID "${complaintId}" in your account. This could mean:

• The complaint ID was entered incorrectly
• This complaint doesn't belong to your account
• There might be a typo in the ID

Please double-check the complaint ID from your dashboard, or contact our support team for assistance.`;
          
          return {
            message: notFoundMessage,
            suggestions: ["Check my dashboard", "File a new complaint", "Contact support"],
            actionType: 'complaint_lookup',
            metadata: { notFound: true, searchedId: complaintId, accessDenied: true }
          };
        }
        
        const notFoundMessage = `I couldn't find a complaint with ID "${complaintId}" in our system. This could mean:

• The complaint ID was entered incorrectly
• The complaint is very new and hasn't been processed yet
• There might be a typo in the ID

Please double-check the complaint ID and try again, or contact our support team for assistance.`;

        return {
          message: notFoundMessage,
          suggestions: ["Check complaint ID", "File a new complaint", "Contact support"],
          actionType: 'complaint_lookup',
          metadata: { notFound: true, searchedId: complaintId }
        };
      }

      const complaint = complaintData[0];
      const statusInfo = this.getStatusDescription(complaint.status);
      const daysOld = Math.floor(
        (new Date().getTime() - new Date(complaint.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      );

      // Generate AI-powered contextual response about the complaint
      const contextualResponse = await this.generateComplaintContextualResponse(
        complaint,
        userMessage,
        statusInfo,
        daysOld
      );

      // Log the successful lookup
      await this.logChatInteraction(
        context.sessionId,
        context.userId,
        'user',
        userMessage,
        'complaint_lookup',
        Date.now() - startTime,
        complaintId
      );

      await this.logChatInteraction(
        context.sessionId,
        context.userId,
        'bot',
        contextualResponse,
        'complaint_lookup',
        Date.now() - startTime,
        complaintId
      );

      return {
        message: contextualResponse,
        complaintData: {
          complaintId: complaint.complaintId,
          title: complaint.title,
          category: complaint.category,
          priority: complaint.priority,
          status: complaint.status,
          statusInfo,
          createdAt: complaint.createdAt,
          daysOld,
          passengerName: `${complaint.userFirstName} ${complaint.userLastName}`
        },
        suggestions: this.getComplaintSuggestions(complaint.status),
        actionType: 'complaint_lookup',
        metadata: { complaintFound: true, complaintId }
      };

    } catch (error) {
      console.error('Complaint lookup error:', error);
      return {
        message: `I encountered an error while looking up complaint ${complaintId}. Please try again in a moment, or contact our support team for assistance.`,
        suggestions: ["Try again", "Contact support", "File new complaint"],
        actionType: 'complaint_lookup',
        metadata: { error: true, complaintId }
      };
    }
  }

  /**
   * Generate AI response with complaint context
   */
  private static async generateComplaintContextualResponse(
    complaint: any,
    userMessage: string,
    statusInfo: any,
    daysOld: number
  ): Promise<string> {
    if (!this.model) {
      return this.getFallbackComplaintResponse(complaint, statusInfo, daysOld);
    }

    const prompt = `
    You are a helpful AI assistant for Rail Madad, India's railway complaint management system.
    
    A user is asking about their complaint with the following details:
    - Complaint ID: ${complaint.complaintId}
    - Title: ${complaint.title}
    - Category: ${complaint.category}
    - Priority: ${complaint.priority}
    - Current Status: ${complaint.status}
    - Days since filed: ${daysOld}
    - Status Description: ${statusInfo.description}

    User's message: "${userMessage}"

    Provide a helpful, personalized response that:
    1. Acknowledges their specific complaint
    2. Explains the current status clearly
    3. Gives them realistic expectations about next steps
    4. Shows empathy if appropriate
    5. Offers relevant guidance

    Keep the response conversational, helpful, and professional. Don't exceed 200 words.
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('AI complaint response error:', error);
      return this.getFallbackComplaintResponse(complaint, statusInfo, daysOld);
    }
  }

  /**
   * Generate general AI response
   */
  private static async generateAIResponse(
    userMessage: string,
    context: ChatContext,
    intent: string
  ): Promise<EnhancedChatResponse> {
    if (!this.model) {
      return this.getFallbackResponse(userMessage, intent);
    }

    const conversationHistory = context.previousMessages
      ?.slice(-6) // Last 6 messages for context
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n') || '';

    const userRole = context.userRole || 'passenger';
    const isLoggedIn = Boolean(context.userId);
    
    const systemPrompt = `
    You are a helpful AI assistant for Rail Madad, India's official railway complaint management system.
    
    Current User Context:
    - User Role: ${userRole}
    - Logged In: ${isLoggedIn}
    - User ID: ${context.userId || 'Not provided'}
    
    Your capabilities:
    1. Help users understand how to file complaints
    2. Explain complaint statuses and processes  
    3. Provide information about Indian Railways services
    4. Look up complaint details when given a complaint ID (only for the user's own complaints if they are a passenger)
    5. Guide users through various railway-related issues

    User Intent: ${intent}
    ${conversationHistory ? `Conversation History:\n${conversationHistory}\n` : ''}

    Guidelines:
    - Be helpful, professional, and empathetic
    - Keep responses concise but informative
    - If asked about complaint IDs, explain the format: RM-YYYY-XXXXXX
    - For passengers: Only provide information about their own complaints
    - If a passenger asks about complaint status, remind them they can check their dashboard
    - Don't repeatedly ask for complaint ID if already discussed in conversation
    - For technical issues beyond your knowledge, direct to support
    - Always prioritize user safety and satisfaction
    - If user is not logged in and asks for complaint-specific help, suggest they log in

    Current User Message: "${userMessage}"

    Respond naturally and helpfully based on the user's role and context.
    `;

    try {
      const result = await this.model.generateContent(systemPrompt);
      const response = await result.response;
      const message = response.text();

      return {
        message,
        suggestions: this.generateSuggestions(userMessage, intent, context.userRole),
        actionType: intent === 'complaint_related' ? 'complaint_guidance' : 'general_help',
        metadata: { intent, userRole: context.userRole }
      };
    } catch (error) {
      console.error('AI response generation error:', error);
      return this.getFallbackResponse(userMessage, intent);
    }
  }

  /**
   * Extract complaint ID from user message
   */
  private static extractComplaintId(message: string): string | null {
    // Look for complaint ID pattern RM-YYYY-XXXXXX
    const complaintIdRegex = /RM-\d{4}-\d{6}/gi;
    const matches = message.match(complaintIdRegex);
    return matches ? matches[0].toUpperCase() : null;
  }

  /**
   * Detect user intent from message
   */
  private static detectIntent(message: string): string {
    const lowerMessage = message.toLowerCase();
    
    const intents = {
      complaint_status: ['status', 'update', 'progress', 'where is', 'what happened'],
      file_complaint: ['file', 'submit', 'create', 'new complaint', 'register'],
      refund: ['refund', 'money back', 'cancellation', 'return money'],
      general_info: ['how to', 'what is', 'when', 'why', 'help'],
      contact: ['contact', 'phone', 'email', 'support', 'call']
    };

    for (const [intent, keywords] of Object.entries(intents)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        return intent;
      }
    }

    return 'general_help';
  }

  /**
   * Get status description and color
   */
  private static getStatusDescription(status: string) {
    const statusMap: Record<string, { description: string; color: string; action: string }> = {
      new: {
        description: "Your complaint has been received and is being reviewed by our team.",
        color: "blue",
        action: "We'll assign it to the appropriate department soon."
      },
      assigned: {
        description: "Your complaint has been assigned to a specialist for investigation.",
        color: "yellow", 
        action: "The assigned team member will begin working on your issue."
      },
      in_progress: {
        description: "Your complaint is actively being investigated and worked on.",
        color: "orange",
        action: "We're working to resolve this as quickly as possible."
      },
      resolved: {
        description: "Your complaint has been resolved successfully.",
        color: "green",
        action: "Please let us know if you need any further assistance."
      },
      closed: {
        description: "Your complaint has been closed after resolution.",
        color: "gray",
        action: "If you're not satisfied, you can reopen or file a new complaint."
      },
      rejected: {
        description: "Your complaint could not be processed due to specific reasons.",
        color: "red",
        action: "Please contact support for more information about this decision."
      }
    };

    return statusMap[status] || {
      description: "Status information is currently unavailable.",
      color: "gray",
      action: "Please contact support for more details."
    };
  }

  /**
   * Generate suggestions based on complaint status
   */
  private static getComplaintSuggestions(status: string): string[] {
    const suggestions: Record<string, string[]> = {
      new: ["Expected timeline", "Required documents", "Contact department"],
      assigned: ["Contact assigned officer", "Update complaint", "Add more details"],
      in_progress: ["Check progress", "Provide additional info", "Expected completion time"],
      resolved: ["Rate our service", "File another complaint", "Download resolution"],
      closed: ["Reopen complaint", "File new complaint", "Contact support"],
      rejected: ["Appeal decision", "File new complaint", "Contact support"]
    };

    return suggestions[status] || ["Contact support", "File new complaint", "Get help"];
  }

  /**
   * Generate contextual suggestions
   */
  private static generateSuggestions(message: string, intent: string, userRole?: string): string[] {
    const isPassenger = userRole === 'passenger';
    
    const baseMapping: Record<string, string[]> = {
      complaint_status: isPassenger ? ["Check my dashboard", "File new complaint", "Contact support"] : ["Check complaint status", "File new complaint", "Contact support"],
      file_complaint: ["How to file complaint", "Required documents", "Complaint categories"],
      refund: ["Refund process", "Refund timeline", "Cancellation policy"],
      general_info: ["Railway helpline", "FAQs", "Service information"],
      contact: ["Customer support", "Regional offices", "Online help"]
    };

    return baseMapping[intent] || [
      "File a complaint",
      isPassenger ? "Check my dashboard" : "Check complaint status", 
      "Railway information",
      "Contact support"
    ];
  }

  /**
   * Log chat interaction to database
   */
  private static async logChatInteraction(
    sessionId: string,
    userId: string | undefined,
    messageType: 'user' | 'bot',
    message: string,
    intent: string | null,
    responseTime: number,
    complaintId?: string
  ): Promise<void> {
    try {
      await db.insert(chatInteractions).values({
        sessionId,
        userId,
        complaintId,
        messageType,
        message,
        intent,
        responseTime,
        // Note: geminiTokensUsed would need to be calculated from API response
      });
    } catch (error) {
      console.error('Error logging chat interaction:', error);
    }
  }

  /**
   * Fallback response when AI is unavailable
   */
  private static getFallbackResponse(message: string, intent: string): EnhancedChatResponse {
    const responses: Record<string, string> = {
      complaint_status: "To check your complaint status, please provide your complaint ID (format: RM-YYYY-XXXXXX) or visit our website.",
      file_complaint: "To file a new complaint, visit our complaint form with details about your journey, train number, and the issue you faced.",
      refund: "For refund-related queries, please visit the refund section on our website or contact customer service at 139.",
      general_info: "For general railway information, you can visit the Indian Railways website or call the helpline at 139.",
      contact: "You can reach Railway customer support at 139 or visit your nearest railway station."
    };

    return {
      message: responses[intent] || "I'm here to help with your railway-related queries. Please let me know what you need assistance with.",
      suggestions: this.generateSuggestions(message, intent),
      actionType: 'general_help'
    };
  }

  /**
   * Fallback complaint response
   */
  private static getFallbackComplaintResponse(complaint: any, statusInfo: any, daysOld: number): string {
    return `I found your complaint ${complaint.complaintId} titled "${complaint.title}". 

Current Status: ${complaint.status.toUpperCase()}
${statusInfo.description}

This complaint was filed ${daysOld} day${daysOld !== 1 ? 's' : ''} ago in the ${complaint.category} category with ${complaint.priority} priority.

${statusInfo.action} If you have any questions, please contact our support team.`;
  }
}
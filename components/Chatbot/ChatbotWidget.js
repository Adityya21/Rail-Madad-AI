import React, { useState, useRef, useEffect } from 'react';
import {
  Fab,
  Paper,
  Box,
  Typography,
  IconButton,
  TextField,
  Button,
  Chip,
  Avatar,
  Divider,
  Slide,
  CircularProgress,
  Alert,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Rating
} from '@mui/material';
import {
  Chat as ChatIcon,
  Close as CloseIcon,
  Send as SendIcon,
  AttachFile as AttachFileIcon,
  Image as ImageIcon,
  VideoFile as VideoFileIcon,
  Language as LanguageIcon,
  Feedback as FeedbackIcon,
  SmartToy as BotIcon,
  Person as PersonIcon,
  Emergency as EmergencyIcon
} from '@mui/icons-material';
import { useChatbot } from '../../contexts/ChatbotContext';

const ChatMessage = ({ message, isBot, timestamp }) => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: isBot ? 'flex-start' : 'flex-end',
      mb: 1,
      animation: 'fadeIn 0.3s ease-in-out'
    }}
  >
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 1,
        maxWidth: '80%',
        flexDirection: isBot ? 'row' : 'row-reverse'
      }}
    >
      <Avatar
        sx={{
          width: 24,
          height: 24,
          bgcolor: isBot ? 'primary.main' : 'secondary.main',
          fontSize: '0.75rem'
        }}
      >
        {isBot ? <BotIcon sx={{ fontSize: 14 }} /> : <PersonIcon sx={{ fontSize: 14 }} />}
      </Avatar>
      
      <Paper
        elevation={1}
        sx={{
          px: 2,
          py: 1,
          bgcolor: isBot ? 'grey.100' : 'primary.main',
          color: isBot ? 'text.primary' : 'primary.contrastText',
          borderRadius: isBot ? '18px 18px 18px 4px' : '18px 18px 4px 18px',
          wordBreak: 'break-word'
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {message.content}
        </Typography>
        
        {/* Display attachments */}
        {message.attachments && message.attachments.map((attachment, index) => (
          <Box key={index} sx={{ mt: 1 }}>
            {attachment.type === 'image' ? (
              <Box
                component="img"
                src={attachment.url}
                alt="Attachment"
                sx={{
                  maxWidth: '200px',
                  maxHeight: '150px',
                  borderRadius: 2,
                  cursor: 'pointer'
                }}
                onClick={() => window.open(attachment.url, '_blank')}
              />
            ) : attachment.type === 'video' ? (
              <Box
                component="video"
                controls
                sx={{
                  maxWidth: '200px',
                  maxHeight: '150px',
                  borderRadius: 2
                }}
              >
                <source src={attachment.url} type={attachment.mimeType} />
              </Box>
            ) : (
              <Chip
                icon={<AttachFileIcon />}
                label={attachment.name}
                size="small"
                sx={{ mt: 0.5 }}
                onClick={() => window.open(attachment.url, '_blank')}
              />
            )}
          </Box>
        ))}
        
        {timestamp && (
          <Typography variant="caption" sx={{ opacity: 0.7, fontSize: '0.65rem', mt: 0.5, display: 'block' }}>
            {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Typography>
        )}
      </Paper>
    </Box>
  </Box>
);

const QuickActionButton = ({ action, onAction, language }) => (
  <Chip
    label={`${action.icon} ${action.label}`}
    onClick={() => onAction(action)}
    variant="outlined"
    size="small"
    sx={{
      m: 0.5,
      '&:hover': {
        backgroundColor: 'primary.main',
        color: 'primary.contrastText'
      },
      cursor: 'pointer',
      transition: 'all 0.2s ease-in-out'
    }}
  />
);

const TypingIndicator = () => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 2 }}>
    <Avatar sx={{ width: 24, height: 24, bgcolor: 'primary.main' }}>
      <BotIcon sx={{ fontSize: 14 }} />
    </Avatar>
    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
      <Box
        sx={{
          width: 6,
          height: 6,
          bgcolor: 'primary.main',
          borderRadius: '50%',
          animation: 'pulse 1.4s infinite ease-in-out'
        }}
      />
      <Box
        sx={{
          width: 6,
          height: 6,
          bgcolor: 'primary.main',
          borderRadius: '50%',
          animation: 'pulse 1.4s infinite ease-in-out 0.2s'
        }}
      />
      <Box
        sx={{
          width: 6,
          height: 6,
          bgcolor: 'primary.main',
          borderRadius: '50%',
          animation: 'pulse 1.4s infinite ease-in-out 0.4s'
        }}
      />
    </Box>
    <Typography variant="caption" color="text.secondary">
      Assistant is typing...
    </Typography>
  </Box>
);

const ChatbotWidget = () => {
  const {
    isOpen,
    isLoading,
    isTyping,
    language,
    messages,
    quickActions,
    error,
    toggleWidget,
    sendMessage,
    handleQuickAction,
    setLanguage,
    submitFeedback,
    clearError
  } = useChatbot();

  const [inputMessage, setInputMessage] = useState('');
  const [languageMenuAnchor, setLanguageMenuAnchor] = useState(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Focus input when widget opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSendMessage = () => {
    if (inputMessage.trim() || attachments.length > 0) {
      const messageData = {
        content: inputMessage.trim(),
        attachments: attachments.length > 0 ? attachments : undefined
      };
      sendMessage(messageData);
      setInputMessage('');
      setAttachments([]);
    }
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    setUploading(true);
    const newAttachments = [];

    for (const file of files) {
      // Validate file type
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      
      if (!isImage && !isVideo && !file.type.startsWith('application/')) {
        continue; // Skip unsupported files
      }

      // Create file preview
      const fileReader = new FileReader();
      const fileData = await new Promise((resolve) => {
        fileReader.onload = (e) => {
          resolve({
            name: file.name,
            size: file.size,
            type: isImage ? 'image' : isVideo ? 'video' : 'file',
            mimeType: file.type,
            url: e.target.result, // Base64 data URL for preview
            file: file
          });
        };
        fileReader.readAsDataURL(file);
      });

      newAttachments.push(fileData);
    }

    setAttachments(prev => [...prev, ...newAttachments]);
    setUploading(false);
    event.target.value = ''; // Reset file input
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleAttachClick = () => {
    fileInputRef.current?.click();
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    setLanguageMenuAnchor(null);
  };

  const handleFeedbackSubmit = () => {
    if (feedbackRating > 0) {
      submitFeedback(feedbackRating, feedbackText);
      setFeedbackOpen(false);
      setFeedbackRating(0);
      setFeedbackText('');
    }
  };

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' }
  ];

  return (
    <>
      {/* Chat Widget */}
      <Slide direction="up" in={isOpen} mountOnEnter unmountOnExit>
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 100,
            right: 20,
            width: 380,
            height: 500,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 3,
            overflow: 'hidden',
            zIndex: 1300,
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
          }}
        >
          {/* Header */}
          <Box
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.light' }}>
                <BotIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 600 }}>
                  Rail Madad Assistant
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8 }}>
                  {language === 'hi' ? '24/7 यहाँ आपकी मदद के लिए' : '24/7 Here to help you'}
                </Typography>
              </Box>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {/* Language selector */}
              <IconButton
                size="small"
                onClick={(e) => setLanguageMenuAnchor(e.currentTarget)}
                sx={{ color: 'inherit' }}
              >
                <LanguageIcon />
              </IconButton>
              
              {/* Feedback button */}
              <IconButton
                size="small"
                onClick={() => setFeedbackOpen(true)}
                sx={{ color: 'inherit' }}
              >
                <FeedbackIcon />
              </IconButton>
              
              {/* Close button */}
              <IconButton
                size="small"
                onClick={toggleWidget}
                sx={{ color: 'inherit' }}
              >
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>

          {/* Error Alert */}
          {error && (
            <Alert 
              severity="error" 
              onClose={clearError}
              sx={{ m: 1 }}
            >
              {error}
            </Alert>
          )}

          {/* Messages Area */}
          <Box
            sx={{
              flex: 1,
              overflow: 'auto',
              p: 1,
              bgcolor: 'background.default'
            }}
          >
            {isLoading && messages.length === 0 ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <>
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isBot={message.type === 'bot'}
                    timestamp={message.timestamp}
                  />
                ))}
                
                {isTyping && <TypingIndicator />}
                
                {/* Quick Actions */}
                {quickActions.length > 0 && !isTyping && (
                  <Box sx={{ mt: 2, p: 1 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                      {language === 'hi' ? 'त्वरित विकल्प:' : 'Quick actions:'}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
                      {quickActions.map((action, index) => (
                        <QuickActionButton
                          key={index}
                          action={action}
                          onAction={handleQuickAction}
                          language={language}
                        />
                      ))}
                    </Box>
                  </Box>
                )}
                
                <div ref={messagesEndRef} />
              </>
            )}
          </Box>

          {/* Input Area */}
          <Box sx={{ p: 1, bgcolor: 'background.paper', borderTop: 1, borderColor: 'divider' }}>
            {/* Attachment Preview */}
            {attachments.length > 0 && (
              <Box sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                  {language === 'hi' ? 'संलग्न फाइलें:' : 'Attachments:'}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {attachments.map((attachment, index) => (
                    <Chip
                      key={index}
                      icon={
                        attachment.type === 'image' ? <ImageIcon /> : 
                        attachment.type === 'video' ? <VideoFileIcon /> : <AttachFileIcon />
                      }
                      label={attachment.name}
                      size="small"
                      onDelete={() => removeAttachment(index)}
                      sx={{ maxWidth: 150 }}
                    />
                  ))}
                </Box>
              </Box>
            )}
            
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
              <TextField
                ref={inputRef}
                fullWidth
                multiline
                maxRows={3}
                placeholder={language === 'hi' 
                  ? 'यहाँ अपना संदेश टाइप करें या फाइल संलग्न करें...' 
                  : 'Type your message or attach files...'}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading || uploading}
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 3,
                    bgcolor: 'grey.50'
                  }
                }}
              />
              
              {/* File attachment button */}
              <IconButton
                onClick={handleAttachClick}
                disabled={isLoading || uploading}
                sx={{
                  bgcolor: 'grey.100',
                  '&:hover': {
                    bgcolor: 'grey.200'
                  }
                }}
              >
                {uploading ? (
                  <CircularProgress size={20} />
                ) : (
                  <AttachFileIcon />
                )}
              </IconButton>
              
              {/* Send button */}
              <IconButton
                onClick={handleSendMessage}
                disabled={(!inputMessage.trim() && attachments.length === 0) || isLoading || uploading}
                color="primary"
                sx={{
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  '&:hover': {
                    bgcolor: 'primary.dark'
                  },
                  '&:disabled': {
                    bgcolor: 'grey.300'
                  }
                }}
              >
                <SendIcon />
              </IconButton>
            </Box>
            
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            
            {/* Upload progress indicator */}
            {uploading && (
              <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="caption" color="text.secondary">
                  {language === 'hi' ? 'फाइल अपलोड हो रही है...' : 'Uploading files...'}
                </Typography>
              </Box>
            )}
          </Box>
        </Paper>
      </Slide>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        onClick={toggleWidget}
        sx={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          zIndex: 1300,
          boxShadow: '0 4px 20px rgba(0,86,179,0.3)',
          '&:hover': {
            transform: 'scale(1.1)',
            boxShadow: '0 6px 25px rgba(0,86,179,0.4)'
          },
          transition: 'all 0.2s ease-in-out'
        }}
      >
        {isOpen ? <CloseIcon /> : <ChatIcon />}
      </Fab>

      {/* Language Menu */}
      <Menu
        anchorEl={languageMenuAnchor}
        open={Boolean(languageMenuAnchor)}
        onClose={() => setLanguageMenuAnchor(null)}
      >
        {languages.map((lang) => (
          <MenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            selected={language === lang.code}
          >
            <ListItemIcon sx={{ fontSize: '1.2rem' }}>{lang.flag}</ListItemIcon>
            <ListItemText primary={lang.name} />
          </MenuItem>
        ))}
      </Menu>

      {/* Feedback Dialog */}
      <Dialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {language === 'hi' ? 'फीडबैक दें' : 'Provide Feedback'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ py: 2 }}>
            <Typography variant="body2" gutterBottom>
              {language === 'hi' 
                ? 'चैटबॉट की सेवा को रेट करें:' 
                : 'Rate the chatbot service:'}
            </Typography>
            <Rating
              value={feedbackRating}
              onChange={(_, value) => setFeedbackRating(value)}
              size="large"
              sx={{ my: 2 }}
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder={language === 'hi' 
                ? 'अतिरिक्त टिप्पणियाँ...' 
                : 'Additional comments...'}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFeedbackOpen(false)}>
            {language === 'hi' ? 'रद्द करें' : 'Cancel'}
          </Button>
          <Button
            onClick={handleFeedbackSubmit}
            variant="contained"
            disabled={feedbackRating === 0}
          >
            {language === 'hi' ? 'भेजें' : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* CSS for animations */}
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulse {
          0%, 80%, 100% {
            transform: scale(0);
            opacity: 0.5;
          }
          40% {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </>
  );
};

export default ChatbotWidget;

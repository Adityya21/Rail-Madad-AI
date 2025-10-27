# Images Directory

This directory contains static images used throughout the Rail Madad AI application.

## Required Images

### railway-background.jpg
- **Location**: `/public/images/railway-background.jpg`
- **Usage**: Background image for the homepage hero section
- **Description**: Shows behind the "AI-Powered Railway Complaint Management" text on the main page
- **Recommended specs**: 
  - Format: JPEG
  - Dimensions: 1920x1080px (or similar aspect ratio)
  - File size: < 500KB for optimal loading
  - Content: Railway/train themed image (the Maharajas Express luxury train)

### railway-signinup.png
- **Location**: `/public/images/railway-signinup.png`
- **Usage**: Background image for authentication pages (login/register/forgot-password)
- **Description**: Shows behind the branding section on auth pages
- **Current specs**: 
  - Format: PNG
  - File size: 1.39 MB
  - Content: Railway/station themed image for authentication pages

## Adding the Images

### For Homepage (railway-background.jpg):
1. This image is already saved in this directory
2. It appears as full background on the homepage hero section
3. Has gradient overlay for better text contrast
4. Text appears in white with drop shadows for readability

### For Authentication Pages (railway-signinup.png):
1. This image is now saved in this directory as `railway-signinup.png`
2. Used as background in login/register/forgot-password pages
3. Full visibility background image with no color overlays
4. Clean text display with subtle white background card
5. Only shows on desktop screens (lg+)

## Current Implementation

### Homepage Background:
- Full opacity railway image with gradient overlay
- White text with drop shadows
- Orange accent color for "Complaint Management"
- Responsive design for all screen sizes

### Auth Background:
- **Full visibility** of the uploaded railway image
- **No color overlays** or background boxes
- **Clean text presentation** directly over the image
- **White text** with drop shadows for excellent readability
- **No visual barriers** between text and background image
- Responsive design (only shows on desktop lg+ screens)

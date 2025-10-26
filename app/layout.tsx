import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import Chatbot from "@/components/chatbot";
import { ThemeProvider } from "@/components/theme-provider";
import AuthStartupClear from "@/components/auth-startup-clear";
import BackButton from "@/components/back-button";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rail Madad AI - Complaint Management System",
  description: "AI-powered complaint management system for Indian Railways",
  keywords: ["rail", "madad", "complaints", "railway", "AI", "customer service"],
  authors: [{ name: "Rail Madad Team" }],
  robots: "index, follow",
  openGraph: {
    title: "Rail Madad AI - Complaint Management System",
    description: "AI-powered complaint management system for Indian Railways",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <div className="min-h-screen bg-background">
            <AuthStartupClear />
            <BackButton />
            {children}
            <Chatbot />
            <Toaster />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}

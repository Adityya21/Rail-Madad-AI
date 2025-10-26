import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Train, Shield, Clock, Bot, Instagram, Facebook, Twitter } from "lucide-react";
import ComplaintButton from "@/components/complaint-button";
import ProtectedLink from "@/components/protected-link";
import Header from "@/components/header";
// Force dynamic rendering since we use cookies for authentication
export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      {/* Hero Section with Railway Background */}
      <section className="flex-1 relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url("/images/railway-background.jpg")',
          }}
        />
        
        <div className="container mx-auto px-4 py-20 text-center relative z-10">
          <h1 className="text-4xl md:text-6xl font-black mb-6 text-white" style={{
            textShadow: '3px 3px 6px rgba(0, 0, 0, 0.8), 0 0 20px rgba(0, 0, 0, 0.6), 0 0 40px rgba(0, 0, 0, 0.4)',
            WebkitTextStroke: '1px rgba(0, 0, 0, 0.3)'
          }}>
            AI-Powered Railway
            <span className="text-yellow-300 block" style={{
              textShadow: '3px 3px 6px rgba(0, 0, 0, 0.8), 0 0 20px rgba(0, 0, 0, 0.6), 0 0 40px rgba(0, 0, 0, 0.4)',
              WebkitTextStroke: '1px rgba(0, 0, 0, 0.3)'
            }}>Complaint Management</span>
          </h1>
          <p className="text-xl font-bold text-white mb-8 max-w-2xl mx-auto" style={{
            textShadow: '2px 2px 4px rgba(0, 0, 0, 0.9), 0 0 15px rgba(0, 0, 0, 0.7)',
            WebkitTextStroke: '0.5px rgba(0, 0, 0, 0.4)'
          }}>
            Submit, track, and resolve railway complaints with the power of artificial intelligence.
            Fast, efficient, and always improving.
          </p>
          <div className="flex justify-center">
            <ComplaintButton size="lg">
              Submit a Complaint <ArrowRight className="h-4 w-4" />
            </ComplaintButton>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Rail Madad AI?</h2>
            <p className="text-xl text-muted-foreground">
              Advanced features designed to revolutionize railway customer service
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="text-center">
              <CardHeader>
                <Bot className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>AI Classification</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Intelligent complaint categorization and priority assignment using advanced NLP
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <Clock className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>Real-time Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Monitor your complaint status in real-time with instant notifications
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>Secure & Reliable</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Your data is protected with enterprise-grade security and reliability
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <Train className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>Department Routing</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Automatic routing to the right department for faster resolution
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url("/images/railway-passenger.png")',
          }}
        />
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-black mb-4 text-white" style={{
            textShadow: '3px 3px 6px rgba(0, 0, 0, 0.9), 0 0 20px rgba(0, 0, 0, 0.7), 0 0 30px rgba(0, 0, 0, 0.5)',
            WebkitTextStroke: '1px rgba(0, 0, 0, 0.4)'
          }}>
            Ready to Experience Better Railway Service?
          </h2>
          <p className="text-xl mb-8 text-white font-bold" style={{
            textShadow: '2px 2px 4px rgba(0, 0, 0, 0.9), 0 0 15px rgba(0, 0, 0, 0.8)',
            WebkitTextStroke: '0.5px rgba(0, 0, 0, 0.4)'
          }}>
            Join thousands of passengers who trust Rail Madad AI for their complaints
          </p>
          <Link href="/auth/register">
            <Button size="lg" variant="secondary" className="gap-2 font-bold" style={{
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4), 0 0 20px rgba(255, 255, 255, 0.2)'
            }}>
              Get Started Today <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>


      {/* Footer */}
      <footer className="bg-muted py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
            {/* Brand Summary */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Train className="h-8 w-8 text-primary" />
                <Link href="/">
                  <span className="text-xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</span>
                </Link>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Revolutionary AI-powered complaint management system for Indian Railways. 
                Fast, efficient, and intelligent resolution.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-semibold mb-4 text-foreground">Quick Links</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <ProtectedLink 
                    href="/complaints/new" 
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    forbiddenRoles={['admin', 'staff']}
                    forbiddenMessage="Only Passengers can submit a complaint."
                  >
                    Submit Complaint
                  </ProtectedLink>
                </li>
                <li>
                  <ProtectedLink 
                    href="/dashboard/passenger" 
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Dashboard
                  </ProtectedLink>
                </li>
                <li>
                  <Link href="/auth/login" className="text-muted-foreground hover:text-foreground transition-colors">
                    Login
                  </Link>
                </li>
                <li>
                  <Link href="/auth/register" className="text-muted-foreground hover:text-foreground transition-colors">
                    Register
                  </Link>
                </li>
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h3 className="font-semibold mb-4 text-foreground">Resources</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-muted-foreground hover:text-foreground transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h3 className="font-semibold mb-4 text-foreground">Contact</h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>Email: support@railmadad.gov.in</p>
                <p>Helpline: 139 (24x7)</p>
                <p>SMS: 139</p>
                <p className="pt-2">
                  Railway Board<br />
                  Ministry of Railways<br />
                  Government of India
                </p>
              </div>
            </div>

            {/* Follow us */}
            <div>
              <h3 className="font-semibold mb-4 text-foreground">Follow us</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <a
                    href="https://www.instagram.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Instagram className="h-4 w-4" /> Instagram
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.facebook.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Facebook className="h-4 w-4" /> Facebook
                  </a>
                </li>
                <li>
                  <a
                    href="https://x.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Twitter className="h-4 w-4" /> X (Twitter)
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2025 Rail Madad AI. All rights reserved. | Powered by Indian Railways</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
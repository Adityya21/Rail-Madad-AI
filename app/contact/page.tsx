import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Train, ArrowLeft, Mail, Phone, MapPin, Clock } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Train className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold rail-text-gradient">Rail Madad AI</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Contact Us</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Need help? We're here to assist you with any questions or concerns
            about Rail Madad AI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <Card>
            <CardHeader>
              <Mail className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Email Support</CardTitle>
              <CardDescription>
                Send us an email and we'll respond within 24 hours.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-semibold text-primary">support@railmadad.com</p>
              <p className="text-sm text-muted-foreground mt-2">
                For technical issues, complaints, and general inquiries.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Phone className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Phone Support</CardTitle>
              <CardDescription>
                Call our helpline for immediate assistance.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-semibold text-primary">139 (Rail Madad Helpline)</p>
              <p className="text-sm text-muted-foreground mt-2">
                Available 24x7 for emergency complaints and support.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <Card>
            <CardHeader>
              <MapPin className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Office Address</CardTitle>
              <CardDescription>
                Visit our headquarters for in-person assistance.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <address className="not-italic">
                <p className="font-semibold">Rail Madad AI Center</p>
                <p>Ministry of Railways</p>
                <p>Rail Bhavan, Raisina Road</p>
                <p>New Delhi - 110001</p>
                <p>India</p>
              </address>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Clock className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Business Hours</CardTitle>
              <CardDescription>
                Our support team is available during these hours.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span>Monday - Friday:</span>
                <span className="font-semibold">9:00 AM - 6:00 PM</span>
              </div>
              <div className="flex justify-between">
                <span>Saturday:</span>
                <span className="font-semibold">9:00 AM - 2:00 PM</span>
              </div>
              <div className="flex justify-between">
                <span>Sunday:</span>
                <span className="font-semibold">Closed</span>
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                * Emergency complaints are handled 24x7 through phone and online system
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Alternative Ways to Reach Us</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-semibold mb-2">AI Chatbot</h4>
                <p className="text-sm text-muted-foreground">
                  Use our AI assistant available on every page for instant help
                  with common questions and complaint filing guidance.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Online Portal</h4>
                <p className="text-sm text-muted-foreground">
                  Submit complaints directly through our online system for
                  faster processing and tracking.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Mobile App</h4>
                <p className="text-sm text-muted-foreground">
                  Download the Rail Madad mobile app from Google Play Store
                  or Apple App Store for on-the-go access.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Frequently Asked Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold">How long does it take to resolve a complaint?</h4>
              <p className="text-sm text-muted-foreground">
                Most complaints are resolved within 7-14 working days. Critical issues
                are prioritized and addressed within 24-48 hours.
              </p>
            </div>
            <div>
              <h4 className="font-semibold">Can I track my complaint status?</h4>
              <p className="text-sm text-muted-foreground">
                Yes! Log into your dashboard to view real-time updates on your
                complaint status and any responses from our team.
              </p>
            </div>
            <div>
              <h4 className="font-semibold">What information do I need to file a complaint?</h4>
              <p className="text-sm text-muted-foreground">
                Basic information like PNR number, train number, date of journey,
                and a detailed description of the issue helps us process your
                complaint faster.
              </p>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
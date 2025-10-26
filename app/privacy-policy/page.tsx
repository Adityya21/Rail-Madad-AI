import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Train, ArrowLeft, Shield, Eye, Lock } from "lucide-react";

export default function PrivacyPolicyPage() {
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

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Privacy <span className="rail-text-gradient">Policy</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Your privacy is our priority. Learn how we collect, use, and protect your personal information.
          </p>
          <p className="text-sm text-muted-foreground mt-4">
            Last updated: January 15, 2025
          </p>
        </div>

        {/* Privacy Highlights */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card>
            <CardHeader>
              <Shield className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="text-lg">Secure Data</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Enterprise-grade security protects all your personal information and complaint data.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Eye className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="text-lg">Transparency</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Clear disclosure of what data we collect and how we use it for service improvement.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Lock className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="text-lg">Your Control</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                You have full control over your data with options to access, update, or delete it.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Privacy Policy Content */}
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Information We Collect</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Personal Information</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 text-sm">
                  <li>Name, email address, and phone number when you create an account</li>
                  <li>Complaint details including descriptions, attachments, and travel information</li>
                  <li>Communication preferences and feedback</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">Technical Information</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 text-sm">
                  <li>IP address, browser type, and device information</li>
                  <li>Usage patterns and interaction data with our platform</li>
                  <li>Cookies and similar tracking technologies</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2">AI Processing Data</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 text-sm">
                  <li>Complaint text for automated classification and sentiment analysis</li>
                  <li>Response times and resolution patterns for service improvement</li>
                  <li>Aggregated and anonymized data for AI model training</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How We Use Your Information</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 text-sm">
                <li>Process and resolve your railway complaints efficiently</li>
                <li>Provide personalized customer support and communication</li>
                <li>Improve our AI algorithms for better complaint classification</li>
                <li>Send important updates about your complaint status</li>
                <li>Analyze service patterns to enhance railway operations</li>
                <li>Comply with legal requirements and railway regulations</li>
                <li>Prevent fraud and ensure platform security</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Sharing and Disclosure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Railway Authorities</h3>
                <p className="text-muted-foreground text-sm">
                  We share complaint information with relevant railway departments and officials 
                  for resolution purposes, as authorized under railway regulations.
                </p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">Service Providers</h3>
                <p className="text-muted-foreground text-sm">
                  Trusted third-party services that help us operate the platform, including 
                  cloud hosting, AI processing, and communication services.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Legal Requirements</h3>
                <p className="text-muted-foreground text-sm">
                  When required by law, court order, or government regulations, we may 
                  disclose information to appropriate authorities.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Security</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 text-sm">
                <li>End-to-end encryption for data transmission</li>
                <li>Secure database storage with access controls</li>
                <li>Regular security audits and vulnerability assessments</li>
                <li>Employee training on data protection best practices</li>
                <li>Compliance with government data security standards</li>
                <li>Incident response procedures for potential breaches</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Rights and Choices</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Access and Portability</h3>
                <p className="text-muted-foreground text-sm">
                  Request a copy of your personal data and complaint history in a portable format.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Correction and Updates</h3>
                <p className="text-muted-foreground text-sm">
                  Update or correct your personal information through your account settings.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Deletion</h3>
                <p className="text-muted-foreground text-sm">
                  Request deletion of your account and personal data, subject to legal retention requirements.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Communication Preferences</h3>
                <p className="text-muted-foreground text-sm">
                  Manage your notification preferences and opt out of non-essential communications.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Retention</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                We retain your information for as long as necessary to provide our services and comply with legal obligations:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 text-sm">
                <li>Account information: Until account closure + 1 year</li>
                <li>Complaint records: 7 years as per railway regulations</li>
                <li>Communication logs: 3 years for quality assurance</li>
                <li>Anonymized analytics data: Indefinitely for service improvement</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact Us</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                If you have questions about this Privacy Policy or your data rights:
              </p>
              <div className="space-y-2 text-sm">
                <p><strong>Email:</strong> privacy@railmadad.gov.in</p>
                <p><strong>Phone:</strong> 139 (Railway Helpline)</p>
                <p><strong>Address:</strong> Data Protection Officer, Railway Board, Rail Bhawan, New Delhi 110001</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Policy Updates</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                We may update this Privacy Policy periodically to reflect changes in our practices 
                or applicable laws. We will notify you of significant changes through email or 
                prominent notices on our platform. Your continued use of Rail Madad AI after 
                such updates constitutes acceptance of the revised policy.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center mt-12">
          <Card className="border-primary/20 bg-gradient-to-r from-blue-50 to-orange-50 dark:from-blue-950/50 dark:to-orange-950/50">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-bold mb-4">Questions About Privacy?</h2>
              <p className="text-muted-foreground mb-6">
                Our team is here to help you understand how we protect your data.
              </p>
              <Link href="/contact">
                <Button size="lg">Contact Us</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
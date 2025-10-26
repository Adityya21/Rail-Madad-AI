import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Train, ArrowLeft, Scale, Shield, FileText, AlertTriangle, Clock, Users } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Train className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold rail-text-gradient">Rail Madad AI</span>
            </div>
            <Scale className="h-6 w-6 text-muted-foreground" />
          </div>
          
          <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
          <p className="text-lg text-muted-foreground">
            Last updated: January 1, 2025
          </p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Important Notice
            </CardTitle>
            <CardDescription>
              Please read these terms carefully before using the Rail Madad AI complaint management system.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              By accessing or using Rail Madad AI, you agree to be bound by these Terms of Service and all applicable laws and regulations. 
              If you do not agree with any of these terms, you are prohibited from using this service.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-8">
          {/* Section 1: Acceptance of Terms */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-500" />
                1. Acceptance of Terms
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                These Terms of Service ("Terms") govern your use of the Rail Madad AI complaint management system 
                ("Service") operated by Indian Railways ("we," "us," or "our").
              </p>
              <p>
                By creating an account, submitting complaints, or otherwise using our Service, you acknowledge that:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>You have read and understood these Terms</li>
                <li>You agree to be legally bound by these Terms</li>
                <li>You are at least 18 years old or have parental consent</li>
                <li>You have the legal authority to enter into this agreement</li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 2: Description of Service */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Train className="h-5 w-5 text-green-500" />
                2. Description of Service
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Rail Madad AI is an artificial intelligence-powered complaint management system designed to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Process and categorize railway-related complaints</li>
                <li>Provide automated responses and resolution tracking</li>
                <li>Connect passengers with appropriate railway staff</li>
                <li>Maintain records of complaint history and resolutions</li>
                <li>Generate analytics and insights for service improvement</li>
              </ul>
              <p>
                The Service utilizes advanced AI technology to classify complaints, analyze sentiment, 
                and route issues to the appropriate departments for faster resolution.
              </p>
            </CardContent>
          </Card>

          {/* Section 3: User Accounts and Registration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-500" />
                3. User Accounts and Registration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <h4 className="font-semibold">3.1 Account Creation</h4>
              <p>
                To use certain features of the Service, you must create an account by providing accurate, 
                current, and complete information during registration.
              </p>
              
              <h4 className="font-semibold">3.2 Account Security</h4>
              <p>You are responsible for:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Maintaining the confidentiality of your password</li>
                <li>All activities that occur under your account</li>
                <li>Notifying us immediately of any unauthorized use</li>
                <li>Ensuring your account information remains accurate</li>
              </ul>

              <h4 className="font-semibold">3.3 Account Types</h4>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li><strong>Passenger:</strong> Submit and track complaints</li>
                <li><strong>Railway Staff:</strong> Process and resolve complaints</li>
                <li><strong>Administrator:</strong> Manage system and user accounts</li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 4: Acceptable Use Policy */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-red-500" />
                4. Acceptable Use Policy
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>You agree to use the Service only for lawful purposes and in accordance with these Terms. You agree NOT to:</p>
              
              <h4 className="font-semibold">4.1 Prohibited Activities</h4>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Submit false, misleading, or fraudulent complaints</li>
                <li>Use abusive, offensive, or discriminatory language</li>
                <li>Spam the system with repeated identical complaints</li>
                <li>Attempt to gain unauthorized access to other accounts</li>
                <li>Upload malicious files or viruses</li>
                <li>Interfere with the proper functioning of the Service</li>
                <li>Violate any applicable laws or regulations</li>
              </ul>

              <h4 className="font-semibold">4.2 Content Guidelines</h4>
              <p>All complaints and communications must:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Be relevant to railway services</li>
                <li>Contain accurate information</li>
                <li>Be respectful and professional in tone</li>
                <li>Not contain personal attacks or threats</li>
                <li>Comply with Indian laws and regulations</li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 5: Privacy and Data Protection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-indigo-500" />
                5. Privacy and Data Protection
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Your privacy is important to us. Our collection and use of personal information is governed by our 
                <Link href="/privacy-policy" className="text-primary hover:underline"> Privacy Policy</Link>, 
                which is incorporated into these Terms by reference.
              </p>
              
              <h4 className="font-semibold">5.1 Data Collection</h4>
              <p>We collect information you provide when:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Creating an account</li>
                <li>Submitting complaints</li>
                <li>Communicating with support</li>
                <li>Using AI features</li>
              </ul>

              <h4 className="font-semibold">5.2 AI Data Processing</h4>
              <p>
                Our AI system processes complaint text to provide classification, sentiment analysis, and routing. 
                This data is used solely for improving service quality and resolution efficiency.
              </p>
            </CardContent>
          </Card>

          {/* Section 6: AI System Disclaimer */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                6. AI System Disclaimer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Rail Madad AI utilizes artificial intelligence for complaint processing. While we strive for accuracy:
              </p>
              
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>AI classifications may not always be 100% accurate</li>
                <li>Human review is available for complex cases</li>
                <li>You can request manual review of AI decisions</li>
                <li>Final resolution authority rests with railway personnel</li>
                <li>AI responses are supplementary to human judgment</li>
              </ul>

              <p>
                We continuously improve our AI system based on user feedback and performance analytics.
              </p>
            </CardContent>
          </Card>

          {/* Section 7: Service Availability */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-500" />
                7. Service Availability
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <h4 className="font-semibold">7.1 Service Hours</h4>
              <p>The Service is intended to be available 24/7, however:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Scheduled maintenance may cause temporary unavailability</li>
                <li>Emergency maintenance may occur without notice</li>
                <li>We will provide reasonable notice for planned downtime</li>
              </ul>

              <h4 className="font-semibold">7.2 No Warranty</h4>
              <p>
                The Service is provided "as is" without warranty of any kind. We do not guarantee 
                uninterrupted or error-free service.
              </p>
            </CardContent>
          </Card>

          {/* Section 8: Limitation of Liability */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-gray-500" />
                8. Limitation of Liability
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                To the maximum extent permitted by law, Indian Railways shall not be liable for:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Indirect, incidental, or consequential damages</li>
                <li>Loss of data, profits, or business interruption</li>
                <li>Damages resulting from service interruptions</li>
                <li>Third-party actions or content</li>
                <li>AI classification errors or delays</li>
              </ul>
              
              <p>
                Our total liability for any claim related to the Service shall not exceed the amount 
                paid by you (if any) for accessing the Service.
              </p>
            </CardContent>
          </Card>

          {/* Section 9: Termination */}
          <Card>
            <CardHeader>
              <CardTitle>9. Termination</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                We may terminate or suspend your account and access to the Service immediately, 
                without prior notice, for any reason, including:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Breach of these Terms</li>
                <li>Fraudulent or abusive behavior</li>
                <li>Legal requirements</li>
                <li>Extended period of inactivity</li>
              </ul>
              
              <p>
                Upon termination, your right to use the Service will cease immediately. 
                However, complaint records may be retained as required by law.
              </p>
            </CardContent>
          </Card>

          {/* Section 10: Governing Law */}
          <Card>
            <CardHeader>
              <CardTitle>10. Governing Law and Jurisdiction</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                These Terms shall be governed by and construed in accordance with the laws of India, 
                without regard to conflict of law principles.
              </p>
              
              <p>
                Any disputes arising from these Terms or your use of the Service shall be subject to 
                the exclusive jurisdiction of the courts in New Delhi, India.
              </p>
            </CardContent>
          </Card>

          {/* Section 11: Changes to Terms */}
          <Card>
            <CardHeader>
              <CardTitle>11. Changes to Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                We reserve the right to modify these Terms at any time. When we make changes:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>We will update the "Last updated" date</li>
                <li>Significant changes will be notified via email or system notice</li>
                <li>Continued use constitutes acceptance of new terms</li>
                <li>You may terminate your account if you disagree with changes</li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 12: Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>12. Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>If you have any questions about these Terms of Service, please contact us:</p>
              
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <p><strong>Email:</strong> support@railmadad.gov.in</p>
                <p><strong>Phone:</strong> 139 (24x7 Helpline)</p>
                <p><strong>SMS:</strong> 139</p>
                <p><strong>Address:</strong><br />
                Rail Madad AI Support<br />
                Railway Board<br />
                Ministry of Railways<br />
                Government of India<br />
                New Delhi, India
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Navigation */}
        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            
            <div className="flex gap-4">
              <Link href="/privacy-policy">
                <Button variant="link" size="sm">
                  Privacy Policy
                </Button>
              </Link>
              <Link href="/contact">
                <Button variant="link" size="sm">
                  Contact Us
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="text-center text-sm text-muted-foreground mt-6">
            <p>&copy; 2025 Rail Madad AI. All rights reserved. | Powered by Indian Railways</p>
          </div>
        </div>
      </div>
    </div>
  );
}
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Train, ArrowLeft, Shield } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <ArrowLeft className="h-5 w-5" />
            <Train className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold rail-text-gradient">Rail Madad AI</h1>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <Shield className="h-16 w-16 text-primary mx-auto mb-4" />
          <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Your privacy is important to us. Learn how we collect, use, and protect
            your personal information.
          </p>
          <p className="text-sm text-muted-foreground mt-4">
            Last updated: January 14, 2025
          </p>
        </div>

        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Information We Collect</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Personal Information</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  <li>Name, email address, and phone number</li>
                  <li>Account credentials and authentication information</li>
                  <li>Profile information and preferences</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Complaint Data</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  <li>Complaint descriptions and details</li>
                  <li>Journey information (PNR, train numbers, dates)</li>
                  <li>Uploaded files and attachments</li>
                  <li>Communication history and updates</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Technical Information</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  <li>IP address and browser information</li>
                  <li>Device type and operating system</li>
                  <li>Usage patterns and interaction data</li>
                  <li>Cookies and similar technologies</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How We Use Your Information</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <div className="h-2 w-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <span className="font-semibold">Processing Complaints:</span>
                    <span className="text-muted-foreground ml-1">
                      To receive, categorize, route, and resolve your railway complaints
                    </span>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="h-2 w-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <span className="font-semibold">AI Enhancement:</span>
                    <span className="text-muted-foreground ml-1">
                      To train and improve our AI classification and response systems
                    </span>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="h-2 w-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <span className="font-semibold">Communication:</span>
                    <span className="text-muted-foreground ml-1">
                      To send updates about your complaints and system notifications
                    </span>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="h-2 w-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <div>
                    <span className="font-semibold">Analytics:</span>
                    <span className="text-muted-foreground ml-1">
                      To analyze trends and improve railway services
                    </span>
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                We implement industry-standard security measures to protect your personal information:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Technical Safeguards</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• SSL/TLS encryption in transit</li>
                    <li>• AES-256 encryption at rest</li>
                    <li>• Secure database hosting</li>
                    <li>• Regular security audits</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Access Controls</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Role-based access permissions</li>
                    <li>• Two-factor authentication</li>
                    <li>• Regular access reviews</li>
                    <li>• Activity logging and monitoring</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Sharing and Disclosure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                We may share your information in the following limited circumstances:
              </p>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold">Railway Departments</h4>
                  <p className="text-sm text-muted-foreground">
                    Complaint information is shared with relevant railway departments
                    for resolution purposes only.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold">Legal Requirements</h4>
                  <p className="text-sm text-muted-foreground">
                    When required by law, court order, or government regulation.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold">Service Providers</h4>
                  <p className="text-sm text-muted-foreground">
                    With trusted third-party services that help us operate the platform,
                    under strict confidentiality agreements.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Rights</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <h4 className="font-semibold">Access</h4>
                    <p className="text-sm text-muted-foreground">
                      Request copies of your personal data
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold">Correction</h4>
                    <p className="text-sm text-muted-foreground">
                      Update or correct inaccurate information
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold">Deletion</h4>
                    <p className="text-sm text-muted-foreground">
                      Request deletion of your personal data
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <h4 className="font-semibold">Portability</h4>
                    <p className="text-sm text-muted-foreground">
                      Export your data in a structured format
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold">Restriction</h4>
                    <p className="text-sm text-muted-foreground">
                      Limit how we process your data
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold">Objection</h4>
                    <p className="text-sm text-muted-foreground">
                      Object to certain data processing
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Retention</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                We retain your information for different periods based on the type of data:
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between border-b pb-1">
                  <span>Account Information</span>
                  <span className="font-semibold">Until account deletion</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>Complaint Records</span>
                  <span className="font-semibold">7 years (regulatory requirement)</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>Communication Logs</span>
                  <span className="font-semibold">3 years</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>Analytics Data</span>
                  <span className="font-semibold">2 years (anonymized)</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact Us</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                If you have any questions about this Privacy Policy or how we handle your data, please contact us:
              </p>
              <div className="space-y-2 text-sm">
                <p><span className="font-semibold">Email:</span> privacy@railmadad.com</p>
                <p><span className="font-semibold">Phone:</span> 139 (Rail Madad Helpline)</p>
                <p><span className="font-semibold">Address:</span> Data Protection Officer, Rail Madad AI Center, Ministry of Railways, New Delhi - 110001</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-12">
          <Link href="/">
            <Button size="lg">
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
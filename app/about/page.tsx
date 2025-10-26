import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Train, Shield, Bot, Users, ArrowLeft } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Train className="h-8 w-8 text-primary" />
            <Link href="/">
              <h1 className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</h1>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            About <span className="rail-text-gradient">Rail Madad AI</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Revolutionizing railway customer service through artificial intelligence 
            and innovative complaint management solutions.
          </p>
        </div>

        {/* Mission Section */}
        <Card className="mb-12">
          <CardHeader>
            <CardTitle className="text-2xl">Our Mission</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg leading-relaxed">
              Rail Madad AI is committed to transforming the railway passenger experience 
              through cutting-edge artificial intelligence technology. Our mission is to 
              provide swift, accurate, and efficient resolution to passenger complaints 
              while continuously improving Indian Railways' service quality through 
              data-driven insights and automated processes.
            </p>
          </CardContent>
        </Card>

        {/* Key Features */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Card>
            <CardHeader>
              <Bot className="h-8 w-8 text-primary mb-2" />
              <CardTitle>AI-Powered Classification</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                Advanced natural language processing automatically categorizes 
                and prioritizes complaints, ensuring they reach the right department 
                with optimal urgency levels.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="h-8 w-8 text-primary mb-2" />
              <CardTitle>Secure & Reliable</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                Enterprise-grade security protects your data while robust 
                infrastructure ensures 24/7 availability for critical railway 
                service needs.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Users className="h-8 w-8 text-primary mb-2" />
              <CardTitle>Multi-Role Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                Specialized interfaces for passengers, railway staff, and 
                administrators enable efficient complaint tracking, assignment, 
                and resolution workflows.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Train className="h-8 w-8 text-primary mb-2" />
              <CardTitle>Real-time Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                Live status updates and automated notifications keep all 
                stakeholders informed throughout the complaint resolution process.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Technology Section */}
        <Card className="mb-12">
          <CardHeader>
            <CardTitle className="text-2xl">Our Technology</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg mb-2">Google Gemini AI Integration</h3>
                <p>
                  Leveraging Google's advanced Gemini AI model for natural language 
                  understanding, sentiment analysis, and intelligent complaint routing.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">Modern Web Architecture</h3>
                <p>
                  Built with Next.js, TypeScript, and modern web technologies for 
                  optimal performance, scalability, and user experience.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">Database & Analytics</h3>
                <p>
                  PostgreSQL database with comprehensive analytics and reporting 
                  capabilities for continuous service improvement.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Team Section */}
        <Card className="mb-12">
          <CardHeader>
            <CardTitle className="text-2xl">Our Commitment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg leading-relaxed">
              Rail Madad AI represents a collaborative effort between railway 
              administration, technology experts, and customer service professionals. 
              We are dedicated to continuous innovation, ensuring that every passenger 
              receives prompt, effective resolution to their concerns while contributing 
              to the overall improvement of Indian Railways services.
            </p>
            <div className="mt-6 p-4 bg-primary/10 rounded-lg">
              <p className="font-medium text-primary">
                "Excellence in service through intelligent automation and human-centered design."
              </p>
            </div>
          </CardContent>
        </Card>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="border-primary/20 bg-gradient-to-r from-blue-50 to-orange-50 dark:from-blue-950/50 dark:to-orange-950/50">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
              <p className="text-muted-foreground mb-6">
                Experience the future of railway complaint management today.
              </p>
              <div className="flex gap-4 justify-center">
                <Link href="/complaints/new">
                  <Button size="lg">Submit a Complaint</Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline" size="lg">Contact Us</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}


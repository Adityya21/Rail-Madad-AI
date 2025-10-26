import Link from "next/link";
import { Train } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50 dark:from-blue-950 dark:to-orange-950">
      <div className="flex min-h-screen">
        {/* Left side - Branding with Railway Background */}
        <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12 relative">
          {/* Background Image - Full visibility, no color overlays */}
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: 'url("/images/railway-signinup.png")',
            }}
          />
          
          <div className="max-w-md text-center relative z-10">
            <div className="flex items-center justify-center gap-2 mb-8">
              <Train className="h-12 w-12 text-white drop-shadow-lg" />
              <Link href="/">
                <h1 className="text-4xl font-bold text-white cursor-pointer hover:opacity-80 transition-opacity drop-shadow-lg">Rail Madad AI</h1>
              </Link>
            </div>
            <h2 className="text-2xl font-semibold mb-4 text-white drop-shadow-lg">
              AI-Powered Railway Complaint Management
            </h2>
            <p className="text-lg text-white/90 drop-shadow-md">
              Submit, track, and resolve railway complaints with the power of artificial intelligence.
              Fast, efficient, and always improving.
            </p>
          </div>
        </div>

        {/* Right side - Auth form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            {/* Mobile branding */}
            <div className="lg:hidden text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Train className="h-8 w-8 text-primary" />
                <Link href="/">
                  <h1 className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">Rail Madad AI</h1>
                </Link>
              </div>
            </div>
            
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
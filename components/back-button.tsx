"use client";

import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";

export default function BackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Hide on homepage or during SSR
  if (!isClient || pathname === "/") return null;

  // Hide global fixed back button on dashboard pages; we'll render inline in headers instead
  if (pathname?.startsWith("/dashboard/admin") || pathname?.startsWith("/dashboard/passenger")) {
    return null;
  }

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  // Position: default top-left; for dashboard pages, push a bit below the header
  const isDashboard = pathname?.startsWith("/dashboard/admin") || pathname?.startsWith("/dashboard/passenger");
  // On dashboard pages: a bit below header, but not touching the logo/title
  // Use responsive offsets (more space on small screens, slightly higher on md+)
  const positionClass = isDashboard ? "top-24 md:top-20 left-4 md:left-6" : "top-4 left-4";

  return (
    <div className={`fixed ${positionClass} z-50`}>
      <Button variant="outline" size="sm" className="shadow" onClick={goBack} aria-label="Back" title="Back">
        <ArrowLeft className="h-4 w-4" />
        <span className="sr-only">Back</span>
      </Button>
    </div>
  );
}

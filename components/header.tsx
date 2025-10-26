import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Train } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth-utils";
import { UserNav } from "@/components/user-nav";

export default async function Header() {
  const user = await getAuthenticatedUser();

  return (
    <header className="border-b">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Train className="h-8 w-8 text-primary" />
          <Link href="/">
            <h1 className="text-2xl font-bold rail-text-gradient cursor-pointer hover:opacity-80 transition-opacity">
              Rail Madad AI
            </h1>
          </Link>
        </div>
        
        <nav className="flex items-center gap-4">
          {user ? (
            <UserNav user={user} />
          ) : (
            <>
              <Link href="/auth/login">
                <Button variant="outline">Login</Button>
              </Link>
              <Link href="/auth/register">
                <Button>Register</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
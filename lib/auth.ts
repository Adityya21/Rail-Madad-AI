import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'passenger' | 'staff' | 'admin';
  isActive: boolean;
  emailVerified: boolean;
}

export interface AuthToken {
  userId: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, 10);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
};

export const generateToken = (user: User): string => {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '1h' } // Session-based expiration
  );
};

export const verifyToken = (token: string): AuthToken | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthToken;
  } catch {
    return null;
  }
};

export const getUserFromToken = async (token: string): Promise<User | null> => {
  const decoded = verifyToken(token);
  if (!decoded) return null;

  try {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, decoded.userId))
      .limit(1);

    return user || null;
  } catch {
    return null;
  }
};

export const getAuthToken = (request: NextRequest): string | null => {
  const token = request.cookies.get('auth-token')?.value;
  return token || null;
};

export const requireAuth = async (request: NextRequest): Promise<{ user: User; response?: NextResponse }> => {
  const token = getAuthToken(request);
  
  if (!token) {
    return {
      user: null as any,
      response: NextResponse.redirect(new URL('/auth/login', request.url))
    };
  }

  const user = await getUserFromToken(token);
  
  if (!user || !user.isActive) {
    const response = NextResponse.redirect(new URL('/auth/login', request.url));
    response.cookies.delete('auth-token');
    return {
      user: null as any,
      response
    };
  }

  return { user };
};

export const requireRole = (user: User, requiredRoles: string[]): boolean => {
  return requiredRoles.includes(user.role);
};

export const createAuthResponse = (user: User): NextResponse => {
  const token = generateToken(user);
  const response = NextResponse.json({ 
    success: true, 
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role
    }
  });
  
  response.cookies.set('auth-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    // Remove maxAge for session-based auth
  });

  return response;
};
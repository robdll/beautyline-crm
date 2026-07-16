import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret');

async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as { userId: string; email: string; role: string; salonId: string };
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isSignin = pathname === '/signin';

  const accessToken = request.cookies.get('access_token')?.value;
  const hasRefreshToken = Boolean(request.cookies.get('refresh_token')?.value);
  const user = accessToken ? await verifyToken(accessToken) : null;
  // Con access token scaduto ma refresh presente si lascia passare:
  // la rotazione avviene in getAuthUser() lato server.
  const maybeAuthenticated = user !== null || hasRefreshToken;

  if (isSignin && maybeAuthenticated) {
    return NextResponse.redirect(new URL('/calendario', request.url));
  }

  if (!isSignin && !maybeAuthenticated) {
    const signinUrl = new URL('/signin', request.url);
    signinUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signinUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Tutte le pagine sono protette tranne signin; /api gestisce l'auth nei route handler.
  matcher: ['/((?!api|_next|images|favicon.ico|.*\\..*).*)'],
};

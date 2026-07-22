import { NextResponse } from 'next/server';
import { auth } from '@/auth';

const AGENT_PREFIX = '/agent';
const HELPDESK_PREFIX = '/helpdesk';

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAuthPage = pathname === '/login';
  const isPublicApi = pathname.startsWith('/api/auth');
  const session = req.auth;

  // Allow NextAuth's own endpoints untouched
  if (isPublicApi) return NextResponse.next();

  // Not logged in -> only /login allowed
  if (!session?.user) {
    if (isAuthPage) return NextResponse.next();
    const loginUrl = new URL('/login', req.url);
    return NextResponse.redirect(loginUrl);
  }

  const role = session.user.role;

  // Logged in but hitting /login -> send to their dashboard
  if (isAuthPage) {
    const dest = role === 'AGENT' ? '/agent/dashboard' : '/helpdesk/dashboard';
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // Enforce role-based route access
  if (pathname.startsWith(AGENT_PREFIX) && role !== 'AGENT') {
    return NextResponse.redirect(new URL('/helpdesk/dashboard', req.url));
  }

  if (pathname.startsWith(HELPDESK_PREFIX) && role !== 'HELP_DESK') {
    return NextResponse.redirect(new URL('/agent/dashboard', req.url));
  }

  // Root -> role dashboard
  if (pathname === '/') {
    const dest = role === 'AGENT' ? '/agent/dashboard' : '/helpdesk/dashboard';
    return NextResponse.redirect(new URL(dest, req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - static files (_next/static, _next/image, favicon, images)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$).*)',
  ],
};

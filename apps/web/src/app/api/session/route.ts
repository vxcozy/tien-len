import { SignJWT, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';

const cookie = 'tienlen_guest';
const issuer = 'tienlen-guest';
const year = 365 * 86400;

export async function POST(request: NextRequest) {
  const secret = process.env.JWT_SECRET ?? (
    process.env.NODE_ENV === 'development' ? 'local-development-only-do-not-deploy' : ''
  );
  if (secret.length < 32) {
    return Response.json({ error: 'Multiplayer is not configured' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 20) {
    return Response.json({ error: 'Enter a name up to 20 characters' }, { status: 400 });
  }

  const key = new TextEncoder().encode(secret);
  const guest = request.cookies.get(cookie)?.value;
  let userId = 'anon_' + crypto.randomUUID();
  if (guest) {
    try {
      const { payload } = await jwtVerify(guest, key, { algorithms: ['HS256'], issuer, requiredClaims: ['exp', 'sub'] });
      if (payload.sub) userId = payload.sub;
    } catch {
      // An expired or invalid cookie gets a fresh identity, never a client-chosen ID.
    }
  }
  const renewal = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId).setIssuer(issuer).setIssuedAt().setExpirationTime('365d').sign(key);
  const token = await new SignJWT({ userId, name })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('tienlen')
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(key);
  const response = NextResponse.json({ token, userId, name, renewable: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(cookie, renewal, {
    httpOnly: true, secure: request.nextUrl.protocol === 'https:', sameSite: 'lax', maxAge: year, path: '/api/session',
  });
  return response;
}

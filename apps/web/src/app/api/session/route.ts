import { SignJWT } from 'jose';

export async function POST(request: Request) {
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

  const userId = `anon_${crypto.randomUUID()}`;
  const token = await new SignJWT({ userId, name })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('tienlen')
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(new TextEncoder().encode(secret));
  return Response.json({ token, userId, name }, { headers: { 'Cache-Control': 'no-store' } });
}

import { NextResponse } from 'next/server';
import { getAuthUser, type JWTPayload } from './auth';

type GuardResult =
  | { error: NextResponse; user: null }
  | { error: null; user: JWTPayload };

export async function requireUser(): Promise<GuardResult> {
  const user = await getAuthUser();
  if (!user) {
    return { error: NextResponse.json({ error: 'Non autenticato.' }, { status: 401 }), user: null };
  }
  return { error: null, user };
}

export async function requireOwner(): Promise<GuardResult> {
  const result = await requireUser();
  if (result.error) return result;
  if (result.user.role !== 'owner') {
    return { error: NextResponse.json({ error: 'Non autorizzato.' }, { status: 403 }), user: null };
  }
  return result;
}

/** Auth server-to-server per /api/v1 (es. beautyline-webapp). */
export function requireApiKey(request: Request): NextResponse | null {
  const configured = process.env.GESTIONALE_API_KEY;
  const provided = request.headers.get('x-api-key');
  if (!configured || provided !== configured) {
    return NextResponse.json({ error: 'API key non valida.' }, { status: 401 });
  }
  return null;
}

import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import StaffUser from '@/models/StaffUser';
import { setAuthCookies, verifyPassword } from '@/lib/auth';
import { readJsonBody } from '@/lib/request';

export async function POST(request: Request) {
  const body = await readJsonBody<{ email?: string; password?: string }>(request);
  if (!body?.email || !body?.password) {
    return NextResponse.json({ error: 'Email e password sono obbligatorie.' }, { status: 400 });
  }

  await connectDB();
  const user = await StaffUser.findOne({ email: body.email.toLowerCase().trim() });
  if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
    return NextResponse.json({ error: 'Credenziali non valide.' }, { status: 401 });
  }

  await setAuthCookies({
    userId: String(user._id),
    email: user.email,
    role: user.role,
    salonId: String(user.salonId),
  });

  return NextResponse.json({
    user: { email: user.email, name: user.name, role: user.role },
  });
}

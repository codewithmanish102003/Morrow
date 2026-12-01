import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.user.id);
  if (!userRow) {
    return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
  }

  let addresses = [];
  try {
    addresses = JSON.parse(userRow.addresses || '[]');
  } catch {}

  return NextResponse.json({
    success: true,
    user: {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
      addresses,
    },
  });
}

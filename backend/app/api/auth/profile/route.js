import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function PUT(request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { name, phone, addresses } = await request.json();
    const addrJson = addresses ? JSON.stringify(addresses) : undefined;

    if (addrJson !== undefined) {
      db.prepare(
        'UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), addresses = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(name || null, phone || null, addrJson, auth.user.id);
    } else {
      db.prepare(
        'UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(name || null, phone || null, auth.user.id);
    }

    return NextResponse.json({ success: true, message: 'Profile updated' });
  } catch (err) {
    console.error('Profile update error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update profile' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const coupons = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all();
    return NextResponse.json({
      success: true,
      coupons: coupons.map((c) => ({ ...c, active: Boolean(c.active) })),
    });
  } catch (err) {
    console.error('Fetch coupons error:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch coupons' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { code, discount, type, min_spend, active } = await request.json();
    if (!code || discount === undefined) {
      return NextResponse.json({ success: false, message: 'Code and discount value required' }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();
    const id = 'cpn_' + Math.random().toString(36).substring(2, 10);

    db.prepare(`
      INSERT INTO coupons (id, code, discount, type, min_spend, active)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      id,
      cleanCode,
      parseFloat(discount) || 0,
      type || 'percent',
      parseFloat(min_spend) || 0,
      active !== undefined ? (active ? 1 : 0) : 1
    );

    const created = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
    return NextResponse.json(
      { success: true, coupon: { ...created, active: Boolean(created.active) }, message: 'Coupon created' },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create coupon error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create coupon' }, { status: 500 });
  }
}

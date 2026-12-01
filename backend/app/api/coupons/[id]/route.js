import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function DELETE(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
    return NextResponse.json({ success: true, message: 'Coupon removed' });
  } catch (err) {
    console.error('Delete coupon error:', err);
    return NextResponse.json({ success: false, message: 'Failed to delete coupon' }, { status: 500 });
  }
}

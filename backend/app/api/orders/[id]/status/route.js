import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { formatOrder } from '../../route';

export async function PUT(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const { status, payment_status, courier, tracking_number } = await request.json();

    const existing = db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    db.prepare(`
      UPDATE orders SET
        status = COALESCE(?, status),
        payment_status = COALESCE(?, payment_status),
        courier = COALESCE(?, courier),
        tracking_number = COALESCE(?, tracking_number),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status || null, payment_status || null, courier || null, tracking_number || null, id);

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return NextResponse.json({ success: true, order: formatOrder(updated), message: 'Order updated successfully' });
  } catch (err) {
    console.error('Update order error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update order' }, { status: 500 });
  }
}

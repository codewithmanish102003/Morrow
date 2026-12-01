import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { formatOrder } from '../route';

export async function GET(request, context) {
  try {
    const { id } = await context.params;
    const cleanId = id.trim().toLowerCase();
    const row = db.prepare('SELECT * FROM orders WHERE LOWER(id) = ?').get(cleanId);

    if (!row) {
      return NextResponse.json(
        { success: false, message: 'No dispatch found with this reference code' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, order: formatOrder(row) });
  } catch (err) {
    console.error('Track order error:', err);
    return NextResponse.json({ success: false, message: 'Failed to track order' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    db.prepare('DELETE FROM orders WHERE id = ?').run(id);
    return NextResponse.json({ success: true, message: 'Order record deleted' });
  } catch (err) {
    console.error('Delete order error:', err);
    return NextResponse.json({ success: false, message: 'Failed to delete order' }, { status: 500 });
  }
}

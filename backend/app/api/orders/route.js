import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getAuthUser, requireAuth } from '@/lib/auth';

export function formatOrder(o) {
  if (!o) return null;
  let address = {};
  let items = [];
  try { address = JSON.parse(o.address || '{}'); } catch {}
  try { items = JSON.parse(o.items || '[]'); } catch {}

  return {
    ...o,
    address,
    items,
    order_items: items,
  };
}

export async function POST(request) {
  try {
    const user = getAuthUser(request);
    const {
      customer_name,
      email,
      phone,
      address,
      items,
      subtotal,
      shipping_fee,
      discount,
      total,
    } = await request.json();

    if (!customer_name || !email || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Customer name, email, and items are required' },
        { status: 400 }
      );
    }

    const randPart = Math.random().toString(36).substring(2, 9).toUpperCase();
    const id = `ord-${randPart.toLowerCase()}`;
    const addressJson = JSON.stringify(address || {});
    const itemsJson = JSON.stringify(items);
    const userId = user ? user.id : null;

    db.prepare(`
      INSERT INTO orders (
        id, user_id, customer_name, email, phone, address, items,
        subtotal, shipping_fee, discount, total, status, payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', 'awaiting_payment')
    `).run(
      id,
      userId,
      customer_name.trim(),
      email.trim().toLowerCase(),
      phone || '',
      addressJson,
      itemsJson,
      parseFloat(subtotal) || 0,
      parseFloat(shipping_fee) || 0,
      parseFloat(discount) || 0,
      parseFloat(total) || 0
    );

    for (const item of items) {
      if (item.id) {
        db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?').run(item.quantity || 1, item.id);
      }
    }

    const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return NextResponse.json(
      { success: true, order: formatOrder(created), message: 'Order confirmed successfully' },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create order error:', err);
    return NextResponse.json({ success: false, message: 'Failed to place order' }, { status: 500 });
  }
}

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    let rows;
    if (auth.user.role === 'admin') {
      rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    } else {
      rows = db
        .prepare('SELECT * FROM orders WHERE user_id = ? OR email = ? ORDER BY created_at DESC')
        .all(auth.user.id, auth.user.email);
    }

    return NextResponse.json({ success: true, count: rows.length, orders: rows.map(formatOrder) });
  } catch (err) {
    console.error('Fetch orders error:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch orders' }, { status: 500 });
  }
}

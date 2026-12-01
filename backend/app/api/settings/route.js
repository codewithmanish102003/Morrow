import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach((r) => {
      try {
        settings[r.key] = JSON.parse(r.value);
      } catch {
        settings[r.key] = r.value;
      }
    });

    return NextResponse.json({
      success: true,
      settings: {
        announcement: settings.announcement || 'Complimentary express shipping on orders over ₹100',
        free_shipping_threshold: Number(settings.free_shipping_threshold) || 100,
        currency: 'INR',
        currency_symbol: '₹',
        store_email: settings.store_email || 'concierge@morrow.com',
        ...settings,
      },
    });
  } catch (err) {
    console.error('Fetch settings error:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const updates = await request.json();
    const upsertStmt = db.prepare(`
      INSERT INTO settings (key, value)
      VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    const updateMany = db.transaction((obj) => {
      for (const [k, v] of Object.entries(obj)) {
        upsertStmt.run(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      }
    });

    updateMany(updates);
    return NextResponse.json({ success: true, message: 'Settings saved successfully' });
  } catch (err) {
    console.error('Update settings error:', err);
    return NextResponse.json({ success: false, message: 'Failed to save settings' }, { status: 500 });
  }
}

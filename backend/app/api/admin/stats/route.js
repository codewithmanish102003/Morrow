import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    const products = db.prepare('SELECT * FROM products').all();
    const categories = db.prepare('SELECT * FROM categories').all();

    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const totalOrdersCount = orders.length;
    const pendingOrdersCount = orders.filter((o) => (o.status || 'Pending').toLowerCase() === 'pending').length;
    const avgOrderValue = totalOrdersCount > 0 ? totalRevenue / totalOrdersCount : 0;
    const lowStockProducts = products.filter((p) => Number(p.stock) <= 15);

    return NextResponse.json({
      success: true,
      stats: {
        totalRevenue,
        totalOrdersCount,
        pendingOrdersCount,
        avgOrderValue,
        totalProducts: products.length,
        totalCategories: categories.length,
        lowStockCount: lowStockProducts.length,
      },
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return NextResponse.json({ success: false, message: 'Failed to compute dashboard stats' }, { status: 500 });
  }
}

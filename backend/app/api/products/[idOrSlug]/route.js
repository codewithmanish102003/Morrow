import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { formatProduct } from '../route';

export async function GET(request, context) {
  try {
    const { idOrSlug } = await context.params;
    const row = db
      .prepare(
        `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ? OR p.slug = ?
    `
      )
      .get(idOrSlug, idOrSlug);

    if (!row) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, product: formatProduct(row) });
  } catch (err) {
    console.error('Fetch product detail error:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch product' }, { status: 500 });
  }
}

export async function PUT(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { idOrSlug: id } = await context.params;
    const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    const p = await request.json();
    db.prepare(`
      UPDATE products SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        category_id = COALESCE(?, category_id),
        description = COALESCE(?, description),
        sku = COALESCE(?, sku),
        price = COALESCE(?, price),
        sale_price = COALESCE(?, sale_price),
        stock = COALESCE(?, stock),
        sizes = COALESCE(?, sizes),
        colors = COALESCE(?, colors),
        featured = COALESCE(?, featured),
        active = COALESCE(?, active),
        image_url = COALESCE(?, image_url),
        images = COALESCE(?, images),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      p.name || null,
      p.slug || null,
      p.category_id || null,
      p.description || null,
      p.sku || null,
      p.price !== undefined ? parseFloat(p.price) : null,
      p.sale_price !== undefined ? parseFloat(p.sale_price) : null,
      p.stock !== undefined ? parseInt(p.stock, 10) : null,
      p.sizes ? JSON.stringify(p.sizes) : null,
      p.colors ? JSON.stringify(p.colors) : null,
      p.featured !== undefined ? (p.featured ? 1 : 0) : null,
      p.active !== undefined ? (p.active ? 1 : 0) : null,
      p.image_url || null,
      p.images ? JSON.stringify(p.images) : null,
      id
    );

    const updated = db
      .prepare(
        `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `
      )
      .get(id);

    return NextResponse.json({ success: true, product: formatProduct(updated), message: 'Product updated' });
  } catch (err) {
    console.error('Update product error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { idOrSlug: id } = await context.params;
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    return NextResponse.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    console.error('Delete product error:', err);
    return NextResponse.json({ success: false, message: 'Failed to delete product' }, { status: 500 });
  }
}

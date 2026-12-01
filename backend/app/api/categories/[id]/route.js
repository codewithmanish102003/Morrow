import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function PUT(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const { name, slug, description, image_url, active, sort_order } = await request.json();

    const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Category not found' }, { status: 404 });
    }

    db.prepare(`
      UPDATE categories
      SET name = COALESCE(?, name),
          slug = COALESCE(?, slug),
          description = COALESCE(?, description),
          image_url = COALESCE(?, image_url),
          active = COALESCE(?, active),
          sort_order = COALESCE(?, sort_order),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name || null,
      slug || null,
      description || null,
      image_url || null,
      active !== undefined ? (active ? 1 : 0) : null,
      sort_order !== undefined ? sort_order : null,
      id
    );

    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return NextResponse.json({ success: true, category: updated, message: 'Category updated' });
  } catch (err) {
    console.error('Update category error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    return NextResponse.json({ success: true, message: 'Category removed' });
  } catch (err) {
    console.error('Delete category error:', err);
    return NextResponse.json({ success: false, message: 'Failed to delete category' }, { status: 500 });
  }
}

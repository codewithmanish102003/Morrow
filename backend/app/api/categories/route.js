import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC').all();
    return NextResponse.json({ success: true, categories });
  } catch (err) {
    console.error('Fetch categories error:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { name, slug, description, image_url, sort_order } = await request.json();
    if (!name) {
      return NextResponse.json({ success: false, message: 'Category name is required' }, { status: 400 });
    }

    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const id = 'cat_' + Math.random().toString(36).substring(2, 10);

    db.prepare(`
      INSERT INTO categories (id, name, slug, description, image_url, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, name.trim(), cleanSlug, description || '', image_url || '/assets/category-clothing.jpg', sort_order || 0);

    const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return NextResponse.json({ success: true, category: created, message: 'Category created' }, { status: 201 });
  } catch (err) {
    console.error('Create category error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create category' }, { status: 500 });
  }
}

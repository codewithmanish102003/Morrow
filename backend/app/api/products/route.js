import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export function formatProduct(p) {
  if (!p) return null;
  let sizes = [];
  let colors = [];
  let images = [];
  try { sizes = JSON.parse(p.sizes || '[]'); } catch {}
  try { colors = JSON.parse(p.colors || '[]'); } catch {}
  try { images = JSON.parse(p.images || '[]'); } catch {}

  const category = p.category_name
    ? {
        id: p.category_id,
        name: p.category_name,
        slug: p.category_slug,
      }
    : null;

  return {
    ...p,
    featured: Boolean(p.featured),
    best_seller: Boolean(p.best_seller),
    new_arrival: Boolean(p.new_arrival),
    active: Boolean(p.active),
    sizes,
    colors,
    images,
    category,
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const featured = searchParams.get('featured');
    const limit = searchParams.get('limit');

    let query = `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.active = 1
    `;
    const params = [];

    if (category) {
      query += ` AND (c.slug = ? OR p.category_id = ?)`;
      params.push(category, category);
    }

    if (featured === 'true' || featured === '1') {
      query += ` AND p.featured = 1`;
    }

    if (search) {
      query += ` AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY p.featured DESC, p.created_at DESC`;

    if (limit) {
      query += ` LIMIT ?`;
      params.push(parseInt(limit, 10));
    }

    const rows = db.prepare(query).all(...params);
    const products = rows.map(formatProduct);

    return NextResponse.json({ success: true, count: products.length, products });
  } catch (err) {
    console.error('Fetch products error:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const {
      name,
      slug,
      category_id,
      description,
      sku,
      price,
      sale_price,
      stock,
      sizes,
      colors,
      featured,
      best_seller,
      new_arrival,
      image_url,
      images,
    } = await request.json();

    if (!name || price === undefined) {
      return NextResponse.json(
        { success: false, message: 'Product name and price are required' },
        { status: 400 }
      );
    }

    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const cleanSku = sku || 'MRW-' + Math.floor(1000 + Math.random() * 9000);
    const id = 'prod_' + Math.random().toString(36).substring(2, 10);

    const sizesJson = JSON.stringify(Array.isArray(sizes) ? sizes : []);
    const colorsJson = JSON.stringify(Array.isArray(colors) ? colors : []);
    const imagesJson = JSON.stringify(
      Array.isArray(images)
        ? images
        : [{ id: 'img_' + id, url: image_url || '/assets/product-shirt.jpg', alt: name }]
    );

    db.prepare(`
      INSERT INTO products (
        id, category_id, name, slug, description, sku, price, sale_price, stock,
        sizes, colors, featured, best_seller, new_arrival, active, image_url, images
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      id,
      category_id || null,
      name.trim(),
      cleanSlug,
      description || '',
      cleanSku,
      parseFloat(price) || 0,
      sale_price ? parseFloat(sale_price) : null,
      parseInt(stock, 10) || 0,
      sizesJson,
      colorsJson,
      featured ? 1 : 0,
      best_seller ? 1 : 0,
      new_arrival ? 1 : 0,
      image_url || '/assets/product-shirt.jpg',
      imagesJson
    );

    const created = db
      .prepare(
        `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `
      )
      .get(id);

    return NextResponse.json(
      { success: true, product: formatProduct(created), message: 'Product created' },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create product error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create product' }, { status: 500 });
  }
}

import bcrypt from 'bcryptjs';
import db, { initDB } from './lib/db.js';

initDB();

async function seed() {
  console.log('--- Seeding Morrow SQLite Database (Next.js Backend) ---');

  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('admin123', salt);
  const customerHash = await bcrypt.hash('password123', salt);

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, password_hash, phone, role, addresses)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, role = excluded.role
  `);

  insertUser.run(
    'usr_admin_001',
    'Studio Director',
    'admin@morrow.com',
    adminHash,
    '+91 98765 43210',
    'admin',
    '[]'
  );

  insertUser.run(
    'usr_cust_001',
    'Eleanor Vance',
    'eleanor@example.com',
    customerHash,
    '+1 555-0192',
    'customer',
    JSON.stringify([
      {
        id: 'addr_01',
        title: 'Studio Loft',
        street: '142 Mercer Street, Apt 4B',
        city: 'New York',
        state: 'NY',
        postal_code: '10012',
        country: 'United States',
        is_default: true
      }
    ])
  );
  console.log('✓ Users seeded (admin@morrow.com / admin123, eleanor@example.com / password123)');

  const categories = [
    {
      id: '6d3b358d-0983-433e-a749-7679de8fa514',
      name: 'Clothing',
      slug: 'clothing',
      description: 'Considered pieces for days in motion.',
      image_url: '/assets/category-clothing.jpg',
      sort_order: 1
    },
    {
      id: '48193b6a-3077-4977-94a5-fb7afa5e9004',
      name: 'Seasonal',
      slug: 'seasonal',
      description: 'Good things for the season you are in.',
      image_url: '/assets/category-seasonal.jpg',
      sort_order: 2
    },
    {
      id: 'fc89600c-6ff5-4d7b-9f78-31812e9eb51a',
      name: 'Beverages',
      slug: 'beverages',
      description: 'A little something to slow down for.',
      image_url: '/assets/category-beverages.jpg',
      sort_order: 3
    }
  ];

  const insertCategory = db.prepare(`
    INSERT INTO categories (id, name, slug, description, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      image_url = excluded.image_url,
      sort_order = excluded.sort_order
  `);

  for (const c of categories) {
    insertCategory.run(c.id, c.name, c.slug, c.description, c.image_url, c.sort_order);
  }
  console.log('✓ Categories seeded (3 categories)');

  const products = [
    {
      id: 'b2e1e951-b3cb-482a-b0e2-cf2f84d5b1bc',
      category_id: '6d3b358d-0983-433e-a749-7679de8fa514',
      name: 'The Everyday Linen Shirt',
      slug: 'everyday-linen-shirt',
      description: 'An easy silhouette in breathable linen. Made for late mornings, long lunches, and everything in between.',
      sku: 'CL-001',
      price: 89,
      sale_price: null,
      stock: 24,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: ['Ivory', 'Olive'],
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      image_url: '/assets/product-shirt.jpg'
    },
    {
      id: '783679b0-390d-4b41-993e-ed874148f0a4',
      category_id: '6d3b358d-0983-433e-a749-7679de8fa514',
      name: 'The Relaxed Trouser',
      slug: 'relaxed-trouser',
      description: 'A beautifully relaxed shape with a tailored finish. Your most-worn pair, from the first wear.',
      sku: 'CL-002',
      price: 118,
      sale_price: 98,
      stock: 18,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Black', 'Stone'],
      featured: 1,
      best_seller: 1,
      new_arrival: 0,
      image_url: '/assets/product-trousers.jpg'
    },
    {
      id: 'ccc9be2e-7d72-4408-a97c-a3565856cfe1',
      category_id: '48193b6a-3077-4977-94a5-fb7afa5e9004',
      name: 'The Market Tote',
      slug: 'market-tote',
      description: 'A durable everyday companion in substantial cotton canvas. Carry a little, or carry it all.',
      sku: 'SE-001',
      price: 48,
      sale_price: null,
      stock: 34,
      sizes: [],
      colors: ['Olive', 'Natural'],
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      image_url: '/assets/product-tote.jpg'
    },
    {
      id: '8df71d24-c33f-4527-8965-28419045afe6',
      category_id: 'fc89600c-6ff5-4d7b-9f78-31812e9eb51a',
      name: 'Pink Grapefruit Fizz',
      slug: 'pink-grapefruit-fizz',
      description: 'Bright, bittersweet grapefruit with an irresistibly fine sparkle. Made for the long way home.',
      sku: 'BE-001',
      price: 12,
      sale_price: null,
      stock: 80,
      sizes: [],
      colors: [],
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      image_url: '/assets/product-soda.jpg'
    },
    {
      id: 'bf3dd45f-0c33-4a3a-8c50-137f28e48e92',
      category_id: '48193b6a-3077-4977-94a5-fb7afa5e9004',
      name: 'The Coastal Sun Hat',
      slug: 'coastal-sun-hat',
      description: 'A timeless woven staple for sun-filled afternoons.',
      sku: 'SE-002',
      price: 54,
      sale_price: null,
      stock: 15,
      sizes: [],
      colors: ['Natural'],
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      image_url: '/assets/category-seasonal.jpg'
    },
    {
      id: 'b131db01-225a-4573-b2b9-4fc21e2125ec',
      category_id: 'fc89600c-6ff5-4d7b-9f78-31812e9eb51a',
      name: 'Sunlit Citrus Tonic',
      slug: 'sunlit-citrus-tonic',
      description: 'An uplifting citrus blend with a refreshing finish.',
      sku: 'BE-002',
      price: 12,
      sale_price: 10,
      stock: 40,
      sizes: [],
      colors: [],
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      image_url: '/assets/category-beverages.jpg'
    },
    {
      id: '851793be-eaaa-4160-8811-dc5d61034df2',
      category_id: '6d3b358d-0983-433e-a749-7679de8fa514',
      name: 'The Weekend Layer',
      slug: 'weekend-layer',
      description: 'Unstructured and understated, this is the layer that goes everywhere.',
      sku: 'CL-003',
      price: 142,
      sale_price: null,
      stock: 12,
      sizes: ['S', 'M', 'L'],
      colors: ['Olive'],
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      image_url: '/assets/category-clothing.jpg'
    },
    {
      id: '3a3f2797-224a-4fea-9683-ed6ba10a3862',
      category_id: '48193b6a-3077-4977-94a5-fb7afa5e9004',
      name: 'The Striped Throw',
      slug: 'striped-throw',
      description: 'Soft textured cotton for the quieter moments.',
      sku: 'SE-003',
      price: 72,
      sale_price: null,
      stock: 21,
      sizes: [],
      colors: ['Blue stripe'],
      featured: 0,
      best_seller: 0,
      new_arrival: 0,
      image_url: '/assets/category-seasonal.jpg'
    }
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, category_id, name, slug, description, sku, price, sale_price, stock,
      sizes, colors, featured, best_seller, new_arrival, active, image_url, images
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      category_id = excluded.category_id,
      name = excluded.name,
      description = excluded.description,
      sku = excluded.sku,
      price = excluded.price,
      sale_price = excluded.sale_price,
      stock = excluded.stock,
      sizes = excluded.sizes,
      colors = excluded.colors,
      featured = excluded.featured,
      image_url = excluded.image_url,
      images = excluded.images
  `);

  for (const p of products) {
    const images = [{ id: 'img_' + p.id, url: p.image_url, alt: p.name }];
    insertProduct.run(
      p.id,
      p.category_id,
      p.name,
      p.slug,
      p.description,
      p.sku,
      p.price,
      p.sale_price,
      p.stock,
      JSON.stringify(p.sizes),
      JSON.stringify(p.colors),
      p.featured,
      p.best_seller,
      p.new_arrival,
      p.image_url,
      JSON.stringify(images)
    );
  }
  console.log(`✓ Products seeded (${products.length} pieces)`);

  const coupons = [
    { id: 'cpn_01', code: 'MORROW10', discount: 10, type: 'percent', min_spend: 0, active: 1 },
    { id: 'cpn_02', code: 'STUDIO20', discount: 20, type: 'percent', min_spend: 150, active: 1 }
  ];

  const insertCoupon = db.prepare(`
    INSERT INTO coupons (id, code, discount, type, min_spend, active)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(code) DO UPDATE SET discount = excluded.discount, min_spend = excluded.min_spend
  `);

  for (const c of coupons) {
    insertCoupon.run(c.id, c.code, c.discount, c.type, c.min_spend, c.active);
  }
  console.log('✓ Coupons seeded (MORROW10, STUDIO20)');

  const sampleOrders = [
    {
      id: 'ord-8f921ab4',
      user_id: 'usr_cust_001',
      customer_name: 'Eleanor Vance',
      email: 'eleanor@example.com',
      phone: '+1 555-0192',
      address: {
        street: '142 Mercer Street, Apt 4B',
        city: 'New York',
        state: 'NY',
        postal_code: '10012',
        country: 'United States'
      },
      items: [
        { id: 'b2e1e951-b3cb-482a-b0e2-cf2f84d5b1bc', product_name: 'The Everyday Linen Shirt', quantity: 1, size: 'M', color: 'Ivory', price: 89 },
        { id: '8df71d24-c33f-4527-8965-28419045afe6', product_name: 'Pink Grapefruit Fizz', quantity: 2, price: 12 }
      ],
      subtotal: 113,
      shipping_fee: 0,
      discount: 0,
      total: 113,
      status: 'Confirmed',
      payment_status: 'paid'
    },
    {
      id: 'ord-q6y8s785',
      user_id: null,
      customer_name: 'Aarav Sharma',
      email: 'aarav@example.in',
      phone: '+91 98200 12345',
      address: {
        street: '74 Bandra West',
        city: 'Mumbai',
        state: 'MH',
        postal_code: '400050',
        country: 'India'
      },
      items: [
        { id: 'ccc9be2e-7d72-4408-a97c-a3565856cfe1', product_name: 'The Market Tote', quantity: 1, price: 48 }
      ],
      subtotal: 48,
      shipping_fee: 11.84,
      discount: 0,
      total: 59.84,
      status: 'Pending',
      payment_status: 'awaiting_payment'
    }
  ];

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, user_id, customer_name, email, phone, address, items,
      subtotal, shipping_fee, discount, total, status, payment_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);

  for (const o of sampleOrders) {
    insertOrder.run(
      o.id,
      o.user_id,
      o.customer_name,
      o.email,
      o.phone,
      JSON.stringify(o.address),
      JSON.stringify(o.items),
      o.subtotal,
      o.shipping_fee,
      o.discount,
      o.total,
      o.status,
      o.payment_status
    );
  }
  console.log('✓ Initial orders seeded (ORD-8F921AB4, ORD-Q6Y8S785)');

  const defaultSettings = [
    ['announcement', 'Complimentary express shipping on orders over ₹100'],
    ['free_shipping_threshold', '100'],
    ['currency', 'INR'],
    ['currency_symbol', '₹'],
    ['store_email', 'concierge@morrow.com']
  ];

  const insertSetting = db.prepare(`
    INSERT INTO settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  for (const [k, v] of defaultSettings) {
    insertSetting.run(k, v);
  }
  console.log('✓ Settings seeded');

  console.log('\n--- Morrow Database Seed Completed Successfully! ---');
}

seed().catch(console.error);

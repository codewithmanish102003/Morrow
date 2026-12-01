import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '@/lib/db';
import { JWT_SECRET } from '@/lib/auth';

export async function POST(request) {
  try {
    const { name, email, password, phone } = await request.json();
    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'An account with this email already exists' },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const id = 'usr_' + Math.random().toString(36).substring(2, 10);

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, phone, role)
      VALUES (?, ?, ?, ?, ?, 'customer')
    `).run(id, name.trim(), cleanEmail, passwordHash, phone || '');

    const token = jwt.sign({ id, email: cleanEmail, role: 'customer' }, JWT_SECRET, { expiresIn: '7d' });
    const user = { id, name: name.trim(), email: cleanEmail, phone: phone || '', role: 'customer', addresses: [] };

    return NextResponse.json(
      { success: true, token, user, message: 'Account created successfully' },
      { status: 201 }
    );
  } catch (err) {
    console.error('Registration error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create account' }, { status: 500 });
  }
}

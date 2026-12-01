import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '@/lib/db';
import { JWT_SECRET } from '@/lib/auth';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ success: false, message: 'Email and password are required' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
    if (!userRow) {
      return NextResponse.json({ success: false, message: 'Invalid email or password' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!isMatch) {
      return NextResponse.json({ success: false, message: 'Invalid email or password' }, { status: 401 });
    }

    const token = jwt.sign(
      { id: userRow.id, email: userRow.email, role: userRow.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    let addresses = [];
    try {
      addresses = JSON.parse(userRow.addresses || '[]');
    } catch {}

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
      addresses,
    };

    return NextResponse.json({ success: true, token, user, message: 'Welcome back' });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ success: false, message: 'Login failed' }, { status: 500 });
  }
}

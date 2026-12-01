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
    const admin = db.prepare("SELECT * FROM users WHERE email = ? AND role = 'admin'").get(cleanEmail);

    if (!admin) {
      return NextResponse.json({ success: false, message: 'Invalid Director credentials' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return NextResponse.json({ success: false, message: 'Invalid Director credentials' }, { status: 401 });
    }

    const token = jwt.sign({ id: admin.id, email: admin.email, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });

    return NextResponse.json({
      success: true,
      token,
      adminUser: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
      },
      message: 'Director console unlocked',
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return NextResponse.json({ success: false, message: 'Internal authentication error' }, { status: 500 });
  }
}

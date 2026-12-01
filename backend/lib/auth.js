import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import db from './db.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'morrow_luxury_editorial_secret_key_2026';

export function getAuthUser(request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, role, phone FROM users WHERE id = ?').get(decoded.id);
    return user || null;
  } catch {
    return null;
  }
}

export function requireAuth(request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      error: NextResponse.json({ success: false, message: 'Authentication token required' }, { status: 401 }),
    };
  }

  const user = getAuthUser(request);
  if (!user) {
    return {
      error: NextResponse.json({ success: false, message: 'Invalid or expired authentication token' }, { status: 401 }),
    };
  }

  return { user };
}

export function requireAdmin(request) {
  const auth = requireAuth(request);
  if (auth.error) return auth;

  if (auth.user.role !== 'admin') {
    return {
      error: NextResponse.json(
        { success: false, message: 'Restricted access: Director/Admin credentials required' },
        { status: 403 }
      ),
    };
  }

  return { user: auth.user };
}

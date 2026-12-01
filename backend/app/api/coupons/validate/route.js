import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request) {
  try {
    const { code, cartTotal } = await request.json();
    if (!code) {
      return NextResponse.json({ success: false, message: 'Coupon code required' }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();
    const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1').get(cleanCode);

    if (!coupon) {
      return NextResponse.json({ success: false, message: 'Invalid or expired promotional code' }, { status: 404 });
    }

    const total = parseFloat(cartTotal) || 0;
    if (coupon.min_spend && total < coupon.min_spend) {
      return NextResponse.json(
        { success: false, message: `This code requires a minimum spend of ₹${coupon.min_spend}` },
        { status: 400 }
      );
    }

    let discountAmount = 0;
    if (coupon.type === 'percent') {
      discountAmount = (total * coupon.discount) / 100;
    } else {
      discountAmount = Math.min(coupon.discount, total);
    }

    return NextResponse.json({
      success: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discount: coupon.discount,
        type: coupon.type,
        min_spend: coupon.min_spend,
        calculatedDiscount: discountAmount,
      },
      message: `Promo code applied: ${coupon.discount}${coupon.type === 'percent' ? '%' : '₹'} off`,
    });
  } catch (err) {
    console.error('Validate coupon error:', err);
    return NextResponse.json({ success: false, message: 'Failed to validate coupon' }, { status: 500 });
  }
}

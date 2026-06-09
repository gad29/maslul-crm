import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, error: 'נדרשת התחברות' }, { status: 401 });
  }
  return NextResponse.json({
    success: true,
    user: { id: user.userId, name: user.name, email: user.email, role: user.role },
  });
}

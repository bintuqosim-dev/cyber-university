import { NextResponse } from 'next/server'
import { getAssignment } from '@/lib/assignments'

export const dynamic = 'force-dynamic'

// GET /api/assignments?id=fundamental-1  — bitta topshiriqning 20 ta varianti
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || ''
  const a = await getAssignment(id)
  if (!a || a.status !== 'ready') return NextResponse.json({ error: 'Topilmadi' }, { status: 404 })
  return NextResponse.json(a)
}

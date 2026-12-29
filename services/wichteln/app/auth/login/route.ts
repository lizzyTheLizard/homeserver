import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { startLogin } from '@/lib/oidcFlow'

export const dynamic = 'force-dynamic'

/** Sends the visitor to the identity provider; `weiter` is the in-app path to continue to afterwards. */
export async function GET(request: NextRequest) {
  const url = await startLogin(request.nextUrl.searchParams.get('weiter'))
  return NextResponse.redirect(url)
}

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getConfig } from '@/lib/config'
import { getDb } from '@/lib/db'
import { finishLogin } from '@/lib/oidcFlow'
import { setSession } from '@/lib/session'
import { upsertAccount } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { appUrl } = getConfig()
  try {
    const { next, user } = await finishLogin(request.nextUrl)
    const account = await upsertAccount(await getDb(), user.profile)
    await setSession({ accountId: account.id, role: user.admin ? 'admin' : 'user' })
    return NextResponse.redirect(new URL(next, appUrl))
  } catch (error) {
    console.warn('Wichteln sign-in failed:', error)
    return NextResponse.redirect(new URL('/?fehler=anmeldung', appUrl))
  }
}

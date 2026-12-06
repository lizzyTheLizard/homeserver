import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getSession } from '@/lib/session'
import { getAccount } from '@/lib/store'
import { getDb } from '@/lib/db'
import { GroupOverview } from './GroupOverview'
import { LoginForm } from './components'

// oxlint-disable-next-line react/only-export-components -- Next.js route segment config must be exported from the page
export const dynamic = 'force-dynamic'

export default async function StartPage(): Promise<ReactNode> {
  const s = await getSession()
  if (s?.role === 'admin') redirect('/admin')
  const account = s?.role === 'user' ? await getAccount(await getDb(), s.accountId) : null
  if (account) return <GroupOverview account={account} />

  return (
    <div className="card login">
      <h1>Willkommen beim Wichteln</h1>
      <p className="muted">Melde dich mit deinem Namen und Passwort an. Neu hier? Registriere dich über den Einladungslink deiner Gruppe.</p>
      <LoginForm />
    </div>
  )
}

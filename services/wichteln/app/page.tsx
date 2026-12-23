import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getSession } from '@/lib/session'
import { getAccount } from '@/lib/store'
import { getDb } from '@/lib/db'
import { GroupOverview } from './GroupOverview'

// oxlint-disable-next-line react/only-export-components -- Next.js route segment config must be exported from the page
export const dynamic = 'force-dynamic'

export default async function StartPage({ searchParams }: { searchParams: Promise<{ fehler?: string }> }): Promise<ReactNode> {
  const { fehler } = await searchParams
  const s = await getSession()
  if (s?.role === 'admin') redirect('/admin')
  const account = s ? await getAccount(await getDb(), s.accountId) : null
  if (account) return <GroupOverview account={account} />

  return (
    <div className="card login">
      <h1>Willkommen beim Wichteln</h1>
      <p className="muted">
        Melde dich an oder registriere dich mit Benutzername, E-Mail-Adresse und Passwort. Ein vergessenes Passwort setzt du bei der Anmeldung zurück.
      </p>
      {fehler === 'anmeldung' && <div className="alert error">Die Anmeldung ist fehlgeschlagen. Bitte versuche es erneut.</div>}
      <a href="/auth/login" className="button full">
        Anmelden oder registrieren
      </a>
    </div>
  )
}

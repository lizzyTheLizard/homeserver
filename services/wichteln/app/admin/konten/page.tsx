import Link from 'next/link'
import { requireAdmin } from '@/lib/session'
import { listAccounts } from '@/lib/store'
import { getDb } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function AccountsPage() {
  await requireAdmin()
  const accounts = await listAccounts(await getDb())

  return (
    <>
      <Link href="/admin" className="small">
        ← Alle Gruppen
      </Link>
      <h1>Konten</h1>

      <section className="card">
        {accounts.length === 0 ? (
          <p className="muted">Noch keine Konten vorhanden.</p>
        ) : (
          <ul className="list">
            {accounts.map(account => (
              <li key={account.id}>
                <div className="participant">
                  <strong>{account.name}</strong>
                  <span className="muted small">
                    {account.legacy ? 'Altes Konto (ohne Anmeldung) · ' : ''}
                    {account.email ? `${account.email} · ` : ''}
                    {account.groups.length > 0 ? account.groups.join(', ') : 'Keiner Gruppe zugeordnet'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        {accounts.some(account => account.legacy) && (
          <p className="muted small">
            Alte Konten stammen aus der Zeit vor der zentralen Anmeldung. Man kann sich nicht mehr darin anmelden; wer teilnehmen will, meldet sich neu an und
            wird über den Einladungslink erneut zur Gruppe hinzugefügt.
          </p>
        )}
      </section>
    </>
  )
}

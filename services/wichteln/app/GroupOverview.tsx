import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { listAccountGroups, listOwnedGroups } from '@/lib/store'
import type { Account } from '@/lib/store'
import { getDb } from '@/lib/db'
import { changePasswordPath } from '@/lib/continuePath'
import { logout } from './actions'
import { ButtonLink } from './ButtonLink'
import { CreateGroupForm } from './components'
import { createOwnedGroup } from './verwaltung/actions'

export async function GroupOverview({ account }: { account: Account }): Promise<ReactNode> {
  if (account.mustChangePassword) redirect(changePasswordPath('/'))
  const db = await getDb()
  const groups = await listAccountGroups(db, account.id)
  const owned = await listOwnedGroups(db, account.id)

  return (
    <>
      <div className="row">
        <h1>Hallo {account.name}!</h1>
        <div className="actions">
          <ButtonLink href="/passwort">Passwort ändern</ButtonLink>
          <form action={logout}>
            <button type="submit" className="secondary">
              Abmelden
            </button>
          </form>
        </div>
      </div>

      <section className="card">
        <h2>Deine Gruppen</h2>
        {groups.length === 0 ? (
          <p className="muted">
            Du nimmst noch an keiner Gruppe teil. Öffne den Einladungslink, den du erhalten hast, um einer Gruppe beizutreten, oder erstelle unten eine eigene
            Gruppe.
          </p>
        ) : (
          <ul className="list">
            {groups.map(g => (
              <li key={g.id}>
                <Link href={`/gruppen/${g.id}`}>
                  <strong>{g.name}</strong>
                </Link>
                <ButtonLink href={`/gruppen/${g.id}`}>Öffnen</ButtonLink>
              </li>
            ))}
          </ul>
        )}
      </section>

      {owned.length > 0 && (
        <section className="card">
          <h2>Von dir verwaltete Gruppen</h2>
          <ul className="list">
            {owned.map(g => (
              <li key={g.id}>
                <Link href={`/verwaltung/${g.id}`}>
                  <strong>{g.name}</strong>
                </Link>
                <ButtonLink href={`/verwaltung/${g.id}`}>Verwalten</ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2>Neue Gruppe erstellen</h2>
        <p className="muted">
          Hier erstellst du deine eigene Wichtel-Gruppe, zum Beispiel für dein Team oder deine Familie. Du verwaltest sie selbst: Du lädst die Teilnehmenden
          über einen Einladungslink ein und startest die Auswahlphase, sobald alle ihren Wunsch eingetragen haben. Ob du selbst mitwichtelst, entscheidest du
          später auf der Verwaltungsseite.
        </p>
        <CreateGroupForm action={createOwnedGroup} />
      </section>
    </>
  )
}

import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getAccount, getGroupByInviteToken, joinGroup } from '@/lib/store'
import type { Account, Group } from '@/lib/store'
import { getDb, withTransaction } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const db = await getDb()
  const group = await getGroupByInviteToken(db, token)
  if (!group) notFound()

  const s = await getSession()
  const account = s ? await getAccount(db, s.accountId) : null
  if (account) return <SignedInInvite group={group} account={account} />

  const signIn = `/auth/login?weiter=${encodeURIComponent(`/g/${group.inviteToken}`)}`
  return (
    <div className="login stack">
      <div>
        <h1>{group.name}</h1>
        <p className="muted">Du wurdest zum Wichteln eingeladen. Melde dich an oder registriere dich, um dieser Gruppe beizutreten.</p>
      </div>

      <section className="card">
        {group.phase === 'wishes' ? (
          <>
            <p className="muted small">
              Du hast schon ein Konto, auch aus einer anderen Gruppe? Melde dich damit an. Neu hier? Registriere dich mit Benutzername, E-Mail-Adresse und
              Passwort; damit meldest du dich auch in allen weiteren Gruppen an.
            </p>
            <a href={signIn} className="button full">
              Anmelden oder registrieren
            </a>
          </>
        ) : (
          <>
            <div className="alert error">Die Auswahlphase hat bereits begonnen. Ein Beitritt ist nicht mehr möglich.</div>
            <a href={signIn} className="button secondary full">
              Anmelden
            </a>
          </>
        )}
      </section>
    </div>
  )
}

/** Joins the signed-in account during the wish phase (idempotent) and opens the group. */
async function SignedInInvite({ group, account }: { group: Group; account: Account }) {
  const joined = await withTransaction(async db => joinGroup(db, group.id, account.id))
  if (joined.ok) redirect(`/gruppen/${group.id}`)

  return (
    <div className="card login">
      <h1>{group.name}</h1>
      <div className="alert error">{joined.error}</div>
      <p>
        <Link href="/">Zu deinen Gruppen</Link>
      </p>
    </div>
  )
}

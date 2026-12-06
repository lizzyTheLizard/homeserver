import Link from 'next/link'
import type { ReactNode } from 'react'

export function ButtonLink({ href, children }: { href: string; children: ReactNode }): ReactNode {
  return (
    <Link href={href} className="button secondary">
      {children}
    </Link>
  )
}

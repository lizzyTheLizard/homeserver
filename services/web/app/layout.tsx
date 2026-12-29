import { Header } from './shared/_components/Header'
import { PwaManager } from './shared/_components/PwaManager'
import { SidebarContainer } from './shared/_components/sidebar/SidebarContainer'
import { config } from './shared/config'
import { getMenuUserName, getUserSession } from './shared/auth/auth'

export const metadata = {
  title: 'Gutschi.site',
}

export const viewport = {
  initialScale: 1,
  interactiveWidget: 'resizes-content',
  width: 'device-width',
}

export default async function RootLayout({ children }: React.PropsWithChildren) {
  const user = await getUserSession()
  const userName = await getMenuUserName()
  const accountUrl = new URL(config.OIDC.ISSUER).origin
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <link rel="stylesheet" href="/global.css" />
        <PwaManager />
        <Header accessibleApplications={user?.applications ?? []} accountUrl={accountUrl} userName={userName} />
        <SidebarContainer>{children}</SidebarContainer>
      </body>
    </html>
  )
}

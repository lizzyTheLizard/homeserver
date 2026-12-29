import { ErrorPage } from '@/app/shared/_components/ErrorPage'
import { serverPageFunction } from '@/app/shared/_helper/PageFunction'

export const metadata = {
  title: 'Gutschi.site - Auth Error',
}

export default async function Page({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams
  return serverPageFunction(metadata.title, () =>
    reason === 'forbidden' ? (
      <ErrorPage name="Access Not Allowed" message="Your account is not allowed to use this application. Ask an administrator for access." />
    ) : (
      <ErrorPage name="Authentication Failed" message="The authentication process failed. Please try again." />
    ),
  )
}

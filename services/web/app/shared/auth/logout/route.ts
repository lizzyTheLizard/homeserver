import { config } from '@/app/shared/config'
import { logger } from '@/app/shared/logger'
import { logout } from '../auth'
import { redirect } from 'next/navigation'

export async function GET() {
  let endSessionUrl: URL
  try {
    endSessionUrl = await logout()
  } catch (error) {
    logger.warn('Error during logout', error)
    return redirect(`${config.APP_URL}/shared/auth/error`)
  }
  return redirect(endSessionUrl.href)
}

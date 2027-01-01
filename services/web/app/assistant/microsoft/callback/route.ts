import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { config } from '@/app/shared/config'
import { getActualUrl } from '@/app/shared/_helper/UrlHelper'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { handleMicrosoftLoginCallback } from '@/app/assistant/_external/microsoft-graph'
import { logger } from '@/app/shared/logger'

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUserSession('assistant')
  try {
    await handleMicrosoftLoginCallback(user, getActualUrl(request))
    return NextResponse.redirect(`${config.APP_URL}/assistant/microsoft`)
  } catch (error) {
    logger.warn('Error during Microsoft consent callback', error)
    return NextResponse.redirect(`${config.APP_URL}/assistant/microsoft?error=microsoft_callback_failed`)
  }
}

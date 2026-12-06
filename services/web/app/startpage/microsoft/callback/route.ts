import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { config } from '@/app/shared/config'
import { getActualUrl } from '@/app/shared/_helper/UrlHelper'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { handleMicrosoftLoginCallback } from '../_external/graph'
import { logger } from '@/app/shared/logger'

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUserSession('startpage')
  try {
    await handleMicrosoftLoginCallback(user, getActualUrl(request))
    return NextResponse.redirect(`${config.APP_URL}/startpage/microsoft`)
  } catch (error) {
    logger.warn('Error during Microsoft consent callback', error)
    return NextResponse.redirect(`${config.APP_URL}/startpage/microsoft?error=microsoft_callback_failed`)
  }
}

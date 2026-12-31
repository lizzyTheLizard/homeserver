'use server'
import { toResponse } from '@/app/shared/_helper/ActionResponse'
import type { ActionResponse } from '@/app/shared/_helper/ActionResponse'
import type { SerializedMessageFull } from './_external/mail'
import type { MicrosoftConnectionStatus, MicrosoftStatus } from './_external/status'
import { readMicrosoftConnectionStatus, readMicrosoftMessage, readMicrosoftStatus } from './_external/status'
import { config } from '@/app/shared/config'
import { deleteMicrosoftToken } from '../_external/microsoft-token'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { getLoginRedirectUrl } from '../_external/microsoft-graph'
import { logger } from '@/app/shared/logger'
import { transactional } from '@/app/shared/_external/db/access'

const MICROSOFT_CALLBACK_PATH = '/assistant/microsoft/callback'

export async function loadMicrosoftStatus(): Promise<MicrosoftStatus> {
  const user = await getAuthenticatedUserSession('assistant')
  return logFailure('read the Microsoft status', async () => readMicrosoftStatus(user))
}

export async function checkMicrosoftStatus(): Promise<MicrosoftConnectionStatus> {
  const user = await getAuthenticatedUserSession('assistant')
  return logFailure('check the Microsoft status', async () => readMicrosoftConnectionStatus(user))
}

export async function loadMessage(messageId: string): Promise<SerializedMessageFull | undefined> {
  const user = await getAuthenticatedUserSession('assistant')
  return logFailure('load a Microsoft message', async () => readMicrosoftMessage(user, messageId))
}

export async function connectMicrosoft(): Promise<ActionResponse<string>> {
  await getAuthenticatedUserSession('assistant')
  const callbackUrl = config.APP_URL + MICROSOFT_CALLBACK_PATH
  return toResponse(logFailure('build the Microsoft login URL', async () => (await getLoginRedirectUrl(callbackUrl)).href))
}

export async function disconnectMicrosoft(): Promise<ActionResponse<void>> {
  const user = await getAuthenticatedUserSession('assistant')
  return toResponse(
    logFailure('disconnect Microsoft', async () =>
      transactional(async db => {
        await deleteMicrosoftToken(db, user.email)
      }),
    ),
  )
}

async function logFailure<T>(action: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error: unknown) {
    logger.warn(`Could not ${action}: ${error instanceof Error ? error.message : String(error)}`)
    throw error
  }
}

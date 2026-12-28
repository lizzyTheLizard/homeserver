'use client'
import { connectMicrosoft, disconnectMicrosoft } from '../server'
import { ActionButton } from '@/app/shared/_components/ActionButton'
import { Button } from '@/app/shared/_components/form/Button'
import { LoadingSpinner } from '@/app/shared/_components/LoadingSpinner'
import type { MicrosoftUserInfo } from '@/app/startpage/microsoft/_external/types'
import styles from './MicrosoftUserInfo.module.css'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'

interface MicrosoftUserInfoParam {
  connected: boolean
  userInfo?: MicrosoftUserInfo
}

export function MicrosoftUserInfo({ connected, userInfo }: MicrosoftUserInfoParam) {
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | undefined>(searchParams.get('error') ?? undefined)
  const [loading, setLoading] = useState(false)
  const [disconnectError, setDisconnectError] = useState<string | undefined>(undefined)

  async function handleConnect() {
    setLoading(true)
    setError(undefined)
    const result = await connectMicrosoft()
    if (!result.success) {
      setError(result.error)
      setLoading(false)
      return
    }
    window.location.href = result.data
  }

  async function handleDisconnect() {
    setLoading(true)
    setDisconnectError(undefined)
    const result = await disconnectMicrosoft()
    if (!result.success) {
      setDisconnectError(result.error)
      setLoading(false)
      return
    }
    window.location.reload()
  }

  if (loading) return <LoadingSpinner />

  if (!connected) {
    return (
      <div className={styles.container}>
        <div className={styles.status}>Not connected</div>
        <p className={styles.description}>
          Connect your Microsoft account to access Outlook emails, search your archive, and send messages from the AI assistant.
        </p>
        {error && <div className={styles.error}>{error}</div>}
        <Button onClick={() => handleConnect()} type="button" className={styles.button}>
          Connect Microsoft Account
        </Button>
      </div>
    )
  }

  return (
    <>
      {disconnectError && (
        <div className={styles.error} role="alert">
          Disconnecting failed: {disconnectError}
        </div>
      )}
      <ActionButton
        onClick={() => {
          void handleDisconnect()
        }}
      >
        Disconnect ({userInfo?.mail ?? 'Unknown'})
      </ActionButton>
    </>
  )
}

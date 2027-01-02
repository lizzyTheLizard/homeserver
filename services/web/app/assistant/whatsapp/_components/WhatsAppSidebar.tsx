'use client'
import type { Chat, Message } from '@/app/assistant/_external/waha-types'
import { archiveChat, loadMessages, sendChatMessage } from '../server'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/app/shared/_components/form/Button'
import { LoadingSpinner } from '@/app/shared/_components/LoadingSpinner'
import { MessageBubble } from './MessageBubble'
import { Sidebar } from '@/app/shared/_components/sidebar/Sidebar'
import styles from './WhatsAppSidebar.module.css'

interface WhatsAppSidebarProps {
  selectedChat: Chat | null
  sidebarId: string
  onArchivedChange: (chatId: string, archived: boolean) => void
  onMessageSent: () => void
}

const RELOAD_DELAY_MS = 1500

export function WhatsAppSidebar({ selectedChat, sidebarId, onArchivedChange, onMessageSent }: WhatsAppSidebarProps) {
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [messagesLoading, setMessagesLoading] = useState(Boolean(selectedChat))
  const [archiveLoading, setArchiveLoading] = useState(false)
  const [sendLoading, setSendLoading] = useState(false)
  const [actionError, setActionError] = useState<string | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | undefined>(undefined)
  const [messageText, setMessageText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selectedChat) return
    void loadMessages(selectedChat.id)
      .then(result => {
        if (result.success) setMessages(result.data)
        else setLoadError(result.error)
      })
      .finally(() => {
        setMessagesLoading(false)
      })
  }, [selectedChat])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    // We want to scroll whenever the message changes even if this is not an actual dependency
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [messages])

  async function handleArchive() {
    if (!selectedChat) return
    setArchiveLoading(true)
    setActionError(undefined)
    const result = await archiveChat(selectedChat.id, !selectedChat.isArchived)
    setArchiveLoading(false)
    if (!result.success) {
      setActionError(result.error)
      return
    }
    reloadMessages(selectedChat.id)
    onArchivedChange(selectedChat.id, !selectedChat.isArchived)
  }

  async function handleSendMessage() {
    if (!selectedChat || !messageText.trim()) return
    setSendLoading(true)
    setActionError(undefined)
    const result = await sendChatMessage(selectedChat.id, messageText.trim())
    setSendLoading(false)
    if (!result.success) {
      setActionError(result.error)
      return
    }
    setMessageText('')
    reloadMessages(selectedChat.id)
    onMessageSent()
  }

  // WAHA can take a moment to list a new message, so read again shortly after
  function reloadMessages(chatId: string) {
    void loadMessages(chatId).then(showReloaded)
    setTimeout(() => {
      void loadMessages(chatId).then(showReloaded)
    }, RELOAD_DELAY_MS)
  }

  function showReloaded(result: Awaited<ReturnType<typeof loadMessages>>) {
    if (result.success) setMessages(result.data)
    setLoadError(result.success ? undefined : result.error)
  }

  return (
    <Sidebar id={sidebarId} title={selectedChat?.name ?? ''} type="Chat" noDelete>
      {selectedChat ? (
        <div className={styles.sidebarWrapper}>
          <div className={styles.messagesScroll} ref={scrollRef}>
            {messagesLoading && <LoadingSpinner text="Loading messages..." />}
            {!messagesLoading && messages?.length === 0 && <p>No messages yet.</p>}
            {!messagesLoading && messages?.map(msg => <MessageBubble key={msg.id} message={msg} />)}
          </div>
          <div className={styles.sidebarActions}>
            {loadError && <div className="error">{loadError}</div>}
            {actionError && <div className="error">{actionError}</div>}
            <div className={styles.sidebarActionRow}>
              <Button
                variant="secondary"
                type="button"
                disabled={archiveLoading}
                onClick={() => {
                  void handleArchive()
                }}
              >
                {archiveLoading ? (selectedChat.isArchived ? 'Unarchiving...' : 'Archiving...') : selectedChat.isArchived ? 'Unarchive' : 'Archive'}
              </Button>
            </div>
            <div className={styles.sidebarMessageForm}>
              <textarea
                className={styles.sidebarTextarea}
                value={messageText}
                onChange={e => {
                  setMessageText(e.target.value)
                }}
                placeholder="Type a message..."
                rows={3}
              />
              <Button
                variant="primary"
                type="button"
                disabled={sendLoading || !messageText.trim()}
                onClick={() => {
                  void handleSendMessage()
                }}
              >
                {sendLoading ? 'Sending...' : 'Send'}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {messagesLoading && <LoadingSpinner text="Loading messages..." />}
          {!messagesLoading && messages?.length === 0 && <p>No messages yet.</p>}
          {!messagesLoading && messages?.map(msg => <MessageBubble key={msg.id} message={msg} />)}
        </>
      )}
    </Sidebar>
  )
}

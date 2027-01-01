'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai'
import type { UIMessage } from 'ai'
import { useState } from 'react'
import { z } from 'zod'
import { denyPendingApprovals } from '../../_helper/uimessages.helpers'
import { getLocation } from '../../../_tools/location'
import { namesById, toolCallProps } from './toolCall'
import { ChatInput } from './ChatInput'
import { ChatMessageBubble } from './ChatMessageBubble'
import { ChatMessageList } from './ChatMessageList'
import { ChatToolCall } from './ChatToolCall'

export function Chat({ chatId, initialMessages }: { chatId: string; initialMessages: UIMessage[] }) {
  const [input, setInput] = useState('')
  const { messages, setMessages, sendMessage, addToolApprovalResponse, status, error } = useChat({
    id: chatId,
    messages: initialMessages,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    transport,
  })
  const working = status === 'submitted' || status === 'streaming'
  const names = namesById(messages)

  function submit() {
    setInput('')
    // A new message instead of a decision denies what is waiting; the server does the same with its copy
    setMessages(denyPendingApprovals)
    void sendMessage({ text: input.trim() })
  }

  function decide(id: string, approved: boolean) {
    void addToolApprovalResponse({ approved, id })
  }

  return (
    <>
      <ChatMessageList
        placeholder={messages.length === 0 ? 'The assistant is ready. What can I do for you?' : undefined}
        working={working}
        error={error ? errorText(error) : undefined}
        followKey={messages.length}
      >
        {messages.flatMap(message =>
          message.parts.map((part, index) => {
            const key = `${message.id}_${index.toString()}`
            if (part.type === 'text') return <ChatMessageBubble key={key} role={message.role === 'user' ? 'user' : 'assistant'} text={part.text} />
            if (!isToolUIPart(part)) return null
            const approvalId = part.state === 'approval-requested' ? part.approval.id : undefined
            return (
              <ChatToolCall
                key={key}
                {...toolCallProps(part, names)}
                onApprove={approvalId ? () => decide(approvalId, true) : undefined}
                onDeny={approvalId ? () => decide(approvalId, false) : undefined}
              />
            )
          }),
        )}
      </ChatMessageList>
      <ChatInput value={input} onChange={setInput} onSubmit={submit} disabled={working} />
    </>
  )
}

const transport = new DefaultChatTransport<UIMessage>({
  api: '/assistant/chat/api',
  // Lets an expired session be answered with 401 instead of a redirect to the sign-in
  headers: { 'x-requested-with': 'XMLHttpRequest' },
  prepareSendMessagesRequest: ({ id, messages }) => ({ body: requestBody(id, messages, getLocation()) }),
})

const refusalSchema = z.object({ error: z.string() })

/** Only the new message or the approval decisions are sent, the history is kept by the server. */
function requestBody(chatId: string, messages: UIMessage[], location: { lat: number; lon: number }) {
  const last = messages.at(-1)
  if (last?.role === 'user') return { chatId, location, message: last.parts.map(part => (part.type === 'text' ? part.text : '')).join('') }
  const approvals = (last?.parts ?? []).flatMap(part =>
    isToolUIPart(part) && part.state === 'approval-responded' ? [{ approvalId: part.approval.id, approved: part.approval.approved }] : [],
  )
  return { approvals, chatId, location }
}

// The server refuses with {"error": "..."}, a failing model reports plain text
function errorText(error: Error): string {
  try {
    return refusalSchema.parse(JSON.parse(error.message)).error
  } catch {
    return error.message
  }
}

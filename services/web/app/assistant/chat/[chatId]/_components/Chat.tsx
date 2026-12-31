'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai'
import type { UIMessage } from 'ai'
import { useState } from 'react'
import { z } from 'zod'
import { getLocation } from '../../../_tools/location'
import { requestBody } from './requestBody'
import { namesById, toolCallProps } from './toolCall'
import { ChatInput } from '@/app/shared/_components/chat/ChatInput'
import { ChatMessageBubble } from '@/app/shared/_components/chat/ChatMessageBubble'
import { ChatMessageList } from '@/app/shared/_components/chat/ChatMessageList'
import { ChatToolCall } from '@/app/shared/_components/chat/ChatToolCall'

export function Chat({ chatId, initialMessages }: { chatId: string; initialMessages: UIMessage[] }) {
  const [input, setInput] = useState('')
  const { messages, sendMessage, addToolApprovalResponse, status, error } = useChat({
    id: chatId,
    messages: initialMessages,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    transport,
  })
  const working = status === 'submitted' || status === 'streaming'
  const pending = messages.at(-1)?.parts.some(part => isToolUIPart(part) && part.state === 'approval-requested') ?? false
  const names = namesById(messages)

  function submit() {
    setInput('')
    void sendMessage({ text: input.trim() })
  }

  function decide(id: string, approved: boolean) {
    void addToolApprovalResponse({ approved, id })
  }

  return (
    <>
      <ChatMessageList working={working} error={error ? errorText(error) : undefined} followKey={messages.length}>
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
      <ChatInput value={input} onChange={setInput} onSubmit={submit} disabled={working || pending} />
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

// The server refuses with {"error": "..."}, a failing model reports plain text
function errorText(error: Error): string {
  try {
    return refusalSchema.parse(JSON.parse(error.message)).error
  } catch {
    return error.message
  }
}

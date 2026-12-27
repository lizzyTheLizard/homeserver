'use client'

import type { ChatState } from '@/app/shared/_components/chat/AiChatState'
import { z } from 'zod'

export type { ChatState } from '@/app/shared/_components/chat/AiChatState'

const CHAT_URL = '/startpage/assistant/chat'
const STALL_TIMEOUT_MS = 15000
const GONE = 410

type Request = { type: 'start'; initialContext: { location: { lat: number; lon: number } } } | { type: 'message'; uuid: string; message: string }

/**
 * Talks to the chat endpoint: every user message is one POST whose response
 * streams the assistant's events as newline-delimited JSON.
 */
export class AiChatConnection {
  #conversationId: string | undefined
  #messageBuffer = ''
  #stallTimer: NodeJS.Timeout | undefined
  #abort: AbortController | undefined
  #finished = false
  #terminated = false

  public onNewMessage: (message: string) => void = noop
  public onNewActions: (actions: string[]) => void = noop
  public onStateChange: (state: ChatState) => void = noop
  public onIncomingMessageChange: (message: string) => void = noop

  public constructor(private readonly initialContext: { location: { lat: number; lon: number } }) {}

  public start(): void {
    this.onStateChange({ type: 'connecting' })
    void this.run({ initialContext: this.initialContext, type: 'start' })
  }

  public sendMessage(message: string): void {
    if (!this.#conversationId) return
    this.onStateChange({ stalled: false, type: 'waiting-for-response' })
    void this.run({ message, type: 'message', uuid: this.#conversationId })
  }

  public terminate(): void {
    this.#terminated = true
    this.#abort?.abort()
    this.clearStalledTimer()
  }

  private async run(request: Request): Promise<void> {
    this.#messageBuffer = ''
    this.#finished = false
    try {
      const response = await this.fetch(request)
      if (response.status === GONE) this.onGone()
      else await this.readEvents(response.body)
      if (!this.#finished) throw new Error('The answer was interrupted')
    } catch (error: unknown) {
      if (this.#terminated) return
      this.onError(error instanceof Error ? error : new Error(String(error)))
    }
  }

  private async fetch(request: Request): Promise<Response> {
    this.clearStalledTimer(request.type === 'message')
    this.#abort = new AbortController()
    try {
      const response = await fetch(CHAT_URL, {
        body: JSON.stringify(request),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
        signal: this.#abort.signal,
      })
      if (response.status === GONE) return response
      if (!response.ok) throw new Error(`Chat request failed with status ${response.status.toString()}`)
      return response
    } finally {
      this.clearStalledTimer()
    }
  }

  private async readEvents(body: ReadableStream<Uint8Array> | null) {
    if (!body) throw new Error(`Chat request failed without body}`)
    const reader = body.getReader()
    const decoder = new TextDecoder()
    let pending = ''
    // Chunks of one stream must be read in order, so awaiting inside the loop is intended
    // oxlint-disable-next-line eslint/no-await-in-loop
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      pending += decoder.decode(chunk.value, { stream: true })
      const lines = pending.split('\n')
      pending = lines.pop() ?? ''
      for (const line of lines) if (line.trim()) this.handleEvent(line)
    }
    if (pending.trim()) this.handleEvent(pending)
  }

  private handleEvent(raw: string) {
    if (this.#terminated) return
    const data = eventSchema.parse(JSON.parse(raw))
    if (data.type === 'initialized') this.#conversationId = data.uuid
    else if (data.type === 'stream_response') this.onStreamResponse(data.chunk)
    else if (data.type === 'tool_call') this.onToolCall()
    else if (data.type === 'finished_response') this.onFinishedResponse()
    else if (data.type === 'got_actions') this.onGotActions(data.actions)
    else this.onError(new Error(data.message))
    // Only a running answer can stall, so the event which ends it must not restart the timer
    this.clearStalledTimer(!this.#finished)
  }

  private onStreamResponse(chunk: string) {
    this.#messageBuffer += chunk
    this.onIncomingMessageChange(this.#messageBuffer)
    this.onStateChange({ stalled: false, type: 'waiting-for-response' })
  }

  private onToolCall() {
    this.#messageBuffer = ''
    this.onIncomingMessageChange(this.#messageBuffer)
    this.onStateChange({ stalled: false, type: 'waiting-for-response' })
  }

  private onFinishedResponse() {
    this.onNewMessage(this.#messageBuffer)
    this.#messageBuffer = ''
    this.onIncomingMessageChange(this.#messageBuffer)
  }

  private onGotActions(actions: string[]) {
    this.#finished = true
    this.onNewActions(actions)
    this.onStateChange({ type: 'ready' })
  }

  private onGone() {
    // oxlint-disable-next-line eslint/no-console This runs in the browser and we need to log to console
    console.warn('Conversation is gone on the server, must restart')
    this.#conversationId = undefined
    this.#finished = true
    this.onStateChange({ type: 'reconnect-impossible' })
  }

  private onError(error: Error) {
    // oxlint-disable-next-line eslint/no-console This runs in the browser and we need to log to console
    console.warn('Chat request failed', error)
    this.#finished = true
    this.clearStalledTimer()
    this.#messageBuffer = ''
    this.onIncomingMessageChange(this.#messageBuffer)
    // Without a conversation the start itself failed and there is nothing to resend to
    this.onStateChange(this.#conversationId ? { type: 'ready' } : { type: 'reconnect-impossible' })
    this.onNewMessage('Something went wrong while contacting the assistant. Please try again.')
  }

  private clearStalledTimer(restart = false) {
    if (this.#stallTimer) clearTimeout(this.#stallTimer)
    this.#stallTimer = undefined
    if (!restart) return
    this.#stallTimer = setTimeout(() => {
      this.onStateChange({ stalled: true, type: 'waiting-for-response' })
    }, STALL_TIMEOUT_MS)
  }
}

const eventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('initialized'), uuid: z.string() }),
  z.object({ chunk: z.string(), type: z.literal('stream_response') }),
  z.object({ type: z.literal('tool_call') }),
  z.object({ type: z.literal('finished_response') }),
  z.object({ actions: z.array(z.string()), type: z.literal('got_actions') }),
  z.object({ message: z.string(), type: z.literal('error') }),
])

function noop(): void {
  /* Empty */
}

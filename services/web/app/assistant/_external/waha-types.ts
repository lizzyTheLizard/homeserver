export type SyncStatus = { type: 'needAuth'; qr: string } | { type: 'connected' } | { type: 'starting' } | { type: 'closed' }

export interface Message {
  id: string
  fromMe: boolean
  fromName: string
  content: string
  messageTimestamp: string
}

export interface Chat {
  id: string
  name: string
  isArchived: boolean
  isGroup: boolean
  lastMessageTimestamp: string
}

export interface Contact {
  id: string
  name: string
}

export interface LidMapping {
  lid: string
  pn: string
}

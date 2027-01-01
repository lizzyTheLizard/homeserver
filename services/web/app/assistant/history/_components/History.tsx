'use client'
import { dateColumn, textColumn } from '@/app/shared/_components/table/DataTableColumnBuilders'
import { DataTable } from '@/app/shared/_components/table/DataTable'
import { DateTime } from '@/app/shared/_components/DateTime'
import type { ChatSummary } from '../../_data/Message'
import type { ReactNode } from 'react'
import style from './History.module.css'
import { useRouter } from 'next/navigation'

const columns = [textColumn('title', { header: 'Title' }), dateColumn('updated_at', { header: 'Last Activity' })]

export function History({ chats }: { chats: ChatSummary[] }) {
  const router = useRouter()

  function openChat(chat: ChatSummary) {
    router.push(`/assistant/chat/${chat.id}`)
  }

  function renderMobile(chat: ChatSummary): ReactNode {
    return (
      <div key={chat.id} className={style.mobileItem} onClick={() => openChat(chat)}>
        <div className={style.mobileTitle}>{chat.title}</div>
        <div className={style.mobileMeta}>
          <DateTime date={chat.updated_at} oneLine />
        </div>
      </div>
    )
  }

  return (
    <DataTable
      columns={columns}
      data={chats}
      initialSortingOrder={[{ direction: 'DESC', key: 'updated_at' }]}
      searchLabel="Search history…"
      onRowClick={openChat}
      renderMobile={renderMobile}
    />
  )
}

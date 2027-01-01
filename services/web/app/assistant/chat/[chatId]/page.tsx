import { notFound } from 'next/navigation'
import { Chat } from './_components/Chat'
import { loadChat } from './server'
import { serverPageFunction } from '@/app/shared/_helper/PageFunction'
import styles from './page.module.css'

export const metadata = {
  title: 'Assistant',
}

export default async function Page({ params }: { params: Promise<{ chatId: string }> }) {
  return serverPageFunction(metadata.title, async () => {
    const { chatId } = await params
    const messages = await loadChat(chatId)
    if (!messages) notFound()
    return (
      <main className={styles.main}>
        <Chat key={chatId} chatId={chatId} initialMessages={messages} />
      </main>
    )
  })
}

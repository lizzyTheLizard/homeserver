import { redirect } from 'next/navigation'
import { createNewChat } from './server'

export const metadata = {
  title: 'Assistant',
}

export default async function Page() {
  const id = await createNewChat()
  redirect(`/assistant/chat/${id}`)
}

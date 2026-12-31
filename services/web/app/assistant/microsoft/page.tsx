import { ActionTitle } from '@/app/shared/_components/ActionTitle'
import { MicrosoftCalendar } from './_components/MicrosoftCalendar'
import { MicrosoftMail } from './_components/MicrosoftMail'
import { MicrosoftProblems } from './_components/MicrosoftProblems'
import { MicrosoftTodo } from './_components/MicrosoftTodo'
import { MicrosoftUserInfo } from './_components/MicrosoftUserInfo'
import { MicrosoftWaitForConnection } from './_components/MicrosoftWaitForConnection'
import { loadMicrosoftStatus } from './server'
import { serverPageFunction } from '@/app/shared/_helper/PageFunction'

export const metadata = {
  title: 'Assistant - Microsoft',
}

export default async function Page() {
  return serverPageFunction(metadata.title, async () => {
    const status = await loadMicrosoftStatus()
    const allConnected = status.mailStatus === 'connected' && status.todoStatus === 'connected' && status.calendarStatus === 'connected'
    return (
      <main>
        <ActionTitle>
          <h1>Microsoft</h1>
        </ActionTitle>
        {allConnected && (
          <>
            <MicrosoftProblems problems={status.problems} />
            <MicrosoftMail messages={status.messages} />
            <MicrosoftTodo todos={status.todos} />
            <MicrosoftCalendar events={status.events} />
          </>
        )}
        {status.connected && !allConnected && (
          <MicrosoftWaitForConnection
            initialMailStatus={status.mailStatus}
            initialTodoStatus={status.todoStatus}
            initialCalendarStatus={status.calendarStatus}
            initialProblems={status.problems}
          />
        )}
        <MicrosoftUserInfo connected={status.connected} userInfo={status.userInfo} />
      </main>
    )
  })
}

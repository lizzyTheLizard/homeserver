import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, mocked, within } from 'storybook/test'
import { MicrosoftWaitForConnection } from './MicrosoftWaitForConnection'
import { checkMicrosoftStatus } from '../server'

const problems = [{ area: 'calendar' as const, id: '1', kind: 'sync' as const, message: 'Reading from Microsoft failed: Service unavailable' }]

const meta = {
  component: MicrosoftWaitForConnection,
  title: 'StartPage/MicrosoftWaitForConnection',
} satisfies Meta<typeof MicrosoftWaitForConnection>
export default meta

export const FailedConnection: StoryObj<typeof meta> = {
  args: { initialCalendarStatus: 'error', initialMailStatus: 'connected', initialProblems: problems, initialTodoStatus: 'connected' },
  beforeEach: () => {
    mocked(checkMicrosoftStatus).mockResolvedValue({ calendarStatus: 'error', mailStatus: 'connected', problems, todoStatus: 'connected' })
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/Failed to connect/)).toBeVisible()
    await expect(canvas.getByText('Calendar: Reading from Microsoft failed: Service unavailable')).toBeVisible()
  },
}

export const Connecting: StoryObj<typeof meta> = {
  args: { initialCalendarStatus: 'connecting', initialMailStatus: 'connected', initialProblems: problems, initialTodoStatus: 'connected' },
  beforeEach: () => {
    mocked(checkMicrosoftStatus).mockResolvedValue({ calendarStatus: 'connecting', mailStatus: 'connected', problems, todoStatus: 'connected' })
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Connecting to Microsoft...')).toBeInTheDocument()
    await expect(canvas.queryByRole('alert')).toBeNull()
  },
}

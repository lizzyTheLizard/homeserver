import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'
import { MicrosoftProblems } from './MicrosoftProblems'

const meta = {
  component: MicrosoftProblems,
  title: 'StartPage/MicrosoftProblems',
} satisfies Meta<typeof MicrosoftProblems>
export default meta

export const NoProblem: StoryObj<typeof meta> = {
  args: { problems: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('alert')).toBeNull()
  },
}

export const SeveralProblems: StoryObj<typeof meta> = {
  args: {
    problems: [
      { area: 'calendar', id: '1', kind: 'unreadable', message: '"Standup" could not be read' },
      { area: 'mail', id: '2', kind: 'sync', message: 'Reading from Microsoft failed: Service unavailable' },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Calendar: "Standup" could not be read')).toBeVisible()
    await expect(canvas.getByText('Mail: Reading from Microsoft failed: Service unavailable')).toBeVisible()
  },
}

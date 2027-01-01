import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { getRouter } from '@storybook/nextjs-vite/navigation.mock'
import { expect, userEvent, within } from 'storybook/test'
import { History } from './History'

const meta = {
  args: {
    chats: [
      { id: 'c1', title: 'What is on my calendar today?', updated_at: '2026-12-31 09:15:00+00' },
      { id: 'c2', title: `Summarise ${'x'.repeat(90)}`, updated_at: '2026-12-20 18:00:00+00' },
    ],
  },
  component: History,
  parameters: { nextjs: { appDirectory: true } },
  tags: ['autodocs'],
  title: 'Assistant/History',
} satisfies Meta<typeof History>

export default meta
type Story = StoryObj<typeof meta>

export const Desktop: Story = {
  play: async ({ canvasElement }) => {
    const table = within(within(canvasElement).getByRole('table'))
    await userEvent.click(table.getByText('What is on my calendar today?'))
    await expect(getRouter().push).toHaveBeenCalledWith('/assistant/chat/c1')
  },
}

export const Mobile: Story = {
  globals: { viewport: { isRotated: false, value: 'mobile1' } },
  play: async ({ canvasElement }) => {
    const visible = within(canvasElement)
      .getAllByText('What is on my calendar today?')
      .filter(element => element.checkVisibility())
    await expect(visible).toHaveLength(1)
    await userEvent.click(visible[0])
    await expect(getRouter().push).toHaveBeenCalledWith('/assistant/chat/c1')
  },
}

export const Empty: Story = { args: { chats: [] } }

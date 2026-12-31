import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'
import { ChatMessageBubble } from './ChatMessageBubble'

const meta = {
  component: ChatMessageBubble,
  tags: ['autodocs'],
  title: 'Shared/Chat/ChatMessageBubble',
} satisfies Meta<typeof ChatMessageBubble>

export default meta
type Story = StoryObj<typeof meta>

export const User: Story = { args: { role: 'user', text: 'What is on my calendar today?' } }

export const MarkupStaysAsWritten: Story = {
  args: { role: 'assistant', text: '**bold** <b>tag</b>\nsecond line' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/\*\*bold\*\* <b>tag<\/b>/)).toBeVisible()
    await expect(canvasElement.querySelector('b')).toBeNull()
  },
}

export const LongWord: Story = {
  args: { role: 'assistant', text: `https://example.com/${'a'.repeat(300)}` },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth)
  },
}

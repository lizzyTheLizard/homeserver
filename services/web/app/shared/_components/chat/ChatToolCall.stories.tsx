import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ChatToolCall } from './ChatToolCall'

const meta = {
  args: { onApprove: fn(), onDeny: fn(), title: 'Send WhatsApp message' },
  component: ChatToolCall,
  tags: ['autodocs'],
  title: 'Shared/Chat/ChatToolCall',
} satisfies Meta<typeof ChatToolCall>

export default meta
type Story = StoryObj<typeof meta>

const values = [
  { label: 'Chat', value: 'Family (4179000000@c.us)' },
  { label: 'Message', value: `See you at eight.\n${'x'.repeat(200)}` },
]

export const Running: Story = { args: { state: 'running' } }
export const Done: Story = { args: { state: 'done' } }
export const Failed: Story = { args: { error: 'WhatsApp is not connected', state: 'failed' } }
export const Denied: Story = { args: { state: 'denied' } }

export const Approval: Story = {
  args: { state: 'approval', values },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Family (4179000000@c.us)')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Approve' }))
    await expect(args.onApprove).toHaveBeenCalledTimes(1)
    await userEvent.click(canvas.getByRole('button', { name: 'Deny' }))
    await expect(args.onDeny).toHaveBeenCalledTimes(1)
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth)
  },
}

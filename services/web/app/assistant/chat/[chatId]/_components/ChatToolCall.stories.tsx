import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ChatToolCall } from './ChatToolCall'

const call = {
  input: { chatId: '4179000000@c.us', message: `See you at eight.\n${'x'.repeat(200)}` },
  toolCallId: 't1',
  type: 'tool-send_whatsapp_message',
} as const

const meta = {
  args: { names: new Map([['4179000000@c.us', 'Family']]), onApprove: fn(), onDeny: fn() },
  component: ChatToolCall,
  tags: ['autodocs'],
  title: 'Assistant/ChatToolCall',
} satisfies Meta<typeof ChatToolCall>

export default meta
type Story = StoryObj<typeof meta>

export const Running: Story = { args: { part: { ...call, state: 'input-available' } } }
export const Done: Story = { args: { part: { ...call, output: 'sent', state: 'output-available' } } }

export const Failed: Story = {
  args: { part: { ...call, errorText: 'WhatsApp is not connected', state: 'output-error' } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('WhatsApp is not connected')).toBeVisible()
  },
}

export const Denied: Story = {
  args: { part: { ...call, approval: { approved: false, id: 'a1' }, state: 'approval-responded' } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Denied')).toBeVisible()
  },
}

export const Approval: Story = {
  args: { part: { ...call, approval: { id: 'a1' }, state: 'approval-requested' } },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Send WhatsApp message')).toBeVisible()
    await expect(canvas.getByText('Chat id')).toBeVisible()
    await expect(canvas.getByText('Family (4179000000@c.us)')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Approve' }))
    await expect(args.onApprove).toHaveBeenCalledTimes(1)
    await userEvent.click(canvas.getByRole('button', { name: 'Deny' }))
    await expect(args.onDeny).toHaveBeenCalledTimes(1)
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth)
  },
}

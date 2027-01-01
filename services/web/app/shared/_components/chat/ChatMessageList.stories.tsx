import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'
import { ChatMessageBubble } from './ChatMessageBubble'
import { ChatMessageList } from './ChatMessageList'

const meta = {
  args: { children: null },
  component: ChatMessageList,
  decorators: [
    Story => (
      // oxlint-disable-next-line react/forbid-dom-props
      <div style={{ display: 'flex', flexDirection: 'column', height: '300px' }}>
        <Story />
      </div>
    ),
  ],
  tags: ['autodocs'],
  title: 'Shared/Chat/ChatMessageList',
} satisfies Meta<typeof ChatMessageList>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { children: null, placeholder: 'The assistant is ready. What can I do for you?' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/assistant is ready/)).toBeVisible()
  },
}

export const Working: Story = {
  args: { children: <ChatMessageBubble role="user" text="Hello" />, working: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toBeVisible()
  },
}

export const Failed: Story = {
  args: { children: <ChatMessageBubble role="user" text="Hello" />, error: 'The model is not reachable' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('The model is not reachable')
  },
}

export const LongConversation: Story = {
  args: {
    children: Array.from({ length: 30 }, (_, i) => (
      <ChatMessageBubble key={`message_${i.toString()}`} role={i % 2 ? 'assistant' : 'user'} text={`Message ${(i + 1).toString()}`} />
    )),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Message 30')).toBeVisible()
  },
}

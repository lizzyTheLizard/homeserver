import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { AiConnectionStatusIndicator } from './AiConnectionStatusIndicator'

const meta = {
  component: AiConnectionStatusIndicator,
  tags: ['autodocs'],
  title: 'Shared/Chat/AiConnectionStatusIndicator',
} satisfies Meta<typeof AiConnectionStatusIndicator>
export default meta

export const ConversationEnded: StoryObj<typeof meta> = {
  args: {
    state: { type: 'reconnect-impossible' },
  },
}

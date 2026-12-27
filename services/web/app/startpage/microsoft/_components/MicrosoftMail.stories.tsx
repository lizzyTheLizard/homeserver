import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, mocked, userEvent, within } from 'storybook/test'
import { MicrosoftMail } from './MicrosoftMail'
import { SidebarContainer } from '@/app/shared/_components/sidebar/SidebarContainer'
import { loadMessage } from '../server'

const meta = {
  component: MicrosoftMail,
  decorators: [
    Story => (
      <SidebarContainer>
        <Story />
      </SidebarContainer>
    ),
  ],
  title: 'StartPage/MicrosoftMail',
} satisfies Meta<typeof MicrosoftMail>
export default meta

export const MessageCannotBeLoaded: StoryObj<typeof meta> = {
  args: {
    messages: [
      {
        bodyPreview: '',
        from: { emailAddress: { address: 'sender@test.com' } },
        id: 'm1',
        isRead: false,
        receivedDateTime: '2026-07-24T11:00:00Z',
        subject: 'Hello',
        toRecipients: [],
      },
    ],
  },
  beforeEach: () => {
    mocked(loadMessage).mockRejectedValue(new Error('Graph is down'))
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText('sender@test.com'))
    await expect(await within(document.body).findByText('No message could be loaded.')).toBeVisible()
  },
}

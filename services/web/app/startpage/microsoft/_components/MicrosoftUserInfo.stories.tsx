import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, mocked, userEvent, within } from 'storybook/test'
import { MicrosoftUserInfo } from './MicrosoftUserInfo'
import { disconnectMicrosoft } from '../server'

const meta = {
  component: MicrosoftUserInfo,
  parameters: { nextjs: { appDirectory: true } },
  title: 'StartPage/MicrosoftUserInfo',
} satisfies Meta<typeof MicrosoftUserInfo>
export default meta

export const DisconnectFails: StoryObj<typeof meta> = {
  args: { connected: true },
  beforeEach: () => {
    mocked(disconnectMicrosoft).mockResolvedValue({ error: 'Database is down', success: false })
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Disconnect/ }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Disconnecting failed: Database is down')
  },
}

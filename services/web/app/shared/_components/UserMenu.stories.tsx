import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { UserMenu } from './UserMenu'

const meta = {
  args: {
    accountUrl: 'https://auth.gutschi.site',
    userName: 'Anna',
  },
  component: UserMenu,
  // The menu is made for the dark header and opens to the left
  decorators: [
    Story => (
      <div
        style={{ background: 'var(--primary-background-color)', color: 'var(--primary-text-color)', display: 'flex', height: '4rem', justifyContent: 'end' }}
      >
        <Story />
      </div>
    ),
  ],
  tags: ['autodocs'],
  title: 'Shared/UserMenu',
} satisfies Meta<typeof UserMenu>
export default meta

export const Closed: StoryObj<typeof meta> = {}

export const Open: StoryObj<typeof meta> = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: args.userName }))
    await expect(canvas.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', args.accountUrl)
    await expect(canvas.getByRole('link', { name: 'Logout' })).toHaveAttribute('href', '/shared/auth/logout')
  },
}

export const Closes: StoryObj<typeof meta> = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const button = canvas.getByRole('button', { name: args.userName })

    await userEvent.click(button)
    await userEvent.click(button)
    await expect(canvas.queryByRole('link', { name: 'Logout' })).toBeNull()

    await userEvent.click(button)
    await userEvent.keyboard('{Escape}')
    await expect(canvas.queryByRole('link', { name: 'Logout' })).toBeNull()
    await expect(button).toHaveFocus()

    await userEvent.click(button)
    await userEvent.click(canvasElement)
    await expect(canvas.queryByRole('link', { name: 'Logout' })).toBeNull()
  },
}

export const LongName: StoryObj<typeof meta> = {
  args: { userName: 'anna.maria.with-a-very-long-account-name@example.com' },
}

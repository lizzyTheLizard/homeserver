import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Header } from './Header'
import { expect, fireEvent } from 'storybook/test'
import { useState } from 'react'

const meta = {
  args: {
    accessibleApplications: ['admin', 'coeditor'],
    accountUrl: 'https://auth.gutschi.site',
    path: '/coeditor/editor',
    userName: 'Anna',
  },
  component: Header,
  parameters: {
    nextjs: {
      appDirectory: true, // Enables App Router support
    },
  },
  tags: ['autodocs'],
  title: 'Shared/Header',
} satisfies Meta<typeof Header>
export default meta

export const Normal: StoryObj<typeof meta> = {}

export const NoApplication: StoryObj<typeof meta> = {
  args: {
    accessibleApplications: [],
    path: '/',
  },
}

export const Mobile: StoryObj<typeof meta> = {
  globals: {
    viewport: { isRotated: false, value: 'mobile1' },
  },
}

export const MobileMultipleTabs: StoryObj<typeof meta> = {
  args: {
    accessibleApplications: ['startpage', 'coeditor'],
    path: '/startpage/favorites',
  },
  globals: {
    viewport: { isRotated: false, value: 'mobile1' },
  },
}

export const Refused: StoryObj<typeof meta> = {
  args: {
    accessibleApplications: [],
    path: '/shared/auth/error',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Anna' })).toBeVisible()
  },
}

export const RefusedMobile: StoryObj<typeof meta> = {
  ...Refused,
  globals: {
    viewport: { isRotated: false, value: 'mobile1' },
  },
}

export const FailedSignIn: StoryObj<typeof meta> = {
  args: {
    accessibleApplications: [],
    path: '/shared/auth/error',
    userName: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Account' })).toBeVisible()
  },
}

export const LoggedOut: StoryObj<typeof meta> = {
  args: {
    accessibleApplications: [],
    path: '/shared/auth/out',
    userName: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const MenuClosesOnNavigation: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Anna' }))
    await expect(canvas.getByRole('link', { name: 'Logout' })).toBeVisible()
    // FireEvent sends no pointerdown, so only the navigation can close the menu
    await fireEvent.click(canvas.getByRole('button', { name: 'Navigate' }))
    await expect(canvas.queryByRole('link', { name: 'Logout' })).toBeNull()
  },
  render: function Render(args) {
    const [path, setPath] = useState(args.path)
    return (
      <>
        <Header {...args} path={path} />
        <button
          type="button"
          onClick={() => {
            setPath('/coeditor/history')
          }}
        >
          Navigate
        </button>
      </>
    )
  },
}

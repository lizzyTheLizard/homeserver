import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { MarkdownEditor } from './MarkdownEditor'

const meta = {
  args: { markdown: '# Title\n\nSome **bold** text for <name> and {placeholder}.\n\n- one\n- two', onChange: fn(), onError: fn() },
  component: MarkdownEditor,
  tags: ['autodocs'],
  title: 'Shared/MarkdownEditor',
} satisfies Meta<typeof MarkdownEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Editable: Story = {
  play: async ({ args, canvas }) => {
    await waitFor(async () => expect(canvas.getByText(/Some/)).toBeVisible(), { timeout: 10_000 })
    await expect(canvas.getByRole('toolbar')).toBeVisible()
    await expect(args.onError).not.toHaveBeenCalled()
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await waitFor(async () => expect(canvas.getByText(/Some/)).toBeVisible(), { timeout: 10_000 })
    await expect(canvas.queryByRole('toolbar')).toBeNull()
  },
}

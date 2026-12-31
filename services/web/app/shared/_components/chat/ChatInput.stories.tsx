import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { expect, fireEvent, fn, within } from 'storybook/test'
import { ChatInput } from './ChatInput'

const meta = {
  args: { onChange: fn(), onSubmit: fn(), value: '' },
  component: ChatInput,
  render: function Render(args) {
    const [value, setValue] = useState(args.value)
    return (
      <ChatInput
        {...args}
        value={value}
        onChange={v => {
          setValue(v)
          args.onChange(v)
        }}
      />
    )
  },
  tags: ['autodocs'],
  title: 'Shared/Chat/ChatInput',
} satisfies Meta<typeof ChatInput>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: 'Send' })).toBeDisabled()
    await fireEvent.change(canvas.getByRole('textbox'), { target: { value: '   ' } })
    await fireEvent.keyDown(canvas.getByRole('textbox'), { key: 'Enter' })
    await expect(args.onSubmit).not.toHaveBeenCalled()
  },
}

export const Sending: Story = {
  args: { value: 'Hello' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await fireEvent.keyDown(canvas.getByRole('textbox'), { key: 'Enter' })
    await fireEvent.click(canvas.getByRole('button', { name: 'Send' }))
    await expect(args.onSubmit).toHaveBeenCalledTimes(2)
  },
}

export const LineBreak: Story = {
  args: { value: 'Hello' },
  play: async ({ args, canvasElement }) => {
    const input = within(canvasElement).getByRole<HTMLTextAreaElement>('textbox')
    input.setSelectionRange(5, 5)
    for (const modifier of ['shiftKey', 'ctrlKey', 'metaKey']) await fireEvent.keyDown(input, { key: 'Enter', [modifier]: true })
    await expect(input.value).toBe('Hello\n\n\n')
    await expect(args.onSubmit).not.toHaveBeenCalled()
  },
}

export const Disabled: Story = {
  args: { disabled: true, value: 'Wait for the answer' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: 'Send' })).toBeDisabled()
    await fireEvent.keyDown(canvas.getByRole('textbox'), { key: 'Enter' })
    await expect(args.onSubmit).not.toHaveBeenCalled()
  },
}

export const SendButtonCentered: Story = {
  args: { value: 'one\ntwo\nthree\nfour' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const send = canvas.getByRole('button', { name: 'Send' }).getBoundingClientRect()
    const input = canvas.getByRole('textbox').getBoundingClientRect()
    await expect(Math.abs(send.top + send.height / 2 - (input.top + input.height / 2))).toBeLessThan(2)
  },
}

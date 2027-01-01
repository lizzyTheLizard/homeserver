import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { SkillTable } from './SkillTable'

const skill = { description: 'Packing list', id: '1', name: 'packing' }

const meta = {
  args: { onSelect: fn(), skills: [skill] },
  component: SkillTable,
  tags: ['autodocs'],
  title: 'Assistant/SkillTable',
} satisfies Meta<typeof SkillTable>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByText('packing')[0])
    await expect(args.onSelect).toHaveBeenCalledWith(skill)
  },
}

export const Empty: Story = { args: { skills: [] } }

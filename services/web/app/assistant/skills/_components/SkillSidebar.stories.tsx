import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@/app/shared/_components/form/Button'
import { SidebarContainer } from '@/app/shared/_components/sidebar/SidebarContainer'
import { useSidebar } from '@/app/shared/_components/sidebar/SidebarContext'
import { SkillSidebar } from './SkillSidebar'
import type { ShownSkill, SkillSidebarProps } from './SkillSidebar'

const skill = { content: '# Pack\n\n- socks', description: 'Packing list', id: '1', name: 'packing' }
const own: ShownSkill = { isNew: false, key: 1, readOnly: false, skill, title: 'packing' }

const meta = {
  args: {
    id: '',
    onAfterDelete: fn(),
    onAfterSave: fn(),
    onChange: fn(),
    onDelete: fn(async () => Promise.resolve({ data: undefined, success: true as const })),
    onSave: fn(async () => Promise.resolve({ error: 'You already have a skill named packing', success: false as const })),
    shown: own,
  },
  render: args => {
    const [container, setContainer] = useState<HTMLDivElement | undefined>(undefined)
    return (
      <div
        ref={r => {
          setContainer(r ?? undefined)
        }}
      >
        <SidebarContainer>{container && <Opener {...args} />}</SidebarContainer>
      </div>
    )
  },
  tags: ['autodocs'],
  title: 'Assistant/SkillSidebar',
} satisfies Meta<SkillSidebarProps<unknown>>

export default meta
type Story = StoryObj<typeof meta>

export const OwnSkill: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = await open(canvasElement)
    await waitFor(async () => expect(canvas.getByText('socks')).toBeVisible(), { timeout: 10_000 })
    await expect(canvas.getByRole('button', { name: 'Delete' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(args.onSave).toHaveBeenCalledWith(skill)
    await expect(await canvas.findByText('You already have a skill named packing')).toBeVisible()
    await expect(canvas.getByLabelText('Name')).toHaveValue('packing')
  },
}

export const SystemSkill: Story = {
  args: { shown: { ...own, readOnly: true } },
  play: async ({ canvasElement }) => {
    const canvas = await open(canvasElement)
    await expect(canvas.getByLabelText('Name')).toHaveAttribute('readonly')
    await expect(canvas.queryByRole('button', { name: 'Save' })).toBeNull()
    await expect(canvas.queryByRole('button', { name: 'Delete' })).toBeNull()
  },
}

export const NewSkill: Story = {
  args: { shown: { isNew: true, key: 1, readOnly: false, skill: { content: '', description: '', id: '2', name: '' }, title: 'New Skill' } },
  play: async ({ canvasElement }) => {
    const canvas = await open(canvasElement)
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Delete' })).toBeNull()
  },
}

export const Mobile: Story = { ...OwnSkill, globals: { viewport: { isRotated: false, value: 'mobile1' } } }

async function open(canvasElement: HTMLElement) {
  const canvas = within(canvasElement)
  await userEvent.click(await canvas.findByRole('button', { name: 'Open' }))
  return canvas
}

// oxlint-disable-next-line react/no-multi-comp
function Opener(args: SkillSidebarProps<unknown>) {
  const [id, openSidebar] = useSidebar()
  return (
    <>
      <main>
        <Button
          onClick={e => {
            e.stopPropagation()
            openSidebar()
          }}
        >
          Open
        </Button>
      </main>
      <SkillSidebar {...args} id={id} />
    </>
  )
}

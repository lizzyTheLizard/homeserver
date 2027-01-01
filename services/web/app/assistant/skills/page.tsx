import { ActionTitle } from '@/app/shared/_components/ActionTitle'
import { Skills } from './_components/Skills'
import { loadSkills } from './server'
import { serverPageFunction } from '@/app/shared/_helper/PageFunction'

export const metadata = {
  title: 'Assistant - Skills',
}

export default async function Page() {
  return serverPageFunction(metadata.title, async () => {
    const { ownSkills, systemSkills } = await loadSkills()
    return (
      <main>
        <ActionTitle>
          <h1>Skills</h1>
        </ActionTitle>
        <Skills ownSkills={ownSkills} systemSkills={systemSkills} />
      </main>
    )
  })
}

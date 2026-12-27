import '../public/global.css'
import type { Preview } from '@storybook/nextjs-vite'
import { sb } from 'storybook/test'

sb.mock('../app/startpage/microsoft/server.ts')

const preview: Preview = {
  parameters: {
    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo',
    },
    controls: {
      matchers: {
        color: /(?:background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview

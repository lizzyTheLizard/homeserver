'use client'
import dynamic from 'next/dynamic'
import { LoadingSpinner } from '@/app/shared/_components/LoadingSpinner'

/** The Markdown editor, loaded when it is first shown as it is large and cannot render on the server. */
export const LazyMarkdownEditor = dynamic(async () => (await import('./MarkdownEditor')).MarkdownEditor, {
  loading: () => <LoadingSpinner />,
  ssr: false,
})

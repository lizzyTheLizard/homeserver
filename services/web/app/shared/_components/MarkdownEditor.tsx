'use client'
import '@mdxeditor/editor/style.css'
import {
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  CodeToggle,
  CreateLink,
  DiffSourceToggleWrapper,
  ListsToggle,
  MDXEditor,
  UndoRedo,
  addSyntaxExtension$,
  codeBlockPlugin,
  codeMirrorPlugin,
  diffSourcePlugin,
  headingsPlugin,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  quotePlugin,
  realmPlugin,
  thematicBreakPlugin,
  toolbarPlugin,
} from '@mdxeditor/editor'
import style from './MarkdownEditor.module.css'

export interface MarkdownEditorProps {
  /** Read once: remount the component with another key to show another document */
  markdown: string
  readOnly?: boolean
  onChange?: (markdown: string) => void
  onError?: (error: string) => void
}

export function MarkdownEditor({ markdown, readOnly = false, onChange, onError }: MarkdownEditorProps) {
  return (
    <MDXEditor
      className={style.editor}
      markdown={markdown}
      readOnly={readOnly}
      suppressHtmlProcessing
      onChange={(value, initialNormalize) => {
        // Opening a document is not a change
        if (!initialNormalize) onChange?.(value)
      }}
      onError={({ error }) => {
        onError?.(error)
      }}
      plugins={[
        plainTextHtmlPlugin(),
        headingsPlugin(),
        listsPlugin(),
        quotePlugin(),
        thematicBreakPlugin(),
        linkPlugin(),
        linkDialogPlugin(),
        codeBlockPlugin({ defaultCodeBlockLanguage: '' }),
        codeMirrorPlugin({ codeBlockLanguages: { '': 'Text', markdown: 'Markdown', text: 'Text' } }),
        markdownShortcutPlugin(),
        diffSourcePlugin({ viewMode: 'rich-text' }),
        ...(readOnly ? [] : [toolbarPlugin({ toolbarContents: renderToolbar })]),
      ]}
    />
  )
}

// Skills contain placeholders like <name>. They are text, but the editor cannot show what Markdown reads as HTML
const plainTextHtmlPlugin = realmPlugin({
  init(realm) {
    realm.pub(addSyntaxExtension$, { disable: { null: ['htmlFlow', 'htmlText'] } })
  },
})

function renderToolbar() {
  return (
    <DiffSourceToggleWrapper options={['rich-text', 'source']}>
      <UndoRedo />
      <BlockTypeSelect />
      <BoldItalicUnderlineToggles options={['Bold', 'Italic']} />
      <CodeToggle />
      <ListsToggle options={['bullet', 'number']} />
      <CreateLink />
    </DiffSourceToggleWrapper>
  )
}

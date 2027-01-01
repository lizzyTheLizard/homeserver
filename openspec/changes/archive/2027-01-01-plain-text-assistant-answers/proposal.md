# Proposal

## Why

The assistant application's chat shows answers as plain text, but the model often writes Markdown anyway (such as `**bold**`), so the user sees the raw symbols. The system prompt only says "Never use Markdown", which is not enough.

## What Changes

- The system prompt of the assistant chat states plainly what to write instead of Markdown: no emphasis markers, headings, tables, code blocks or link syntax; one item per line, optionally starting with a simple dash (`- `), with line breaks and blank lines for structure.
- The rule also holds when tool results or earlier messages of the chat contain Markdown.

Decided with the user: the fix is in the instructions to the model only, with no filtering of the answer. Plain text is therefore very likely but not guaranteed.

Decided with the user: simple dashes (`- `) for list items stay allowed, as they read well as plain text.

Not part of this change: the start page chat (it renders Markdown and uses editable code blocks), filtering or converting answers, and rewriting already stored messages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/assistant/chat`: the assistant writes its answers without Markdown.

## Impact

- Code: `services/web/app/assistant/chat/systemPrompt.ts`.
- The in-progress change `assistant-skills` edits the same prompt; whichever is merged second has to keep both edits. Its skill files use Markdown headings, which the new rule must also hold against.

# Spec Delta

## ADDED Requirements

### Requirement: The assistant writes answers without Markdown

The assistant SHALL write its answers as plain text without Markdown markup: no emphasis markers, headings, tables, code blocks or link syntax. It SHALL structure longer answers only with line breaks and simple dashes before list items, also when tool results or earlier messages of the chat contain Markdown.

#### Scenario: A structured answer

- **WHEN** the user asks for something with several items, such as a weather forecast for a day
- **THEN** each item is on its own line, at most preceded by a simple dash, without emphasis or heading markers

#### Scenario: Markdown earlier in the chat

- **WHEN** the user sends a message in a chat whose earlier answers contain Markdown
- **THEN** the new answer contains none

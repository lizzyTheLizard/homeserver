## ADDED Requirements

### Requirement: The assistant answers in the user's language

The assistant SHALL recognize the language of the user's latest message and SHALL answer in that language, also when skills, tool results or earlier messages are in another language. If the language of the message cannot be recognized, it SHALL answer in German or English.

#### Scenario: A recognizable language

- **WHEN** the user writes a message in French
- **THEN** the answer is in French

#### Scenario: The language changes within a chat

- **WHEN** the user writes in German in a chat that so far was in English
- **THEN** the answer is in German

#### Scenario: A skill or tool result in another language

- **WHEN** the user asks in German and the assistant uses an English skill or English data to answer
- **THEN** the answer is in German

#### Scenario: An unclear language

- **WHEN** the language of a message cannot be recognized, for example a message that is only a name or a number
- **THEN** the answer is in German or English

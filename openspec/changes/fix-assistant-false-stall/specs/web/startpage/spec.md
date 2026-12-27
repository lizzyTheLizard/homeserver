# Spec Delta

## MODIFIED Requirements

### Requirement: A failed or stalled chat request is reported and can be resent

When a chat request fails or is interrupted before its answer is complete, the client SHALL discard the partial answer, SHALL show an error message in the chat, and SHALL return to a usable state so the user can send again. It SHALL show that the answer is slow when it stalls while the assistant is answering.

#### Scenario: A failing request is reported

- **WHEN** the chat request fails or the stream ends before the end of the answer
- **THEN** the partial answer is dropped, an error message is shown and the input is usable again

#### Scenario: A stalled answer is surfaced

- **WHEN** no event arrives for a while although the assistant is answering
- **THEN** the client shows that the answer is slow

#### Scenario: An ended answer is never shown as slow

- **WHEN** an answer has completed, failed or been interrupted and no further request is sent
- **THEN** the client does not show that the answer is slow and the input stays usable

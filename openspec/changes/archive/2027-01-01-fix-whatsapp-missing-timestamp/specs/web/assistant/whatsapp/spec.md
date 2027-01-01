# Spec Delta

## ADDED Requirements

### Requirement: Messages without a time do not block a chat
The system SHALL load a chat's messages when WhatsApp reports no time for some of them, and SHALL show such a message with text without a time.

#### Scenario: A message has no time
- **WHEN** a chat contains a text message without a time
- **THEN** all text messages are loaded and that message is shown without a time

# Spec Delta

## MODIFIED Requirements

### Requirement: The assistant opens with a greeting and a context summary

The assistant's first message of a conversation SHALL greet the user according to the time of day of the web application's clock and summarize the context it has gathered — the weather for the user's location, the Microsoft connection and counts, and the WhatsApp connection and the number of unarchived chats — and SHALL follow it with the actions that follow from that context. It SHALL report current problems with Microsoft data.

#### Scenario: Opening message greets and summarizes

- **WHEN** a conversation starts
- **THEN** the assistant greets the user and summarizes the weather, the Microsoft state and the WhatsApp state

#### Scenario: Actions are offered

- **WHEN** the opening message is complete
- **THEN** the response carries the actions that follow from it

#### Scenario: Microsoft is not connected

- **WHEN** the user has not connected a Microsoft account
- **THEN** the opening message says at once that Microsoft is not connected, without waiting for the Microsoft data, and offers no Microsoft actions

#### Scenario: Microsoft is not ready in time

- **WHEN** the Microsoft data is not ready within a limited startup wait
- **THEN** the opening message reports that the Microsoft services are not connected in time and offers no Microsoft actions

#### Scenario: WhatsApp is not connected

- **WHEN** the user's WhatsApp account is not connected
- **THEN** the opening message says that WhatsApp is not connected and offers no WhatsApp action

#### Scenario: An overview action is offered only when there is something to show

- **WHEN** the user has no mail, no tasks or no unarchived WhatsApp chats to show
- **THEN** the opening message offers no overview action for that area

#### Scenario: Context gathering fails

- **WHEN** gathering the opening context fails
- **THEN** the response carries an error event instead of an opening message and the conversation is discarded

#### Scenario: Microsoft data has problems

- **WHEN** a conversation starts while there are problems with the user's Microsoft data
- **THEN** the opening message names the affected areas and what happened, and refers to the Microsoft page for details

#### Scenario: Reading Microsoft data fails

- **WHEN** reading the Microsoft data for the opening message fails
- **THEN** the opening message reports the failure and still summarizes the weather and the WhatsApp state

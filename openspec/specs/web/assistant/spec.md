# web/assistant Specification

## Purpose

Defines the assistant application: the part of the web application that holds the user's assistant chat, Microsoft area and WhatsApp area, and who may use it.

## Requirements

### Requirement: The assistant application is only for users granted it

Every page, data change, chat request and sign-in callback of the assistant application SHALL be refused for a session that does not carry the assistant application.

#### Scenario: A granted user opens a page

- **WHEN** a user whose session carries the assistant application opens one of its pages
- **THEN** the page is shown

#### Scenario: An ungranted user opens a page by its address

- **WHEN** a user without the assistant application opens the address of one of its pages
- **THEN** the request is refused and no data is shown

#### Scenario: An ungranted chat request is refused

- **WHEN** a user without the assistant application sends a request to the chat endpoint
- **THEN** it is refused and nothing is stored or executed

### Requirement: The chat is the main page of the application

The application SHALL offer the pages Assistant, History, WhatsApp and Microsoft, and SHALL open the Assistant chat when the application itself is opened.

#### Scenario: Opening the application

- **WHEN** a user chooses the assistant application in the navigation or opens `/assistant`
- **THEN** the chat page is shown

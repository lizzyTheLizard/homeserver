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

The application SHALL offer the pages Assistant, History, WhatsApp, Microsoft and Skills, and SHALL open the Assistant chat when the application itself is opened.

#### Scenario: Opening the application

- **WHEN** a user chooses the assistant application in the navigation or opens `/assistant`
- **THEN** the chat page is shown

### Requirement: The Skills page lists all skills

The Skills page SHALL show the system skills and the signed-in user's own skills, distinguishable from each other, each with its name and description. A user's skills SHALL be visible to and changeable by that user only.

#### Scenario: Overview

- **WHEN** a user opens the Skills page
- **THEN** every system skill and every skill of that user is listed with name and description

#### Scenario: Another user's skill

- **WHEN** a user lists, changes or deletes skills
- **THEN** skills of other users are neither shown nor changed

### Requirement: System skills can only be viewed

The application SHALL let the user open a system skill in the sidebar and read its name, description and instructions, and SHALL offer no way to change or delete it.

#### Scenario: Viewing a system skill

- **WHEN** a user opens a system skill
- **THEN** its content is shown read-only, without save or delete

### Requirement: Users manage their own skills

The application SHALL let the user create, edit and delete own skills in the sidebar. A skill consists of a name, a description and one Markdown document with the instructions, edited in a Markdown editor. Deleting SHALL ask for confirmation.

#### Scenario: A skill is created

- **WHEN** a user saves a new skill with valid values
- **THEN** it is stored and listed among the user's skills

#### Scenario: A skill is edited

- **WHEN** a user changes a skill, saves and opens it again
- **THEN** the changed values are shown, with the instructions keeping their Markdown structure

#### Scenario: A skill is deleted

- **WHEN** a user deletes a skill and confirms
- **THEN** it is removed from the list

### Requirement: Invalid skills are refused

Saving SHALL be refused with a message, changing nothing, unless the name consists of lowercase letters, digits and single hyphens (at most 64 characters), the description is a single non-empty line of at most 1024 characters, the instructions are non-empty and at most 20000 characters, and the name is used by no system skill and no other skill of the user.

#### Scenario: Name of a system skill

- **WHEN** a user saves a skill named like a system skill
- **THEN** it is refused with a message naming the problem

#### Scenario: Duplicate or malformed values

- **WHEN** a user saves a skill with a name they already use, or with an empty or malformed value
- **THEN** it is refused and the entered values stay in the sidebar

# Spec Delta

## ADDED Requirements

### Requirement: Settings manages one profile per language
The settings page SHALL let the user create, edit and delete profiles, where a profile pairs a language with a text, SHALL ask for confirmation before deleting a profile, and SHALL keep at most one profile per language for a user.

#### Scenario: Creating and editing a profile

- **WHEN** the user saves a profile with a language, a non-empty text and no other profile of that language
- **THEN** the profile is stored and appears in the profile list

#### Scenario: A second profile for a language is rejected

- **WHEN** the user saves a profile whose language is already used by another of the user's profiles
- **THEN** the save fails with an error naming the language

#### Scenario: Deleting a profile requires confirmation

- **WHEN** the user activates delete for a profile
- **THEN** a confirmation is asked and nothing is deleted until the user confirms, after which the profile no longer appears in the profile list

#### Scenario: A failed save is reported

- **WHEN** saving a profile fails
- **THEN** the error is shown and the profile stays open for editing

### Requirement: Settings manages context templates and their discussions
The settings page SHALL let the user create, edit and delete context templates, where a template has a name, a language and a text, and SHALL show each template's name, language and text in the list. Deleting a template SHALL ask for confirmation, warning that its discussions are deleted too, and SHALL delete its discussions.

#### Scenario: Creating and editing a template

- **WHEN** the user saves a template with a non-empty name and language
- **THEN** the template is stored and appears in the template list

#### Scenario: A failed save of a template is reported

- **WHEN** saving a template fails
- **THEN** the error is shown and the template stays open for editing

#### Scenario: Templates are listed with their fields

- **WHEN** the user has templates
- **THEN** the list shows each template's name, language and text

#### Scenario: Deletion warns about the discussions

- **WHEN** the user activates delete for a template
- **THEN** the confirmation says that the template's discussions are deleted too

#### Scenario: Deleting a template also removes its discussions

- **WHEN** the user confirms deleting a template that has discussions
- **THEN** the template and its discussions no longer appear in the template list or the history

### Requirement: Template parameters are declared as placeholders in the template text
The settings page SHALL derive a template's parameters from the placeholders in its text, written `{name:TYPE}` or `{name:TYPE:value1,value2}`, where the type is one of `STRING`, `SELECT` or `TEXT` (written in any case). Any text in curly braces SHALL be treated as a placeholder. It SHALL reject a placeholder whose syntax is not of that form or whose type is not one of the supported types.

#### Scenario: Placeholders become parameters

- **WHEN** a template's text declares a placeholder with a name and a supported type
- **THEN** the saved template exposes that parameter to the editor, typed according to the placeholder

#### Scenario: Malformed placeholder is rejected

- **WHEN** a template's text contains a placeholder whose syntax does not follow the declared form
- **THEN** the save fails with an error describing the expected syntax

#### Scenario: Unsupported parameter type is rejected

- **WHEN** a placeholder names a type other than the supported ones
- **THEN** the save fails with an error listing the allowed types

## MODIFIED Requirements

### Requirement: A user without templates gets two defaults
When a user has no templates, CoEditor SHALL create and store the English default templates "No Context" (empty text) and "With Context" (one text parameter) so the editor is usable without any setup, and SHALL recreate them if the user deletes every template.

#### Scenario: Defaults appear for a new user

- **WHEN** a user with no templates opens the editor or the settings page
- **THEN** the templates "No Context" and "With Context" are created and available

#### Scenario: Defaults return after deleting every template

- **WHEN** the user deletes their last template and reopens the editor or the settings page
- **THEN** the two default templates are created again

## REMOVED Requirements

### Requirement: Settings manages profiles per language
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Settings manages context templates
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Template parameters are declared in the template text
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Editing happens in a sidebar with confirmed deletion
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

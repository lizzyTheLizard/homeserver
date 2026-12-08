# web/coeditor Specification

## Purpose

Defines the CoEditor area of the web application: an AI-driven editor with its history and settings pages, and the separation of each user's data behind them.

## Requirements

### Requirement: CoEditor keeps each user's data separate

CoEditor SHALL keep each user's templates, profiles, discussions and commands separate from every other user's.

#### Scenario: CoEditor data is per user

- **WHEN** a user views or changes templates, profiles, discussions or commands
- **THEN** only their own records are read or written

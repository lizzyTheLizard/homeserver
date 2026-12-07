## MODIFIED Requirements

### Requirement: Template parameters are declared in the template text

The settings page SHALL derive a template's parameters from the placeholders in its text, written `{name:TYPE}` or `{name:TYPE:value1,value2}`, where the type is one of `STRING`, `SELECT` or `TEXT` (written in any case). It SHALL reject a placeholder whose syntax is not of that form or whose type is not one of the supported types.

#### Scenario: Placeholders become parameters
- **WHEN** a template's text declares a placeholder with a name and a supported type
- **THEN** the saved template exposes that parameter to the editor, typed according to the placeholder

#### Scenario: Several values declare a select parameter
- **WHEN** the editor shows a template's parameters
- **THEN** a STRING parameter is a single-line input, a TEXT parameter a multi-line input and a SELECT parameter a choice among its listed values

#### Scenario: Malformed placeholder is rejected
- **WHEN** a template's text contains a placeholder whose syntax does not follow the declared form
- **THEN** the save fails with an error describing the expected syntax

#### Scenario: Unsupported parameter type is rejected
- **WHEN** a placeholder names a type other than the supported ones
- **THEN** the save fails with an error listing the allowed types

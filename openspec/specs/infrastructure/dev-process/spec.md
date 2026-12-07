# infrastructure/dev-process Specification

## Purpose

Defines how changes to this repository are made: the spec-driven OpenSpec lifecycle with one worktree, branch and change name, the spec categories, the commit and pull request format, the archive and merge steps and the handling of failing checks.

## Requirements

### Requirement: Every change is spec-driven and named once

Every change SHALL be made through an OpenSpec change whose name is a kebab-case slug used verbatim as the folder `openspec/changes/<change>`, the git branch `<change>` and the worktree named `<change>`. No GitHub issue SHALL be part of the flow and no issue number SHALL appear in commits or pull requests.

#### Scenario: One slug everywhere

- **WHEN** a change `add-reports` is proposed
- **THEN** its folder is `openspec/changes/add-reports`, its branch `add-reports` and its worktree named `add-reports`

#### Scenario: No issue reference

- **WHEN** a commit message or pull request body is written for a change
- **THEN** it contains no issue number and no `Closes` line

### Requirement: Work happens in a worktree created from origin/main

All work on a change SHALL happen in its worktree `~/worktrees/<change>` rather than in the main checkout. Before the first artifact exists the agent SHALL fetch `origin`, create the worktree and branch from `origin/main`, copy the files listed in `.worktreeinclude` from the main checkout and install the dependencies.

#### Scenario: A new change starts

- **WHEN** the first artifact of a new change is about to be created
- **THEN** `git fetch origin` runs, the worktree is created with a new branch from `origin/main`, the `.worktreeinclude` files are copied and `pnpm install` runs

#### Scenario: Main checkout stays clean

- **WHEN** a change is being worked on
- **THEN** no artifact of it is created or committed in the main checkout

### Requirement: The proposal stays within the request

The proposal SHALL derive the change name from the user request and SHALL stay consistent with the request without silently widening scope; when the request is too thin to propose from, the agent SHALL say so instead of inventing scope.

#### Scenario: Thin request

- **WHEN** the request does not contain enough to propose from
- **THEN** the agent reports that instead of inventing scope

### Requirement: Apply implements all tasks and ends with one commit and a draft pull request

The apply step SHALL implement all tasks in order in one go without per-task commits or review stops (pausing only for a real blocker), run lint and tests of the affected packages and fix failures, then commit once, push and open a draft pull request with a `## Summary` heading, 2-4 bullets and an `OpenSpec-Change: <change>` line, so the user reviews the full diff on GitHub.

#### Scenario: Apply ends with a pushed branch and a draft pull request

- **WHEN** the last task is done and lint and tests pass
- **THEN** the agent commits once, pushes and opens a draft pull request whose body has a `## Summary` heading, 2-4 bullets and an `OpenSpec-Change: <change>` line, and reports its URL

#### Scenario: No archive without request

- **WHEN** apply has finished
- **THEN** the change is not archived until the user asks

### Requirement: Commits carry the change and agent trailers

Every commit made for a change SHALL consist of a short imperative message and the trailers `OpenSpec-Change: <change>` and `Agent: <agent>`.

#### Scenario: Commit trailers

- **WHEN** the agent commits for the change `add-reports`
- **THEN** the message ends with `OpenSpec-Change: add-reports` and an `Agent:` trailer

### Requirement: Archive syncs specs and isolates the archive commit

The archive step SHALL sync the delta specs into `openspec/specs/` without asking. If changes were made after the apply commit, it SHALL first commit and push them as their own commit with no `openspec/` changes; it SHALL then commit the archive, isolated to `openspec/`, as `Archive <change>` with the same trailers and push.

#### Scenario: Review follow-up exists

- **WHEN** the working tree holds changes made after the apply commit when the user archives
- **THEN** they are committed and pushed first, then the archive is committed and pushed

#### Scenario: No follow-up exists

- **WHEN** the working tree is clean when the user archives
- **THEN** only the archive commit is created, containing only `openspec/` changes

### Requirement: Archive marks the draft pull request ready and follows it to merge

The archive step SHALL use the draft pull request from apply (stopping and telling the user if none exists), add a link to the archived `proposal.md` to its body while keeping its summary and trailer line, mark it ready, enable auto-merge with squash and follow the checks until the pull request is merged.

#### Scenario: Pull request is merged

- **WHEN** the user archives and all checks pass
- **THEN** the pull request is marked ready, auto-merge with squash is enabled and the agent reports the URL until its state is `MERGED`

#### Scenario: No pull request exists

- **WHEN** no pull request exists for the branch at archive time
- **THEN** the agent stops and tells the user

### Requirement: Failing checks are fixed only with the user's approval

When a check fails after archive, the agent SHALL read the failing log and fix the cause in the working tree but SHALL NOT commit or push the fix before showing the diff and getting the user's approval. A failure without a clear cause in the code SHALL be re-run once and reported if it fails again.

#### Scenario: A check fails with a code cause

- **WHEN** a check fails because of the code
- **THEN** the agent prepares the fix, shows the diff and commits and pushes only after approval

#### Scenario: A flaky or infrastructure failure

- **WHEN** a failure has no clear cause in the code
- **THEN** the agent re-runs it once and reports it if it fails again

### Requirement: Specs live in the defined capability categories

Every capability under `openspec/specs/` SHALL live in a category or sub-category listed in `openspec/specs/README.md`. A new one SHALL be introduced only by the user's explicit decision.

#### Scenario: A new capability is proposed

- **WHEN** a change adds a capability
- **THEN** its path lies within a category or sub-category listed in `openspec/specs/README.md`

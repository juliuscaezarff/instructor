## ADDED Requirements

### Requirement: AI work activity presentation

The chat SHALL present supported AI tool activity using compact, accessible controls backed by actual tool data and status.

#### Scenario: Activity is running or finishes
- **WHEN** an agent tool starts, completes, fails or is interrupted
- **THEN** the chat displays the corresponding real status and preserves available tool details

#### Scenario: A user inspects an activity sequence
- **WHEN** the user expands an eligible exploration, plan, task or integration step
- **THEN** the relevant details are available using pointer and keyboard controls, respecting reduced-motion preferences

### Requirement: File change review

The chat SHALL present available agent file changes accurately and provide access to the existing diff review experience.

#### Scenario: Multiple files have been edited
- **WHEN** an eligible group of file-edit events contains multiple files
- **THEN** the chat identifies the affected files and displays line counts only when supported by available change data

#### Scenario: A user opens a file change
- **WHEN** the user selects a file or requests change review
- **THEN** the existing diff experience shows the corresponding file without altering it

#### Scenario: Safe reversal is unavailable
- **WHEN** a specific agent edit cannot be reversed without risking unrelated changes
- **THEN** the chat SHALL NOT offer an action that claims to undo only that edit while discarding unrelated work

### Requirement: User questions and suggested commands

The chat SHALL distinguish questions near the composer and provide a copyable presentation for shell commands in assistant responses.

#### Scenario: The agent asks a question
- **WHEN** a question requires the user's input
- **THEN** it appears in a distinct surface and retains existing selection, keyboard navigation, submission and skip behavior

#### Scenario: The assistant suggests a shell command
- **WHEN** an assistant response contains a shell-language code block
- **THEN** the command is shown in the requested code block component and can be copied without execution

### Requirement: Preserve established activity components

The chat SHALL preserve the existing Worked for, web search and Thinking presentations and behavior.

#### Scenario: Existing activity is displayed
- **WHEN** a response contains Worked for, web search or Thinking activity
- **THEN** its existing presentation and interactions remain available

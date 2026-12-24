## Context

The gallery uses sample data, including a simulated undo. Production renders streamed and persisted Claude and ACP tool events, including pending, failed and interrupted states. The existing diff sidebar has a discard action that can affect all changes in a file; that is not equivalent to undoing one agent operation.

## Decisions

- Use actual tool state and paths, preserve actionable existing details, and avoid grouping across conversation boundaries or hiding errors.
- Use the installed Prompt Kit component for expandable sequences where the underlying event has meaningful detail. Preserve keyboard access, reduced-motion preferences and the user's existing to-do expansion preference.
- Present accurate aggregate counts only where the available data supports them. Continue using the project's `@pierre/diffs` integration for change inspection.
- Do not connect the gallery's simulated undo to file-level discard. If exact operation-scoped reversal cannot be established safely, omit or disable undo and retain the existing review flow.
- Limit Code Block Clean integration to shell code blocks and keep other language highlighting, plain text and Mermaid behavior intact.
- The question surface remains visually distinct near the composer and must retain multi-question, multi-select, keyboard and skip functionality.

## Validation

Exercise live and persisted tool states, multiple edits, failure/interruption, question selection and submission, copying shell commands, narrow widths and reduced motion. Run targeted checks and report any limitations.

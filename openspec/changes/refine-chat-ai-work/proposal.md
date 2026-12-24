# Change: Refine AI work in chat

## Why

The approved gallery prototypes present AI work as compact, legible activity instead of nested cards. The chat must apply that language to real provider events while retaining existing behavior and protecting project files.

## What Changes

- Adapt the approved terminal, exploration, plan, to-do, MCP and generic tool examples to actual chat data, using the Prompt Kit Chain of Thought component for appropriate sequences.
- Present file edits as a reviewable summary with accurate file-level changes and the existing diff viewer. Offer undo only where the application can reliably identify and reverse the specific agent changes without discarding unrelated edits.
- Preserve a distinct question surface above the composer and its existing question, keyboard, submission and skip behavior.
- Use Affect UI's Code Block Clean for shell commands in assistant responses while preserving existing rendering for other code and Mermaid diagrams.
- Keep Worked for, web search and Thinking behavior and presentation unchanged.

## Impact

- Affected capability: `chat-ai-work`.
- Affected code: chat message and tool renderers, question surface, markdown rendering and existing diff integration.
- No provider protocol, persisted chat schema or background execution changes are intended.

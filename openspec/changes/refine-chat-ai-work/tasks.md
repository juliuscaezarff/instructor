## 1. Integrate AI activity presentations

- [x] 1.1 Adapt terminal, exploration, plan, to-do, MCP and generic activity to real tool data and existing states.
- [x] 1.2 Apply Prompt Kit Chain of Thought to appropriate expandable sequences with keyboard access and reduced motion.
- [x] 1.3 Preserve Worked for, web search and Thinking behavior.

## 2. File edits and responses

- [x] 2.1 Present accurate file edit summaries and connect review to the existing diff viewer.
- [x] 2.2 Provide undo only if operation-scoped reversal can preserve unrelated edits; otherwise keep the existing review flow and omit the unsafe action.
- [x] 2.3 Refine the question surface while preserving existing interaction behavior.
- [x] 2.4 Integrate Code Block Clean for shell commands without changing other code or Mermaid rendering.

## 3. Validate

- [x] 3.1 Verify streaming, completion, failure and interruption for affected tool presentations.
- [x] 3.2 Check review, copy and question interactions, keyboard access, narrow layouts and reduced motion.
- [x] 3.3 Run appropriate project checks and record outstanding limitations.

Validation used real renderer components with sample tool data in the local browser preview, focused grouping tests and the Electron build. Reduced-motion behavior was inspected in code; a live provider session and a screen-reader audit were not performed. The repository-wide TypeScript check reports existing errors, including missing `bun:test` type declarations, and `bun run ts:check` cannot run because `tsgo` is unavailable in this checkout.

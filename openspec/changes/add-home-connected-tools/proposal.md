# Change: Show available integrations on the new-chat composer

## Why

The new-chat home does not give users a quick view of the tools available to the agent they are about to use. A compact strip beneath the composer will surface that context without changing an active conversation.

## What Changes

- Add a compact, dismissible tools strip attached beneath the composer on the new-chat home only, matching the approved visual direction.
- Derive entries from existing provider-specific MCP configuration and enabled plugin data applicable to the selected agent and project.
- Include an authenticated GitHub CLI account using the app's existing GitHub user lookup, clearly identifying the CLI rather than implying an MCP connection.
- Distinguish enabled plugins from MCP connection status and avoid describing unverified configuration as a live connection.
- Provide an accessible way to inspect named entries, sensible fallbacks when no icon metadata exists, and no misleading sample entries in the application.
- Leave active-chat input, message submission, provider configuration and existing connection state unchanged.

## Impact

- Affected capability: `new-chat-home`.
- Affected code: new-chat form, a small integration-strip component, existing provider and plugin queries.
- No new authentication, provider connection, MCP server probe or database changes.

## Context

`new-chat-form.tsx` already queries MCP configuration for the selected provider and installed plugins. The existing suggestion logic treats some enabled plugins as integration signals, but an enabled plugin is not necessarily a connected MCP server. The Codex config endpoint may infer `connected` from an enabled configuration and authentication status without probing the server.

## Decisions

- Render the strip only in the new-chat form when a project is selected. Never render it in the input for an existing conversation.
- Use the selected agent's effective global and matching project configuration. Apply project overrides before selecting entries; never reuse another provider's server statuses.
- Present enabled plugins without confirmed agent access under “Other integrations”; move a matching MCP into the agent section only when the provider reports it as configured or connected. Do not conflate plugin enablement with a live MCP connection.
- Use a provider-neutral display model and pass connection evidence separately. The current home still has explicit Claude and Codex data sources; future agents must supply their own configuration and evidence instead of falling back to Claude.
- Label reported or configured availability conservatively; do not claim a server was verified as live unless the existing source actually verifies it. No new MCP server probes or credential handling.
- Use the existing cached GitHub CLI user lookup to show an authenticated GitHub CLI account separately from MCP status. Hide the CLI process window on Windows, and never display credentials. Deduplicate GitHub when an MCP or plugin entry already represents it.
- Deduplicate matching entries deterministically. Use trustworthy existing icon metadata when present and a generic local fallback otherwise, without fetching third-party images.
- Show no strip while data is unavailable or there are no qualifying entries. A dismissal affects the current home view only and does not disconnect or disable anything.
- The summary and its detail list must support keyboard focus, narrow layouts and useful accessible names. Keep text and overflow readable, and preserve all composer and project selector behavior.

## Validation

Check provider changes, project override, enabled and disabled plugins, disconnected/needs-auth servers, no-data and dismissed states, keyboard use, narrow widths, and that active chats have no strip. Use representative data in tests without changing real connection settings.

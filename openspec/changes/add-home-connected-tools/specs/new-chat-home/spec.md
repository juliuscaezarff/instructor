## ADDED Requirements

### Requirement: Available tools on the new-chat home

The new-chat home SHALL provide a compact integration summary beneath its composer when qualifying tools or plugins are available for the selected context.

#### Scenario: Available integrations
- **WHEN** a user opens the new-chat home for a selected project and the selected provider reports qualifying integrations
- **THEN** a compact summary appears beneath the composer and the user can inspect the integration names
- **AND** the summary uses existing provider and project configuration and does not claim unverified live connectivity

#### Scenario: Provider or project changes
- **WHEN** the selected agent provider or project changes
- **THEN** the summary reflects the effective configuration for the new selection without mixing unrelated provider or project entries

#### Scenario: Enabled plugin and server status differ
- **WHEN** a plugin is enabled but no associated server is configured or connected for the selected agent
- **THEN** the summary shows the plugin under other integrations with availability unconfirmed
- **AND** SHALL NOT label the server as live-connected based only on plugin enablement

#### Scenario: A provider has no integration data source
- **WHEN** a selected agent has not supplied its own integration configuration
- **THEN** the summary does not use another agent's server configuration
- **AND** enabled plugins and local account authentication remain separately identified as unconfirmed

#### Scenario: GitHub CLI is authenticated
- **WHEN** the existing GitHub CLI user lookup confirms an authenticated account
- **THEN** the summary identifies GitHub CLI authentication without claiming it is an MCP connection
- **AND** does not duplicate an existing GitHub integration entry

#### Scenario: No qualifying tools or unavailable data
- **WHEN** integration data is unavailable, loading or contains no qualifying entries
- **THEN** the summary does not display invented integration names or a false connected status

#### Scenario: Dismiss summary
- **WHEN** a user dismisses the summary
- **THEN** it is hidden for the current new-chat view without disconnecting tools or changing settings

#### Scenario: Active chat
- **WHEN** a user is in an existing or started chat
- **THEN** its composer does not display the new-chat integration summary

#### Scenario: Accessible and narrow layouts
- **WHEN** a user navigates the summary using a keyboard or a narrow viewport
- **THEN** the summary and its details remain operable and readable without obscuring composer controls

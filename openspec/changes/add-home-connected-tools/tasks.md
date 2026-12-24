## 1. Data and display

- [x] 1.1 Derive effective provider and project integration entries from existing queries without equating enabled plugins to live connections.
- [x] 1.2 Implement the compact home-only strip and accessible details, including local icon fallback, dismissal and empty/loading handling.
- [x] 1.3 Keep active-chat input and existing connection settings unchanged.

## 2. Verification

- [x] 2.1 Test provider and project changes, deduplication, unavailable and disabled entries, dismissal and empty data.
- [x] 2.2 Verify keyboard access, narrow layouts, composer interactions and absence from active chats.
- [x] 2.3 Run relevant tests and build; record any limitations.

Validation used the production strip with sample integration data in the local gallery, focused selection/render tests, source inspection for home-only placement and a production build. A live provider connection and a screen-reader audit were not exercised. Repository-wide TypeScript checking remains blocked by existing errors and missing `bun:test` type declarations.

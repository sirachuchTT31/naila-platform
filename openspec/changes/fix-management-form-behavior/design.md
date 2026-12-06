# Design

- Create and edit forms explicitly reset on mode entry and close. Failed mutations leave values untouched; successful mutations close and reset.
- Employee code is create-only. The API DTO and generated client do not expose it for updates.
- Department assignment uses the shared `SearchableCombobox`, debounced server-side search, organization-scoped query keys, and preserves an existing inactive assignment for editing.

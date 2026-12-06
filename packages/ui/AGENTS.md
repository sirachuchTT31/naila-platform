# ui

No imports from apps. Keep public exports narrow. No duplicated business logic; follow relevant architecture and tests.
## Feedback standard

Use the exported `FeedbackProvider`, `toast`, `InlineAlert`, `FormFieldError`, `LoadingState`, `ErrorState`, `EmptyState` and `ConfirmationDialog` primitives for user feedback. Preserve semantic tokens, WCAG 2.2 AA behavior and keyboard access; do not create feature-local toast engines or arbitrary notification styles.

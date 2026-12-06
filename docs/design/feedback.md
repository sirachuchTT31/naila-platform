# Feedback and error presentation

Active frontend features use `FeedbackProvider` once at the application root. Use `InlineAlert` for form-level errors, `FormFieldError` for field validation, `ErrorState` for retryable page failures, `LoadingState` for progress, `EmptyState` for no data and `ConfirmationDialog` for destructive actions. Use the exported Sonner `toast` only for useful mutation or standalone-action feedback.

API transport normalizes errors but never displays them. Features must not show the same failure simultaneously as a field error, alert and toast. Authentication messages remain enumeration-safe and use the Thai-first mapping in `apps/backoffice/src/features/auth/errors.ts`.

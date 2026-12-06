# Design system — Soft Slate Minimal v1.0

Canonical theme: Soft Slate Minimal. The approved stack is Tailwind CSS v4, shadcn/ui primitives and Lucide; tokens → primitives → composites → features. Thai-first responsive design targets WCAG 2.2 AA.

Authentication uses a 46:54 split-screen layout at the 1024px desktop breakpoint. The left slate panel carries NaiLa context and an illustrative leave-management preview; the right white panel centers a form with a 400px maximum width. Mobile collapses to one column with 24px horizontal padding.

Email verification uses a single accessible six-digit numeric input displayed as six slots. Paste and leading zeroes work as one value; the email is displayed disabled after registration. Resend shows a 60-second countdown, inline error feedback, and a pending state. Verification happens only after explicit submission, including for legacy links.

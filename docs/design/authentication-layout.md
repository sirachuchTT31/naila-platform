# Authentication layout specification

All Backoffice authentication screens share one AuthLayout. At widths ≥1024px it uses a 46:54 split: a slate branding/context panel on the left and a white form panel on the right. The left panel contains product context and a clearly illustrative leave-management preview. At smaller widths the context panel is hidden and the form becomes a single-column layout with 24px horizontal padding.

The form container is limited to 400px. Inputs and buttons are 44px high with 8px radius. H1 is 30px/40px/600, body is 14px/24px/400, labels are 14px/22px/500, and mobile input text is 16px. Primary is `#334155`, hover is `#1E293B`, and accent is `#81AD92`; all other colors use semantic design tokens. Password fields include an accessible Lucide visibility control.

Screen references:

- Login: email, password, forgot-password and register links.
- Register: email, password, verification handoff.
- Verify email: token entry and success/error state.
- Resend verification: email entry and enumeration-safe success state.
- Forgot password: email entry and enumeration-safe success state.
- Reset password: token-aware password form and expired/reused-token state.

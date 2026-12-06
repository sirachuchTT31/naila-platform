# Specifications

## Shell

- Authenticated members see a persistent desktop shell at widths >= 1024px.
- Desktop sidebar is collapsible between 280px and 72px.
- Smaller viewports use a keyboard-accessible navigation drawer.
- Topbar exposes breadcrumbs, organization switcher and account/logout menu.
- Navigation state uses `aria-current="page"` and does not grant authorization.

## Organization context

- Organization IDs come from the URL and are sent only to generated API functions.
- Backend membership checks remain authoritative; unauthorized responses render a safe error state.
- Switching invalidates organization query keys and navigates to the selected organization.

## Organization creation

- The client submits name and optional timezone only.
- The backend generates an immutable unique slug.

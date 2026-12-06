# Shared components

The foundation uses semantic, low-level primitives: typography, buttons, links, labels, inputs, badges, cards, tables, navigation, and responsive shells. Components use the shared token sheet and avoid product-specific business logic.

Navigation uses leading icons and supports the 280px expanded and 72px collapsed sidebar states. The reference leave list is mock-data-only.

Authentication primitives are centralized in `packages/ui`: AuthLayout, Button, Input, Label, Card, Alert and PasswordInput. Feature pages compose these primitives and must not duplicate component CSS.

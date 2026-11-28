# ADR reconciliation
| Conflict | Effective baseline | Gate |
|---|---|---|
| BE-ADR-006 / DB-ADR-002 vs DB-ADR-016 | Dynamic prefix + global tables | Prisma/resolver/migration POC |
| AUTH-ADR-002/004 earlier OAuth vs latest feedback | Gmail + local password; LINE LIFF; Google OAuth deferred | Auth spec and credential lifecycle |
| LINE-ADR-010 earlier LIFF-only | Direct private chatbot postback + LIFF + Backoffice | signed postback and concurrency POC |
| ADR-008 worker vs BE-ADR-008/009 | Worker design retained; queue/outbox/implementation deferred | later review |
| Blueprint FR-11–14 / FR-16 / NFR-06 vs deferred automation | Requirements retained; automatic summary, post-summary updates, scheduled reminders and automatic retry not implemented now | Product Owner confirms delivery phase; manual retry only |
| Portal onboarding vs repo-only portal | Portal deferred; registration entrypoint unresolved | approve onboarding spec |
| Candidate 35 entities vs global registry/auth/action records | Logical model only; no final physical schema | reconcile in DB spec |
| Free quota vs Phase 2 billing | Quota requirement retained; decide Phase 1 enforcement before real pilot | product review |
| FR-19 calendar vs phase 2 | Preserve requirement; exact delivery phase needs confirmation | roadmap review |
| PStack vs OpenSpec | OpenSpec canonical; PStack conditional | version compatibility |
No silent changes to product blueprint. No architecture revision without owner approval.

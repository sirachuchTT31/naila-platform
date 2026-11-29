# Dependency Security

## ADDED Requirements

### Requirement: Dependency remediation is compatibility-safe

The repository SHALL remediate actionable vulnerabilities without unapproved major dependency upgrades.

#### Scenario: Audit findings are reconciled

- **WHEN** the security task is reviewed
- **THEN** every advisory has an affected path, runtime exposure assessment and owner-approved remediation option

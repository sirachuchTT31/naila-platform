---
name: naila-quality
description: Apply NaiLa quality standards when working on relevant changes.
---
# Workflow
1. Read relevant architecture/ADR and active approved spec.
2. Affected tests then required CI; independent critical review; report evidence and blockers.
3. Verify relevant acceptance criteria and report actual results.
4. Stop on unresolved decisions or deferred dependencies.

## Runtime/source consistency

- When runtime output contradicts source, inspect the listening port, owning PID and endpoint response before making another code change. Restart or isolate stale Next.js/Turbo processes when the running artifact is older than the source.
- A passing typecheck is not enough for route-flow work; exercise the real redirect, cookie and follow-up request sequence.

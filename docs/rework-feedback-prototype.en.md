# Rework feedback comparison prototype

**English** · [简体中文](rework-feedback-prototype.zh-CN.md)

This review branch demonstrates the bounded UI proposal in [#1521](https://github.com/mdiri-ai/SoduWork/issues/1521). A reviewer who returned a report with two requested changes needs to compare both original notes with the next fixed delivery. A later version can address only one of those changes.

`client/components/panels/task-rework-comparison.js` is a standalone, read-only rendering helper. It is not loaded by a production page or called by the existing approval card. Run its checks from the repository root:

```sh
node --test client/tests/task-rework-comparison.test.cjs
```

The helper accepts the existing acceptance-context response, the current approval, and an optional list of artifact records already authorized for that task. It renders nonempty `rework` rows only when the approval and fixed artifact match and the server explicitly included execution context. It preserves original note text and source order, escapes content, and labels a rejected version only when its sequence is present in a matching task artifact record. It introduces no write, decision, approval permission or public endpoint.

Local evaluation used the production acceptance-context and gate services with isolated SQLite, synthetic users, V1 rejection feedback and a partially repaired V2 report. Electron 44.9.3 rendered the existing card and the standalone comparison together. That verifies the proposed presentation with real context shapes; it does not verify a full product integration or a new native installer.

Before a feature PR, agree on the scope in the existing Issue. A production implementation would still need to load and invalidate context for the exact active approval, preserve polling and note drafts, handle stale versions and permission changes, cover direct-review behavior, add paired locale strings, and define presentation for older records without an artifact link. This branch demonstrates the comparison without making those integration decisions implicitly.

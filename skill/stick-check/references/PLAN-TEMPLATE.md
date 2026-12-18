# One-shot plan packet

**Setup:** Operator; exact target/baseline and sources; constraints; verified context vs. unknowns; and a short Grill for remaining owner decisions.

**Desired outcome and end test:** What must be visible, where the operator starts, the comparison rule, evidence to save, and who verifies it. Record non-goals separately.

**Design and dependency tree:**
```text
Setup + exact authority
  → ordered build steps
    → isolated pre-test using the end-test rule
      → preventative guard
        → end test and independent readback
```

**Execution:** One line per step: ID / action / prerequisites / permission needed / exit check / rollback if affected. Say what continues when one branch is blocked.

**Permissions vs. authorization:** What may be accessed or written, the exact action and destination, decision owner, evidence of the grant, and stop condition. Do not execute steps with unconfirmed authority.

**Testing:** Name the end test before the pre-test. Each test needs expected and actual results, a good control, a deliberate bad case, limitations and a receipt. Mark not run explicitly.

**Final disposition:** Outcome reached, failed, or unknown; what was actually verified; open items; one next action. Never infer publication or release.

## Optional offline verifier format

Use the two JSON files under `example/` as starting points. The plan declares setup items, ordered steps, allow/deny boundaries, end test, pre-test relation and guard. In the manifest, list the exact `foresight-plan.json` and any other evidence by plain filename and SHA-256. Select both JSON files and all listed evidence together. Use synthetic files in public examples. The verifier checks the packet, not the truth of human claims or permission grants.

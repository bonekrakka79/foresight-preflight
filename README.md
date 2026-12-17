# Foresight Preflight
An open-source **agent skill and offline preflight checker** for AI-assisted builds, handoffs, and releases. Use it to catch missing dependencies, unapproved steps, and gaps in test evidence before work starts. It checks the plan; it never runs the plan.

## Get started

- **Try the offline checker:** [Download the ZIP](https://github.com/bonekrakka79/foresight-preflight/archive/refs/heads/main.zip), unzip it, open `Foresight-Preflight.html`, and select **Run Practice**. No account, installation, or network is needed to run the downloaded checker.
- **Add the agent skill:** Use the direct GitHub install command in a compatible host. This works without waiting for a Skills directory listing:

```sh
npx skills add bonekrakka79/foresight-preflight --skill foresight-preflight
```

Read the [skill instructions](skill/foresight-preflight/SKILL.md), start from the [plan template](skill/foresight-preflight/references/PLAN-TEMPLATE.md), or select all three files in [the example packet](example/) and run the checker.

The verifier checks selected bytes against the supplied manifest and verifies the structure of the declared plan. It does not authenticate the source, grant permission, or prove the plan was executed. Receipts are optional local downloads and may contain file names and hashes.

**Move the Run box:** Use **Move Run box below results** or **Move Run box above results**. Both work with the keyboard. The box stays in the normal layout rather than covering results.

**Developer check:** `node --test tests/*.test.cjs`. The app requires no Node installation on the reader's machine. Mac Safari verified the built-in practice and the sample file selection. The optional receipt download may require a browser permission. You can review results on screen without changing that permission.

## About the creator

Built by [Justin Burns (boneFIEDesign)](https://github.com/bonekrakka79). [Open an issue](https://github.com/bonekrakka79/foresight-preflight/issues) to report a bug or suggest a small improvement.

## License

[MIT](LICENSE).

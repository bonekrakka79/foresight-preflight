# Foresight Preflight
A small reusable planning skill plus an offline one-button verifier. It catches missing setup, out-of-order dependencies, an unbound pre-test, missing final evidence, and a step that still requires permission. It never executes the plan.

**Try it:** Unzip, open **Foresight-Preflight.html**, and press **Run Practice**. To verify your own plan packet, select the three files in **example/** together and press the same button. The sample format is also explained in [the plan template](skill/foresight-preflight/references/PLAN-TEMPLATE.md).

The verifier checks selected bytes against the supplied manifest and verifies the structure of the declared plan. An assistant can prepare files in that format; there is no automatic integration, source-identity verification, permission grant, or proof the plan was executed. No network, account, storage service, installation, or project changes. Receipts are optional local downloads that can reveal file names and hashes.

**Move the Run box:** Use **Move Run box below results** or **Move Run box above results**. Both work with the keyboard. The box stays in the normal layout rather than covering results.

**Developer check:** `node --test tests/*.test.cjs`. The app requires no Node installation on the reader's machine. Mac Safari verified the built-in practice and the sample file selection. The optional receipt download may require a browser permission. You can review results on screen without changing that permission.

## License

[MIT](LICENSE).

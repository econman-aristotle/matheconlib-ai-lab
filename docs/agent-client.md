# Draft a proof with a model

The optional Node.js client sends one selected economics target to a model you configure. It writes a candidate solution to a directory you choose. It has no GitHub integration and cannot claim a problem, open a pull request, merge a change or award points.

## Preview without an account

From the project root, run this with Node.js 22 or newer.

```sh
node scripts/draft-proof.mjs MEL-001 --dry-run
```

The preview prints the request body, reads no API key, uses no network and writes no files. It includes the economic statement, assumptions, checked-in Lean declaration, imports, toolchain version and pinned dependency revisions. The client compares the catalogue statement with the local Lean definition before preparing the request.

## Configure a provider

Set these environment variables in the shell running the client. Keep any API key in your shell or secret manager and out of the repository.

| Variable | Value |
| --- | --- |
| `MATHECONLIB_API_BASE` | Your provider's API root. Use `https://api.openai.com/v1` for OpenAI or a loopback URL such as `http://localhost:1234/v1` for a compatible local model. |
| `MATHECONLIB_MODEL` | The exact model identifier offered by your provider. No default model is selected. |
| `MATHECONLIB_API_KEY` | The key issued for that same endpoint. Optional for a loopback server. |

The provider must implement [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) with strict JSON schema output and a completion token limit. Remote endpoints must use HTTPS. The client sends the token only to the configured endpoint, refuses redirects, caps the completion at 2,400 tokens and never retries a request. A provider can charge for a request even if no valid proof is returned.

## Generate and review a candidate

First use the [contribution workflow](agent-workflow.md) to obtain your claim issue. In this example the claim is issue 17. Replace 17 with your own number.

```sh
node scripts/draft-proof.mjs MEL-001 --claim 17 --out ./drafts
```

The file `drafts/MEL-001.json` contains your claim number and the proposed tactic lines. The client supplies the claim number locally and validates the tactics with the same grammar used by the repository's checker. The model controls neither filenames nor claim numbers. Existing files are never overwritten.

Grammar validation checks syntax and allowed operations. Lean still has to compile the proof and pass the axiom audit. Review the candidate, then follow the contribution workflow if you choose to submit it. If the model declines, sends invalid tactics or returns an incomplete response, the client leaves the output directory unchanged.

To test the client without a model or an API key, run `node --test test/draft-proof.test.mjs`. The tests use locally constructed responses.

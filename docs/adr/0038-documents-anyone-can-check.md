# 38. Documents anyone can check

Status: accepted

## Context

A certificate leaves the app as paper or PDF. An employer or a funder who receives one has no
account here, and the app has no server they could ask.

## Decision (M77)

- **The document is in its link.** The QR code holds what the certificate says (name, training,
  dates, hours, provider, reference) and the organisation's Ed25519 signature. `/verify` checks
  it in the browser. The data sits after the `#`, so it is never sent to the site's host.
- **One key per organisation**, the one that already signs badges (ADR 6). The device holding it
  signs every certificate in force as it arrives, whoever issued it, past ones included. The
  signature covers a fixed prefix, so nothing else signed with that key can pass for a document.
- **The page says what it can't know**: whose key it is, and whether the document was cancelled
  since. It shows the key's fingerprint, to compare with the one the organisation publishes.
- **The same as Open Badges 3.0**, as a `CertificateOfCompletion`, for people to keep. An RNCP or
  RS code is an `alignment`: the training prepares for it, the credential doesn't award it.
- The proof is an event sealed like the certificate, for the learner and the staff.

## Consequences

- Anyone holding the paper can read what its code says, which is what the paper says already.
- Results are not in the code. A changed attestation shows only if what the code holds changed.
- Without the key's device, new certificates wait for their code. They are valid without it.
- A replaced key leaves older documents valid: their fingerprint is the old one, so both should
  stay published.

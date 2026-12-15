# Range API

MarteauTerapie talks to a cyber range through a small JSON API. Any range that implements
it can be connected by an organisation admin (Labs → Connected ranges). The built-in
practice range implements the same operations inside the browser.

All requests go to the base address the admin entered, over HTTPS, with
`Accept: application/json` and the browser's credentials (`credentials: include`), so a
range can rely on its own sign-on cookies. The range must allow the app's origin with
CORS. Errors use any 4xx/5xx status and, if possible, a body `{ "error": "message" }`.

## Scenarios

`GET /scenarios` returns the scenarios a range offers:

```json
[
  {
    "id": "web-recon",
    "title": "Web server recon",
    "summary": "Map a small web server and find what its owners forgot to hide.",
    "difficulty": "easy",
    "minutes": 30,
    "tags": ["web", "recon"]
  }
]
```

`difficulty` is `easy`, `medium` or `hard`; `minutes` is the suggested time limit.

`GET /scenarios/{id}` adds the briefing and the objectives:

```json
{
  "id": "web-recon",
  "title": "Web server recon",
  "summary": "…",
  "difficulty": "easy",
  "minutes": 30,
  "tags": ["web"],
  "briefing": "You are on an attack box…",
  "objectives": [
    {
      "id": "db-port",
      "title": "Which TCP port is the database listening on?",
      "points": 10,
      "hint": "Scan the target",
      "check": {
        "kind": "flag",
        "salt": "at-least-8-characters",
        "hash": "<hex sha256 of salt + answer>",
        "caseSensitive": false
      }
    },
    { "id": "kill", "title": "Stop the miner", "points": 15, "check": { "kind": "range" } }
  ]
}
```

- `flag` objectives are checked by the platform: it never sees the answer, only
  `sha256(salt + answer)`, where the answer is trimmed and, unless `caseSensitive`,
  lower-cased before hashing.
- `range` objectives are checked by the range (see below).
- Points are whole numbers from 1 to 100; a scenario has 1 to 20 objectives.

The objectives are copied into the lab exercise when a teacher adds it. Changing a
scenario later does not change exercises that already use it.

## Labs

`POST /labs` starts a lab:

```json
{ "scenario": "web-recon", "tenant": "org-id", "user": "user-id", "minutes": 30 }
```

and returns a lab session:

```json
{
  "id": "session-id",
  "scenario": "web-recon",
  "state": "running",
  "access": { "kind": "url", "url": "https://range.example/console/session-id" }
}
```

- `state` is `provisioning`, `running`, `stopped` or `gone`.
- `access` is either `{ "kind": "url", "url": "…" }` (opened in a new tab: a web console,
  a remote desktop…) or `{ "kind": "terminal", "prompt": "user@host", "motd": "…" }` for
  ranges that run commands through `exec` below.
- The range should stop the lab after `minutes`. The platform refuses submissions after
  that time anyway.

`GET /labs/{id}` returns the same session object. Answer `404` for a lab the range no
longer knows: the learner is offered a new one.

`POST /labs/{id}/exec` with `{ "command": "ls -la" }` returns `{ "output": "…" }`
(terminal access only).

`POST /labs/{id}/objectives/{objective}/check` with `{}` (or `{ "answer": "…" }`) returns
`{ "correct": true }` and optionally a `message`. The platform calls it for `range`
objectives and records the verdict.

`DELETE /labs/{id}` stops the lab.

## Trust

Verdicts are recorded by the learner's browser, like every other event of this static
app. A future version will accept a signed receipt with each verdict, verified with the
range's public key; ranges should be ready to sign `{lab, objective, correct, time}`.

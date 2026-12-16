// STAR script card: each step adds the next line of the answer.
export default {
  "card": {
    "emoji": "🧯",
    "hook": "Own it, stop the bleeding, find the cause, make it impossible to repeat.",
    "facts": [
      "No blame: say what <b>you</b> did or missed.",
      "<b>Mitigate first</b> (rollback, flag, pause), root-cause second.",
      "A <b>systemic</b> fix (test, alert, idempotency, timeout), not \"I'll be careful\"."
    ],
    "trap": "A fake failure (\"I care too much\") or blaming a teammate or vendor."
  },
  "scenarios": [
    {
      "name": "Production incident (template)",
      "steps": [
        {
          "text": "<b>S</b>: \"After [a deploy], [service] started [timing out / double-processing]. PagerDuty fired on [error rate].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Situation",
                  "\"After [a deploy], [service] started [timing out / double-processing]. PagerDuty fired on [error rate].\""
                ],
                "id": "r0",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>T</b>: \"I was on-call and [had shipped the change].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Task",
                  "\"I was on-call and [had shipped the change].\""
                ],
                "id": "r1",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>A</b>: \"Rolled back in [N] min, then DataDog traces + Splunk logs showed [missing timeout / non-idempotent consumer]. Fixed with [timeout + breaker / idempotency key]. Wrote the postmortem.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Action",
                  "\"Rolled back in [N] min, then DataDog traces + Splunk logs showed [missing timeout / non-idempotent consumer]. Fixed with [timeout + breaker / idempotency key]. Wrote the postmortem.\""
                ],
                "id": "r2",
                "hl": true
              }
            ]
          }
        },
        {
          "text": "<b>R</b>: \"Impact limited to [N] min; no repeat since. Added [CI check / alert / runbook].\" <b>L</b>: \"I now [add timeouts by default / test duplicates explicitly].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Result + Learning",
                  "\"Impact limited to [N] min; no repeat since. Added [CI check / alert / runbook].\" <br><b>Learning:</b> \"I now [add timeouts by default / test duplicates explicitly].\""
                ],
                "id": "r3",
                "tone": "green",
                "hl": false
              }
            ]
          },
          "note": "^Replace anything in [brackets] with what really happened."
        }
      ],
      "engine": "table",
      "cfg": {
        "tables": [
          {
            "id": "s",
            "name": "STAR script: Production incident (template)",
            "cols": [
              "",
              "what you say"
            ],
            "tone": "purple",
            "wrap": true
          }
        ]
      }
    }
  ]
};

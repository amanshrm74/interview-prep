// STAR script card: each step adds the next line of the answer.
export default {
  "card": {
    "emoji": "🏆",
    "hook": "Ownership end to end: a real problem, your decisions, risk managed, people brought along, and a number at the end.",
    "facts": [
      "Lead with the <b>business stakes</b>, then <b>your decisions</b> and why.",
      "Show <b>risk management</b>: parallel run, phased cutover, rollback, monitoring.",
      "End with a <b>metric</b> and what became standard afterwards."
    ],
    "trap": "Describing how SQS works instead of what you decided and why."
  },
  "scenarios": [
    {
      "name": "Lambda + SQS migration",
      "steps": [
        {
          "text": "<b>S</b>: \"A critical document workflow at Algoworks ran on a polling service that [struggled under load]. The business depended on it daily.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Situation",
                  "\"A critical document workflow at Algoworks ran on a polling service that [struggled under load]. The business depended on it daily.\""
                ],
                "id": "r0",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>T</b>: \"I owned moving it to an event-driven design: no downtime, no lost messages.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Task",
                  "\"I owned moving it to an event-driven design: no downtime, no lost messages.\""
                ],
                "id": "r1",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>A</b>: \"SQS + Lambda with a DLQ and idempotent handlers; both systems in parallel comparing outputs; phased cutover by [document type] with a rollback switch and dashboards.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Action",
                  "\"SQS + Lambda with a DLQ and idempotent handlers; both systems in parallel comparing outputs; phased cutover by [document type] with a rollback switch and dashboards.\""
                ],
                "id": "r2",
                "hl": true
              }
            ]
          }
        },
        {
          "text": "<b>R</b>: \"10K+ messages/day, [no lost messages, X% faster].\" <b>L</b>: \"Parallel runs + phased cutovers are now my default for risky migrations.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Result + Learning",
                  "\"10K+ messages/day, [no lost messages, X% faster].\" <br><b>Learning:</b> \"Parallel runs + phased cutovers are now my default for risky migrations.\""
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
            "name": "STAR script: Lambda + SQS migration",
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

// STAR script card: each step adds the next line of the answer.
export default {
  "card": {
    "emoji": "🌱",
    "hook": "Lead without the title: the proof is what others can do when you are not in the room.",
    "facts": [
      "Mentoring: agree a goal → real ownership with a safety net → pair, then step back → specific feedback.",
      "Influence: start from a felt pain → small pilot → show results → make it the default (templates, CI).",
      "Credit the mentee; describe what changed for them."
    ],
    "trap": "Taking credit for the mentee's success, or \"I help everyone\" with no example."
  },
  "scenarios": [
    {
      "name": "Mentoring (template)",
      "steps": [
        {
          "text": "<b>S</b>: \"A [junior engineer] joined and had never built [event-driven AWS services].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Situation",
                  "\"A [junior engineer] joined and had never built [event-driven AWS services].\""
                ],
                "id": "r0",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>T</b>: \"I offered to help them own [our SQS consumers] independently.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Task",
                  "\"I offered to help them own [our SQS consumers] independently.\""
                ],
                "id": "r1",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>A</b>: \"Agreed a goal, gave a real scoped ticket, paired on the first design, then reviewed PRs with specific feedback; they wrote the runbook and presented it.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Action",
                  "\"Agreed a goal, gave a real scoped ticket, paired on the first design, then reviewed PRs with specific feedback; they wrote the runbook and presented it.\""
                ],
                "id": "r2",
                "hl": true
              }
            ]
          }
        },
        {
          "text": "<b>R</b>: \"In [N weeks] they owned it and handled an on-call issue alone.\" <b>L</b>: \"Ownership with a safety net teaches faster than explanations.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Result + Learning",
                  "\"In [N weeks] they owned it and handled an on-call issue alone.\" <br><b>Learning:</b> \"Ownership with a safety net teaches faster than explanations.\""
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
            "name": "STAR script: Mentoring (template)",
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

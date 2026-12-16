// STAR script card: each step adds the next line of the answer.
export default {
  "card": {
    "emoji": "🎬",
    "hook": "A short film in four scenes: Situation, Task, Action (the longest), Result, plus one closing line of Learning. Six good films cover every question.",
    "facts": [
      "~2 minutes: S+T ≈ 20%, <b>A ≈ 60%</b>, R+L ≈ 20%.",
      "Say <b>\"I\"</b> for your actions, and give at least one <b>number</b> in the result.",
      "Keep 6–8 stories and map each to several question types."
    ],
    "trap": "Spending a minute on background and rushing the actions: the part they actually score."
  },
  "scenarios": [
    {
      "name": "One story, STAR",
      "engine": "table",
      "cfg": {
        "tables": [
          {
            "id": "s",
            "name": "STAR script: One story, STAR",
            "cols": [
              "",
              "what you say"
            ],
            "tone": "purple",
            "wrap": true
          }
        ]
      },
      "steps": [
        {
          "text": "<b>S</b>: \"At Algoworks, a critical document workflow ran on a polling service that was hard to scale and failed under load.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Situation",
                  "\"At Algoworks, a critical document workflow ran on a polling service that was hard to scale and failed under load.\""
                ],
                "id": "r0",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>T</b>: \"I owned moving it to an event-driven design without losing a single message or stopping the business.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Task",
                  "\"I owned moving it to an event-driven design without losing a single message or stopping the business.\""
                ],
                "id": "r1",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>A</b>: \"I designed Lambda + SQS with DLQs and idempotent handlers, ran both systems in parallel, and cut over in phases by document type, with dashboards and rollback at each phase.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Action",
                  "\"I designed Lambda + SQS with DLQs and idempotent handlers, ran both systems in parallel, and cut over in phases by document type, with dashboards and rollback at each phase.\""
                ],
                "id": "r2",
                "hl": true
              }
            ]
          }
        },
        {
          "text": "<b>R</b>: \"It now handles 10K+ messages a day with [no lost messages / fewer incidents / lower cost].\" <b>L</b>: \"Phased cutovers with parallel runs are now my default for risky migrations.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Result + Learning",
                  "\"It now handles 10K+ messages a day with [no lost messages / fewer incidents / lower cost].\" <br><b>Learning:</b> \"Phased cutovers with parallel runs are now my default for risky migrations.\""
                ],
                "id": "r3",
                "tone": "green",
                "hl": false
              }
            ]
          },
          "note": "^Fill the [brackets] with your real numbers."
        }
      ]
    },
    {
      "name": "Story bank",
      "engine": "table",
      "cfg": {
        "tables": [
          {
            "id": "b",
            "name": "your story bank → questions it answers",
            "cols": [
              "story",
              "impact",
              "failure",
              "conflict",
              "ambiguity",
              "leadership"
            ],
            "tone": "purple"
          }
        ]
      },
      "steps": [
        {
          "text": "Six stories, each re-cut for several question types. ✓ = a natural fit.",
          "rows": {
            "b": [
              {
                "c": [
                  "Lambda + SQS migration (Algoworks)",
                  "✓",
                  "",
                  "✓",
                  "✓",
                  ""
                ],
                "id": "1"
              },
              {
                "c": [
                  "AI loan-document pipeline (−40% review)",
                  "✓",
                  "",
                  "",
                  "✓",
                  "✓"
                ],
                "id": "2"
              },
              {
                "c": [
                  "GDPR deletion pipeline, 1M+ requests (EPAM)",
                  "✓",
                  "",
                  "",
                  "✓",
                  ""
                ],
                "id": "3"
              },
              {
                "c": [
                  "On-call incident (DataDog/PagerDuty)",
                  "",
                  "✓",
                  "",
                  "",
                  ""
                ],
                "id": "4"
              },
              {
                "c": [
                  "Redis rate limiter design debate",
                  "",
                  "",
                  "✓",
                  "",
                  "✓"
                ],
                "id": "5"
              },
              {
                "c": [
                  "Mentoring / review practices",
                  "",
                  "",
                  "",
                  "",
                  "✓"
                ],
                "id": "6"
              }
            ]
          }
        },
        {
          "text": "Before an interview, re-read the bank and the company's values, and decide which story leads for each value.",
          "note": "+Six well-rehearsed real stories beat twenty half-remembered ones."
        }
      ]
    }
  ]
};

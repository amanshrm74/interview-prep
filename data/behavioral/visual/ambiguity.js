// STAR script card: each step adds the next line of the answer.
export default {
  "card": {
    "emoji": "🌫️",
    "hook": "Turn fog into a plan: ask the questions that matter, write down assumptions, ship a thin slice, make trade-offs visible.",
    "facts": [
      "Clarify: user, decision supported, definition of success, what the deadline is tied to.",
      "Ship a <b>thin end-to-end slice</b> that proves the riskiest part first.",
      "Scope vs date vs quality: <b>show options</b>, recommend one, let the owner decide."
    ],
    "trap": "Making the story about heroics (\"I worked all weekend\") instead of judgement."
  },
  "scenarios": [
    {
      "name": "AI document pipeline",
      "steps": [
        {
          "text": "<b>S</b>: \"We wanted to use AI for loan documents, but which documents, which fields and what accuracy were undefined.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Situation",
                  "\"We wanted to use AI for loan documents, but which documents, which fields and what accuracy were undefined.\""
                ],
                "id": "r0",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>T</b>: \"I was asked to design and build the first version.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Task",
                  "\"I was asked to design and build the first version.\""
                ],
                "id": "r1",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>A</b>: \"Found where ops spent review time, picked [2 document types], agreed fields and an accuracy bar, shipped extraction with evidence + human review, measured weekly on a labelled set.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Action",
                  "\"Found where ops spent review time, picked [2 document types], agreed fields and an accuracy bar, shipped extraction with evidence + human review, measured weekly on a labelled set.\""
                ],
                "id": "r2",
                "hl": true
              }
            ]
          }
        },
        {
          "text": "<b>R</b>: \"About 40% less manual review effort [over N months].\" <b>L</b>: \"Define good enough with users and measure it before automating.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Result + Learning",
                  "\"About 40% less manual review effort [over N months].\" <br><b>Learning:</b> \"Define good enough with users and measure it before automating.\""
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
            "name": "STAR script: AI document pipeline",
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

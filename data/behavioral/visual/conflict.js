// STAR script card: each step adds the next line of the answer.
export default {
  "card": {
    "emoji": "🤝",
    "hook": "About ideas, not people: understand their view, bring evidence, agree who decides, then commit fully.",
    "facts": [
      "Start by <b>understanding</b> their constraints and restating them fairly.",
      "Use <b>evidence</b>: a one-page trade-off doc, a benchmark, a prototype.",
      "<b>Disagree and commit</b>, and mention the relationship afterwards."
    ],
    "trap": "A story where you were simply right and everyone else was wrong."
  },
  "scenarios": [
    {
      "name": "Design disagreement (template)",
      "steps": [
        {
          "text": "<b>S</b>: \"For [rate limiting public APIs at EPAM], the team leaned towards [gateway throttling only].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Situation",
                  "\"For [rate limiting public APIs at EPAM], the team leaned towards [gateway throttling only].\""
                ],
                "id": "r0",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>T</b>: \"I believed we needed [per-user limits shared across instances].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Task",
                  "\"I believed we needed [per-user limits shared across instances].\""
                ],
                "id": "r1",
                "hl": false
              }
            ]
          }
        },
        {
          "text": "<b>A</b>: \"I asked what worried them ([running Redis, latency]), wrote a one-page comparison and built a Lua token-bucket prototype ([&lt; 1 ms]). We agreed on [gateway + Redis per-user limits] with a review after [2 weeks].\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Action",
                  "\"I asked what worried them ([running Redis, latency]), wrote a one-page comparison and built a Lua token-bucket prototype ([&lt; 1 ms]). We agreed on [gateway + Redis per-user limits] with a review after [2 weeks].\""
                ],
                "id": "r2",
                "hl": true
              }
            ]
          }
        },
        {
          "text": "<b>R</b>: \"[Abuse / noisy-neighbour issues dropped]; we co-owned it.\" <b>L</b>: \"A prototype and a page of trade-offs beat long meetings.\"",
          "+rows": {
            "s": [
              {
                "c": [
                  "Result + Learning",
                  "\"[Abuse / noisy-neighbour issues dropped]; we co-owned it.\" <br><b>Learning:</b> \"A prototype and a page of trade-offs beat long meetings.\""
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
            "name": "STAR script: Design disagreement (template)",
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

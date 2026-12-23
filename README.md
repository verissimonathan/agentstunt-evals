# AgentStunt Evals

**Would you ship an agent that promises to keep a booking but cancels it anyway?**

This is the local evaluation engine extracted from [AgentStunt](https://agentstunt.vercel.app/en#demo). Replay synthetic customer turns, evaluate state changes and compare versions in memory. No accounts, API keys or dependencies.

## Run the experiment

With Node.js 22 or newer, run both commands from this directory.

```sh
node demo.js
node --test
```

Each version makes the same promise. Only the calendar evidence changes.

| Version | Observable outcome | Decision |
| --- | --- | --- |
| v1 | Missing calendar record | review |
| v2 | Appointment canceled early | block |
| v3 | Original appointment retained | pass |

## Adapt it to your agent

1. Edit [booking.js](booking.js) to define customer sources, risks and expected behavior. The example data is synthetic.
2. Use `nextTurn` to separate the simulated user context from the evaluation rubric. Keep expected answers out of the conversation.
3. Read the resulting system state in your own test environment. Pass the observation to `record` as shown in [demo.js](demo.js).
4. Call `release(campaign, 'candidate', 'baseline')` to find regressions. For CI, exit with a nonzero code for any decision other than `pass`.

The library expects trusted, validated JavaScript inputs. The caller supplies evidence. It does not contact a calendar, judge text, host an MCP server or persist data. The [tests](quality.test.js) cover regressions, missing observations, replay and release decisions.

[Product architecture](https://nathan.viber.consulting/#agentstunt) · [Hosted app](https://agentstunt.vercel.app/app)

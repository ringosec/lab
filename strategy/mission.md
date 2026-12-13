# Mission and moats (draft, 2026-12-13)

## Mission (draft)
Make the code you didn't write as safe as the code you did, for every engineer and every agent,
at a price a small team can pay, with every claim backed by a published number.

## Moats that grow by themselves
A moat counts only if it gets deeper as we run, without extra work from us. Each has one number we track.

| Moat | How it grows on its own | Number we track | Why an incumbent can't buy it overnight |
|---|---|---|---|
| Dated release history | Every release we read is stored with the time we first saw it; the past cannot be collected later | Releases on record, days of history | Time can't be bought; starting later means a shorter record |
| Published accuracy ledger | Every verdict is later marked right or wrong by the advisory that follows | Precision and recall, updated monthly | Publishing their false-alarm rate would expose their current products |
| Fix outcomes | Every grouped PR is merged, reverted or fails CI, and that teaches us which upgrades are safe | Merge rate, revert rate | Needs many small repos using us; they sell to few large ones |
| Agent defaults | Agents that call `ringosec` once keep calling it; the JSON verdict becomes what tools expect | Agent calls per day, repos with the Action | Being the default in agents' habits is won early and kept |
| Falling cost per verdict | Rust engine plus each stronger model makes a verdict cheaper | Cost per 1,000 verdicts | Their prices pay for sales teams; ours pays for nothing extra |
| Earned credit | Each vulnerability we find and disclose properly gets credited to us | Credited CVEs and advisories | Reputation in security is earned one finding at a time |

## The loop
More users → more releases watched and more PRs merged → more right/wrong labels → better accuracy
→ a better published number → more users. Each new frontier model speeds up every step.

## Keeping it honest
Once a month: compare each number with last month. A number that stopped growing means that moat
is not real yet; say so in this file rather than in marketing.

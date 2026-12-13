# Can we afford to watch all of npm? (2026-12-13)

**Measured:** npm's change feed moved 806 sequence numbers in 10 minutes (Sat 2026-12-13, afternoon UTC),
about 116,000 per day. Sequence numbers over-count releases (metadata edits count too), so new releases are
at most this, likely fewer. Weekdays will be higher; re-measure over a full week before sizing.

**Estimate per day at 116k changes (upper bound):**
| Step | Cost |
|---|---|
| Read the change feed and package metadata | Free API; one small server |
| Download and diff tarballs (~100 KB average, assumed) | ~12 GB/day, ~350 GB/month: inside a ~€5/month server's included traffic |
| Rust parse + rule checks, at ~1.3 changes/second | A fraction of 2 vCPU |
| LLM review on every change | Not affordable: even $0.002 each is ~$230/month, and we pay that before any revenue |
| LLM review only on releases our cheap checks flag, of packages with real downloads | Tens of dollars/month (to measure) |

**Conclusion:** the deterministic watch over all of npm fits in a small server, roughly €5–20/month,
well inside the $500–600 budget. The model is the cost, so the model only reviews what the cheap checks
already flagged. PyPI is smaller than npm and fits on the same server.

**Unmeasured:** real tarball sizes, the share of changes that are new versions, and how many our cheap
checks flag. All three come out of a one-week run on one server.

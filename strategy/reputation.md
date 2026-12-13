# Reputation strategy (2026-12-13)

Reputation in security is earned in one currency: **being right in public, repeatedly, and owning it
when wrong.** We have no brand budget, so every step below costs time, not money.

## Who must trust us, in order
1. **Maintainers** of the packages we scan. They answer "is this scanner fair?" for everyone else.
2. **Developers and agents** using the free check. They decide by whether the verdict was right.
3. **Security researchers.** Their citations make us credible to buyers.
4. **Buyers** (security leads, registries). They check what 1–3 already say about us.

## The five moves
1. **Fix bugs; don't announce them.** Each true positive goes to its maintainer privately with a
   proposed patch. We publish only after the fix ships (or after 90 days), credit the maintainer,
   and never name an open finding. Measure: disclosures sent, fixes merged, median days to fix.
2. **Publish precision, including the misses.** A per-rule public scoreboard, with false alarms
   listed and how we fixed the rule. No competitor does this; it is our signature.
3. **Open data reports on a schedule.** A quarterly "state of third-party code" report built from
   the verdict history: numbers only, reproducible from our files, no names of unfixed packages.
4. **Reproducible benchmarks anyone can re-run.** Our engine vs others on public seeds. One command
   reproduces it; we invite the other vendors to correct us.
5. **Earn standards credibility.** CVEs for fixed bugs (we become a known reporter); contribute
   rules and test cases to OWASP and OpenSSF projects; get listed in their tool catalogs.

## What we never do
- Fear marketing, "X% of packages are vulnerable" headlines without a fix count beside them.
- Name an unfixed package, or a maintainer, in public.
- A claim without the command that reproduces it.
- Attack a competitor by name; publish the benchmark and let it speak.

## Measures (feed VALUES.md "How we know")
- Fixes merged upstream from our disclosures (count, and share of TPs disclosed).
- CVEs credited to Ringo.
- Outside re-runs of our benchmark; outside citations of our reports.
- Maintainer complaints of an unfair finding (target: each one answered in public, rule fixed or
  finding defended with evidence).

## First 90 days
1. Turn the 25 true positives from seed 11 into private disclosures with patches.
2. Publish the precision scoreboard page (static, from `scoreboard.jsonl`).
3. First benchmark write-up, once the LLM baseline is in.
4. Request CVEs for the fixes that ship.

## Ofri's calls
Anything published under Ofri's name, first contact with a maintainer, and the disclosure policy
text itself before it goes public.

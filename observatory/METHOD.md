# Observatory methodology

A quiet, public-data companion to the original artwork. The workflow is scheduled every three hours at minute 17 UTC; it also supports manual dispatch. GitHub schedules and image caching can delay display. No paid API, personal token or private repository access is needed. The built-in workflow token is used only to publish the three generated files.

- **Public projects:** paginate the public GitHub user repository endpoint; count owned, public, non-fork repositories (including archived ones), excluding this profile repository. Stars are the sum of their current stargazer counts, not unique people. Projects pushed counts repositories whose last push timestamp falls in the rolling 24 hours; it is not commits or personal contributions and can include automation/collaborators. Source: https://docs.github.com/en/rest/repos/repos
- **Hacker News:** Algolia indexed stories and Show HN submissions within the same rolling 24-hour window, using creation timestamps. Show HN is a subset, not a count of distinct startups. Index delays can affect counts. Approximate counts explicitly flagged by the API are rejected. Source: https://hn.algolia.com/api
- **Mathematics:** count questions created on Mathematics Stack Exchange over the rolling 24 hours, using the questions API and total filter. This excludes deleted or unavailable posts. Source: https://api.stackexchange.com/docs/questions

Each group has a measurement timestamp; failed fetches preserve the previous data with a cached label, or display a dash if no data exists. No fake numbers. The JSON is an aggregate snapshot, not a historical archive. Public data can be delayed and revised. The schedule excludes the profile repository from its own activity metric. The initial committed view is intentionally unmeasured until the first successful run.

Run locally with Node.js 20+ from the root: `node observatory/refresh.mjs --self-test`, then `node observatory/refresh.mjs`. No dependencies. A non-fast-forward publication is rejected rather than overwriting concurrent edits.

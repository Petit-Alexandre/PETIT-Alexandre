// Reads public profile data from the GitHub GraphQL API -> profile/data/github.json
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const config = JSON.parse(fs.readFileSync(new URL('profile/config.json', root), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch, the cards will use sample data.');
  process.exit(0);
}

const query = `query($login: String!) {
  user(login: $login) {
    login name avatarUrl
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100) {
      totalCount
      nodes { stargazerCount languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } } }
    }
    contributionsCollection {
      totalCommitContributions
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
  body: JSON.stringify({ query, variables: { login: config.github } }),
});
const json = await res.json();
if (!res.ok || json.errors || !json.data?.user) throw new Error(`GitHub API error: ${res.status} ${JSON.stringify(json.errors || json.message)}`);
const u = json.data.user;

const langs = new Map();
let stars = 0;
for (const repo of u.repositories.nodes) {
  stars += repo.stargazerCount;
  for (const { size, node } of repo.languages.edges) {
    const l = langs.get(node.name) || { name: node.name, color: node.color || '#888888', size: 0 };
    l.size += size;
    langs.set(node.name, l);
  }
}
const cal = u.contributionsCollection.contributionCalendar;
const out = {
  fetchedAt: new Date().toISOString(),
  login: u.login,
  name: u.name,
  followers: u.followers.totalCount,
  // commits cover the last 12 months, PRs and issues are all-time
  totals: {
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars,
    repos: u.repositories.totalCount,
  },
  languages: [...langs.values()].sort((a, b) => b.size - a.size),
  calendar: { total: cal.totalContributions, days: cal.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))) },
};

const dir = new URL('profile/data/', root);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(new URL('github.json', dir), JSON.stringify(out));
const av = await fetch(u.avatarUrl + (u.avatarUrl.includes('?') ? '&' : '?') + 's=400');
if (av.ok) fs.writeFileSync(new URL('avatar', dir), Buffer.from(await av.arrayBuffer()));
console.log(`Saved ${out.calendar.days.length} days, ${out.languages.length} languages, ${out.totals.repos} repos.`);

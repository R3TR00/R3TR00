import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, "config.json");
const outDir = path.join(__dirname, "data");
const outPath = path.join(outDir, "github.json");

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const token = process.env.GITHUB_TOKEN?.trim();

if (!token) {
  console.log(
    "No GITHUB_TOKEN found — skipping live fetch. Cards will render with sample data until GitHub Actions runs."
  );
  process.exit(0);
}

const ENDPOINT = "https://api.github.com/graphql";

async function graphql(query, variables) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${config.username}-profile-cards`,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(
      `GitHub GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`
    );
  }
  return json.data;
}

const MAIN_QUERY = `
query ProfileData($login: String!) {
  user(login: $login) {
    followers {
      totalCount
    }
    pullRequests(states: [OPEN, CLOSED, MERGED]) {
      totalCount
    }
    issues {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    contributionsCollection {
      contributionYears
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const YEAR_COMMITS_QUERY = `
query YearCommits($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      restrictedContributionsCount
    }
  }
}
`;

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

async function main() {
  const data = await graphql(MAIN_QUERY, { login: config.username });
  const user = data?.user;
  if (!user) {
    throw new Error(`GitHub user "${config.username}" not found.`);
  }

  // Sum all-time commits across contribution years
  const years = user.contributionsCollection.contributionYears || [];
  let totalCommits =
    (user.contributionsCollection.totalCommitContributions || 0) +
    (user.contributionsCollection.restrictedContributionsCount || 0);

  if (years.length > 0) {
    let allYearsSum = 0;
    for (const year of years) {
      try {
        const yData = await graphql(YEAR_COMMITS_QUERY, {
          login: config.username,
          from: `${year}-01-01T00:00:00Z`,
          to: `${year}-12-31T23:59:59Z`,
        });
        const cc = yData?.user?.contributionsCollection;
        if (cc) {
          allYearsSum +=
            (cc.totalCommitContributions || 0) +
            (cc.restrictedContributionsCount || 0);
        }
      } catch {
        // Fall back gracefully if a specific year query fails
      }
    }
    if (allYearsSum > totalCommits) {
      totalCommits = allYearsSum;
    }
  }

  const repos = user.repositories?.nodes || [];
  const totalStars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  // Aggregate language sizes across owned public non-fork repos
  const langMap = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langMap.get(name) || {
        name,
        color: edge.node?.color || null,
        size: 0,
      };
      prev.size += edge.size || 0;
      if (!prev.color && edge.node?.color) prev.color = edge.node.color;
      langMap.set(name, prev);
    }
  }

  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);

  const cal = user.contributionsCollection.contributionCalendar;
  const weeks = (cal?.weeks || []).map((w) =>
    (w.contributionDays || []).map((d) => ({
      date: d.date,
      count: d.contributionCount || 0,
      level: LEVEL_MAP[d.contributionLevel] ?? 0,
    }))
  );

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: config.username,
    stats: {
      commits: totalCommits,
      prs:
        user.pullRequests?.totalCount ??
        user.contributionsCollection.totalPullRequestContributions ??
        0,
      issues:
        user.issues?.totalCount ??
        user.contributionsCollection.totalIssueContributions ??
        0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repos.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions: cal?.totalContributions ?? 0,
      weeks,
    },
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(
    `Fetched GitHub data for ${config.username}: ${payload.stats.commits} commits, ${payload.stats.prs} PRs, ${payload.stats.repos} repos, ${payload.calendar.totalContributions} yearly contributions.`
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});

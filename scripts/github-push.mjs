import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error("GITHUB_TOKEN is required");
  process.exit(1);
}

const message = process.argv[2] ?? "Update Rota";
const owner = process.env.GITHUB_OWNER ?? "dnh96dmdj4-debug";
const repo = process.env.GITHUB_REPO ?? "shifts";
const branch = process.env.GITHUB_BRANCH ?? "main";
const api = "https://api.github.com";

const ignore = new Set([
  ".git",
  ".next",
  ".tools",
  "node_modules",
  "coverage",
  "out",
  "build",
]);

function ignored(relPath) {
  const parts = relPath.split(path.sep);
  if (parts.some((part) => ignore.has(part))) return true;
  if (parts[0]?.startsWith(".env") && parts[0] !== ".env.example") return true;
  if (relPath.endsWith(".tsbuildinfo")) return true;
  if (relPath === "next-env.d.ts") return true;
  if (relPath === ".DS_Store") return true;
  return false;
}

function listFiles(dir, prefix = "") {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? path.join(prefix, entry.name) : entry.name;
    if (ignored(rel)) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFiles(abs, rel));
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

const files = listFiles(process.cwd()).sort();
if (files.length === 0) {
  console.error("No files to push");
  process.exit(1);
}

for (const rel of files) {
  const content = readFileSync(path.join(process.cwd(), rel), "utf8");
  if (/ghp_[A-Za-z0-9]{20,}/.test(content)) {
    throw new Error(`Refusing to push: GitHub token found in ${rel}`);
  }
  if (/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9._-]+/.test(content)) {
    throw new Error(`Refusing to push: JWT-like secret found in ${rel}`);
  }
}

async function gh(url, options = {}) {
  const res = await fetch(`${api}${url}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(
      `${options.method ?? "GET"} ${url}: ${res.status} ${JSON.stringify(body)}`,
    );
  }
  return body;
}

let parent;
try {
  const ref = await gh(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
  parent = ref.object.sha;
} catch {
  parent = null;
}

// GitHub's Git Data API cannot create blobs in a completely empty repository.
// Seed one file with the Contents API, then continue with a normal commit.
if (!parent) {
  await gh(`/repos/${owner}/${repo}/contents/BOOTSTRAP.md`, {
    method: "PUT",
    body: JSON.stringify({
      message: "Bootstrap repository",
      content: Buffer.from("Repository bootstrap\n").toString("base64"),
      branch,
    }),
  });
  const ref = await gh(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
  parent = ref.object.sha;
}

const tree = [];
for (const rel of files) {
  const content = readFileSync(path.join(process.cwd(), rel));
  const blob = await gh(`/repos/${owner}/${repo}/git/blobs`, {
    method: "POST",
    body: JSON.stringify({
      content: content.toString("base64"),
      encoding: "base64",
    }),
  });
  tree.push({
    path: rel.split(path.sep).join("/"),
    mode: "100644",
    type: "blob",
    sha: blob.sha,
  });
}

const createdTree = await gh(`/repos/${owner}/${repo}/git/trees`, {
  method: "POST",
  body: JSON.stringify({ tree }),
});

const commitBody = {
  message,
  tree: createdTree.sha,
  parents: parent ? [parent] : [],
};

const commit = await gh(`/repos/${owner}/${repo}/git/commits`, {
  method: "POST",
  body: JSON.stringify(commitBody),
});

if (parent) {
  await gh(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
} else {
  await gh(`/repos/${owner}/${repo}/git/refs`, {
    method: "POST",
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.sha }),
  });
}

console.log(`Pushed ${files.length} files to ${owner}/${repo}@${branch}`);
console.log(`Commit ${commit.sha}`);

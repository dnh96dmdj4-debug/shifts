import { createHash } from "node:crypto";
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
const maxAttempts = 4;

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
  const parts = relPath.split(/[\\/]/);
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

function repoPath(relPath) {
  return relPath.split(path.sep).join("/");
}

function gitBlobSha(content) {
  const header = Buffer.from(`blob ${content.length}\0`);
  return createHash("sha1").update(header).update(content).digest("hex");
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

const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);
const retryableCodes = new Set([
  "AbortError",
  "ECONNRESET",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "TimeoutError",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);

async function gh(url, options = {}, attempt = 1) {
  try {
    const res = await fetch(`${api}${url}`, {
      ...options,
      signal: AbortSignal.timeout(60_000),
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
      const error = new Error(
        `${options.method ?? "GET"} ${url}: ${res.status} ${JSON.stringify(body)}`,
      );
      error.status = res.status;
      error.retryable = retryableStatuses.has(res.status);
      throw error;
    }
    return body;
  } catch (error) {
    const retryable =
      error?.retryable === true ||
      retryableCodes.has(error?.code) ||
      retryableCodes.has(error?.name);
    if (retryable && attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
      return gh(url, options, attempt + 1);
    }
    throw error;
  }
}

async function loadRemoteState() {
  let parent = null;
  try {
    const ref = await gh(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
    parent = ref.object.sha;
  } catch (error) {
    if (error?.status !== 404) throw error;
  }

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

  const commit = await gh(`/repos/${owner}/${repo}/git/commits/${parent}`);
  const baseTree = commit.tree.sha;
  const tree = await gh(`/repos/${owner}/${repo}/git/trees/${baseTree}?recursive=1`);
  if (tree.truncated) {
    throw new Error("Remote Git tree was truncated; refusing a partial push");
  }

  const remoteByPath = new Map();
  for (const entry of tree.tree) {
    if (entry.type !== "blob" || ignored(entry.path)) continue;
    remoteByPath.set(entry.path, entry.sha);
  }

  return { parent, baseTree, remoteByPath };
}

const { parent, baseTree, remoteByPath } = await loadRemoteState();
const localPaths = new Set(files.map(repoPath));
const changes = [];

for (const rel of files) {
  const content = readFileSync(path.join(process.cwd(), rel));
  const targetPath = repoPath(rel);
  if (remoteByPath.get(targetPath) === gitBlobSha(content)) continue;

  const blob = await gh(`/repos/${owner}/${repo}/git/blobs`, {
    method: "POST",
    body: JSON.stringify({
      content: content.toString("base64"),
      encoding: "base64",
    }),
  });
  changes.push({
    path: targetPath,
    mode: "100644",
    type: "blob",
    sha: blob.sha,
  });
}

for (const targetPath of remoteByPath.keys()) {
  if (localPaths.has(targetPath)) continue;
  changes.push({
    path: targetPath,
    mode: "100644",
    type: "blob",
    sha: null,
  });
}

const createdTree = await gh(`/repos/${owner}/${repo}/git/trees`, {
  method: "POST",
  body: JSON.stringify({ base_tree: baseTree, tree: changes }),
});

const commit = await gh(`/repos/${owner}/${repo}/git/commits`, {
  method: "POST",
  body: JSON.stringify({
    message,
    tree: createdTree.sha,
    parents: parent ? [parent] : [],
  }),
});

await gh(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
  method: "PATCH",
  body: JSON.stringify({ sha: commit.sha, force: false }),
});

console.log(
  `Pushed ${changes.length} changed files (${files.length} checked) to ${owner}/${repo}@${branch}`,
);
console.log(`Commit ${commit.sha}`);

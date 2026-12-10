#!/usr/bin/env node
// usage:
//   node orchestration/bin/issues.mjs create            # plans/issues.json -> GitHub issues (idempotent)
//   node orchestration/bin/issues.mjs get <KEY> [field] # print issue record (or one field) from the map
//   node orchestration/bin/issues.mjs ready [wave]      # keys whose deps are merged and that are not started
//   node orchestration/bin/issues.mjs set <KEY> <field> <value>
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const REPO = "yu03aa/design";
const PLAN = join(ROOT, "plans/issues.json");
const MAP = join(ROOT, "orchestration/issues-map.json");
const WS_ROOT = "/Users/yu24/orca/workspaces/design";

const gh = (...args) => execFileSync("gh", args, { encoding: "utf8" }).trim();
const loadMap = () => (existsSync(MAP) ? JSON.parse(readFileSync(MAP, "utf8")) : {});
const saveMap = (m) => writeFileSync(MAP, JSON.stringify(m, null, 2) + "\n");
const loadPlan = () => JSON.parse(readFileSync(PLAN, "utf8"));

function withLock(fn) {
  const lock = MAP + ".lock";
  for (let i = 0; ; i++) {
    try { mkdirSync(lock); break; } catch {
      if (i > 200) throw new Error(`lock timeout: ${lock}`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  try { fn(); } finally { rmSync(lock, { recursive: true, force: true }); }
}

const LABEL_COLORS = { epic: "5319e7", type: "0e8a16", wave: "fbca04", tool: "1d76db", area: "c5def5", dept: "000000" };

function ensureLabels(labels) {
  const existing = new Set(gh("label", "list", "-R", REPO, "--limit", "500", "--json", "name", "-q", ".[].name").split("\n"));
  for (const l of labels) {
    if (existing.has(l)) continue;
    const color = LABEL_COLORS[l.split(":")[0]] ?? "ededed";
    gh("label", "create", l, "-R", REPO, "--color", color, "--force");
    existing.add(l);
  }
}

function depLine(issue, map) {
  if (!issue.depends_on?.length) return "なし";
  return issue.depends_on.map((k) => (map[k] ? `#${map[k].number}（${k}）` : k)).join(", ");
}

function footer(issue, map) {
  return [
    "",
    "---",
    `- key: \`${issue.key}\` / wave: ${issue.wave} / estimate: ${issue.estimate} / owner: ${issue.owner ?? "codex"}`,
    `- depends on: ${depLine(issue, map)}`,
    `- branch: \`${map[issue.key]?.branch ?? "(作成時に決定)"}\``,
    `- owned paths: ${(issue.owned_paths ?? []).map((p) => `\`${p}\``).join(", ")}`,
  ].join("\n");
}

function create() {
  const plan = loadPlan();
  const map = loadMap();
  ensureLabels([...new Set(plan.flatMap((i) => [...(i.labels ?? []), "dept:engineering"]))]);
  for (const issue of plan) {
    if (map[issue.key]) continue;
    const url = gh("issue", "create", "-R", REPO, "--title", issue.title, "--body", issue.body,
      ...[...(issue.labels ?? []), "dept:engineering"].flatMap((l) => ["--label", l]));
    const number = Number(url.split("/").pop());
    const branch = `feat/${number}-${issue.slug}`;
    map[issue.key] = { number, url, slug: issue.slug, branch, worktree: join(WS_ROOT, `${number}-${issue.slug}`),
      wave: issue.wave, depends_on: issue.depends_on ?? [], status: "todo" };
    saveMap(map);
    console.log(`${issue.key} -> #${number} ${issue.title}`);
  }
  for (const issue of plan) {
    gh("issue", "edit", String(map[issue.key].number), "-R", REPO, "--body", issue.body + "\n" + footer(issue, map));
  }
  console.log(`issues: ${Object.keys(map).length}`);
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "create") create();
else if (cmd === "get") {
  const rec = loadMap()[rest[0]];
  if (!rec) { console.error(`unknown key ${rest[0]}`); process.exit(1); }
  if (rest[1] === "body") {
    const issue = loadPlan().find((i) => i.key === rest[0]);
    console.log(issue.body + "\n" + footer(issue, loadMap()));
  } else if (rest[1] === "owned_paths") {
    console.log((loadPlan().find((i) => i.key === rest[0]).owned_paths ?? []).join("\n"));
  } else console.log(rest[1] ? rec[rest[1]] : JSON.stringify(rec, null, 2));
} else if (cmd === "set") {
  withLock(() => {
    const map = loadMap();
    map[rest[0]] ??= { depends_on: [] };
    map[rest[0]][rest[1]] = rest[2];
    saveMap(map);
  });
} else if (cmd === "ready") {
  const map = loadMap();
  const done = (k) => map[k]?.status === "merged";
  const keys = Object.entries(map)
    .filter(([, r]) => r.status === "todo" && (!rest[0] || String(r.wave) === rest[0]))
    .filter(([, r]) => r.depends_on.every(done))
    .map(([k]) => k);
  console.log(keys.join(" "));
} else {
  console.error("usage: issues.mjs create | get <KEY> [field] | set <KEY> <field> <value> | ready [wave]");
  process.exit(1);
}

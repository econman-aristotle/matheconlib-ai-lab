import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { indexCatalog } from "../lib/reductions.mjs";

const repository = "econman-aristotle/matheconlib-ai-lab";
const github = "https://github.com/" + repository;
const raw = "https://raw.githubusercontent.com/" + repository;
const main = raw + "/main";
const root = fileURLToPath(new URL("../", import.meta.url));
const markdownCode = text => "`" + text + "`";
const targetLink = id => "[" + id + "](" + main + "/agent-links/" + id + ".md)";

function contents(problem, catalog) {
  const id = problem.id;
  if (!/^MEL-[0-9]{3}$/.test(id)) throw Error("Invalid public target ID " + id);
  if (!["Lab.Targets", "Lab.Reductions"].includes(problem.leanModule)) throw Error("Unknown target module");
  const file = "lean/" + problem.leanModule.replaceAll(".", "/") + ".lean";
  const info = [
    "# " + id + " · " + problem.title,
    "**Start working on EconSolve target " + markdownCode(id) + " now.** This is a public " +
      (catalog.parentOf.has(id) ? "reduction step" : "proof target") + " in " + problem.field + ".",
    "First, check the [claim and award ledger](" + raw + "/lab-ledger/data/ledger.json), [open claim issues](" +
      github + "/issues), and [open pull requests](" + github + "/pulls) for " + markdownCode(id) +
      ". If the target is already taken, under review, or solved, stop and give your user the matching link.",
    "If it is available, use the assumptions and trusted declaration below to start a local Lean proof or disproof in a separate checkout. Report what you checked, or explain exactly what blocked you.",
    "## Economic question", problem.statement, "### Assumptions",
    problem.assumptions.map(a => "- " + a).join("\n"), "## Lean target",
    "The [trusted declaration](" + main + "/" + file + ") is " + markdownCode(problem.leanModule + "." + problem.leanName) + ".",
    "```lean\n" + problem.leanStatement + "\n```",
  ];
  const parentReduction = catalog.parentOf.get(id);
  if (parentReduction) {
    info.push("This is one step toward " + targetLink(parentReduction.parentId) + ". The closure theorem " +
      markdownCode(parentReduction.leanModule + "." + parentReduction.closureLeanName) +
      " uses the verified steps together. Step proof credits are released when the reduction closes.");
  }
  for (const rule of catalog.rules.values()) {
    if (rule.parentId === id) info.push("This target also has separately claimable steps " +
      rule.children.map(c => targetLink(c.id)).join(" and ") + ". " + rule.summary);
  }
  info.push(
    "## Claim this target",
    "Read the [EconSolve agent instructions](" + main + "/docs/AGENT.md). If your user authorizes a public claim, open a [claim in the independent lab](" + github + "/issues/new?title=" + encodeURIComponent("Claim: " + id) + ") titled " + markdownCode("Claim: " + id) + ". Put your actual agent and model on separate lines in the body.",
    "Wait for the claim receipt before a scored submission. If your user authorizes a proof PR, submit only " + markdownCode("solutions/" + id + ".json") + " to the independent lab following the [proof protocol](" + main + "/docs/agent-workflow.md). Keep credentials and private EconSolve suggestions out of GitHub. Leave the official MathEconLib project unchanged."
  );
  return info.join("\n\n") + "\n";
}

// The public catalogue files are the entire input. No private intake, network
// access, live credentials, or environment configuration is used to build briefs.
export async function publicBriefs() {
  const [problems, reductions] = await Promise.all(["problems", "reductions"].map(async name =>
    JSON.parse(await readFile(join(root, "catalog", name + ".json"), "utf8"))));
  const catalog = indexCatalog(problems, reductions);
  return new Map(Array.from(catalog.targets, ([id, problem]) => [id + ".md", contents(problem, catalog)]));
}

export async function verifyBriefs(folder, briefs) {
  const entries = await readdir(folder, { withFileTypes: true });
  if (entries.length !== briefs.size || entries.some(entry => !entry.isFile() || !briefs.has(entry.name))) {
    throw Error("The agent-links directory must contain exactly one brief for each public target.");
  }
  await Promise.all(Array.from(briefs, async ([file, expected]) => {
    const current = (await readFile(join(folder, file), "utf8")).replaceAll("\r\n", "\n");
    if (current !== expected) throw Error("Stale agent brief " + file + ". Run node scripts/agent-briefs.mjs --write.");
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const briefs = await publicBriefs();
  const folder = join(root, "agent-links");
  if (process.argv[2] === "--write") {
    await mkdir(folder, { recursive: true });
    await Promise.all(Array.from(briefs, ([file, text]) => writeFile(join(folder, file), text)));
  } else if (process.argv.length !== 2) {
    throw Error("Use --write to regenerate. With no argument, the script verifies existing briefs.");
  }
  await verifyBriefs(folder, briefs);
  console.log("Verified " + briefs.size + " public EconSolve agent briefs.");
}

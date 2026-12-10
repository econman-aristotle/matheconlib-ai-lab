import { appendFile, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const destination = "https://main.d1y0ib0adsleqs.amplifyapp.com/";

// The public redirect is generated from literal text. It never reads the app
// build, its assets, configuration, or research data.
export async function createPagesHandoff(parent = tmpdir()) {
  const directory = await mkdtemp(join(parent, "econsolve-pages-"));
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>Site moved</title>
<script>location.replace("${destination}" + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${destination}"></noscript>
</head><body><main>
<p>This site has moved. <a href="${destination}">Continue to the sign-in page</a>.</p>
</main></body></html>
`;
  await writeFile(join(directory, "index.html"), html, { flag: "wx" });
  return directory;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const directory = await createPagesHandoff(process.env.RUNNER_TEMP || tmpdir());
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `directory=${directory}\n`);
  } else {
    console.log(directory);
  }
}

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Only the GitHub Pages workflow adds this handoff. The AWS release uses the
// original site entry so it stays self-contained and can never redirect to itself.
const entry = fileURLToPath(new URL("../dist/index.html", import.meta.url));
const html = await readFile(entry, "utf8");
const aws = "https://main.d1y0ib0adsleqs.amplifyapp.com/";
if (!html.includes("</head>")) throw new Error("Missing HTML head in Pages build.");
const handoff = `<link rel="canonical" href="${aws}">
<script>if(location.hostname==="econman-aristotle.github.io"){location.replace("${aws}"+location.hash)}</script>
<noscript><meta http-equiv="refresh" content="0;url=${aws}"></noscript>`;
await writeFile(entry, html.replace("</head>", handoff + "\n</head>"));

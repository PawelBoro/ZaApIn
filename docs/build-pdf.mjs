// Builds docs/dokumentacja.pdf (A4) from docs/dokumentacja.md:
// Markdown -> HTML (marked) -> PDF (Playwright, Chromium).
//
//   cd docs && npm install && node build-pdf.mjs
//
// The admin password is asked for with a hidden prompt and replaces the
// [[HASLO_ADMINA]] marker only in the generated PDF; the .md file and the
// repository never contain it. The PDF is git-ignored.
import { readFile, writeFile } from "node:fs/promises";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import { chromium } from "playwright";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const SOURCE = `${DIR}dokumentacja.md`;
const OUTPUT = `${DIR}dokumentacja.pdf`;
const MARKER = "[[HASLO_ADMINA]]";
const MAX_PAGES = 8;

const CSS = `
  @page { size: A4; margin: 16mm 15mm 18mm; }
  body { font-family: "DejaVu Sans", Arial, sans-serif; font-size: 9.5pt; line-height: 1.4; color: #111; }
  h1 { font-size: 17pt; margin: 0 0 6pt; }
  h2 { font-size: 12.5pt; margin: 14pt 0 5pt; border-bottom: 1px solid #bbb; padding-bottom: 2pt; break-after: avoid; }
  h3 { font-size: 10.5pt; margin: 10pt 0 4pt; break-after: avoid; }
  p, ul { margin: 0 0 5pt; }
  li { margin: 1pt 0; }
  table { border-collapse: collapse; width: 100%; margin: 4pt 0 7pt; font-size: 8.5pt; break-inside: avoid; }
  th, td { border: 1px solid #bbb; padding: 2pt 4pt; text-align: left; vertical-align: top; }
  th { background: #eee; }
  code { font-family: "DejaVu Sans Mono", monospace; font-size: 8pt; }
  pre { background: #f4f4f4; border: 1px solid #ddd; padding: 4pt 6pt; white-space: pre-wrap; font-size: 7pt; break-inside: avoid; margin: 0 0 6pt; }
  pre code { font-size: inherit; }
  img { display: block; max-width: 100%; max-height: 120mm; margin: 4pt auto; }
  a { color: #0645ad; text-decoration: none; }
`;

// Reads one line without echoing it. On a terminal it uses raw mode, so the
// typed characters are never printed; piped input is read as a plain line.
async function promptHidden(question) {
  process.stdout.write(question);
  const stdin = process.stdin;
  if (!stdin.isTTY) {
    const rl = readline.createInterface({ input: stdin, terminal: false });
    const line = await rl.question("");
    rl.close();
    process.stdout.write("\n");
    return line;
  }
  return new Promise((resolve, reject) => {
    let answer = "";
    const done = (fn) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      process.stdout.write("\n");
      fn();
    };
    const onData = (chunk) => {
      for (const ch of chunk.toString("utf8")) {
        if (ch === "\r" || ch === "\n") return done(() => resolve(answer));
        if (ch === "\u0003") return done(() => reject(new Error("Przerwano.")));
        if (ch === "\u007f" || ch === "\b") answer = answer.slice(0, -1);
        else if (ch >= " ") answer += ch;
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Counts page objects ("/Type /Page", not "/Type /Pages") in the PDF bytes.
const countPages = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) ?? []).length;

async function main() {
  const markdown = await readFile(SOURCE, "utf8");
  if (!markdown.includes(MARKER)) throw new Error(`Brak znacznika ${MARKER} w dokumentacja.md.`);

  const password = await promptHidden("Hasło administratora (do PDF): ");
  if (!password) throw new Error("Hasło jest puste, PDF nie został utworzony.");

  // The ERD is embedded as a data URI, so the PDF does not depend on file paths.
  const erd = (await readFile(`${DIR}erd.png`)).toString("base64");
  const body = marked
    .parse(markdown)
    .replace('src="erd.png"', `src="data:image/png;base64,${erd}"`)
    .replace(MARKER, `<code>${escapeHtml(password)}</code>`);
  const html = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8">
<title>ZaApIn – dokumentacja</title><style>${CSS}</style></head><body>${body}</body></html>`;

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="font-size:8px;width:100%;text-align:center;color:#666">' +
        'ZaApIn – dokumentacja · strona <span class="pageNumber"></span> z <span class="totalPages"></span></div>',
    });
    await writeFile(OUTPUT, pdf);
    const pages = countPages(pdf);
    console.log(`Zapisano ${OUTPUT} (${pages} str.)`);
    if (pages > MAX_PAGES) {
      console.error(`Błąd: PDF ma ${pages} stron, limit to ${MAX_PAGES}.`);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(`Błąd: ${err.message}`);
  process.exitCode = 1;
});

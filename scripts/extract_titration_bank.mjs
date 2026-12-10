#!/usr/bin/env node
/**
 * Extract structured chemistry titration questions + official answers/explanations
 * from all jingshibang-crawled titration PDFs using pdfjs-dist directly.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const JSB_ROOT = "/data/ccm/home/jingshibang_crawler";
const OUT_DIR = "/data/data/com.termux/files/home/video_chemistry/acid_base_titration";

const pdfjs = await import(
  pathToFileURL(path.join(JSB_ROOT, "node_modules/pdfjs-dist/legacy/build/pdf.mjs")).href
);

const PAPER_IDS = [
  "199727",
  "194391",
  "167755",
  "111289",
  "116712",
  "116757",
  "94002",
  "117411",
];

async function extractPdfLines(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  const allLines = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    // Group items by y coordinate (tolerance 3pt)
    const rows = [];
    for (const it of tc.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      const x = it.transform[4];
      const y = it.transform[5];
      let row = rows.find((r) => Math.abs(r.y - y) < 3.5);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ x, str: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x);
      const text = r.items.map((i) => i.str).join("").trim();
      if (text) allLines.push({ page: p, text });
    }
  }
  return { numPages: doc.numPages, lines: allLines };
}

function splitQuestionsFromLines(lines) {
  const cleanLines = lines
    .map((l) => l.text.trim())
    .filter(
      (t) =>
        t.length > 0 &&
        !/^第\s*\d+\s*页/.test(t) &&
        !/^\d+\s*\/\s*\d+$/.test(t) &&
        !/^(?:学科网|菁师帮|北京题库|微信扫码)/.test(t)
    );

  const qBlocks = [];
  let cur = null;
  let inAnswerSection = false;
  const answerLines = [];

  for (const line of cleanLines) {
    if (/^(?:参考答案|答案与解析|试题解析|参考答案与解析)\s*$/.test(line)) {
      inAnswerSection = true;
      continue;
    }
    if (inAnswerSection) {
      answerLines.push(line);
      continue;
    }
    const m = line.match(/^(\d{1,2})\s*[．.、]\s*(.+)/);
    if (m) {
      if (cur) qBlocks.push(cur);
      cur = { num: Number(m[1]), lines: [line] };
    } else if (cur) {
      cur.lines.push(line);
    }
  }
  if (cur) qBlocks.push(cur);

  return {
    questions: qBlocks.map((b) => ({
      num: b.num,
      raw: b.lines.join("\n"),
    })),
    answerText: answerLines.join("\n"),
    cleanLineCount: cleanLines.length,
  };
}

const papersOut = [];
let totalQuestions = 0;

for (const pid of PAPER_IDS) {
  const dir = path.join(JSB_ROOT, "output", pid);
  if (!fs.existsSync(dir)) continue;
  const pdfFile = fs.readdirSync(dir).find((f) => f.endsWith(".pdf"));
  if (!pdfFile) continue;
  const pdfPath = path.join(dir, pdfFile);
  console.log(`Extracting [${pid}] ${pdfFile}...`);
  const { numPages, lines } = await extractPdfLines(pdfPath);
  const parsed = splitQuestionsFromLines(lines);
  totalQuestions += parsed.questions.length;
  papersOut.push({
    paperId: pid,
    title: pdfFile.replace(/\.pdf$/i, ""),
    pages: numPages,
    questionCount: parsed.questions.length,
    questions: parsed.questions,
    answerText: parsed.answerText,
  });
  console.log(
    `  -> ${numPages} pages, ${parsed.cleanLineCount} lines, ${parsed.questions.length} numbered items, answer chars=${parsed.answerText.length}`
  );
}

const outJson = path.join(OUT_DIR, "titration_question_bank.json");
fs.writeFileSync(
  outJson,
  JSON.stringify({ totalPapers: papersOut.length, totalQuestions, papers: papersOut }, null, 2),
  "utf8"
);
console.log(`\nSaved ${papersOut.length} papers (${totalQuestions} numbered items) -> ${outJson}`);

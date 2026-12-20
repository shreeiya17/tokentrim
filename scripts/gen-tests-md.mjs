import fs from "node:fs";
import path from "node:path";

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".test.ts")) out.push(p);
  }
  return out;
}

let total = 0;
let body = "";
for (const file of walk("src").sort()) {
  const src = fs.readFileSync(file, "utf8");
  const tests = [...src.matchAll(/\bit\(\s*"([^"]+)"/g)].map((m) => m[1]);
  const suites = [...src.matchAll(/\bdescribe\(\s*"([^"]+)"/g)].map((m) => m[1]);
  total += tests.length;
  body += `### \`${file}\`\n\nCovers: ${suites.join("; ")}.\n\n${tests.map((t) => `- ${t}`).join("\n")}\n\n`;
}
const out = `# Tests

${total} automated tests, written with Vitest. They run in CI on every push (see \`.github/workflows/ci.yml\`).

How to run them:

\`\`\`bash
npm test
\`\`\`

${body}This file is generated from the test files by \`scripts/gen-tests-md.mjs\`.
`;
fs.writeFileSync("TESTS.md", out);
console.log(`wrote TESTS.md (${total} tests)`);

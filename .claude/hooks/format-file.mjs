// Hook PostToolUse (Write|Edit): deja el archivo conciso y lo pasa por ESLint y Prettier.
// Orden: 1) quita líneas en blanco  2) eslint --fix  3) prettier --write (siempre al final).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const require = createRequire(path.join(root, "package.json"));
// Uso: como hook (JSON por stdin) o desde el editor: node format-file.mjs <archivo>
let filePath = process.argv[2];
if (!filePath) {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  try {
    filePath = JSON.parse(input).tool_input?.file_path;
  } catch {
    process.exit(0);
  }
}
if (!filePath || !existsSync(filePath)) process.exit(0);
const rel = path.relative(root, path.resolve(filePath)).replaceAll("\\", "/");
// Solo archivos dentro del proyecto y fuera de carpetas generadas/de referencia.
if (rel.startsWith("..") || path.isAbsolute(rel)) process.exit(0);
if (/^(node_modules|\.next|\.git|references)\//.test(rel)) process.exit(0);
if (rel === "package-lock.json") process.exit(0);
const ext = path.extname(rel).toLowerCase();
const codeExts = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];
// Markdown/YAML/HTML se excluyen del recorte: ahí las líneas en blanco tienen significado.
const stripExts = [...codeExts, ".css", ".json"];
const prettierExts = [
  ...codeExts,
  ".json",
  ".md",
  ".mdx",
  ".css",
  ".html",
  ".yml",
  ".yaml",
];
// Líneas internas de plantillas (`...`): sus saltos de línea son parte del valor, no se tocan.
function templateLines(text) {
  const ts = require("typescript");
  const kind =
    {
      ".tsx": ts.ScriptKind.TSX,
      ".jsx": ts.ScriptKind.JSX,
      ".js": ts.ScriptKind.JS,
      ".mjs": ts.ScriptKind.JS,
      ".cjs": ts.ScriptKind.JS,
    }[ext] ?? ts.ScriptKind.TS;
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, kind);
  const locked = new Set();
  const visit = (node) => {
    if (
      node.kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral ||
      node.kind === ts.SyntaxKind.TemplateExpression
    ) {
      const start = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line;
      const end = sf.getLineAndCharacterOfPosition(node.getEnd()).line;
      for (let l = start + 1; l <= end; l++) locked.add(l);
      if (node.kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral) return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return locked;
}
function stripBlankLines() {
  if (!stripExts.includes(ext)) return;
  const text = readFileSync(filePath, "utf8");
  const locked = codeExts.includes(ext) ? templateLines(text) : new Set();
  const kept = text
    .split(/\r?\n/)
    .filter((line, i) => line.trim() !== "" || locked.has(i));
  const out = kept.join("\n") + "\n";
  if (out !== text) writeFileSync(filePath, out);
}
const entry = {
  prettier: "prettier/bin/prettier.cjs",
  eslint: "eslint/bin/eslint.js",
};
const run = (name, args) =>
  execFileSync(
    process.execPath,
    [path.join(root, "node_modules", entry[name]), ...args],
    {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
const problems = [];
try {
  stripBlankLines();
} catch (e) {
  problems.push(
    `No se pudieron quitar las líneas en blanco de ${rel}:\n${e.message}`,
  );
}
try {
  if (codeExts.includes(ext)) run("eslint", ["--fix", rel]);
} catch (e) {
  problems.push(
    `ESLint encontró problemas en ${rel}:\n${e.stdout || ""}`.trimEnd(),
  );
}
// Prettier va al final aunque ESLint haya fallado, para que el archivo quede siempre formateado.
try {
  if (prettierExts.includes(ext)) run("prettier", ["--write", rel]);
} catch (e) {
  problems.push(
    `Prettier falló en ${rel}:\n${e.stderr || e.message}`.trimEnd(),
  );
}
if (problems.length) {
  console.error(problems.join("\n\n"));
  process.exit(2);
}

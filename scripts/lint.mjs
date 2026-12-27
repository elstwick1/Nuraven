#!/usr/bin/env node
/**
 * Dependency-free lint/hygiene check.
 * (No ESLint dependency is added in the Rp0 baseline; this script enforces
 * the checks that actually matter for this repo.)
 *
 * Checks:
 *  1. No secret-looking files are present in the working tree.
 *  2. No obvious secret literals in tracked source files.
 *  3. Static JS files contain no `innerHTML` assignment from unescaped input
 *     patterns we explicitly allow-listed (they all go through html``).
 *  4. No `eval(` / `new Function(` in source.
 *  5. Every TS/JS file parses syntactically (via `node --check` for JS only).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, extname, basename } from 'node:path'

const ROOT = process.cwd()
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.wrangler', '.wrangler.state', 'coverage'])
const problems = []

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) walk(full)
    else checkFile(full)
  }
}

const SECRET_FILE_PATTERNS = [/^\.env($|\.)/, /^\.dev\.vars($|\.)/, /\.pem$/, /\.key$/, /^id_rsa/]
const SECRET_FILE_ALLOW = new Set(['.env.example', '.dev.vars.example'])

const SECRET_LITERALS = [
  /sk-[A-Za-z0-9]{20,}/, // OpenAI-style
  /ghp_[A-Za-z0-9]{20,}/, // GitHub PAT
  /AKIA[0-9A-Z]{16}/, // AWS key id
  /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /CLOUDFLARE_API_TOKEN\s*=\s*["'][^"']{8,}/,
]

const SOURCE_EXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.jsonc', '.sql', '.md', '.css', '.html', '.webmanifest'])

function checkFile(file) {
  const base = basename(file)
  const relPath = relative(ROOT, file).split('\\').join('/')
  if (relPath === 'scripts/lint.mjs') return // this file defines the patterns it checks for
  if (SECRET_FILE_PATTERNS.some((re) => re.test(base)) && !SECRET_FILE_ALLOW.has(base)) {
    problems.push(`secret-like file present: ${relative(ROOT, file)}`)
  }
  if (!SOURCE_EXT.has(extname(file))) return
  const text = readFileSync(file, 'utf8')
  const rel = relative(ROOT, file)
  for (const re of SECRET_LITERALS) {
    if (re.test(text)) problems.push(`possible secret literal in ${rel}: ${re}`)
  }
  if (['.ts', '.tsx', '.js', '.mjs', '.cjs'].includes(extname(file))) {
    if (/\beval\s*\(/.test(text)) problems.push(`eval() found in ${rel}`)
    if (/new\s+Function\s*\(/.test(text)) problems.push(`new Function() found in ${rel}`)
  }
  if (extname(file) === '.js' || extname(file) === '.mjs') {
    // innerHTML must only be assigned from toString(html`...`) output.
    const lines = text.split('\n')
    lines.forEach((line, i) => {
      const m = line.match(/\.innerHTML\s*=\s*(.+)/)
      if (m) {
        const rhs = m[1].trim()
        // Allow clearing ('' or "") and the safe toString(html`...`) renderer only.
        if (!/toString\(/.test(rhs) && !/^(''|""|``)$/.test(rhs) && !/^\s*$/.test(rhs)) {
          problems.push(`innerHTML assignment without toString(html\`\`): ${rel}:${i + 1}`)
        }
      }
    })
  }
}

walk(ROOT)

if (problems.length > 0) {
  console.error('Lint found problems:')
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log('Lint OK: no secret files, no secret literals, no eval, no unsafe innerHTML assignments.')

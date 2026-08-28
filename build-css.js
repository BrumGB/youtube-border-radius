#!/usr/bin/env node
// Builds style.css from style.unminified.css: merges rules that share
// identical declarations (deduping their selectors), then minifies.
// Usage: node build-css.js

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'style.unminified.css');
const OUT = path.join(__dirname, 'style.css');

let css = fs.readFileSync(SRC, 'utf8');

css = css.replace(/\/\*[\s\S]*?\*\//g, ''); // strip comments

const rules = [];
for (const chunk of css.split('}')) {
  const trimmed = chunk.trim();
  if (!trimmed) continue;

  const braceIndex = trimmed.indexOf('{');
  if (braceIndex === -1) continue;

  const selectors = trimmed
    .slice(0, braceIndex)
    .split(',')
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const declarations = trimmed
    .slice(braceIndex + 1)
    .split(';')
    .map(d => d.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (selectors.length && declarations.length) rules.push({ selectors, declarations });
}

// Group by identical declaration sets, merging + deduping selectors across groups
const groups = new Map();
for (const { selectors, declarations } of rules) {
  const key = declarations.join(';');
  if (!groups.has(key)) groups.set(key, { declarations, selectors: new Set() });
  const group = groups.get(key);
  for (const selector of selectors) group.selectors.add(selector);
}

const output = [...groups.values()]
  .map(({ selectors, declarations }) => `${[...selectors].sort().join(',')}{${declarations.join(';')}}`)
  .join('');

fs.writeFileSync(OUT, output);
console.log(`${rules.length} rules merged into ${groups.size} groups -> ${OUT} (${output.length} bytes)`);

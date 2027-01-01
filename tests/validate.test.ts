import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeLanguageDataset } from '../src/data/datasetLoader.ts';
import { generateQuizQuestions } from '../src/utils/quizGenerator.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DATA = path.join(ROOT, 'public', 'data');

const registry = JSON.parse(fs.readFileSync(path.join(PUBLIC_DATA, 'languages.registry.json'), 'utf8'));
assert.equal(registry.languages.length, 4, 'Registry must contain EXACTLY four languages');
assert.deepEqual(
  registry.languages.map((l: { id: string }) => l.id),
  ['nihali', 'tiwa', 'juang', 'ahirani'],
  'Initial four languages must be nihali, tiwa, juang, ahirani'
);

const allIdsGlobal: Record<string, Set<string>> = {};
for (const meta of registry.languages) {
  const filePath = path.join(PUBLIC_DATA, `${meta.id}.json`);
  assert.ok(fs.existsSync(filePath), `Missing dataset JSON: ${filePath}`);
  const rawText = fs.readFileSync(filePath, 'utf8');
  assert.ok(!rawText.toLowerCase().includes('santali'), `Santali must not appear in ${meta.id}.json`);

  const rawJson = JSON.parse(rawText);
  const normalized = normalizeLanguageDataset(meta, rawJson, meta.datasetPath);
  assert.equal(normalized.parseError, null, `${meta.id} dataset failed normalization`);
  assert.ok(normalized.items.length > 0, `${meta.id} has zero items`);
  assert.equal(
    normalized.clearItemsCount + normalized.unverifiedItemsCount,
    normalized.items.length,
    `${meta.id} confidence counts must sum to total`
  );

  const ids = new Set<string>();
  for (const it of normalized.items) {
    assert.ok(!ids.has(it.id), `Duplicate ID ${it.id} in ${meta.id}`);
    ids.add(it.id);
  }
  allIdsGlobal[meta.id] = new Set(normalized.items.map((i) => i.primaryText.toLowerCase().trim()));

  // Verify CSV exists in datasets/
  const csvPath = path.join(ROOT, 'datasets', `${meta.id}.csv`);
  assert.ok(fs.existsSync(csvPath), `Missing review CSV: ${csvPath}`);

  // Verify quiz generator works on every language
  const qs = generateQuizQuestions(normalized.items, normalized.items, {
    maxQuestions: 6,
    includeListening: true,
    allowNeedsReview: meta.id === 'ahirani',
  });
  assert.ok(qs.length > 0, `Quiz generator returned 0 questions for ${meta.id}`);
  for (const q of qs) {
    assert.ok(q.options.includes(q.correctAnswer), `Correct answer missing in options for ${q.id}`);
    assert.ok(q.options.length >= 2, `Insufficient options for ${q.id}`);
  }
  console.log(`PASS ${meta.id}: ${normalized.items.length} items (${normalized.clearItemsCount} clear, ${normalized.unverifiedItemsCount} review), ${normalized.topics.length} units, ${qs.length} sample quiz Qs`);
}

// Verify Nihali is NOT duplicated Tiwa
let overlap = 0;
for (const word of allIdsGlobal.nihali) {
  if (allIdsGlobal.tiwa.has(word)) overlap += 1;
}
assert.equal(overlap, 0, 'Nihali and Tiwa must not share duplicated entries');
console.log(`PASS Nihali vs Tiwa overlap = ${overlap}`);

// Verify schema & reports exist
for (const rel of [
  'datasets/schema.json',
  'datasets/languages.registry.json',
  'datasets/reports/validation_report.json',
  'datasets/reports/validation_report.md',
  'datasets/reports/review_required.json',
  'datasets/reports/review_required.csv',
  'datasets/reports/ahirani_full_audit.csv',
]) {
  assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing deliverable: ${rel}`);
}
console.log('ALL TESTS PASSED!');

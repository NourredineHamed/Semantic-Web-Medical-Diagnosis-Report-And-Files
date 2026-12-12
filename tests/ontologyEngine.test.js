const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  PRESETS,
  escapeHtml,
  parseOntologyContent,
  checkDisjointContradictions,
  evaluateCaseRules
} = require('../src/ontologyEngine.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const starterTtl = fs.readFileSync(path.join(ROOT_DIR, 'sujet1_digestif_depart.ttl'), 'utf-8');
const completedTtl = fs.readFileSync(path.join(ROOT_DIR, 'diagnostic_digestif.ttl'), 'utf-8');

function buildObservationsFromPreset(preset) {
  const tokens = new Set();
  preset.manifestations.forEach(m => tokens.add('m:' + m));
  if (preset.exam && preset.exam !== 'Aucun') tokens.add('exam:' + preset.exam);
  if (preset.result && preset.result !== 'Aucun') tokens.add('res:' + preset.result);
  if (preset.disease && preset.disease !== 'Aucune') tokens.add('dis:' + preset.disease);

  return {
    name: preset.name,
    manifestations: preset.manifestations,
    exam: preset.exam,
    result: preset.result,
    disease: preset.disease,
    crp: preset.crp ? parseFloat(preset.crp) : null,
    tokens
  };
}

test('parseOntologyContent: starter ontology has no diagnostic rules or axioms', () => {
  const ont = parseOntologyContent('sujet1_digestif_depart.ttl', starterTtl);
  assert.equal(ont.name, 'sujet1_digestif_depart.ttl');
  assert.deepEqual(ont.definedClasses, []);
  assert.equal(ont.inverseProperties.length, 0);
  assert.equal(ont.disjointPairs.length, 0);
  assert.equal(ont.crpThreshold, null);
  assert.ok(ont.classes.length >= 20, 'Expected starter ontology classes to be parsed');
});

test('parseOntologyContent: completed ontology detects all 4 diagnostic rules and axioms', () => {
  const ont = parseOntologyContent('diagnostic_digestif.ttl', completedTtl);
  assert.equal(ont.name, 'diagnostic_digestif.ttl');
  assert.deepEqual(
    ont.definedClasses.sort(),
    ['CasDigestifUrgent', 'DiagnosticAppendicite', 'DiagnosticGastrite', 'DiagnosticGastroEnterite'].sort()
  );
  assert.equal(ont.crpThreshold, 50);
  assert.equal(ont.inverseProperties.length, 4);
  assert.equal(ont.disjointPairs.length, 4);
  assert.ok(ont.individuals.includes('D1'));
  assert.ok(ont.individuals.includes('D2'));
  assert.ok(ont.individuals.includes('D3'));
});

test('evaluateCaseRules: D1 confirms DiagnosticAppendicite and CasDigestifUrgent', () => {
  const ont = parseOntologyContent('diagnostic_digestif.ttl', completedTtl);
  const obs = buildObservationsFromPreset(PRESETS.D1);
  const results = Object.fromEntries(evaluateCaseRules(obs, ont).map(r => [r.ruleId, r]));

  assert.equal(results.DiagnosticAppendicite.status, 'Confirmé / Déduit');
  assert.equal(results.CasDigestifUrgent.status, 'Confirmé / Déduit');
  assert.equal(results.DiagnosticGastrite.status, 'Partiel');
});

test('evaluateCaseRules: D2 confirms DiagnosticGastroEnterite only', () => {
  const ont = parseOntologyContent('diagnostic_digestif.ttl', completedTtl);
  const obs = buildObservationsFromPreset(PRESETS.D2);
  const results = Object.fromEntries(evaluateCaseRules(obs, ont).map(r => [r.ruleId, r]));

  assert.equal(results.DiagnosticGastroEnterite.status, 'Confirmé / Déduit');
  assert.equal(results.CasDigestifUrgent.status, 'Non concordant');
});

test('evaluateCaseRules: D3 confirms DiagnosticGastrite', () => {
  const ont = parseOntologyContent('diagnostic_digestif.ttl', completedTtl);
  const obs = buildObservationsFromPreset(PRESETS.D3);
  const results = Object.fromEntries(evaluateCaseRules(obs, ont).map(r => [r.ruleId, r]));

  assert.equal(results.DiagnosticGastrite.status, 'Confirmé / Déduit');
  assert.equal(results.DiagnosticAppendicite.status, 'Partiel');
});

test('checkDisjointContradictions: detects Fievre vs AbsenceFievre conflict', () => {
  const ont = parseOntologyContent('diagnostic_digestif.ttl', completedTtl);
  const conflictObs = {
    manifestations: ['Fievre', 'AbsenceFievre'],
    exam: 'Aucun',
    result: 'Aucun',
    disease: 'Aucune'
  };
  const conflicts = checkDisjointContradictions(conflictObs, ont);
  assert.equal(conflicts.length, 1);
  assert.match(conflicts[0], /Fievre.*AbsenceFievre/);

  const validObs = buildObservationsFromPreset(PRESETS.D1);
  assert.deepEqual(checkDisjointContradictions(validObs, ont), []);
});

test('escapeHtml: neutralizes HTML and script injection characters', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
  );
});

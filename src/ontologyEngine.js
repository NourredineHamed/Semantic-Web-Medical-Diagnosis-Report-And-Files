/**
 * Ontology parsing and clinical case evaluation engine for the
 * Digestive Medical Diagnosis Expert System (OWL / Turtle / RDF-XML).
 *
 * UMD-compatible: works both as a browser global (`window.OntologyEngine`)
 * and as a CommonJS module (`require('./src/ontologyEngine')`) for Node.js tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.OntologyEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PRESETS = {
    D1: {
      name: 'D1',
      manifestations: ['DouleurAbdominale', 'Fievre', 'DefenseAbdominale'],
      exam: 'EchographieAbdominale',
      result: 'ResultatAnormal',
      disease: 'AppendiciteAigue',
      crp: '82.5'
    },
    D2: {
      name: 'D2',
      manifestations: ['Nausee', 'Vomissement', 'Fievre'],
      exam: 'AnalyseCRP',
      result: 'ResultatPositif',
      disease: 'GastroEnterite',
      crp: '24.0'
    },
    D3: {
      name: 'D3',
      manifestations: ['BrulureEpigastrique', 'AbsenceFievre'],
      exam: 'EndoscopieDigestive',
      result: 'ResultatAnormal',
      disease: 'GastriteAigue',
      crp: ''
    }
  };

  const REFERENCE_RULES = {
    DiagnosticAppendicite: {
      label: 'Diagnostic d’appendicite aiguë',
      criteria: [
        { key: 'm:DouleurAbdominale', text: 'Manifestation : DouleurAbdominale' },
        { key: 'm:Fievre', text: 'Manifestation : Fievre' },
        { key: 'm:DefenseAbdominale', text: 'Manifestation : DefenseAbdominale' },
        { key: 'exam:EchographieAbdominale', text: 'Examen : EchographieAbdominale' },
        { key: 'res:ResultatAnormal', text: 'Résultat : ResultatAnormal' }
      ]
    },
    DiagnosticGastroEnterite: {
      label: 'Diagnostic de gastro-entérite',
      criteria: [
        { key: 'm:Nausee', text: 'Manifestation : Nausee' },
        { key: 'm:Vomissement', text: 'Manifestation : Vomissement' },
        { key: 'm:Fievre', text: 'Manifestation : Fievre' },
        { key: 'dis:GastroEnterite', text: 'Maladie associée : GastroEnterite' }
      ]
    },
    DiagnosticGastrite: {
      label: 'Diagnostic de gastrite aiguë',
      criteria: [
        { key: 'm:BrulureEpigastrique', text: 'Manifestation : BrulureEpigastrique' },
        { key: 'm:AbsenceFievre', text: 'Manifestation : AbsenceFievre' },
        { key: 'exam:EndoscopieDigestive', text: 'Examen : EndoscopieDigestive' },
        { key: 'res:ResultatAnormal', text: 'Résultat : ResultatAnormal' }
      ]
    },
    CasDigestifUrgent: {
      label: 'Cas digestif urgent (CRP >= 50.0 mg/L)',
      criteria: [
        { key: 'm:DefenseAbdominale', text: 'Manifestation : DefenseAbdominale' },
        { key: 'crp:50', text: 'CRP >= 50.0 mg/L' }
      ]
    }
  };

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Splits Turtle text into statements while respecting string literals and decimal numbers.
   */
  function splitTurtleStatements(text) {
    const ttlStatements = [];
    let buf = '';
    let inQuotes = false;
    let escaped = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      buf += ch;
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inQuotes = !inQuotes;
        continue;
      }
      if (!inQuotes && ch === '.') {
        const nextCh = text[i + 1] || '';
        const prevCh = buf.length >= 2 ? buf[buf.length - 2] : '';
        if (!(/\d/.test(prevCh) && /\d/.test(nextCh))) {
          ttlStatements.push(buf);
          buf = '';
        }
      }
    }
    if (buf.trim()) {
      ttlStatements.push(buf);
    }
    return ttlStatements;
  }

  /**
   * Parses an OWL/Turtle or RDF/XML ontology string and extracts classes,
   * individuals, defined diagnostic rules, disjoint pairs, inverse properties,
   * and CRP numeric thresholds.
   */
  function parseOntologyContent(fileName, rawText) {
    const text = String(rawText || '');
    const definedClasses = new Set();
    const disjointPairs = [];
    const inverseProperties = [];
    const crpThresholds = [];

    const ttlStatements = splitTurtleStatements(text);
    const rdfClassElements = [...text.matchAll(/<owl:Class\b[^>]*>[\s\S]*?<\/owl:Class>/gi)].map(m => m[0]);

    Object.keys(REFERENCE_RULES).forEach(clsName => {
      const safeName = escapeRegExp(clsName);
      const subjectRegex = new RegExp(`(?:^|[\\s:;#/])` + safeName + `(?:[\\s;#>/]|$)`);
      const equivRegex = /(?:owl:equivalentClass|EquivalentTo|owl:intersectionOf|<owl:equivalentClass)/i;

      const matchesTtl = ttlStatements.some(stmt => subjectRegex.test(stmt) && equivRegex.test(stmt));
      const matchesRdf = rdfClassElements.some(el => {
        const aboutMatch = el.match(/rdf:(?:about|ID)=["']([^"']*)["']/i);
        const aboutVal = aboutMatch ? aboutMatch[1] : '';
        return (aboutVal.endsWith('#' + clsName) || aboutVal.endsWith('/' + clsName) || aboutVal === clsName) && equivRegex.test(el);
      });
      const manchesterRegex = new RegExp(`(?:Class:|EquivalentTo:|EquivalentClasses\\()[^\\r\\n]*\\b` + safeName + `\\b`, 'i');

      if (matchesTtl || matchesRdf || manchesterRegex.test(text)) {
        definedClasses.add(clsName);
      }
    });

    const crpThresholdMatches = [...text.matchAll(/(?:minInclusive|>=)\s*["']?(\d+(?:\.\d+)?)["']?/gi)];
    crpThresholdMatches.forEach(m => {
      const val = parseFloat(m[1]);
      if (!Number.isNaN(val) && val > 0 && val < 500) {
        crpThresholds.push(val);
      }
    });

    // Extract Turtle subject-scoped disjointWith and inverseOf axioms
    ttlStatements.forEach(stmt => {
      const cleanStmt = stmt.replace(/^\s*#.*$/gm, '').trim();
      const subjMatch = cleanStmt.match(/^(?:[:#]|<[^#]*#)([A-Za-z0-9_-]+)>?(?=\s)/);
      if (!subjMatch) return;
      const subject = subjMatch[1];

      const stmtDisjoints = [...cleanStmt.matchAll(/owl:disjointWith\s+(?:[:#]|<[^#]*#)([A-Za-z0-9_-]+)>?/g)];
      stmtDisjoints.forEach(m => disjointPairs.push([subject, m[1]]));

      const stmtInverses = [...cleanStmt.matchAll(/owl:inverseOf\s+(?:[:#]|<[^#]*#)([A-Za-z0-9_-]+)>?/g)];
      stmtInverses.forEach(m => inverseProperties.push([subject, m[1]]));
    });

    // Also support Manchester syntax or RDF/XML disjointWith blocks
    const manchesterDisjoints = [...text.matchAll(/(?:^|[\s:;#/])([A-Za-z0-9_]+)\s+DisjointWith\s+(?:[:#]?)([A-Za-z0-9_]+)/gm)];
    manchesterDisjoints.forEach(m => disjointPairs.push([m[1], m[2]]));

    const rdfDisjointBlocks = [...text.matchAll(/<owl:Class[^>]*#([A-Za-z0-9_]+)[^>]*>[\s\S]*?<owl:disjointWith[^>]*#([A-Za-z0-9_]+)/gi)];
    rdfDisjointBlocks.forEach(m => disjointPairs.push([m[1], m[2]]));

    const classMatches = [...text.matchAll(/(?::|#)([A-Za-z0-9_-]+)\s+(?:a|rdf:type)\s+owl:Class/g)].map(m => m[1]);
    const rdfClassMatches = [...text.matchAll(/<owl:Class[^>]*#([A-Za-z0-9_-]+)/g)].map(m => m[1]);
    const uniqueClasses = [...new Set([...classMatches, ...rdfClassMatches])];

    const indMatches = [...text.matchAll(/(?::|#)([A-Za-z0-9_-]+)\s+(?:a|rdf:type)\s+(?::|#)([A-Za-z0-9_-]+)/g)]
      .map(m => m[1])
      .filter(name => !['Class', 'ObjectProperty', 'DatatypeProperty', 'Ontology', 'Restriction', 'NamedIndividual'].includes(name));
    const owlNamedIndMatches = [...text.matchAll(/(?::|#)([A-Za-z0-9_-]+)\s+(?:a|rdf:type)\s+owl:NamedIndividual\b/g)].map(m => m[1]);
    const rdfIndMatches = [...text.matchAll(/<owl:NamedIndividual[^>]*#([A-Za-z0-9_-]+)/g)].map(m => m[1]);
    const uniqueIndividuals = [...new Set([...indMatches, ...owlNamedIndMatches, ...rdfIndMatches])];

    return {
      name: fileName,
      classes: uniqueClasses,
      individuals: uniqueIndividuals,
      definedClasses: [...definedClasses],
      disjointPairs,
      inverseProperties,
      crpThreshold: crpThresholds.length ? Math.min(...crpThresholds) : null
    };
  }

  /**
   * Checks whether the active clinical observations violate any owl:disjointWith axioms.
   */
  function checkDisjointContradictions(obs, ont) {
    if (!ont || !ont.disjointPairs || !ont.disjointPairs.length) return [];
    const activeEntities = new Set([
      ...(obs.manifestations || []),
      obs.exam && obs.exam !== 'Aucun' ? obs.exam : null,
      obs.result && obs.result !== 'Aucun' ? obs.result : null,
      obs.disease && obs.disease !== 'Aucune' ? obs.disease : null
    ].filter(Boolean));

    const contradictions = [];
    ont.disjointPairs.forEach(([a, b]) => {
      if (activeEntities.has(a) && activeEntities.has(b)) {
        contradictions.push(a + ' est déclaré disjoint de ' + b + " dans l'ontologie chargée.");
      }
    });
    return contradictions;
  }

  /**
   * Evaluates clinical observations against the diagnostic rules present in the loaded ontology.
   */
  function evaluateCaseRules(obs, ont) {
    if (!ont) return [];
    const threshold = ont.crpThreshold || 50.0;
    const tokens = obs.tokens instanceof Set ? obs.tokens : new Set(obs.tokens || []);

    return Object.entries(REFERENCE_RULES).map(([ruleId, rule]) => {
      const ruleExistsInFile = ont.definedClasses.includes(ruleId);
      if (!ruleExistsInFile) {
        return {
          ruleId,
          label: rule.label,
          status: 'Règle absente',
          met: [],
          missing: []
        };
      }

      const met = [];
      const missing = [];

      rule.criteria.forEach(crit => {
        if (crit.key === 'crp:50') {
          const label = 'CRP >= ' + threshold.toFixed(1) + ' mg/L';
          if (obs.crp !== null && obs.crp !== undefined && obs.crp >= threshold) {
            met.push(label + ' (' + obs.crp + ' mg/L)');
          } else {
            missing.push(label + ' (' + (obs.crp !== null && obs.crp !== undefined ? obs.crp + ' mg/L' : 'non saisie') + ')');
          }
        } else if (tokens.has(crit.key)) {
          met.push(crit.text);
        } else {
          missing.push(crit.text);
        }
      });

      let status = 'Non concordant';
      if (missing.length === 0) {
        status = 'Confirmé / Déduit';
      } else if (met.length > 0) {
        status = 'Partiel';
      }

      return {
        ruleId,
        label: rule.label,
        status,
        met,
        missing
      };
    });
  }

  return {
    PRESETS,
    REFERENCE_RULES,
    escapeRegExp,
    escapeHtml,
    splitTurtleStatements,
    parseOntologyContent,
    checkDisjointContradictions,
    evaluateCaseRules
  };
}));

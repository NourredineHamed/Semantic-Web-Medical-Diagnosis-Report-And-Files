# Contributing

Contributions, bug reports, and improvements to the ontology or the clinical case web tester are welcome.

## Development Workflow

1. **Fork** the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. **Edit** the ontology (`diagnostic_digestif.ttl`) in Protégé Desktop (recommended with the HermiT reasoner) or a Turtle-aware editor, and/or update the web tester (`testeur_digestif.html`, `src/ontologyEngine.js`).
3. **Validate** your changes:
   - Run the automated test suite:
     ```bash
     npm test
     ```
   - If modifying `diagnostic_digestif.ttl`, verify logical consistency in **Protégé** using **HermiT** (`Reasoner -> Start reasoner`).
4. **Commit** with clear, concise messages and open a **Pull Request** describing your changes.

## Coding & Modeling Guidelines

- Keep `src/ontologyEngine.js` free of DOM dependencies so it remains testable in Node.js and usable directly over `file://` in browsers.
- Escape any dynamic or user-supplied strings before inserting them into HTML (`escapeHtml`).
- Never assert diagnostic classes manually on clinical case individuals in `diagnostic_digestif.ttl`; let the OWL reasoner infer them via `owl:equivalentClass` axioms.

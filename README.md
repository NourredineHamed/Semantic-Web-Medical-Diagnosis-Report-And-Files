# Digestive Medical Diagnosis Expert System (OWL 2 DL & Web Tester)

![OWL 2 DL](https://img.shields.io/badge/OWL%202%20DL-Turtle-blue)
![Reasoner](https://img.shields.io/badge/Reasoner-HermiT-0ea5e9)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20JS-f7df1e)
![Tests](https://img.shields.io/badge/Tests-Node.js%20Built--in-339933)

An educational Semantic Web expert system prototype for automated classification of digestive clinical cases using **OWL 2 DL** (`diagnostic_digestif.ttl`), **HermiT** reasoning in **Protégé**, and an interactive **browser-based clinical case tester** (`testeur_digestif.html`).

> **Educational Disclaimer:** All diagnostic rules, CRP thresholds, and clinical scenarios (`D1`, `D2`, `D3`) in this repository are strictly fictional and simplified for Semantic Web and ontology modeling education. This project is not a real medical device or clinical protocol.

---

## 1. Problem Statement & Purpose

In clinical decision support, hardcoding diagnostic rules in imperative code makes medical knowledge difficult to audit, extend, and reuse. This project demonstrates how to:

1. **Formalize medical domain knowledge** (clinical manifestations, lab/imaging exams, exam results, and digestive pathologies) in an **OWL 2 DL ontology** using Turtle syntax.
2. **Automate diagnosis via logical inference** (`owl:equivalentClass` definitions and XSD datatype restrictions) rather than manual classification—ensuring that a reasoner like **HermiT** infers diagnoses (`DiagnosticAppendicite`, `DiagnosticGastroEnterite`, `DiagnosticGastrite`, `CasDigestifUrgent`) from observed facts.
3. **Compare a bare starter ontology against a completed ontology** through a lightweight, zero-build client-side web interface (`testeur_digestif.html`) that parses `.ttl` / `.owl` files directly in the browser.

---

## 2. Main Features

- **Structured OWL 2 DL Ontology (`diagnostic_digestif.ttl`):**
  - Clean class hierarchy separating `CasClinique`, `ManifestationClinique` (`Symptome` vs `SigneClinique`), `ExamenMedical` (`BilanBiologique` vs `ExamenImagerie`), `ResultatExamen`, `Maladie`, and inferred `Diagnostic` categories.
  - Explicit **disjointness axioms** (`owl:disjointWith`) for mutually exclusive concepts (`Symptome` / `SigneClinique`, `Fievre` / `AbsenceFievre`, `ResultatPositif` / `ResultatNegatif`, `ResultatNormal` / `ResultatAnormal`).
  - **Object & Data Properties** with domains, ranges, functional constraints (`owl:FunctionalProperty` on `:aPourResultat`, `:aValeurCRP`, `:aIdentifiantCas`), and inverse pairs (`:presenteManifestation` / `:estPresenteeDans`, `:aEffectueExamen` / `:estEffectuePour`).
  - **Defined Classes (`owl:equivalentClass`)** for automated classification, including a numeric XSD restriction (`xsd:minInclusive 50.0` mg/L) on `:ResultatInflammatoireMarque`.
  - **Three modeled clinical cases** (`:D1`, `:D2`, `:D3`) with distinct observation, exam, and result individuals.
- **Interactive Clinical Case Web Tester (`testeur_digestif.html`):**
  - Client-side `.ttl` / `.owl` / `.rdf` file loader (no backend required).
  - Quick presets for cases `D1`, `D2`, and `D3`, plus a custom case builder.
  - Real-time rule evaluation showing met vs. missing criteria (`Confirmé / Déduit`, `Partiel`, `Non concordant`, `Règle absente`).
  - Automatic detection of `owl:disjointWith` conflicts in selected observations.
- **Automated Unit Test Suite (`tests/ontologyEngine.test.js`):**
  - Zero-dependency Node.js test suite verifying ontology parsing, rule detection, clinical preset evaluation, disjointness conflict detection, and HTML escaping.

---

## 3. Screenshots

> _Placeholder: Add screenshots of the web tester comparing `sujet1_digestif_depart.ttl` vs `diagnostic_digestif.ttl` and the Protégé HermiT inferred hierarchy._

- `docs/screenshots/web-tester-d1.png` — *Clinical case `D1` evaluated against `diagnostic_digestif.ttl`*
- `docs/screenshots/protege-inferred-hierarchy.png` — *HermiT inferred class hierarchy and individuals in Protégé*

---

## 4. Technologies & Tools Used

| Layer | Technology / Tool | Purpose |
| :--- | :--- | :--- |
| **Knowledge Representation** | OWL 2 DL, RDF/RDFS, Turtle (`.ttl`), XSD | Domain modeling, axioms, and clinical individuals |
| **Ontology Editor & Reasoner** | Protégé Desktop, HermiT | Ontology authoring, consistency checking, DL Query, SPARQL |
| **Web Interface** | HTML5, Tailwind CSS (CDN), Vanilla JavaScript | Client-side `.ttl`/`.owl` parser and clinical case tester |
| **Module Architecture** | UMD JavaScript (`src/ontologyEngine.js`) | Shared logic between `file://` browser and Node.js tests |
| **Testing** | Node.js built-in test runner (`node:test`) | Zero-dependency automated unit tests |

---

## 5. Architecture Overview

```text
+-----------------------------------+       +-----------------------------------+
|  sujet1_digestif_depart.ttl       |       |  diagnostic_digestif.ttl          |
|  (Starter skeleton ontology)      |       |  (Completed OWL 2 DL ontology)    |
+-----------------+-----------------+       +-----------------+-----------------+
                  |                                           |
                  +---------------------+---------------------+
                                        |
                                        v
                        +-------------------------------+
                        |   src/ontologyEngine.js       |
                        |  - Split Turtle statements    |
                        |  - Extract rules & axioms     |
                        |  - Evaluate clinical cases    |
                        |  - Detect disjoint conflicts  |
                        +-------+---------------+-------+
                                |               |
          Browser (UMD global)  |               |  Node.js (CommonJS)
                                v               v
                +---------------------+   +----------------------------+
                | testeur_digestif.   |   | tests/ontologyEngine.      |
                | html (Web UI)       |   | test.js (npm test)         |
                +---------------------+   +----------------------------+
```

---

## 6. Project Structure

```text
.
├── src/
│   └── ontologyEngine.js          # UMD ontology parser & clinical evaluation engine
├── tests/
│   └── ontologyEngine.test.js     # Node.js built-in unit tests
├── diagnostic_digestif.ttl        # Completed OWL 2 DL ontology (classes, axioms, D1-D3)
├── sujet1_digestif_depart.ttl     # Starter ontology skeleton for comparison
├── testeur_digestif.html          # Interactive browser-based clinical case tester
├── package.json                   # Project metadata & npm test script
├── CONTRIBUTING.md                # Contribution & modeling guidelines
├── .gitignore                     # Git ignore rules
└── README.md                      # Project documentation
```

---

## 7. Installation & Configuration

### Prerequisites

- **Web Browser** (Chrome, Firefox, Edge, etc.) to run `testeur_digestif.html`. *(Note: Tailwind CSS and Inter font are loaded via CDN, so an internet connection is recommended for full styling.)*
- **Node.js** (v18+ recommended; tested on Node.js v26.13.0) to run the automated test suite.
- **Protégé Desktop** (with **HermiT** reasoner plugin) if you want to inspect inferred hierarchies, run DL Queries, or execute SPARQL queries.

### Clone the Repository

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

No `npm install` is required—the project has zero external npm dependencies.

---

## 8. Environment Variables

This project runs entirely client-side and via local Node.js scripts. **No environment variables or `.env` files are required.**

---

## 9. How to Run the Project

### Option A: Run the Interactive Web Tester

1. Open `testeur_digestif.html` directly in your browser (or serve the folder with any static server, e.g. `npx serve .`).
2. Click **Charger ontologie (.ttl / .owl)** and select:
   - `sujet1_digestif_depart.ttl` to observe missing rules (`0/4 règles`).
   - `diagnostic_digestif.ttl` to observe all 4 diagnostic rules active (`4/4 règles`).
3. Use the **Cas rapides** buttons (`Cas D1`, `Cas D2`, `Cas D3`) or customize symptoms, exams, results, and CRP values to inspect live rule matching and disjointness alerts.

### Option B: Run the Automated Test Suite

```bash
npm test
```

### Option C: Inspect & Reason in Protégé Desktop

1. Open `diagnostic_digestif.ttl` in **Protégé Desktop**.
2. Go to **Reasoner → HermiT** and click **Start reasoner**.
3. Inspect the **Class hierarchy (inferred)** tab to verify that:
   - `:D1` is classified under `:DiagnosticAppendicite` and `:CasDigestifUrgent`.
   - `:D2` is classified under `:DiagnosticGastroEnterite`.
   - `:D3` is classified under `:DiagnosticGastrite`.

---

## 10. Query Examples (DL Query & SPARQL)

### DL Query Examples (Protégé with HermiT active)

- **Febrile cases with an abnormal exam result:**
  ```manchester
  CasClinique and (presenteManifestation some Fievre) and (aEffectueExamen some (ExamenMedical and (aPourResultat some ResultatAnormal)))
  ```
- **Cases with a marked inflammatory result (CRP >= 50.0 mg/L):**
  ```manchester
  CasClinique and (aEffectueExamen some (BilanBiologique and (aPourResultat some ResultatInflammatoireMarque)))
  ```

### SPARQL Query Example

```sparql
PREFIX : <http://example.org/diagnostic-digestif#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>

SELECT ?cas ?id ?valeurCRP
WHERE {
  ?cas a :CasClinique ;
       :aIdentifiantCas ?id ;
       :aEffectueExamen ?examen .
  ?examen :aPourResultat ?res .
  ?res :aValeurCRP ?valeurCRP .
}
ORDER BY DESC(?valeurCRP)
```

---

## 11. Future Improvements

- Integrate a full client-side RDF/OWL reasoner (e.g., via WebAssembly or N3.js rule engine) so `testeur_digestif.html` performs full semantic graph reasoning rather than pattern-based axiom matching.
- Add an exportable **RDF/XML (`.owl`)** version of `diagnostic_digestif.ttl` alongside the Turtle source.
- Add GitHub Actions CI workflow to automatically run `npm test` on every push and pull request.
- Include unit tests for RDF/XML (`<owl:Class>`) and Manchester syntax parsing branches in `src/ontologyEngine.js`.

---

## 12. Author

- **Name:** `<Your Name>`
- **GitHub:** `https://github.com/<your-username>`
- **LinkedIn:** `https://www.linkedin.com/in/<your-profile>`

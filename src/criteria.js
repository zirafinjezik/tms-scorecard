// TMS Evaluation Model
// Criteria taxonomy for buyer-side translation management system selection.
// Weights are category-level; criteria inherit an equal share of their category
// weight unless individually adjusted.

export const CATEGORIES = [
  {
    id: 'integration',
    name: 'Integration & Connectivity',
    blurb: 'How content gets in and out without a human moving files.',
    criteria: [
      { id: 'int-cms', name: 'CMS connectors', hint: 'Native, vendor-maintained, and covering the systems you actually run' },
      { id: 'int-repo', name: 'Repository integration', hint: 'Git-based workflows, PR-driven localization, branch handling' },
      { id: 'int-design', name: 'Design tool integration', hint: 'Figma or equivalent, for localizing before build' },
      { id: 'int-api', name: 'API completeness', hint: 'REST or GraphQL coverage of everything the UI can do' },
      { id: 'int-apidocs', name: 'API documentation quality', hint: 'Worked examples, error semantics, versioning policy' },
      { id: 'int-webhook', name: 'Webhooks and events', hint: 'Push notification on state change, not polling' },
      { id: 'int-sdk', name: 'Custom connector SDK', hint: 'Can you build the integration the vendor has not built' },
      { id: 'int-cicd', name: 'CI/CD support', hint: 'Fits a pipeline: headless auth, machine-readable status, exit codes' },
    ],
  },
  {
    id: 'formats',
    name: 'File & Format Engineering',
    blurb: 'Whether the tool bends to your content or your content bends to the tool.',
    criteria: [
      { id: 'fmt-breadth', name: 'Native format breadth', hint: 'XLIFF 2.x, JSON, YAML, XML, Markdown, PO, RESX, .strings, SRT/VTT' },
      { id: 'fmt-custom', name: 'Custom filter configuration', hint: 'Regex, XPath, and structural rules you control yourself' },
      { id: 'fmt-placeholder', name: 'Placeholder and variable protection', hint: 'Named, positional, and ICU plural handling' },
      { id: 'fmt-seg', name: 'Segmentation control', hint: 'SRX rules, per-language overrides, resegmentation without TM loss' },
      { id: 'fmt-tags', name: 'Inline tag handling', hint: 'Tag integrity, stripping, and whitespace behaviour in the editor' },
      { id: 'fmt-roundtrip', name: 'Bilingual round-trip fidelity', hint: 'Export, edit offline, reimport without corruption' },
      { id: 'fmt-pseudo', name: 'Pseudo-localization', hint: 'Expansion and character-set testing before real translation' },
    ],
  },
  {
    id: 'tmtb',
    name: 'Translation Memory & Terminology',
    blurb: 'The assets you own and have to be able to take with you.',
    criteria: [
      { id: 'tm-leverage', name: 'TM leverage configuration', hint: 'Context match, fuzzy thresholds, penalties you can tune' },
      { id: 'tm-priority', name: 'Multiple TM prioritisation', hint: 'Cascading TMs with per-project ordering and read/write control' },
      { id: 'tm-tmx', name: 'TMX fidelity', hint: 'Round-trip without losing metadata, context, or custom attributes' },
      { id: 'tb-model', name: 'Termbase model', hint: 'Concept-based structure and real TBX support, not a two-column glossary' },
      { id: 'tb-enforce', name: 'Terminology enforcement', hint: 'Checked at translation time, with forbidden-term handling' },
      { id: 'tm-maint', name: 'TM maintenance tooling', hint: 'Batch edit, dedup, alignment, and QA over the TM itself' },
      { id: 'tm-portability', name: 'Asset portability', hint: 'Can you extract everything, cleanly, on the day you leave' },
    ],
  },
  {
    id: 'ai',
    name: 'AI, MT & Automation',
    blurb: 'Where the volume actually gets absorbed.',
    criteria: [
      { id: 'ai-engines', name: 'MT engine choice and routing', hint: 'Multi-engine, per-language and per-content-type routing' },
      { id: 'ai-custom', name: 'Custom and adaptive MT', hint: 'Train on your data, or adapt from post-edits' },
      { id: 'ai-llm', name: 'LLM integration and prompt control', hint: 'Your prompts, your model choice, your terminology injection' },
      { id: 'ai-qe', name: 'Automatic quality estimation', hint: 'Per-segment confidence used to route, not just to display' },
      { id: 'ai-interactive', name: 'Interactive MT in the editor', hint: 'Predictive suggestion during typing, adaptive to the linguist' },
      { id: 'ai-workflow', name: 'Conditional workflow automation', hint: 'Rules that route by QE score, content type, or locale' },
      { id: 'ai-pretranslate', name: 'Pretranslation rule control', hint: 'Thresholds, locking, and auto-propagation you configure' },
    ],
  },
  {
    id: 'quality',
    name: 'Quality Management',
    blurb: 'Whether quality is a number you can defend or an opinion.',
    criteria: [
      { id: 'qa-rules', name: 'Configurable automated QA', hint: 'Per-client profiles, custom regex, severity levels' },
      { id: 'qa-lqa', name: 'LQA model support', hint: 'MQM, DQF, or custom typologies with weighted scoring' },
      { id: 'qa-iso', name: 'ISO 5060 alignment', hint: 'Evaluation output that maps to the standard' },
      { id: 'qa-reporting', name: 'Error reporting and scorecards', hint: 'Exportable, per-vendor, per-locale, trended over time' },
      { id: 'qa-sampling', name: 'Sampling workflow', hint: 'Defined sample sizes and review steps rather than full re-read' },
      { id: 'qa-query', name: 'Query and comment management', hint: 'Threaded, resolvable, visible to the right roles' },
      { id: 'qa-regression', name: 'Approved-content protection', hint: 'Locking and regression checks on signed-off strings' },
    ],
  },
  {
    id: 'workflow',
    name: 'Workflow & Project Management',
    blurb: 'How the work moves when volume and volatility go up.',
    criteria: [
      { id: 'wf-config', name: 'Configurable multi-step workflows', hint: 'Steps you define, not a fixed TEP pipeline' },
      { id: 'wf-parallel', name: 'Parallel and concurrent handling', hint: 'Languages and steps running at once without blocking' },
      { id: 'wf-vendor', name: 'Vendor and supply chain management', hint: 'Multiple suppliers, rates, POs, and capacity in one place' },
      { id: 'wf-assign', name: 'Assignment automation', hint: 'Rules-based routing to linguists by locale, domain, and load' },
      { id: 'wf-sla', name: 'Deadline and SLA tracking', hint: 'Alerting before a miss, not reporting after one' },
      { id: 'wf-continuous', name: 'Continuous vs batch modes', hint: 'Handles a trickle of strings as well as a quarterly release' },
      { id: 'wf-delta', name: 'Change and delta handling', hint: 'Updated source detected and routed without full retranslation' },
    ],
  },
  {
    id: 'admin',
    name: 'Administration, Security & Compliance',
    blurb: 'The section that kills deals late if you skip it early.',
    criteria: [
      { id: 'ad-sso', name: 'SSO and provisioning', hint: 'SAML or OIDC, plus SCIM for joiner and leaver automation' },
      { id: 'ad-roles', name: 'Granular permission model', hint: 'Per-project, per-locale, per-asset roles that fit your org' },
      { id: 'ad-residency', name: 'Data residency options', hint: 'Region choice, and honesty about where subprocessors sit' },
      { id: 'ad-certs', name: 'Certifications', hint: 'ISO 27001, SOC 2, and support for your ISO 17100 process' },
      { id: 'ad-audit', name: 'Audit logging', hint: 'Who changed what, exportable, retained long enough to matter' },
      { id: 'ad-retention', name: 'Retention and deletion control', hint: 'You can actually delete content on request' },
      { id: 'ad-aidata', name: 'AI data usage terms', hint: 'Whether your content trains anyone else’s model' },
    ],
  },
  {
    id: 'reporting',
    name: 'Reporting & Analytics',
    blurb: 'What you can prove to finance and to your own leadership.',
    criteria: [
      { id: 'rp-cost', name: 'Cost and spend reporting', hint: 'By project, locale, vendor, and content type' },
      { id: 'rp-throughput', name: 'Throughput and turnaround', hint: 'Cycle time by step, with bottleneck visibility' },
      { id: 'rp-edit', name: 'Post-editing effort metrics', hint: 'Edit distance and MT usefulness by engine and locale' },
      { id: 'rp-trend', name: 'Quality trending', hint: 'Scores over time, per vendor and per locale' },
      { id: 'rp-custom', name: 'Custom reports and raw export', hint: 'You can get the underlying data out, not just the dashboard' },
      { id: 'rp-bi', name: 'BI tool integration', hint: 'Feeds your warehouse or reporting stack directly' },
    ],
  },
  {
    id: 'commercial',
    name: 'Commercial & Vendor Viability',
    blurb: 'Cost at your scale, and the cost of being wrong.',
    criteria: [
      { id: 'cm-model', name: 'Pricing model fit', hint: 'Per word, per user, per string, or hybrid, matched to your shape' },
      { id: 'cm-predict', name: 'Cost predictability at scale', hint: 'What happens to the bill when volume triples' },
      { id: 'cm-contract', name: 'Contract flexibility', hint: 'Term length, ramp, and exit terms' },
      { id: 'cm-lockin', name: 'Lock-in risk', hint: 'Migration cost measured honestly, including workflow rebuild' },
      { id: 'cm-viability', name: 'Vendor viability and roadmap', hint: 'Funding, ownership, release history, roadmap transparency' },
      { id: 'cm-refs', name: 'Domain reference customers', hint: 'Live at your scale, in your industry, willing to talk' },
    ],
  },
  {
    id: 'support',
    name: 'Support & Enablement',
    blurb: 'How fast you recover when something breaks at release time.',
    criteria: [
      { id: 'sp-sla', name: 'Support SLA and escalation', hint: 'Response times that survive a Friday deploy' },
      { id: 'sp-impl', name: 'Implementation services', hint: 'Real onboarding help, scoped and costed up front' },
      { id: 'sp-docs', name: 'Documentation quality', hint: 'Current, complete, and covering failure cases' },
      { id: 'sp-training', name: 'Training and certification', hint: 'Your linguists and PMs can self-serve' },
      { id: 'sp-cadence', name: 'Release cadence and changelog', hint: 'Predictable releases with breaking changes announced' },
    ],
  },
]

// Buyer profiles. Category weights out of 100.
// These encode which sections of the model matter most to which kind of buyer.
//
// The four domain profiles below (regulated, games, software, consolidation)
// are weighted from first-hand experience across medical device, automotive,
// gaming and enterprise IT. The top three categories in each are a deliberate
// ranking, not a guess; the remaining weights descend from there. The other
// profiles are reasonable defaults you should adjust to your own workload.
export const PROFILES = {
  balanced: {
    label: 'Balanced (baseline)',
    note: 'Equal weight everywhere. Use as a sanity check, not as a decision.',
    weights: { integration: 10, formats: 10, tmtb: 10, ai: 10, quality: 10, workflow: 10, admin: 10, reporting: 10, commercial: 10, support: 10 },
  },
  software: {
    label: 'Software / continuous localization',
    note: 'Strings ship continuously from a repo. File and format engineering decides it, integration wires it into the pipeline, and quality is enforced in the pipeline rather than bolted on after. Ranked: format engineering, integration, quality.',
    weights: { integration: 18, formats: 20, tmtb: 8, ai: 12, quality: 14, workflow: 12, admin: 6, reporting: 4, commercial: 3, support: 3 },
  },
  regulated: {
    label: 'Regulated (medical device / life sciences)',
    note: 'Traceability and process compliance lead. Administration and security tops the profile, quality is close behind, and the TM is the asset of record you have to be able to defend. AI stays constrained. Ranked: admin/security, quality, TM.',
    weights: { integration: 6, formats: 9, tmtb: 15, ai: 4, quality: 18, workflow: 12, admin: 20, reporting: 6, commercial: 5, support: 5 },
  },
  games: {
    label: 'Games',
    note: 'Quality gates the build under volatile source and character limits. File and format engineering carries the variables, plurals and length; integration wires the tool to the game and the build. Ranked: quality, format engineering, integration.',
    weights: { integration: 15, formats: 17, tmtb: 9, ai: 9, quality: 18, workflow: 13, admin: 6, reporting: 4, commercial: 6, support: 3 },
  },
  marketing: {
    label: 'Marketing / brand',
    note: 'Brand voice and channel breadth. Volume absorbed by AI, policed by terminology.',
    weights: { integration: 16, formats: 8, tmtb: 17, ai: 16, quality: 13, workflow: 11, admin: 6, reporting: 6, commercial: 4, support: 3 },
  },
  lsp: {
    label: 'LSP / vendor-side',
    note: 'You are running a supply chain, not a content team. Margin lives in workflow.',
    weights: { integration: 11, formats: 13, tmtb: 10, ai: 11, quality: 11, workflow: 20, admin: 6, reporting: 9, commercial: 6, support: 3 },
  },
  consolidation: {
    label: 'Enterprise consolidation',
    note: 'Replacing several tools with one. Integration breadth wins first, quality governance across a bigger surface second, and administration and access control third. Ranked: integration, quality, admin/security.',
    weights: { integration: 18, formats: 11, tmtb: 11, ai: 4, quality: 15, workflow: 10, admin: 14, reporting: 8, commercial: 6, support: 3 },
  },
}

export const SCORE_LABELS = {
  0: '0 — Absent',
  1: '1 — Minimal, needs workaround',
  2: '2 — Partial, significant gaps',
  3: '3 — Adequate, meets the requirement',
  4: '4 — Strong, exceeds the requirement',
  5: '5 — Best in class, differentiating',
}

export const CONFIDENCE = {
  unassessed: { label: 'Not assessed', weight: 0 },
  claim: { label: 'Vendor claim', weight: 1 },
  docs: { label: 'Documented', weight: 2 },
  demo: { label: 'Seen in demo', weight: 3 },
  verified: { label: 'Verified in trial', weight: 4 },
}

export const ALL_CRITERIA = CATEGORIES.flatMap((c) =>
  c.criteria.map((cr) => ({ ...cr, categoryId: c.id, categoryName: c.name }))
)

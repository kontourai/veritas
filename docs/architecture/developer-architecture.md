# Developer Architecture

This guide is the Veritas-local map for maintainers and integrators who need to understand how repo governance evidence moves through Veritas and into adjacent Kontour systems. It is docs-only: it does not implement Builder Kit integration, change readiness semantics, migrate schemas, or alter runtime governance behavior.

Use this page when you need the architecture in Veritas vocabulary first. For exact terms, see the [Glossary](../reference/glossary.md). For current artifact fields, see [Artifacts and Schemas](../reference/artifacts-and-schemas.md). For the Surface boundary, see [Surface-Veritas Boundary](surface-veritas-boundary.md) and [Veritas and Surface](../veritas-and-surface.md). For Resource Contract migration direction, see [Resource Contract Audit](../resource-contract-audit.md).

## Scope And Non-Goals

**Current implementation:** Veritas owns repo-native governance and readiness evidence. It evaluates Repo Standards against a change, uses the Repo Map to understand Work Areas and Change Boundaries, records Evidence and Evidence Findings, and emits Readiness Reports that can include a Surface projection.

**Future Resource Contract alignment:** future slices may wrap durable Veritas records in Resource Contract shapes with `apiVersion`, `kind`, `metadata`, `spec`, `status`, and `status.conditions[]`. This guide only describes that direction; it does not change current schemas, CLI output, or generated artifact semantics.

Non-goals for this guide:

- implementing Flow, Flow Agents, Builder Kit, or Surface behavior
- changing merge readiness, readiness coverage, or boundary evaluation rules
- migrating Repo Standards, Repo Maps, Evidence, or Readiness Reports to Resource Contracts
- replacing the existing glossary, schema reference, or Surface boundary contract

## Product And Layer Relationship

Veritas is the **evaluation engine**: a standalone, importable library whose frozen engine API is
the `@kontourai/veritas/engine` subpath (the package root `@kontourai/veritas` resolves to it),
plus thin CLIs (`veritas readiness`/`explain`/`init`). It starts from repo-local governance intent
and produces evidence-backed readiness state. The repo-installed **product surface** it once
shipped — init scaffold, hook setup, standards authoring, just-in-time agent guidance — is owned by
this repository's root-installable **Veritas Governance Kit** (`kit.json`), which wraps the engine via
CLI + artifacts and reimplements no evaluation; see the [Engine / Surface Seam](engine-surface-seam.md).

During bootstrap, discovery supplies the starter map with known root inputs from the same Git inventory used for product directories. This lets the review plan and fresh scaffold classify visible lockfiles, workspace manifests and tool configuration consistently. These paths describe work areas. Evidence selection still follows the repository's declared commands and routes.

Discovery and `--ignore-locally` ask Git about the project itself: they drop variables such as `GIT_DIR` that a hook or wrapper sets for another repository. `--ignore-locally` settles where its entry belongs, and writes it, before the first starter file. When that fails, setup has not begun and can be retried. `src/bootstrap/local-ignore.mjs` owns that decision; the default `.gitignore` entry stays with `src/bootstrap/generated-output-ignore.mjs`.

Evaluation copies a requirement's optional `title` into its result only when it is a name. It never supplies one, so standards and evidence without titles read the same in older versions.

Surface is the portable transparency projection. Flow, Flow Agents, and Builder Kit consume
readiness or trust state as inputs; they do not own Veritas evaluation semantics.

```mermaid
flowchart LR
  subgraph Veritas["Veritas: repo governance and readiness"]
    RS["Repo Standards\nrequirements and enforcement levels"]
    RM["Repo Map\nWork Areas, Change Boundaries, evidence routing"]
    REQ["Requirement evaluation"]
    EV["Evidence and Evidence Findings"]
    RR["Readiness Report\nMerge Readiness and Readiness Coverage"]
    RS --> REQ
    RM --> REQ
    REQ --> EV
    EV --> RR
  end

  subgraph Surface["Surface: portable transparency"]
    SI["Surface TrustBundle\nclaims, evidence, policies, events"]
    TR["Trust Report / Trust Snapshot"]
    SI --> TR
  end

  subgraph Consumers["Consumers and workflow coordinators"]
    FA["Flow Agents\nlocal agent workflow coordination"]
    BK["Builder Kit\nbuild flow and pickup gates"]
    FL["Flow\nFlow Definition and gate semantics"]
  end

  RR -->|"Built with Surface projection"| SI
  RR -->|"readiness artifact path and verdict"| FA
  TR -->|"portable trust state"| FA
  FA --> BK
  BK -->|"gate input, not Veritas runtime ownership"| FL
  TR -->|"trust/readiness claims"| FL
```

**Current implementation:** Veritas can be used without starting Flow Agents or Builder Kit. The stable Veritas integration artifact is the readiness output, including the `reportArtifactPath` from `veritas readiness --format json` and the generated evidence record described in [Artifacts and Schemas](../reference/artifacts-and-schemas.md).

**Future Resource Contract alignment:** Flow or Builder Kit may consume Resource-shaped Veritas records rather than current Veritas-native JSON when Resource Contract migration slices land. That alignment must preserve ownership: Veritas remains the source of repo governance evidence, and Flow remains the owner of gate/process semantics.

## Ownership Boundaries

| System | Owns | Does not own |
| --- | --- | --- |
| Veritas | Repo Standards, Repo Maps, Work Areas, Change Boundaries, Requirements, Evidence Checks, Evidence, Evidence Findings, Merge Readiness, Readiness Coverage, Readiness Reports, repo conformance, standards feedback, and standards recommendations | Flow gate semantics, Builder Kit workflow state, generic trust report semantics, or cross-product workflow orchestration |
| Surface | Portable claims, evidence, policies, events, authority trace, freshness, conflicts, transparency gaps, trust reports, and trust snapshots | Repo-native concepts such as Work Areas, Boundary Crossings, or Merge Readiness rules |
| Flow | Flow Definition steps, transitions, gates, process semantics, and workflow acceptance rules | Veritas readiness runtime internals or repo standards evaluation |
| Flow Agents | Local agent workflow coordination and consumption of evidence for planning, verification, release, and learning workflows | Veritas schemas, readiness semantics, or Surface trust generation |
| Builder Kit | Product build flow and gate consumption for shaped work | Veritas evidence production, Surface projection, or Flow Definition ownership |

The Surface boundary is one-way: Veritas may produce Surface-compatible trust state, but downstream systems should query Surface/readiness claims rather than import Veritas runtime modules. The detailed Veritas-to-Surface mapping lives in [Surface-Veritas Boundary](surface-veritas-boundary.md).

## Governance tools in chat

The [stdio server](../reference/cli.md#mcp-server) registers inspection tools for a single repository. Saved readiness, findings and checks share a report reader. It resolves a run ID from local history or an explicit request, limits the evidence directory to the checkout, validates the evidence schema and returns selected fields. The reported scope and timestamp describe the recorded evaluation. They cannot establish that the checkout still matches it. Standards recommendations come from the separate recommendation store.

Execution is an independent opt-in. The server passes the selected scope to `runMergeReadiness`, allows one run at a time per connection and forwards cancellation to the evidence runners. The fresh result uses the live readiness state. Saved reports reconstruct required checks using the same compatibility rules as other evidence readers.

## Human attestation in chat

Readiness can recommend a [review in chat](../guides/attestation.md#approve-in-chat) when a baseline is missing, protected policy changes or an attestation expires. Checking readiness never opens a prompt or records approval.

The optional stdio server fixes the repository at startup. It exposes a read-only status tool and, only with recording enabled and MCP form support, a separate request tool. The agent can propose field values. The host owns the editable form and must obtain the person's decision for each request. Veritas checks for explicit consent in the form response, compares the protected hashes and prior attestation again, then calls the existing attestation writer. The repository's approval reference policy still applies. Only connect a host trusted to pass through human decisions.

## Evidence And Readiness Lifecycle

Git-confirmed deleted paths remain in readiness scope for Work Area classification,
Change Boundaries, and required-artifact checks. Content-pattern rules skip deleted
paths that are missing or now name directories. They scan matching files added under
a replacement directory and files restored in the working tree. Missing explicit
inputs without Git deletion metadata still raise a read error.

The lifecycle below shows how Veritas turns repo intent and a concrete change into readiness evidence that other systems can inspect.

```mermaid
sequenceDiagram
  autonumber
  participant Change as Developer or Agent Change
  participant Map as Repo Map
  participant Standards as Repo Standards
  participant Veritas as Veritas Readiness Runtime
  participant Evidence as Evidence Record
  participant Surface as Surface Projection
  participant Consumers as Flow Agents / Builder Kit / Flow

  Change->>Map: classify changed files into Work Areas
  Map-->>Veritas: Work Areas, Change Boundaries, routing hints
  Standards-->>Veritas: applicable Requirements and Evidence Checks
  Veritas->>Veritas: evaluate requirements, boundaries, authorities, freshness
  Veritas->>Evidence: record Evidence Findings and Readiness Coverage
  Evidence-->>Veritas: Readiness Report and artifact path
  Veritas->>Surface: project claims, evidence, policies, events
  Surface-->>Consumers: portable trust/readiness state
  Evidence-->>Consumers: Veritas-native evidence for local inspection
```

**Current implementation:** Repo Map and Repo Standards are Veritas-native artifacts. Evidence records are generated under repo-local Veritas paths and remain inspectable without requiring Surface, Flow, Flow Agents, or Builder Kit to run.

**Resource contract:** The released loader accepts a `veritas.kontour.ai/v1alpha1` `RepoStandards` resource with `spec.requirements`; native `plan --json` emits a `ChangePlan`. Legacy standards remain readable. Durable Repo Map, evidence and report envelope migrations are still future work; the plan resource does not imply those migrations have shipped. See [resource contract audit](../resource-contract-audit.md).

## Governance Evidence Role

Veritas' governance evidence role is to make a readiness decision explainable: what requirement applied, what evidence was present or missing, and whether the evidence was fresh.

```mermaid
flowchart TD
  Start["Change under review"] --> Classify["Classify files through Repo Map"]
  Classify --> Boundary{"Crosses Work Area or Change Boundary?"}
  Boundary -->|"yes"| BoundaryReq["Add boundary requirement, guidance, or authority expectation"]
  Boundary -->|"no"| StandardsReq["Use applicable Repo Standards"]
  BoundaryReq --> StandardsReq
  StandardsReq --> Checks["Run or inspect Evidence Checks"]
  Checks --> Findings["Evidence Findings\nsatisfied, missing, stale, failing, advisory, accepted"]
  Findings --> Coverage["Readiness Coverage"]
  Coverage --> Verdict{"Merge Readiness"}
  Verdict -->|"ready"| Ready["PASS / ready with evidence"]
  Verdict -->|"not ready"| Blocked["FAIL or NOT READY with gaps"]
  Coverage --> SurfaceOut["Surface projection\nclaims and evidence"]
  SurfaceOut --> GateInput["Consumer gate input\nFlow Agents, Builder Kit, Flow"]
```

**Current implementation:** Veritas decides readiness from applicable Requirements, evidence, authority, and freshness. Surface projection makes that state portable, but the Veritas meaning remains merge readiness.

**Future Resource Contract alignment:** a future Readiness Report resource can expose conditions such as `Ready`, `EvidenceFresh`, `BoundaryCrossing`, `ExceptionAccepted`, and `SurfaceProjected`. That is a migration plan, not current behavior in this issue.

## Local Concepts In The Flow

Repo Map:
: The repo-local model of Work Areas, Change Boundaries, Protected Areas, ownership context, dependency relationships, and evidence routing. Current schema details are in [Artifacts and Schemas](../reference/artifacts-and-schemas.md#repo-map-schema).

Work Area:
: A meaningful part of the repo with purpose and change expectations. Work Areas help Veritas explain why a file matters for a change.

Change Boundary:
: A coordination or risk threshold around a Work Area. Crossing a boundary can add evidence, guidance, authority, or coordination requirements.

Requirement:
: A condition from Repo Standards that must be satisfied or evidenced.

Evidence and Evidence Finding:
: Evidence is a traceable result, observation, artifact, attestation, or record. Evidence Findings explain the observed state for a Requirement, such as satisfied, missing, stale, failing, advisory, or recheckable.

Readiness Report:
: The generated report that explains Merge Readiness and Readiness Coverage for a change. The current artifact shapes are documented in [Artifacts and Schemas](../reference/artifacts-and-schemas.md).

Surface projection:
: The Built with Surface projection that turns Veritas readiness and evidence into portable claims, evidence, policies, and events. Surface owns the generic trust model; Veritas owns the repo governance meaning.

Flow Agents, Builder Kit, and Flow gates:
: Consumers can use Veritas evidence and Surface trust state as inputs for planning, verification, build, or release gates. They must not treat Veritas runtime internals as their integration contract.

## Reading The Architecture Locally

Start here, then follow only the references needed for the question:

1. Use the [Glossary](../reference/glossary.md) for canonical Veritas terms.
2. Use [Artifacts and Schemas](../reference/artifacts-and-schemas.md) for current generated paths and schema details.
3. Use [Surface-Veritas Boundary](surface-veritas-boundary.md) and [Veritas and Surface](../veritas-and-surface.md) for projection rules.
4. Use [Engine / Surface Seam](engine-surface-seam.md) for the engine-library vs product-surface split, the frozen engine API, and where each capability lives (engine vs the flow-agents Governance Kit).
5. Use [Resource Contract Audit](../resource-contract-audit.md) only for future migration planning.

If an architecture statement says **Current implementation**, it describes behavior or artifacts that exist now. If it says **Future Resource Contract alignment**, it describes a planned direction that needs its own implementation, validation, and compatibility review.

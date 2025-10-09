# Development Task Plan

## Core Architecture & Tooling
- Scaffold shared Zustand stores for wallet/network, contract metadata, history, and trace data; connect Dexie repositories.
- Implement three-panel application shell with shadcn/ui resizable layout, top navigation, and status bar.
- Integrate Chainlist RPC discovery with manual override; persist selections in `userSettings`.

## ABI / IDL Acquisition Service
- Build `ContractInterfaceService` to fetch EVM ABI via explorer APIs with caching, retry, and manual upload fallback.
- Implement Solana IDL loader (on-chain account + Program Registry) with provenance tracking and manual upload merge.

## Function Explorer & Call Execution
- Develop contract sidebar (address input, chain selector, read/write tabs, search) consuming normalized `FunctionDefinition`.
- Create dynamic parameter/Accounts form generator using Zod schemas for EVM and Solana types.
- Wire read/write execution pipeline through viem/wagmi and wallet adapter, returning structured results and errors.

## Trace Visualization & Debugging
- Instrument call pipeline to emit `CallTrace` steps (validate → normalize → encode → sign → RPC → decode) with optional persistence.
- Build Trace tab using React Flow + dagre layout, timeline toggle, detail drawer, and export (JSON/Markdown) with redaction.

## Result & Ancillary Panels
- Implement result viewer tabs (JSON, logs, calldata, gas summary) supporting EVM/Solana formats and error messaging.
- Create code generator panel for ethers/viem/wagmi/web3.js and Solana templates with copy/download actions.

## Persistence & Collections
- Enable history recording, filtering, replay, and favorites management backed by Dexie repositories.
- Provide data backup/restore (export/import JSON) with schema versioning and validation.

## Solana MVP Enhancements
- Deliver Anchor invocation flow, account auto-fill from wallet, SOL fee estimation, and explorer deep links.
- Add basic account data read support and corresponding trace entries.

## Testing & Validation
- Add Vitest unit coverage for ABI service, parameter generator, and trace serialization; consider Playwright smoke flows.
- Prepare manual QA checklist covering multi-chain RPCs, wallet interactions, trace export, and persistence behaviours.

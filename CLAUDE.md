# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Contract Man** is a smart contract debugging platform designed for frontend developers, similar to Postman but for Web3 contracts. It provides a visual interface for calling, debugging, and generating frontend code for smart contracts across multiple chains.

## Tech Stack & Commands

### Core Technology
- **Frontend**: React 19 + TypeScript + Vite (using rolldown-vite for better performance)
- **Styling**: TailwindCSS v4 with shadcn/ui components
- **Package Manager**: pnpm (required - project uses pnpm overrides)
- **Build Tool**: Vite with rolldown-vite override

### Development Commands
```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Run linting
pnpm lint

# Preview production build
pnpm preview
```

### Important Build Configuration
- Uses `rolldown-vite@7.1.14` instead of standard Vite for better performance
- TypeScript configured with strict mode and modern ES2022 target
- ESLint configured with React hooks, React refresh, and TypeScript rules

## Project Architecture

### Directory Structure
```
src/
├── assets/          # Static assets (images, etc.)
├── lib/            # Utility functions
│   └── utils.ts    # TailwindCSS cn() utility
├── App.tsx         # Main application component (currently starter)
├── main.tsx        # Application entry point
├── index.css       # Global styles with TailwindCSS + design tokens
└── App.css         # Component-specific styles
```

### shadcn/ui Configuration
- Style variant: "new-york"
- Component aliases configured:
  - `@/components` → components
  - `@/lib/utils` → utils
  - `@/components/ui` → ui
  - `@/lib` → lib
  - `@/hooks` → hooks
- Icon library: Lucide React
- CSS variables enabled for theming

### Styling System
- Uses TailwindCSS v4 with custom design tokens
- CSS variables for consistent theming (light/dark mode support)
- Custom radius and color system defined in `index.css`
- shadcn/ui components configured with neutral base color

## Development Context

### Product Vision (from prd.md)
The project aims to be the "Postman for smart contracts" with these key features:
1. **Contract Connection & Parsing**: Multi-chain support (EVM and future Solana), ABI/IDL auto-fetching
2. **Function Calling Panel**: Visual parameter input with type validation
3. **Code Generation**: Generate frontend code for multiple frameworks (ethers.js, viem, wagmi, etc.)
4. **Environment Management**: Multi-RPC support, wallet integration
5. **History & Favorites**: Call history and bookmarking system

### Planned Architecture (from PRD)
- **State Management**: Zustand for application state
- **Web3 SDK**: viem + wagmi + ethers.js for blockchain interactions
- **UI Framework**: shadcn/ui + TailwindCSS (already configured)
- **Multi-chain Support**: Chain adapter pattern for EVM and future Solana support
- **Layout**: Resizable three-panel layout (contract sidebar, main editor, code generator)

## Key Configuration Files

### TypeScript Configuration
- **tsconfig.json**: Root configuration with path aliases (`@/*` → `./src/*`)
- **tsconfig.app.json**: Application-specific TypeScript settings
- **tsconfig.node.json**: Node.js/build tool configuration

### Build Configuration
- **vite.config.ts**: Vite configuration with React and TailwindCSS plugins
- **eslint.config.js**: ESLint with TypeScript, React hooks, and React refresh rules
- **components.json**: shadcn/ui configuration with aliases and theme settings

### Package Configuration
- **package.json**: Uses pnpm overrides for rolldown-vite
- **pnpm-lock.yaml**: Lockfile (do not modify manually)

## Development Guidelines

### When Adding Features
1. Follow the planned three-panel layout architecture from the PRD
2. Use shadcn/ui components for consistent UI
3. Implement proper TypeScript types for all Web3 interactions
4. Consider the chain adapter pattern for multi-chain support
5. Use the existing CSS variable system for theming

### Code Style
- TypeScript strict mode enabled - ensure proper typing
- ESLint rules enforce React hooks and refresh patterns
- Use the `cn()` utility from `@/lib/utils` for conditional TailwindCSS classes
- Follow the established path aliases (`@/components`, `@/lib`, etc.)

### Web3 Integration Notes
- Plan for EVM chains first (Ethereum, BSC, Polygon, etc.)
- Design with chain adapter pattern for future Solana support
- Consider both read (view/pure) and write (transaction) function types
- Implement proper wallet connection patterns (MetaMask, etc.)

## Current State

The project is in early development with:
- ✅ Basic React + TypeScript + Vite setup
- ✅ TailwindCSS + shadcn/ui configuration
- ✅ Development tooling (ESLint, TypeScript)
- 🚧 Core smart contract interaction features (to be implemented)
- 🚧 Multi-chain support architecture (to be implemented)
- 🚧 Code generation system (to be implemented)

The extensive PRD (prd.md) provides detailed specifications for the planned features and architecture. Refer to it when implementing core functionality.
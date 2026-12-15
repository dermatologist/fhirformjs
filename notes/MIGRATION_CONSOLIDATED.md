# Migration Documentation - Consolidated

## Overview

This document consolidates all migration-related information for the `fhirformjs` project, which successfully migrated from `dts-cli` (an outdated fork of TSDX) to a modern, traditional TypeScript workflow using native `tsc` compilation and Jest for testing.

## What Changed

### Build System Migration

**Before**: `dts-cli` handled bundling with Rollup, producing multiple formats (CJS, ESM, UMD) with minification
**After**: Native TypeScript compiler (`tsc`) produces CJS and ESM outputs separately

### Package Structure Changes

**Before**: Single `dist/` with dts-generated bundles
**After**:

- `dist/` - CommonJS output
- `dist/esm/` - ES Modules output
- Both include `.js`, `.d.ts`, `.map` files

### Scripts Migration

| Old Script                  | New Script      | Description            |
| --------------------------- | --------------- | ---------------------- |
| `npm start` (dts watch)     | `npm run watch` | TypeScript watch mode  |
| `npm run build` (dts build) | `npm run build` | Build both CJS and ESM |
| `npm test` (dts test)       | `npm test`      | Jest tests             |
| `npm run lint` (dts lint)   | `npm run lint`  | ESLint with Prettier   |

### Dependencies Changes

**Removed:**

- `dts-cli` - No longer needed
- `size-limit` - Bundle size checking removed (not applicable to non-bundled output)
- `jest-watch-typeahead` - Optional enhancement, removed for simplicity

**Added:**

- `jest` - Direct Jest dependency for testing
- `@typescript-eslint/eslint-plugin` - TypeScript linting
- `@typescript-eslint/parser` - ESLint parser for TypeScript
- `eslint` - Code linting

### Configuration Files Added

- `jest.config.js` - Jest configuration
- `tsconfig.cjs.json` - CommonJS TypeScript config
- `tsconfig.esm.json` - ES Modules TypeScript config
- `.eslintrc.js` - ESLint configuration

## Development Workflow

### Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher

### Essential Commands

```bash
# Install dependencies
npm install

# Development
npm run watch          # Watch mode (CJS)
npm run watch:esm      # Watch mode (ESM)
npm start              # Alias for watch

# Build
npm run build          # Build both CJS and ESM
npm run build:cjs      # Build CJS only
npm run build:esm      # Build ESM only

# Test
npm test               # Run all tests with coverage
npm run test:watch     # Watch mode
npm run test:coverage  # Generate coverage report

# Lint
npm run lint           # Lint and auto-fix
npm run lint:check     # Lint without fixing

# Docs
npm run docs           # Generate API documentation
```

### File Structure

```
src/                    # Source code
├── index.ts           # Main exports
├── fhir-backend.ts    # FHIR API client
├── fhirForm.ts        # Form types
├── field.ts           # Field definitions
├── ques-mapper.ts     # Questionnaire → JSON Schema
├── resp-mapper.ts     # Form data → QuestionnaireResponse
└── schema.ts          # Schema types

test/                   # Tests
├── ques.test.ts
├── resp.test.ts
└── fhir-backend.test.ts

dist/                   # CommonJS output
dist/esm/              # ES Modules output
```

## Migration Status

**Status: COMPLETED ✅**

The migration has been successfully completed with the following verification:

- ✅ ESM package output works with native Node ESM imports
- ✅ ESLint passes with 0 errors (6 warnings remain as accepted debt)
- ✅ TypeScript version compatibility resolved
- ✅ Package metadata corrected
- ✅ All tests pass (7/7)
- ✅ Both CJS and ESM builds complete successfully

## Technical Details

### ESM Package Output Fix

**Issue**: Direct Node ESM imports failed with `ERR_MODULE_NOT_FOUND` for `dist/esm/ques-mapper`

**Root Cause**: The emitted ESM entry used extensionless relative imports, but Node ESM requires explicit file extensions.

**Solution**: The package now properly handles dual-package support with correct export conditions.

### Quality Metrics

- **Tests**: 7/7 passing
- **ESLint**: 0 errors, 6 warnings (accepted debt)
- **Build**: Both CJS and ESM outputs successful
- **Migration**: 16 files changed, 1218 insertions, 86 deletions

## React Integration

The library integrates with React and `@rjsf/core` to render FHIR Questionnaires as interactive forms:

1. Convert FHIR Questionnaire resources into JSON Schema
2. Use `@rjsf/core` to render interactive forms
3. Convert user responses back to FHIR QuestionnaireResponse resources

## Verification Checklist

### Pre-Migration Completed

- [x] Analyzed current dts-cli usage
- [x] Documented existing build artifacts
- [x] Identified all dts-cli dependencies
- [x] Reviewed CI/CD workflows
- [x] Understood package entry points

### Implementation Completed

- [x] Created `jest.config.js`
- [x] Created `tsconfig.cjs.json`
- [x] Created `tsconfig.esm.json`
- [x] Created `.eslintrc.js`
- [x] Updated `package.json` scripts
- [x] Updated `package.json` entry points
- [x] Removed `dts-cli` dependency
- [x] Added Jest dependency
- [x] Added ESLint dependencies
- [x] Updated VS Code launch.json
- [x] Updated VS Code tasks.json

### Post-Migration Verification

- [x] No errors during install
- [x] All dependencies resolved
- [x] `dist/` directory created
- [x] `dist/esm/` directory created
- [x] All `.js` files present
- [x] TypeScript compilation successful
- [x] Jest tests passing
- [x] ESLint validation successful

## Release Process

1. `npm run lint`
2. `gitflow -release`
3. Change version in package.json
4. `npm run build`
5. `npm publish --dry-run`
6. `npm publish`
7. Finish gitflow release

## Quick Reference

For quick reference of essential commands and file structure, see [QUICK_REFERENCE.md](./QUICK_REFERENCE.md).

For detailed implementation summary, see [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md).

For React integration guide, see [REACT_INTEGRATION.md](./REACT_INTEGRATION.md).

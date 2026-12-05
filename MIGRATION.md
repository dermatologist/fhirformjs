# Migration from dts-cli to Traditional TypeScript Workflow

## Overview

This document describes the migration from `dts-cli` (a fork of TSDX) to a traditional TypeScript workflow using native `tsc` compilation and Jest for testing.

## What Changed

### Build System

- **Before**: `dts-cli` handled bundling with Rollup, producing multiple formats (CJS, ESM, UMD) with minification
- **After**: Native TypeScript compiler (`tsc`) produces CJS and ESM outputs separately

### Package Structure

- **Before**: Single `dist/` with dts-generated bundles
- **After**:
  - `dist/` - CommonJS output
  - `dist/esm/` - ES Modules output
  - Both include `.js`, `.d.ts`, `.map` files

### Scripts

| Old Script                  | New Script      | Description            |
| --------------------------- | --------------- | ---------------------- |
| `npm start` (dts watch)     | `npm run watch` | TypeScript watch mode  |
| `npm run build` (dts build) | `npm run build` | Build both CJS and ESM |
| `npm test` (dts test)       | `npm test`      | Jest tests             |
| `npm run lint` (dts lint)   | `npm run lint`  | ESLint with Prettier   |

### Dependencies Removed

- `dts-cli` - No longer needed
- `size-limit` - Bundle size checking removed (not applicable to non-bundled output)
- `jest-watch-typeahead` - Optional enhancement, removed for simplicity

### Dependencies Added

- `jest` - Direct Jest dependency for testing
- `@typescript-eslint/eslint-plugin` - TypeScript linting
- `@typescript-eslint/parser` - ESLint parser for TypeScript
- `eslint` - Code linting

### Configuration Files Added

- `jest.config.js` - Jest configuration
- `tsconfig.cjs.json` - CommonJS TypeScript config
- `tsconfig.esm.json` - ES Modules TypeScript config
- `.eslintrc.js` - ESLint configuration

## Package Entry Points

The package now supports modern Node.js module resolution:

```json
{
  "main": "dist/index.js",
  "module": "dist/esm/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/esm/index.js",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  }
}
```

## Usage

### Development

```bash
# Install dependencies
npm install

# Watch mode (development)
npm run watch

# Build for production
npm run build

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Lint code
npm run lint
```

### Consumer Usage

**CommonJS (require):**

```javascript
const { FhirJsonForm, FhirJsonResp, FhirBackend } = require("fhirformjs");
```

**ES Modules (import):**

```javascript
import { FhirJsonForm, FhirJsonResp, FhirBackend } from "fhirformjs";
```

## Breaking Changes

### Bundle Size

- **Before**: Minified production bundles with size limits
- **After**: Non-minified TypeScript output

**Impact**: Consumers using bundlers (Webpack, Rollup, etc.) will still get tree-shaking and minification. Standalone usage will have larger file sizes but better debuggability.

### UMD Format

- **Before**: UMD bundles available for browser usage
- **After**: UMD format removed

**Migration**: Browser consumers should use a bundler or CDN that supports ES modules.

### Dev Expressions

- **Before**: `__DEV__`, `invariant`, `warning` transforms
- **After**: No special dev expression handling

**Impact**: If your code uses these patterns, they will now be handled by your bundler or need manual implementation.

## Testing

Tests run with Jest and ts-jest:

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With coverage
npm run test:coverage
```

## CI/CD

The GitHub Actions workflows remain compatible. The build and test commands work the same way:

```yaml
- run: npm install
- run: npm test
- run: npm run build
- run: npm publish
```

## Migration Checklist

- [x] Remove `dts-cli` dependency
- [x] Add native TypeScript configuration
- [x] Configure Jest directly
- [x] Set up ESLint
- [x] Update package.json scripts
- [x] Update VS Code configurations
- [x] Update entry points in package.json
- [ ] Verify all tests pass
- [ ] Verify build output
- [ ] Test with consumer applications
- [ ] Update documentation
- [ ] Run `npm publish --dry-run` to verify package

## Troubleshooting

### Build Errors

```bash
# Clean and rebuild
rm -rf dist
npm run build
```

### Type Errors

Check your TypeScript version compatibility:

```bash
npm list typescript
```

### Test Failures

Ensure ts-jest is properly configured:

```bash
npm run test:coverage
```

## Benefits

1. **Simpler dependency tree** - No dts-cli abstraction layer
2. **Better TypeScript control** - Direct access to tsc configuration
3. **Modern module support** - Proper ESM/CJS dual packages
4. **Easier debugging** - Source maps without bundler complexity
5. **Future-proof** - Standard TypeScript tooling

## References

- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Jest Documentation](https://jestjs.io/)
- [ESLint Documentation](https://eslint.org/)
- [Node.js Module Resolution](https://nodejs.org/api/modules.html)

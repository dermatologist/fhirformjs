# Quick Reference: fhirformjs Development

## Essential Commands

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

## File Structure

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

## Configuration Files

- `tsconfig.cjs.json` - CommonJS TypeScript config
- `tsconfig.esm.json` - ES Modules TypeScript config
- `jest.config.js` - Jest test configuration
- `.eslintrc.js` - ESLint configuration

## Package Entry Points

```javascript
// CommonJS
const { FhirJsonForm, FhirJsonResp, FhirBackend } = require("fhirformjs");

// ES Modules
import { FhirJsonForm, FhirJsonResp, FhirBackend } from "fhirformjs";
```

## Debugging

```bash
# VS Code
# Press F5, select "Jest Tests" or "Debug TypeScript"

# Manual
node --inspect-brk node_modules/.bin/jest
# Then connect Chrome DevTools to localhost:9229
```

## Common Issues

### Build fails

```bash
rm -rf dist
npm run build
```

### Tests fail

```bash
npm run build
npm test
```

### Watch mode stuck

```bash
pkill -f tsc
npm run watch
```

## CI/CD

GitHub Actions automatically:

- Runs tests on push/PR
- Builds on release
- Publishes to npm on release
- Deploys docs on release

## Publishing

```bash
# Dry run
npm publish --dry-run

# Publish
npm publish
```

The `prepare` script builds automatically before publishing.

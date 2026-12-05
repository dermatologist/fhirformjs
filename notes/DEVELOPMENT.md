# Development Workflow

## Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher

## Getting Started

```bash
# Install dependencies
npm install

# Start development (watch mode)
npm run watch

# Build for production
npm run build
```

## Available Scripts

### Development

- `npm run watch` - Watch mode for CommonJS output
- `npm run watch:esm` - Watch mode for ES Modules output
- `npm start` - Alias for `npm run watch`

### Building

- `npm run build` - Build both CJS and ESM outputs
- `npm run build:cjs` - Build CommonJS output only
- `npm run build:esm` - Build ES Modules output only

### Testing

- `npm test` - Run all tests with coverage
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Generate coverage report

### Code Quality

- `npm run lint` - Lint and auto-fix code
- `npm run lint:check` - Lint code without fixing

### Documentation

- `npm run docs` - Generate API documentation with TypeDoc

## Project Structure

```
fhirformjs/
├── src/                    # Source TypeScript files
│   ├── index.ts           # Main entry point
│   ├── fhir-backend.ts    # FHIR backend API
│   ├── fhirForm.ts        # FHIR form types
│   ├── field.ts           # Field definitions
│   ├── ques-mapper.ts     # Questionnaire mapper
│   ├── resp-mapper.ts     # Response mapper
│   └── schema.ts          # Schema definitions
├── test/                   # Test files
│   ├── ques.test.ts
│   ├── resp.test.ts
│   └── fhir-backend.test.ts
├── examples/               # Example usage
├── dist/                   # CommonJS build output
├── dist/esm/              # ES Modules build output
├── docs/                   # Generated documentation
├── tsconfig.cjs.json      # CommonJS TypeScript config
├── tsconfig.esm.json      # ES Modules TypeScript config
├── jest.config.js         # Jest configuration
├── .eslintrc.js           # ESLint configuration
└── package.json
```

## Building

The build process creates two outputs:

### CommonJS (`dist/`)

- Target: Node.js `require()`
- Module format: CommonJS
- Output: `dist/**/*.js`, `dist/**/*.d.ts`, `dist/**/*.map`

### ES Modules (`dist/esm/`)

- Target: Modern bundlers and Node.js `import`
- Module format: ESNext
- Output: `dist/esm/**/*.js`, `dist/esm/**/*.d.ts`, `dist/esm/**/*.map`

## Testing

Tests are written with Jest and TypeScript:

```typescript
import { FhirJsonForm } from "../src/ques-mapper";
import { Testq1 } from "../examples/testq1";

describe("map", () => {
  it("maps fhir schema to json schema", () => {
    const ff = FhirJsonForm(Testq1);
    expect(ff.schema.title).toBe("f201");
  });
});
```

Run tests:

```bash
npm test
```

## Debugging

### VS Code Debugging

1. Open the project in VS Code
2. Press F5 or go to Run and Debug
3. Select "Jest Tests" or "Debug TypeScript"

### Manual Debugging

```bash
# Run tests with debugging
node --inspect-brk node_modules/.bin/jest

# Connect Chrome DevTools to localhost:9229
```

## Code Style

The project uses ESLint with TypeScript support. Common rules:

- No implicit any (warning)
- No unused variables (warning)
- Explicit function return types (off)

Auto-fix with:

```bash
npm run lint
```

## Publishing

```bash
# Build for production
npm run build

# Dry run publish
npm publish --dry-run

# Publish to npm
npm publish
```

The `prepare` script automatically builds before publishing.

## CI/CD

The project uses GitHub Actions for CI/CD:

- **CI**: Runs on push to master/develop and pull requests
- **Publish**: Runs on release publication
- **Docs**: Generates and deploys documentation on release

## Troubleshooting

### Build fails with TypeScript errors

```bash
# Clean and rebuild
rm -rf dist
npm run build
```

### Tests fail to find modules

```bash
# Ensure build is up to date
npm run build
npm test
```

### Watch mode not working

```bash
# Kill any existing TypeScript processes
pkill -f tsc

# Restart watch mode
npm run watch
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## License

MIT License - See [LICENSE](LICENSE) for details.

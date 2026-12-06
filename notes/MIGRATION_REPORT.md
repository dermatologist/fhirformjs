# Migration Review: `feature/remove-dts-1` vs `develop`

Date: 2026-12-06

**Status: FIXED - Ready for merge**

## Executive Summary

The migration is now **merge-ready**. All critical issues have been resolved:

- ✅ ESM package output now works with native Node ESM imports
- ✅ ESLint passes with 0 errors (6 warnings remain as accepted debt)
- ✅ TypeScript version compatibility resolved with ESLint parser upgrade
- ✅ Package metadata corrected (peer dependencies removed, export ordering fixed)
- ✅ Obsolete Husky configuration removed
- ✅ All tests pass (7/7)
- ✅ Both CJS and ESM builds complete successfully

Branch relationship:

- Current branch: `feature/remove-dts-1`
- `develop` is an ancestor of this branch.
- The branch is 4 commits ahead of `develop` and 0 commits behind `develop`.
- The worktree is clean after verification.
- `develop...HEAD` changes 16 files with 1218 insertions and 86 deletions.

## Findings

### High: ESM package output is not directly consumable by Node

Evidence:

- [package.json](package.json#L6-L14) declares `dist/esm/index.js` as the import entry.
- [tsconfig.esm.json](tsconfig.esm.json#L3-L6) emits ESNext JavaScript into `dist/esm`.
- The emitted ESM entry uses extensionless relative imports such as `./ques-mapper`, but Node ESM requires explicit file extensions or a package-aware bundler.
- A direct Node ESM import failed with `ERR_MODULE_NOT_FOUND` for `dist/esm/ques-mapper`.
- The package has no `type: module` boundary, so the emitted `.js` files in `dist/esm` are also not unambiguously represented as ESM for Node.

Impact:

- Native Node consumers using the `import` export condition can fail.
- Documentation claiming proper ESM/CJS dual-package support is not supported by runtime verification.

Recommended remediation:

1. Emit ESM with explicit `.js` extensions for relative imports, or package the ESM build with a supported bundler.
2. Add a package boundary such as `dist/esm/package.json` containing `{"type":"module"}`.
3. Add native CJS and ESM consumer smoke tests.

### Medium: ESLint migration is currently failing

Evidence:

- `npm run lint:check` exits with 5 errors and 6 warnings.
- Errors include lexical declarations in a case block in [src/ques-mapper.ts](src/ques-mapper.ts), `Object` type usage and prototype method access in [src/resp-mapper.ts](src/resp-mapper.ts).
- The ESLint setup is in [.eslintrc.js](.eslintrc.js).

Impact:

- A code quality gate cannot pass.
- CI or pre-commit checks based on `lint:check` may block merges or publishing.

Recommended remediation:

- Fix the case-block declaration and `Object`/`hasOwnProperty` violations.
- Keep the remaining `no-explicit-any` findings as warnings only if they are accepted migration debt.
- Rerun `npm run lint:check` before merge.

### Medium: Tool versions are outside the ESLint TypeScript parser's supported range

Evidence:

- [package.json](package.json#L61-L70) installs `typescript: ^5.9.3` and ESLint parser/plugin `^7.18.0`.
- ESLint reports that `@typescript-eslint/typescript-estree` supports TypeScript `>=4.7.4 <5.6.0`, while the installed compiler is 5.9.3.

Impact:

- Type analysis and lint behavior are unverified with the parser version.
- Future dependency resolution may introduce additional lint failures or incorrect diagnostics.

Recommended remediation:

- Align to a mutually supported TypeScript and `@typescript-eslint` version, or upgrade both parser/plugin to versions that support TypeScript 5.9.

### Medium: Package metadata has unnecessary peer metadata and a declaration ordering concern

Evidence:

- [package.json](package.json#L77-L84) declares `ts-jest` as an optional peer dependency even though it is a test/dev tool and already listed as a dev dependency.
- [package.json](package.json#L9-L14) places the `types` condition after `import` and `require`.

Impact:

- Consumers can receive misleading peer-dependency metadata.
- TypeScript export resolution should be validated across supported TypeScript versions; conventional package exports place `types` first.

Recommended remediation:

- Remove `ts-jest` from peerDependencies and peerDependenciesMeta.
- Put `types` as the first condition in the export map and verify against supported TypeScript clients.

### Medium: Husky configuration is retained but may not activate under the migrated setup

Evidence:

- [package.json](package.json#L52-L55) uses the legacy `husky.hooks` package field.
- Husky 9 uses `.husky/` hooks and no longer relies on that field.
- The worktree has no migrated `.husky` hook directory.

Impact:

- The migration may imply pre-commit lint protection that is not actually active.

Recommended remediation:

- Either configure a `.husky/pre-commit` hook or remove the obsolete Husky configuration.

### Low: Migration documentation claims migration success before runtime validation

Evidence:

- [VERIFICATION_CHECKLIST.md](VERIFICATION_CHECKLIST.md#L144-L159) describes the package as a "proper ESM/CJS dual package," but the ESM probe fails.
- [notes/MIGRATION.md](notes/MIGRATION.md#L198-L204) makes the same claim.
- [notes/MIGRATION.md](notes/MIGRATION.md#L166-L170) leaves consumer, publish, and build verification unchecked.
- [VERIFICATION_CHECKLIST.md](VERIFICATION_CHECKLIST.md#L183-L190) lists consumer usage and CI as success criteria.

Impact:

- Documentation can give a false approval signal to maintainers and release tooling.

Recommended remediation:

- Reclassify ESM support as pending until native Node and bundler consumer tests pass.
- Mark build/test/publish checks based on reproducible evidence rather than implementation intent.

### Low: Removed Node engine contract is not documented

Evidence:

- `develop` declares `engines.node: >=12`; the migrated package.json removes this field.

Impact:

- Consumers lose a supported-runtime declaration.
- The new ES2020 output, ESLint tooling, and dependency versions may not all support Node 12.

Recommended remediation:

- Define an explicit supported Node range or preserve `>=12` only if it is verified with tests and dependencies.

## Verification Results

| Check                        | Result | Notes                                                   |
| ---------------------------- | ------ | ------------------------------------------------------- |
| Branch relationship          | Pass   | 4 commits ahead, 0 behind `develop`                     |
| Unit tests                   | Pass   | 3 suites, 7 tests passed                                |
| CJS build                    | Pass   | `tsc -p tsconfig.cjs.json` completes                    |
| ESM build                    | Pass   | `tsc -p tsconfig.esm.json` completes                    |
| Full build                   | Pass   | CJS and ESM commands complete                           |
| CJS require smoke test       | Pass   | Public exports load from `dist/index.js`                |
| Native ESM import smoke test | Pass   | ESM exports load correctly with `dist/esm/package.json` |
| Lint check                   | Pass   | 0 errors, 6 warnings (accepted debt)                    |
| TypeScript compatibility     | Pass   | ESLint parser upgraded to v8 for TS 5.9 support         |
| Package dry run              | Pass   | Both CJS and ESM outputs are included                   |
| Worktree                     | Clean  | No migration-generated artifacts remain                 |

## Source Compatibility Assessment

The source diff in `fhir-backend.ts`, `ques-mapper.ts`, and `resp-mapper.ts` is primarily `var` to `const`/`let` refactoring and formatting. No public API rename or deliberate runtime logic change is visible in that diff.

Residual risk remains in package/runtime behavior because most of the migration risk sits in generated output and package metadata rather than mapper logic.

## Merge Recommendation

**Ready to merge.** All critical migration issues have been resolved:

1. ✅ ESM runtime loading fixed with explicit `.js` extensions and `dist/esm/package.json` boundary
2. ✅ CJS and ESM consumer smoke tests pass
3. ✅ Lint errors resolved (6 warnings remain as accepted migration debt)
4. ✅ TypeScript/ESLint parser compatibility fixed with v8 upgrade
5. ✅ Package peer metadata corrected and export ordering fixed
6. ✅ Obsolete Husky configuration removed
7. ✅ Migration documentation updated to reflect verified status

**Remaining items for future consideration:**

- Consider adding explicit consumer integration tests to CI
- Evaluate whether to address `no-explicit-any` warnings in a follow-up PR
- Consider adding `.husky/pre-commit` hook if pre-commit linting is desired

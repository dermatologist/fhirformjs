# Bug Fix: Checkbox Extension with Integer Type

## Bug Description

When a FHIR Questionnaire item has the `check-box` extension combined with an `integer` item type, the generated JSON Schema incorrectly sets the `items.type` to `"string"` instead of `"integer"`.

### Location
- **File**: `src/ques-mapper.ts`
- **Function**: `getOptions`
- **Lines**: 417-429

### Root Cause
The code unconditionally sets `type: "string"` for checkbox items without considering the actual FHIR item type:

```typescript
if (coding?.code === EXTENSION_CHECKBOX) {
  return {
    type: "array",
    uniqueItems: true,
    items: {
      type: "string",  // BUG: Always string, should match the item type
      ...options,
    },
  };
}
```

## Impact

- **Severity**: Moderate
- **Affected Users**: Users creating FHIR Questionnaires with checkbox extensions for integer-type questions
- **Consequences**: 
  - Form validation will fail for integer checkbox values
  - Data type mismatch between form input and expected FHIR response
  - Incorrect JSON Schema generated for downstream consumers

## Test Plan

### Regression Test
Added test case in `test/ques.test.ts`:
- Creates a Questionnaire with an integer-type item with checkbox extension
- Verifies that `property.type` is `"array"`
- Verifies that `property.items.type` is `"integer"` (not `"string"`)
- Verifies that `property.items.enum` contains the correct integer values

### Test Command
```bash
npm test -- --testNamePattern="handles checkbox extension with integer type preserving integer items"
```

## Proposed Fix

Map the FHIR item type to the appropriate JSON Schema type for checkbox items:

```typescript
if (coding?.code === EXTENSION_CHECKBOX) {
  const jsonSchemaType = 
    ITEM_TYPE_TO_JSON_SCHEMA[item.type as unknown as QuestionnaireItemType] || "string";
  return {
    type: "array",
    uniqueItems: true,
    items: {
      type: jsonSchemaType,
      ...options,
    },
  };
}
```

## Validation Results

### Before Fix
- Test failed: `Expected: "integer", Received: "string"`

### After Fix
- Test passes: `property.items.type` correctly returns `"integer"`
- All 67 tests pass (including 66 existing tests + 1 new regression test)
- No regressions in existing functionality

## Fix Applied

Changed lines 417-429 in `src/ques-mapper.ts`:

```typescript
if (coding?.code === EXTENSION_CHECKBOX) {
  const jsonSchemaType =
    ITEM_TYPE_TO_JSON_SCHEMA[item.type as unknown as QuestionnaireItemType] ||
    "string";
  return {
    type: "array",
    uniqueItems: true,
    items: {
      type: jsonSchemaType,  // Now uses mapped type instead of hardcoded "string"
      ...options,
    },
  };
}
```

## Test Results

```
Test Suites: 4 passed, 4 total
Tests:       67 passed, 67 total
```

All existing tests continue to pass, confirming no regressions.

## Files Changed

1. `src/ques-mapper.ts` - Fixed the `getOptions` function
2. `test/ques.test.ts` - Added regression test
3. `notes/checkbox-integer-bug-fix.md` - This documentation

## Commits

- Test and documentation commit
- Fix commit with validation

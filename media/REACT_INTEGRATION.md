# React Integration Guide

This guide demonstrates how to use `fhirformjs` with React and `@rjsf/core` to render FHIR Questionnaires as interactive forms.

## Overview

The `fhirformjs` library converts FHIR Questionnaire resources into JSON Schema and UI Schema formats that are compatible with React JSON Schema Form (`@rjsf/core`). This allows you to:

1. **Render FHIR Questionnaires** as interactive React forms
2. **Collect user responses** in a structured format
3. **Convert responses** back to FHIR QuestionnaireResponse resources

## Installation

```bash
npm install fhirformjs @rjsf/core @rjsf/validator-ajv8 react react-dom
```

## Basic Usage

### 1. Convert FHIR Questionnaire to JSON Schema

```typescript
import { FhirJsonForm, FhirJsonResp } from "fhirformjs";
import { Form, RJSFSchema, UiSchema } from "@rjsf/core";

// Your FHIR Questionnaire resource
const fhirQuestionnaire = {
  resourceType: "Questionnaire",
  id: "patient-demographics",
  url: "http://example.org/fhir/Questionnaire/patient-demographics",
  status: "active",
  title: "Patient Demographics",
  item: [
    {
      linkId: "1",
      text: "What is your name?",
      type: "string",
      required: true,
    },
    {
      linkId: "2",
      text: "What is your date of birth?",
      type: "date",
    },
    // ... more items
  ],
};

// Convert to JSON Schema + UI Schema
const fhirForm = FhirJsonForm(fhirQuestionnaire);

const { schema, uiSchema, model } = fhirForm;
```

### 2. Render the Form in React

```typescript
import React, { useState } from 'react';
import { Form } from '@rjsf/core';
import AjvValidator from '@rjsf/validator-ajv8';

const QuestionnaireForm: React.FC = () => {
  const [formData, setFormData] = useState<any>({});
  const [response, setResponse] = useState<any>(null);

  const onSubmit = (data: any) => {
    setFormData(data.formData);

    // Convert form data to FHIR QuestionnaireResponse
    const questionnaireResponse = FhirJsonResp(
      fhirForm.model,
      data.formData,
      fhirForm.schema
    );

    setResponse(questionnaireResponse);
    console.log('FHIR Response:', JSON.stringify(questionnaireResponse, null, 2));
  };

  return (
    <div>
      <h1>Patient Demographics</h1>
      <Form
        schema={schema as RJSFSchema}
        uiSchema={uiSchema as UiSchema}
        validator={AjvValidator}
        onSubmit={onSubmit}
      >
        <button type="submit">Submit</button>
      </Form>

      {response && (
        <div className="response">
          <h2>QuestionnaireResponse</h2>
          <pre>{JSON.stringify(response, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default QuestionnaireForm;
```

## Supported Questionnaire Item Types

The library supports all FHIR R4 Questionnaire item types:

| FHIR Type     | JSON Schema Type             | Widget                  |
| ------------- | ---------------------------- | ----------------------- |
| `boolean`     | `boolean`                    | checkbox                |
| `decimal`     | `number`                     | text                    |
| `integer`     | `integer`                    | text                    |
| `date`        | `string` (format: date)      | date                    |
| `dateTime`    | `string` (format: date-time) | datetime                |
| `time`        | `string` (format: time)      | text                    |
| `string`      | `string`                     | text                    |
| `text`        | `string`                     | textarea                |
| `url`         | `string` (format: uri)       | text                    |
| `choice`      | `string`                     | select/radio/checkboxes |
| `open-choice` | `string`                     | text                    |
| `quantity`    | `object`                     | custom                  |
| `attachment`  | `object`                     | custom                  |

## Handling Choice Questions

### With Answer Options

```typescript
{
  linkId: "marital-status",
  text: "What is your marital status?",
  type: "choice",
  answerOption: [
    { valueCoding: { code: "single", display: "Single" } },
    { valueCoding: { code: "married", display: "Married" } },
    { valueCoding: { code: "divorced", display: "Divorced" } },
  ],
}
```

This will be rendered as a dropdown or radio buttons (based on extensions).

### With ValueSet

```typescript
{
  linkId: "diagnosis",
  text: "Select diagnosis",
  type: "choice",
  answerValueSet: "http://snomed.info/sct/?version=2024",
}
```

You can provide a custom `valueSetResolver` to expand ValueSets:

```typescript
const fhirForm = FhirJsonForm(questionnaire, {
  valueSetResolver: async (valueSetUrl: string) => {
    // Fetch and return coding options from ValueSet
    const response = await fetch(`/api/valueset/${valueSetUrl}`);
    return response.json();
  },
});
```

## Nested Groups

The library automatically handles nested questionnaire groups:

```typescript
{
  linkId: "personal-info",
  text: "Personal Information",
  type: "group",
  item: [
    {
      linkId: "name",
      text: "Full Name",
      type: "string",
    },
    {
      linkId: "dob",
      text: "Date of Birth",
      type: "date",
    },
  ],
}
```

## Custom Widgets

You can customize widgets using extensions:

```typescript
{
  linkId: "priority",
  text: "Priority Level",
  type: "choice",
  extension: [
    {
      url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-extensionType",
      valueCode: "radio-button",
    },
  ],
  answerOption: [
    { valueCoding: { code: "low", display: "Low" } },
    { valueCoding: { code: "medium", display: "Medium" } },
    { valueCoding: { code: "high", display: "High" } },
  ],
}
```

## Enable When Expressions

Conditional logic based on `enableWhen` is supported:

```typescript
{
  linkId: "allergies",
  text: "Do you have allergies?",
  type: "boolean",
}
{
  linkId: "allergy-details",
  text: "Please describe your allergies",
  type: "string",
  enableWhen: [
    {
      questionId: "allergies",
      operator: { code: "equals" },
      valueBoolean: true,
    },
  ],
}
```

## Validation

The generated JSON Schema includes validation rules:

- `required` fields are marked in the schema
- String length constraints (`minLength`, `maxLength`)
- Numeric constraints (`minimum`, `maximum`)
- Pattern matching for strings

## Error Handling

```typescript
const QuestionnaireForm: React.FC = () => {
  const [errors, setErrors] = useState<any[]>([]);

  const onSubmit = (data: any) => {
    if (data.errors && data.errors.length > 0) {
      setErrors(data.errors);
      return;
    }

    // Process valid submission
    const response = FhirJsonResp(fhirForm.model, data.formData, fhirForm.schema);
  };

  return (
    <Form
      schema={schema as RJSFSchema}
      uiSchema={uiSchema as UiSchema}
      validator={AjvValidator}
      onSubmit={onSubmit}
      onError={(errors) => setErrors(errors)}
    >
      <button type="submit">Submit</button>
    </Form>
  );
};
```

## Complete Example

See the test file `test/react-integration.test.ts` for a complete working example with nested groups, multiple question types, and validation.

## Testing

The library includes comprehensive React integration tests:

```bash
npm test -- --testPathPattern=react-integration
```

These tests validate:

- Schema generation compatibility with `@rjsf/core`
- Form data conversion to QuestionnaireResponse
- Nested group handling
- FHIR metadata preservation
- Questionnaire URL tracking

## References

- [FHIR R4 Questionnaire Specification](http://hl7.org/fhir/R4/questionnaire.html)
- [FHIR R4 QuestionnaireResponse Specification](http://hl7.org/fhir/R4/questionnaireresponse.html)
- [React JSON Schema Form](https://rjsf-team.github.io/react-jsonschema-form/)
- [Example React App](https://github.com/dermatologist/fhir-questionnaire-render-react)

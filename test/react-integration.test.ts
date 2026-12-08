import { FhirJsonForm, FhirJsonResp } from "../src/index.js";
import Ajv from "ajv";
import addFormats from "ajv-formats";

/**
 * Integration test to validate React compatibility with @rjsf/core
 *
 * This test simulates the flow used in fhir-questionnaire-render-react:
 * 1. Convert FHIR Questionnaire to JSON Schema + UI Schema using FhirJsonForm
 * 2. Simulate form data that would be submitted from @rjsf/core Form component
 * 3. Convert form data to QuestionnaireResponse using FhirJsonResp
 * 4. Validate the QuestionnaireResponse is FHIR R4 compliant
 */
describe("React Integration - @rjsf/core compatibility", () => {
  // Create AJV instance for schema validation with additional keywords allowed
  const ajv = new Ajv({
    allErrors: true,
    strict: false, // Allow additional keywords like "fhir"
  });
  addFormats(ajv);

  it("should generate schema, uiSchema, and model compatible with React JSON Schema Form", () => {
    // Sample FHIR Questionnaire (similar to testQuestionnaire1.js in the React app)
    const questionnaire: any = {
      resourceType: "Questionnaire",
      id: "react-test-questionnaire",
      url: "http://example.org/fhir/Questionnaire/react-test",
      status: "active",
      title: "React Compatibility Test",
      item: [
        {
          linkId: "1",
          text: "Do you have allergies?",
          type: "boolean",
          required: true,
        },
        {
          linkId: "2",
          text: "General questions",
          type: "group",
          item: [
            {
              linkId: "2.1",
              text: "What is your gender?",
              type: "string",
              required: true,
            },
            {
              linkId: "2.2",
              text: "What is your date of birth?",
              type: "date",
            },
            {
              linkId: "2.3",
              text: "What is your marital status?",
              type: "choice",
              answerOption: [
                {
                  valueCoding: {
                    code: "single",
                    display: "Single",
                  },
                },
                {
                  valueCoding: {
                    code: "married",
                    display: "Married",
                  },
                },
                {
                  valueCoding: {
                    code: "divorced",
                    display: "Divorced",
                  },
                },
              ],
            },
          ],
        },
        {
          linkId: "3",
          text: "Age",
          type: "integer",
          extension: [
            {
              url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-sliderStepValue",
              valueInteger: 1,
            },
            {
              url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-minValue",
              valueInteger: 0,
            },
            {
              url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-maxValue",
              valueInteger: 120,
            },
          ],
        },
      ],
    };

    // Step 1: Convert Questionnaire to FhirForm (like in React app)
    const fhirForm = FhirJsonForm(questionnaire);

    // Validate schema structure
    expect(fhirForm.schema).toBeDefined();
    expect(fhirForm.schema.type).toBe("object");
    expect(fhirForm.schema.title).toBe("react-test-questionnaire");
    expect(fhirForm.schema.properties).toBeDefined();

    // Validate schema is valid JSON Schema using AJV
    const validate = ajv.compile(fhirForm.schema);
    expect(validate).toBeDefined();

    // Validate uiSchema structure
    expect(fhirForm.uiSchema).toBeDefined();

    // Validate model (QuestionnaireResponse template) structure
    expect(fhirForm.model).toBeDefined();
    expect(fhirForm.model.resourceType).toBe("QuestionnaireResponse");
    expect(fhirForm.model.questionnaire).toBe(
      "http://example.org/fhir/Questionnaire/react-test",
    );
    expect(fhirForm.model.item).toBeDefined();
    expect(fhirForm.model.status).toBe("in-progress");
  });

  it("should convert form data from React submission to valid QuestionnaireResponse", () => {
    // Sample FHIR Questionnaire
    const questionnaire: any = {
      resourceType: "Questionnaire",
      id: "react-form-data-test",
      url: "http://example.org/fhir/Questionnaire/form-data-test",
      status: "active",
      item: [
        {
          linkId: "1",
          text: "Do you have allergies?",
          type: "boolean",
          required: true,
        },
        {
          linkId: "2",
          text: "General questions",
          type: "group",
          item: [
            {
              linkId: "2.1",
              text: "What is your gender?",
              type: "string",
            },
            {
              linkId: "2.2",
              text: "Date of birth",
              type: "date",
            },
            {
              linkId: "2.3",
              text: "Marital status",
              type: "choice",
              answerOption: [
                { valueCoding: { code: "single", display: "Single" } },
                { valueCoding: { code: "married", display: "Married" } },
                { valueCoding: { code: "divorced", display: "Divorced" } },
              ],
            },
          ],
        },
        {
          linkId: "3",
          text: "Age",
          type: "integer",
        },
      ],
    };

    // Step 1: Get the FhirForm
    const fhirForm = FhirJsonForm(questionnaire);

    // Step 2: Simulate form data that would come from @rjsf/core Form onSubmit
    // This is what React JSON Schema Form would submit
    const formDataFromReact = {
      "1": true,
      "2": {
        "2.1": "Male",
        "2.2": "1990-05-15",
        "2.3": "married",
      },
      "3": 35,
    };

    // Step 3: Convert to QuestionnaireResponse (like in React app handleSubmit)
    const questionnaireResponse = FhirJsonResp(
      fhirForm.model,
      formDataFromReact,
      fhirForm.schema,
    );

    // Step 4: Validate QuestionnaireResponse structure
    expect(questionnaireResponse.resourceType).toBe("QuestionnaireResponse");
    expect(questionnaireResponse.questionnaire).toBe(
      "http://example.org/fhir/Questionnaire/form-data-test",
    );
    expect(questionnaireResponse.item).toBeDefined();

    // Validate form data against schema using AJV
    const validate = ajv.compile(fhirForm.schema);
    const valid = validate(formDataFromReact);
    expect(valid).toBe(true);
    if (!valid && validate.errors) {
      console.error(
        "AJV validation errors:",
        JSON.stringify(validate.errors, null, 2),
      );
    }

    // Validate answers are correctly mapped
    const items = questionnaireResponse.item!;
    expect(items.length).toBeGreaterThan(0);

    // Find and validate specific answers
    const allergyItem = items.find((item) => item.linkId === "1");
    expect(allergyItem).toBeDefined();
    if (!allergyItem) return;
    expect(allergyItem.answer).toBeDefined();
    expect(allergyItem.answer?.length).toBe(1);
    expect(allergyItem.answer?.[0].valueBoolean).toBe(true);

    // Validate group item
    const generalGroup = items.find((item) => item.linkId === "2");
    expect(generalGroup).toBeDefined();
    if (!generalGroup) return;
    expect(generalGroup.item).toBeDefined();

    const groupItems = generalGroup.item!;
    const genderItem = groupItems.find((item) => item.linkId === "2.1");
    expect(genderItem).toBeDefined();
    if (!genderItem) return;
    expect(genderItem.answer?.[0].valueString).toBe("Male");

    const dobItem = groupItems.find((item) => item.linkId === "2.2");
    expect(dobItem).toBeDefined();
    if (!dobItem) return;
    expect(dobItem.answer?.[0].valueDate).toBe("1990-05-15");

    const maritalItem = groupItems.find((item) => item.linkId === "2.3");
    expect(maritalItem).toBeDefined();
    if (!maritalItem) return;
    expect(maritalItem.answer?.[0].valueCoding).toBeDefined();
    expect(maritalItem.answer?.[0].valueCoding?.code).toBe("married");
    expect(maritalItem.answer?.[0].valueCoding?.display).toBe("Married");

    // Validate age
    const ageItem = items.find((item) => item.linkId === "3");
    expect(ageItem).toBeDefined();
    if (!ageItem) return;
    expect(ageItem.answer?.[0].valueInteger).toBe(35);
  });

  it("should handle nested groups correctly for React form rendering", () => {
    const questionnaire: any = {
      resourceType: "Questionnaire",
      id: "nested-groups-test",
      url: "http://example.org/fhir/Questionnaire/nested-test",
      status: "active",
      item: [
        {
          linkId: "1",
          text: "Outer group",
          type: "group",
          item: [
            {
              linkId: "1.1",
              text: "Inner group",
              type: "group",
              item: [
                {
                  linkId: "1.1.1",
                  text: "Deep question",
                  type: "string",
                },
              ],
            },
          ],
        },
      ],
    };

    const fhirForm = FhirJsonForm(questionnaire);

    // Validate nested schema structure
    expect(fhirForm.schema.properties["1"]).toBeDefined();
    expect(fhirForm.schema.properties["1"].type).toBe("object");
    expect(fhirForm.schema.properties["1"].properties).toBeDefined();

    const level1Props = fhirForm.schema.properties["1"].properties!;
    expect(level1Props["1.1"]).toBeDefined();
    expect(level1Props["1.1"].type).toBe("object");

    const level2Props = level1Props["1.1"].properties!;
    expect(level2Props["1.1.1"]).toBeDefined();
    expect(level2Props["1.1.1"].type).toBe("string");

    // Validate schema is valid JSON Schema using AJV
    const validate = ajv.compile(fhirForm.schema);
    expect(validate).toBeDefined();

    // Simulate nested form data from React
    const nestedFormData = {
      "1": {
        "1.1": {
          "1.1.1": "Deep answer",
        },
      },
    };

    // Validate nested form data against schema
    const valid = validate(nestedFormData);
    expect(valid).toBe(true);
    if (!valid && validate.errors) {
      console.error(
        "AJV validation errors:",
        JSON.stringify(validate.errors, null, 2),
      );
    }

    const response = FhirJsonResp(
      fhirForm.model,
      nestedFormData,
      fhirForm.schema,
    );

    // Validate nested response structure
    const outerGroup = response.item?.find((item) => item.linkId === "1");
    expect(outerGroup).toBeDefined();
    if (!outerGroup) return;
    expect(outerGroup.item).toBeDefined();

    const innerGroup = outerGroup.item?.find((item) => item.linkId === "1.1");
    expect(innerGroup).toBeDefined();
    if (!innerGroup) return;
    expect(innerGroup.item).toBeDefined();

    const deepQuestion = innerGroup.item?.find(
      (item) => item.linkId === "1.1.1",
    );
    expect(deepQuestion).toBeDefined();
    if (!deepQuestion) return;
    expect(deepQuestion.answer?.[0].valueString).toBe("Deep answer");
  });

  it("should preserve FHIR metadata in schema for React component access", () => {
    const questionnaire: any = {
      resourceType: "Questionnaire",
      id: "metadata-test",
      url: "http://example.org/fhir/Questionnaire/metadata-test",
      status: "active",
      item: [
        {
          linkId: "1",
          text: "Required field",
          type: "string",
          required: true,
          repeats: true,
        },
        {
          linkId: "2",
          text: "Read-only field",
          type: "string",
          readOnly: true,
        },
      ],
    };

    const fhirForm = FhirJsonForm(questionnaire);

    // Validate FHIR metadata is preserved in schema
    expect(fhirForm.schema.properties["1"].fhir).toBeDefined();
    expect(fhirForm.schema.properties["1"].fhir?.itemType).toBe("string");
    expect(fhirForm.schema.properties["1"].fhir?.required).toBe(true);
    expect(fhirForm.schema.properties["1"].fhir?.repeats).toBe(true);

    expect(fhirForm.schema.properties["2"].fhir).toBeDefined();
    expect(fhirForm.schema.properties["2"].fhir?.readOnly).toBe(true);
  });

  it("should generate valid QuestionnaireResponse with questionnaire URL", () => {
    const questionnaire: any = {
      resourceType: "Questionnaire",
      id: "url-test",
      url: "http://example.org/fhir/Questionnaire/my-questionnaire",
      status: "active",
      item: [
        {
          linkId: "1",
          text: "Test question",
          type: "string",
        },
      ],
    };

    const fhirForm = FhirJsonForm(questionnaire);
    const formData = { "1": "Test answer" };
    const response = FhirJsonResp(fhirForm.model, formData, fhirForm.schema);

    // Validate questionnaire URL is preserved
    expect(response.questionnaire).toBe(
      "http://example.org/fhir/Questionnaire/my-questionnaire",
    );
    expect(response.resourceType).toBe("QuestionnaireResponse");
    expect(response.status).toBe("in-progress");
  });
});

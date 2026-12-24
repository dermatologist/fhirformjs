import { FhirJsonResp } from "../src/resp-mapper";
import { R4 } from "@ahryman40k/ts-fhir-types";
import { FhirJsonForm } from "../src/ques-mapper";
import { Testq1 } from "../examples/testq1";
import Fform from "../src/fhirForm";

const quesR1: R4.IQuestionnaireResponse = JSON.parse(
  '{"resourceType":"QuestionnaireResponse","item":[{"linkId":"1","text":"Do you have allergies?","answer":[{"valueBoolean":""}]},{"linkId":"2.1","text":"What is your gender?","answer":[{"valueString":""}]},{"linkId":"2.2","text":"What is your date of birth?","answer":[{"valueDate":""}]},{"linkId":"2.3","text":"What is your country of birth?","answer":[{"valueString":""}]},{"linkId":"2.4","text":"What is your marital status?","answer":[{"valueString":""}]},{"linkId":"3.1","text":"Do you smoke?","answer":[{"valueBoolean":""}]},{"linkId":"3.2","text":"Do you drink alchohol?","answer":[{"valueBoolean":""}]}],"status":"in-progress"}',
);
const formData =
  '{"1": true,"2": {"sex": "Male", "2.2": "12/12/2020", "2.3": "Canada", "2.4": "Married"},"3": {"3.1": true,"3.2": true}}';

const parsedResponse: R4.IQuestionnaireResponse = JSON.parse(
  '{"resourceType":"QuestionnaireResponse","questionnaire":"http://hl7.org/fhir/Questionnaire/f201","item":[{"linkId":"1","text":"Do you have allergies?","answer":[{"valueBoolean":true}],"fhir":{"linkId":"1","itemType":"boolean"}},{"linkId":"2","text":"General questions","item":[{"linkId":"sex","text":"Sex","answer":[{"valueCoding":{"code":"Male"}}],"fhir":{"linkId":"sex","itemType":"choice"}},{"linkId":"2.2","text":"What is your date of birth?","answer":[{"valueDate":"12/12/2020"}],"fhir":{"linkId":"2.2","itemType":"date"}},{"linkId":"2.3","text":"What is your country of birth?","answer":[{"valueString":"Canada"}],"fhir":{"linkId":"2.3","itemType":"string"}},{"linkId":"2.4","text":"What is your marital status?","answer":[{"valueString":"Married"}],"fhir":{"linkId":"2.4","itemType":"string"}}],"fhir":{"linkId":"2","itemType":"group"}},{"linkId":"3","text":"Intoxications","item":[{"linkId":"3.1","text":"Do you smoke?","answer":[{"valueBoolean":true}],"fhir":{"linkId":"3.1","itemType":"boolean"}},{"linkId":"3.2","text":"Do you drink alchohol?","answer":[{"valueBoolean":true}],"fhir":{"linkId":"3.2","itemType":"boolean"}}],"fhir":{"linkId":"3","itemType":"group"}}],"status":"in-progress"}',
);

describe("FhirJsonResp", () => {
  describe("basic mapping", () => {
    it("reads fhir questionnaireResponse", () => {
      expect(quesR1.resourceType).toBe("QuestionnaireResponse");
    });

    it("maps formData to fhir response", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      const ffr: R4.IQuestionnaireResponse = FhirJsonResp(
        ff.model,
        JSON.parse(formData),
        ff.schema,
      );
      expect(ffr).toEqual(parsedResponse);
    });
  });

  describe("preserveOriginal option", () => {
    it("creates a deep copy when preserveOriginal is true (default)", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      const originalModel = JSON.stringify(ff.model);

      const result = FhirJsonResp(ff.model, JSON.parse(formData), ff.schema);

      expect(JSON.stringify(result)).not.toBe(originalModel);
      expect(result).not.toBe(ff.model);
    });

    it("modifies original when preserveOriginal is false", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      const formDataSimple = { "1": true };

      const result = FhirJsonResp(ff.model, formDataSimple, ff.schema, {
        preserveOriginal: false,
      });

      expect(result).toBe(ff.model);
    });
  });

  describe("includeUnanswered option", () => {
    it("excludes unanswered items by default", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "test-unanswered",
        item: [
          {
            linkId: "1",
            text: "Question 1",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
          {
            linkId: "2",
            text: "Question 2",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const partialFormData = { "1": "Answer 1" };

      const result = FhirJsonResp(ff.model, partialFormData, ff.schema);

      const item1 = result.item?.find((i) => i.linkId === "1");
      const item2 = result.item?.find((i) => i.linkId === "2");

      expect(item1?.answer?.[0]?.valueString).toBe("Answer 1");
      expect(item2?.answer).toHaveLength(0);
    });

    it("includes unanswered items when includeUnanswered is true", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "test-unanswered-include",
        item: [
          {
            linkId: "1",
            text: "Question 1",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
          {
            linkId: "2",
            text: "Question 2",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const partialFormData = { "1": "Answer 1" };

      const result = FhirJsonResp(ff.model, partialFormData, ff.schema, {
        includeUnanswered: true,
      });

      const item1 = result.item?.find((i) => i.linkId === "1");
      const item2 = result.item?.find((i) => i.linkId === "2");

      expect(item1?.answer?.[0]?.valueString).toBe("Answer 1");
      expect(item2?.answer).toHaveLength(1);
      expect(item2?.answer?.[0]?.valueString).toBe("");
    });
  });

  describe("nested groups", () => {
    it("handles nested group structures correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "nested-groups",
        item: [
          {
            linkId: "1",
            text: "Outer group",
            type: R4.Questionnaire_ItemTypeKind._group,
            item: [
              {
                linkId: "1.1",
                text: "Inner group",
                type: R4.Questionnaire_ItemTypeKind._group,
                item: [
                  {
                    linkId: "1.1.1",
                    text: "Deep question",
                    type: R4.Questionnaire_ItemTypeKind._string,
                  },
                ],
              },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const nestedFormData = {
        "1": {
          "1.1": {
            "1.1.1": "Deep answer",
          },
        },
      };

      const result = FhirJsonResp(ff.model, nestedFormData, ff.schema);

      const outerGroup = result.item?.find((i) => i.linkId === "1");
      expect(outerGroup).toBeDefined();

      const innerGroup = outerGroup?.item?.find((i) => i.linkId === "1.1");
      expect(innerGroup).toBeDefined();

      const deepQuestion = innerGroup?.item?.find((i) => i.linkId === "1.1.1");
      expect(deepQuestion?.answer?.[0]?.valueString).toBe("Deep answer");
    });
  });

  describe("answer type mapping", () => {
    it("maps boolean answers correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "boolean-test",
        item: [
          {
            linkId: "1",
            text: "Boolean question",
            type: R4.Questionnaire_ItemTypeKind._boolean,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "1": true };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer?.[0]?.valueBoolean).toBe(true);
    });

    it("maps integer answers correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "integer-test",
        item: [
          {
            linkId: "1",
            text: "Integer question",
            type: R4.Questionnaire_ItemTypeKind._integer,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "1": 42 };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer?.[0]?.valueInteger).toBe(42);
    });

    it("maps decimal answers correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "decimal-test",
        item: [
          {
            linkId: "1",
            text: "Decimal question",
            type: R4.Questionnaire_ItemTypeKind._decimal,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "1": 3.14 };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer?.[0]?.valueDecimal).toBe(3.14);
    });

    it("maps date answers correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "date-test",
        item: [
          {
            linkId: "1",
            text: "Date question",
            type: R4.Questionnaire_ItemTypeKind._date,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "1": "2024-01-15" };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer?.[0]?.valueDate).toBe("2024-01-15");
    });

    it("maps choice answers with enumNames correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "choice-test",
        item: [
          {
            linkId: "1",
            text: "Choice question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            answerOption: [
              { valueCoding: { code: "yes", display: "Yes" } },
              { valueCoding: { code: "no", display: "No" } },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "1": "yes" };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer?.[0]?.valueCoding?.code).toBe("yes");
      expect(item?.answer?.[0]?.valueCoding?.display).toBe("Yes");
    });

    it("maps string answers correctly", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "string-test",
        item: [
          {
            linkId: "1",
            text: "String question",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "1": "Test answer" };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer?.[0]?.valueString).toBe("Test answer");
    });
  });

  describe("edge cases", () => {
    it("handles empty form data", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      const result = FhirJsonResp(ff.model, {}, ff.schema);

      expect(result.resourceType).toBe("QuestionnaireResponse");
      expect(result.item).toBeDefined();
    });

    it("handles null form data gracefully", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      const result = FhirJsonResp(
        ff.model,
        {} as unknown as Record<string, unknown>,
        ff.schema,
      );

      expect(result.resourceType).toBe("QuestionnaireResponse");
    });

    it("handles missing linkId in form data", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "missing-linkid",
        item: [
          {
            linkId: "1",
            text: "Question 1",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const formData = { "2": "Wrong linkId" };

      const result = FhirJsonResp(ff.model, formData, ff.schema);
      const item = result.item?.find((i) => i.linkId === "1");

      expect(item?.answer).toHaveLength(0);
    });
  });

  describe("multiple answers", () => {
    const checkbox = [
      {
        url: "http://hl7.org/fhir/StructureDefinition/questionnaire-itemControl",
        valueCodeableConcept: { coding: [{ code: "check-box" }] },
      },
    ];
    const questionnaire: R4.IQuestionnaire = {
      resourceType: "Questionnaire",
      id: "multiple-answers",
      item: [
        {
          linkId: "symptoms",
          type: R4.Questionnaire_ItemTypeKind._choice,
          repeats: true,
          extension: checkbox,
          answerOption: [
            { valueCoding: { code: "cough", display: "Cough" } },
            { valueCoding: { code: "fever", display: "Fever" } },
            { valueCoding: { code: "rash", display: "Rash" } },
          ],
        },
        {
          linkId: "scores",
          type: R4.Questionnaire_ItemTypeKind._integer,
          repeats: true,
          extension: checkbox,
          answerOption: [{ valueInteger: 0 }, { valueInteger: 1 }],
        },
      ],
    };

    it("creates one answer for each selected option", () => {
      const ff: Fform = FhirJsonForm(questionnaire);
      const result = FhirJsonResp(
        ff.model,
        { symptoms: ["cough", "rash"], scores: [0, 1] },
        ff.schema,
      );

      expect(result.item?.[0].answer).toEqual([
        { valueCoding: { code: "cough", display: "Cough" } },
        { valueCoding: { code: "rash", display: "Rash" } },
      ]);
      expect(result.item?.[1].answer).toEqual([
        { valueInteger: 0 },
        { valueInteger: 1 },
      ]);
    });

    it("treats an empty selection as unanswered", () => {
      const ff: Fform = FhirJsonForm(questionnaire);
      const result = FhirJsonResp(
        ff.model,
        { symptoms: [], scores: [] },
        ff.schema,
      );

      expect(result.item?.[0].answer).toEqual([]);
      expect(result.item?.[1].answer).toEqual([]);
    });

    it("handles empty-to-selected transition without dropping the selection", () => {
      const ff: Fform = FhirJsonForm(questionnaire);

      // First, map an empty selection
      const emptyResult = FhirJsonResp(
        ff.model,
        { symptoms: [], scores: [] },
        ff.schema,
        { preserveOriginal: false },
      );

      expect(emptyResult.item?.[0].answer).toEqual([]);
      expect(emptyResult.item?.[1].answer).toEqual([]);

      // Now map a non-empty selection on the same model
      const selectedResult = FhirJsonResp(
        emptyResult,
        { symptoms: ["cough"], scores: [1] },
        ff.schema,
        { preserveOriginal: false },
      );

      // The selection should be preserved, not dropped
      expect(selectedResult.item?.[0].answer).toEqual([
        { valueCoding: { code: "cough", display: "Cough" } },
      ]);
      expect(selectedResult.item?.[1].answer).toEqual([{ valueInteger: 1 }]);
    });
  });
});

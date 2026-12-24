import { FhirJsonForm } from "../src/ques-mapper";
import { FhirJsonResp } from "../src/resp-mapper";
import { Testq1 } from "../examples/testq1";
import Fform from "../src/fhirForm";
import { R4 } from "@ahryman40k/ts-fhir-types";
import Ajv from "ajv";

describe("FhirJsonForm", () => {
  describe("basic mapping", () => {
    it("maps fhir schema to json schema", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      expect(ff.schema.title).toBe("f201");
    });

    it("maps fhir to response", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      expect(ff.model.resourceType).toBe("QuestionnaireResponse");
    });

    it("maps fhir to ui", () => {
      const ff: Fform = FhirJsonForm(Testq1);
      expect(ff.uiSchema).toEqual({
        "1": {},
        "2": {
          "2.2": { "ui:widget": "datetime" },
          "2.3": {},
          "2.4": {},
          sex: {},
        },
        "3": {
          "3.1": {},
          "3.2": {},
        },
      });
    });
  });

  describe("answer options", () => {
    it("preserves zero as an integer answer option", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        item: [
          {
            linkId: "score",
            type: R4.Questionnaire_ItemTypeKind._integer,
            answerOption: [
              { valueInteger: -1 },
              { valueInteger: 0 },
              { valueInteger: 1 },
            ],
          },
        ],
      };

      const ff = FhirJsonForm(questionnaire);
      expect(ff.schema.properties.score.enum).toEqual([-1, 0, 1]);
      const validate = new Ajv({ strict: false }).compile(ff.schema);
      expect(validate({ score: 0 })).toBe(true);
      expect(validate({ score: 2 })).toBe(false);
      const response = FhirJsonResp(ff.model, { score: 0 }, ff.schema);
      expect(response.item?.[0].answer?.[0].valueInteger).toBe(0);
    });

    it("handles choice items with answerOption", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "choice-test",
        item: [
          {
            linkId: "1",
            text: "Choice question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            answerOption: [
              { valueCoding: { code: "option1", display: "Option 1" } },
              { valueCoding: { code: "option2", display: "Option 2" } },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.enum).toEqual(["option1", "option2"]);
      expect(property.enumNames).toEqual(["Option 1", "Option 2"]);
    });

    it("handles integer choice items", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "integer-choice-test",
        item: [
          {
            linkId: "1",
            text: "Integer choice",
            type: R4.Questionnaire_ItemTypeKind._integer,
            answerOption: [
              { valueCoding: { code: "1", display: "One" } },
              { valueCoding: { code: "2", display: "Two" } },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.enum).toEqual([1, 2]);
      expect(property.enumNames).toEqual(["One", "Two"]);
    });

    it("handles valueSet resolver when provided", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "valueset-test",
        item: [
          {
            linkId: "1",
            text: "ValueSet question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            answerValueSet: "http://example.org/valueset/test",
          },
        ],
      };

      const valueSetResolver = (url: string) => {
        if (url === "http://example.org/valueset/test") {
          return [
            { valueCoding: { code: "resolved1", display: "Resolved 1" } },
          ];
        }
        return undefined;
      };

      const ff: Fform = FhirJsonForm(questionnaire, { valueSetResolver });
      const property = ff.schema.properties["1"];

      expect(property.enum).toEqual(["resolved1"]);
      expect(property.enumNames).toEqual(["Resolved 1"]);
    });

    it("handles valueSet resolver returning undefined", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "valueset-undefined-test",
        item: [
          {
            linkId: "1",
            text: "ValueSet question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            answerValueSet: "http://example.org/valueset/unknown",
          },
        ],
      };

      const valueSetResolver = (url: string) => {
        return undefined;
      };

      const ff: Fform = FhirJsonForm(questionnaire, { valueSetResolver });
      const property = ff.schema.properties["1"];

      expect(property.enum).toBeUndefined();
    });
  });

  describe("widget extensions", () => {
    it("handles date widget", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "date-widget-test",
        item: [
          {
            linkId: "1",
            text: "Date question",
            type: R4.Questionnaire_ItemTypeKind._date,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      expect(
        (ff.uiSchema["1"] as unknown as Record<string, unknown>)["ui:widget"],
      ).toBe("datetime");
    });

    it("handles dateTime widget", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "datetime-widget-test",
        item: [
          {
            linkId: "1",
            text: "DateTime question",
            type: R4.Questionnaire_ItemTypeKind._dateTime,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      expect(
        (ff.uiSchema["1"] as unknown as Record<string, unknown>)["ui:widget"],
      ).toBe("datetime");
    });

    it("handles time widget", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "time-widget-test",
        item: [
          {
            linkId: "1",
            text: "Time question",
            type: R4.Questionnaire_ItemTypeKind._time,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      expect(
        (ff.uiSchema["1"] as unknown as Record<string, unknown>)["ui:widget"],
      ).toBe("datetime");
    });

    it("handles dropdown extension", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "dropdown-test",
        item: [
          {
            linkId: "1",
            text: "Dropdown question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            extension: [
              {
                url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-choiceOrientation",
                valueCodeableConcept: {
                  coding: [{ code: "drop-down" }],
                },
              },
            ],
            answerOption: [{ valueCoding: { code: "opt1", display: "Opt 1" } }],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      expect(
        (ff.uiSchema["1"] as unknown as Record<string, unknown>)["ui:widget"],
      ).toBe("select");
    });

    it("handles radio button extension", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "radio-test",
        item: [
          {
            linkId: "1",
            text: "Radio question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            extension: [
              {
                url: "test",
                valueCodeableConcept: {
                  coding: [{ code: "radio-button" }],
                },
              },
            ],
            answerOption: [{ valueCoding: { code: "opt1", display: "Opt 1" } }],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      expect(
        (ff.uiSchema["1"] as unknown as Record<string, unknown>)["ui:widget"],
      ).toBe("radio");
    });

    it("handles checkbox extension", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "checkbox-test",
        item: [
          {
            linkId: "1",
            text: "Checkbox question",
            type: R4.Questionnaire_ItemTypeKind._choice,
            extension: [
              {
                url: "test",
                valueCodeableConcept: {
                  coding: [{ code: "check-box" }],
                },
              },
            ],
            answerOption: [
              { valueCoding: { code: "opt1", display: "Opt 1" } },
              { valueCoding: { code: "opt2", display: "Opt 2" } },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.type).toBe("array");
      expect(property.uniqueItems).toBe(true);
    });

    it("handles checkbox extension with integer type preserving integer items", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "integer-checkbox-test",
        item: [
          {
            linkId: "1",
            text: "Select all that apply (integer)",
            type: R4.Questionnaire_ItemTypeKind._integer,
            extension: [
              {
                url: "test",
                valueCodeableConcept: {
                  coding: [{ code: "check-box" }],
                },
              },
            ],
            answerOption: [
              { valueInteger: 1 },
              { valueInteger: 2 },
              { valueInteger: 3 },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.type).toBe("array");
      expect(property.uniqueItems).toBe(true);
      expect(property.items?.type).toBe("integer");
      expect(property.items?.enum).toEqual([1, 2, 3]);
    });
  });

  describe("UI options from extensions", () => {
    it("handles questionnaire-unit extension", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "unit-test",
        item: [
          {
            linkId: "1",
            text: "Measurement",
            type: R4.Questionnaire_ItemTypeKind._decimal,
            extension: [
              {
                url: "questionnaire-unit",
                valueCoding: { display: "mmHg" },
              },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const uiOptions = (
        ff.uiSchema["1"] as unknown as Record<string, unknown>
      )["ui:options"] as Record<string, unknown>;

      expect(uiOptions?.unit).toBe("mmHg");
      expect(
        (ff.uiSchema["1"] as unknown as Record<string, unknown>)[
          "ui:placeholder"
        ],
      ).toBe("mmHg");
    });

    it("handles slider extensions (min, max, step)", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "slider-test",
        item: [
          {
            linkId: "1",
            text: "Age",
            type: R4.Questionnaire_ItemTypeKind._integer,
            extension: [
              {
                url: "minValue",
                valueInteger: 0,
              },
              {
                url: "maxValue",
                valueInteger: 120,
              },
              {
                url: "questionnaire-sliderStepValue",
                valueInteger: 1,
              },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const uiOptions = (
        ff.uiSchema["1"] as unknown as Record<string, unknown>
      )["ui:options"] as Record<string, unknown>;

      expect(uiOptions?.min).toBe(0);
      expect(uiOptions?.max).toBe(120);
      expect(uiOptions?.step).toBe(1);
    });
  });

  describe("initial values", () => {
    it("handles single initial value as default", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "initial-test",
        item: [
          {
            linkId: "1",
            text: "Question with initial",
            type: R4.Questionnaire_ItemTypeKind._string,
            initial: [{ valueString: "Default answer" }],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.default).toBe("Default answer");
    });

    it("handles multiple initial values with repeats", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "initial-repeats-test",
        item: [
          {
            linkId: "1",
            text: "Repeating question",
            type: R4.Questionnaire_ItemTypeKind._string,
            repeats: true,
            initial: [{ valueString: "First" }, { valueString: "Second" }],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.default).toEqual(["First", "Second"]);
    });

    it("handles initial value with different types", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "initial-types-test",
        item: [
          {
            linkId: "1",
            text: "Boolean initial",
            type: R4.Questionnaire_ItemTypeKind._boolean,
            initial: [{ valueBoolean: true }],
          },
          {
            linkId: "2",
            text: "Integer initial",
            type: R4.Questionnaire_ItemTypeKind._integer,
            initial: [{ valueInteger: 42 }],
          },
          {
            linkId: "3",
            text: "Date initial",
            type: R4.Questionnaire_ItemTypeKind._date,
            initial: [{ valueDate: "2024-01-01" }],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.properties["1"].default).toBe(true);
      expect(ff.schema.properties["2"].default).toBe(42);
      expect(ff.schema.properties["3"].default).toBe("2024-01-01");
    });
  });

  describe("display items", () => {
    it("excludes display items from schema by default", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "display-test",
        item: [
          {
            linkId: "1",
            text: "Display text",
            type: R4.Questionnaire_ItemTypeKind._display,
          },
          {
            linkId: "2",
            text: "Actual question",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.properties["1"]).toBeUndefined();
      expect(ff.schema.properties["2"]).toBeDefined();
    });

    it("includes display items when includeDisplayItems is true", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "display-include-test",
        item: [
          {
            linkId: "1",
            text: "Display text",
            type: R4.Questionnaire_ItemTypeKind._display,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire, {
        includeDisplayItems: true,
      });

      expect(ff.schema.properties["1"]).toBeDefined();
    });
  });

  describe("nested groups", () => {
    it("handles deeply nested groups", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "nested-groups-test",
        item: [
          {
            linkId: "1",
            text: "Level 1",
            type: R4.Questionnaire_ItemTypeKind._group,
            item: [
              {
                linkId: "1.1",
                text: "Level 2",
                type: R4.Questionnaire_ItemTypeKind._group,
                item: [
                  {
                    linkId: "1.1.1",
                    text: "Level 3 question",
                    type: R4.Questionnaire_ItemTypeKind._string,
                  },
                ],
              },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.properties["1"]).toBeDefined();
      expect(ff.schema.properties["1"].properties?.["1.1"]).toBeDefined();
      expect(
        ff.schema.properties["1"].properties?.["1.1"].properties?.["1.1.1"],
      ).toBeDefined();
      expect(
        ff.schema.properties["1"].properties?.["1.1"].properties?.["1.1.1"]
          .type,
      ).toBe("string");
    });

    it("handles groups with multiple children", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "group-children-test",
        item: [
          {
            linkId: "1",
            text: "Parent group",
            type: R4.Questionnaire_ItemTypeKind._group,
            item: [
              {
                linkId: "1.1",
                text: "Child 1",
                type: R4.Questionnaire_ItemTypeKind._string,
              },
              {
                linkId: "1.2",
                text: "Child 2",
                type: R4.Questionnaire_ItemTypeKind._integer,
              },
              {
                linkId: "1.3",
                text: "Child 3",
                type: R4.Questionnaire_ItemTypeKind._boolean,
              },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const groupProps = ff.schema.properties["1"].properties;

      expect(groupProps?.["1.1"]).toBeDefined();
      expect(groupProps?.["1.2"]).toBeDefined();
      expect(groupProps?.["1.3"]).toBeDefined();
    });
  });

  describe("required fields", () => {
    it("marks required fields in schema", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "required-test",
        item: [
          {
            linkId: "1",
            text: "Required question",
            type: R4.Questionnaire_ItemTypeKind._string,
            required: true,
          },
          {
            linkId: "2",
            text: "Optional question",
            type: R4.Questionnaire_ItemTypeKind._string,
            required: false,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.required).toContain("1");
      expect(ff.schema.required).not.toContain("2");
    });

    it("marks required fields inside nested groups", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "required-in-group-test",
        item: [
          {
            linkId: "1",
            type: R4.Questionnaire_ItemTypeKind._group,
            item: [
              {
                linkId: "1.1",
                type: R4.Questionnaire_ItemTypeKind._string,
                required: true,
              },
              {
                linkId: "1.2",
                type: R4.Questionnaire_ItemTypeKind._group,
                item: [
                  {
                    linkId: "1.2.1",
                    type: R4.Questionnaire_ItemTypeKind._string,
                    required: true,
                  },
                  {
                    linkId: "1.2.2",
                    type: R4.Questionnaire_ItemTypeKind._string,
                  },
                ],
              },
            ],
          },
          {
            linkId: "2",
            type: R4.Questionnaire_ItemTypeKind._group,
            item: [
              {
                linkId: "2.1",
                type: R4.Questionnaire_ItemTypeKind._string,
              },
            ],
          },
        ],
      };

      const { schema } = FhirJsonForm(questionnaire);
      const group = schema.properties!["1"];
      expect(schema.required).toBeUndefined();
      expect(group.required).toEqual(["1.1"]);
      expect(group.properties!["1.2"].required).toEqual(["1.2.1"]);
      expect(schema.properties!["2"].required).toBeUndefined();
    });

    it("marks required groups", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "required-group-test",
        item: [
          {
            linkId: "1",
            text: "Required group",
            type: R4.Questionnaire_ItemTypeKind._group,
            required: true,
            item: [
              {
                linkId: "1.1",
                text: "Nested question",
                type: R4.Questionnaire_ItemTypeKind._string,
              },
            ],
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.required).toContain("1");
    });
  });

  describe("FHIR metadata preservation", () => {
    it("preserves FHIR metadata in schema properties", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "metadata-test",
        item: [
          {
            linkId: "1",
            text: "Question with metadata",
            type: R4.Questionnaire_ItemTypeKind._string,
            required: true,
            repeats: true,
            maxLength: 100,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const property = ff.schema.properties["1"];

      expect(property.fhir?.linkId).toBe("1");
      expect(property.fhir?.itemType).toBe("string");
      expect(property.fhir?.required).toBe(true);
      expect(property.fhir?.repeats).toBe(true);
      expect(property.fhir?.maxLength).toBe(100);
    });

    it("preserves FHIR metadata in response items", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "response-metadata-test",
        item: [
          {
            linkId: "1",
            text: "Question",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);
      const responseItem = ff.model.item?.[0];

      expect(responseItem?.linkId).toBe("1");
      const fhirMeta = (responseItem as unknown as Record<string, unknown>)
        .fhir as Record<string, unknown>;
      expect(fhirMeta?.linkId).toBe("1");
    });
  });

  describe("edge cases", () => {
    it("handles questionnaire without items", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "empty-questionnaire",
        item: [],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.properties).toEqual({});
      expect(ff.model.item).toHaveLength(0);
    });

    it("handles questionnaire with undefined items", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "undefined-items",
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.properties).toEqual({});
    });

    it("generates linkId when not provided", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        id: "no-linkid-test",
        item: [
          {
            text: "Question without linkId",
            type: R4.Questionnaire_ItemTypeKind._string,
          },
        ],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(Object.keys(ff.schema.properties).length).toBeGreaterThan(0);
    });

    it("handles questionnaire without id or name", () => {
      const questionnaire: R4.IQuestionnaire = {
        resourceType: "Questionnaire",
        item: [],
      };

      const ff: Fform = FhirJsonForm(questionnaire);

      expect(ff.schema.title).toBe("Questionnaire");
    });
  });
});

import { R4 } from "@ahryman40k/ts-fhir-types";
import type FhirForm from "./fhirForm.js";
import {
  QuestionnaireItemType,
  ITEM_TYPE_TO_ANSWER_PROPERTY,
} from "./types.js";
import type { FhirJsonRespOptions, FhirJsonSchemaProperty } from "./types.js";

/**
 * Converts form data to a FHIR QuestionnaireResponse.
 *
 * This is a non-mutating transformation that creates a new QuestionnaireResponse
 * based on the provided form data and schema.
 *
 * @param fhirResponse - The QuestionnaireResponse template.
 * @param formData - The form data to map to the response.
 * @param schema - The JSON Schema with FHIR metadata.
 * @param options - Optional configuration for the mapper.
 * @returns A new QuestionnaireResponse with the form data mapped to answers.
 */
export const FhirJsonResp = (
  fhirResponse: R4.IQuestionnaireResponse,
  formData: Record<string, unknown>,
  schema: FhirForm["schema"],
  options: FhirJsonRespOptions = {},
): R4.IQuestionnaireResponse => {
  const { includeUnanswered = false, preserveOriginal = true } = options;

  // Create a deep copy if preserving original
  const response = preserveOriginal
    ? JSON.parse(JSON.stringify(fhirResponse))
    : fhirResponse;

  // Process items recursively
  if (response.item && formData) {
    processResponseItems(
      response.item,
      formData,
      schema.properties || {},
      includeUnanswered,
    );
  }

  return response;
};

/**
 * Recursively processes response items and maps form data to answers.
 */
const processResponseItems = (
  responseItems: R4.IQuestionnaireResponse_Item[],
  formData: Record<string, unknown>,
  schemaProperties: Record<string, FhirJsonSchemaProperty>,
  includeUnanswered: boolean,
): void => {
  for (const item of responseItems) {
    const linkId = item.linkId?.toString();

    if (!linkId) {
      continue;
    }

    // Skip display and group items for answers
    const schemaProperty = schemaProperties[linkId];
    const fhirMeta = schemaProperty?.fhir;
    const itemType = fhirMeta?.itemType || inferItemTypeFromAnswer(item);

    if (
      itemType === QuestionnaireItemType.Display ||
      itemType === QuestionnaireItemType.Group
    ) {
      // Process nested items for groups
      if (
        itemType === QuestionnaireItemType.Group &&
        item.item &&
        formData[linkId]
      ) {
        const nestedFormData = formData[linkId] as Record<string, unknown>;
        const nestedSchemaProps = schemaProperties[linkId]?.properties || {};
        processResponseItems(
          item.item,
          nestedFormData,
          nestedSchemaProps,
          includeUnanswered,
        );
      }
      continue;
    }

    // Get the form value for this item
    const formValue = formData[linkId];

    // Handle the answer based on the item type
    const hasValue = Array.isArray(formValue)
      ? formValue.length > 0
      : formValue !== undefined && formValue !== null && formValue !== "";
    if (hasValue) {
      // Item has a value - map it to the answer
      if (!item.answer || item.answer.length === 0) {
        initializeAnswer(item, itemType);
      }
      mapAnswer(item, formValue, schemaProperties[linkId]);
    } else if (includeUnanswered) {
      // Keep empty answer if includeUnanswered is true
      if (!item.answer || item.answer.length === 0) {
        initializeAnswer(item, itemType);
      }
    } else {
      // Remove unanswered items
      if (item.answer) {
        item.answer = [];
      }
    }

    // Handle nested items under questions (for complex answers)
    if (item.item && item.answer && item.answer.length > 0) {
      // For questions with nested items, process them under each answer
      for (const answer of item.answer) {
        if (answer.item) {
          // Nested items should be processed with the same form data
          // This is a special case for questions with sub-questions
          processResponseItems(
            answer.item,
            formData,
            schemaProperties,
            includeUnanswered,
          );
        }
      }
    }
  }
};

/**
 * Maps a form value to FHIR answers. An array, e.g. from checkboxes, results
 * in one answer for each value.
 */
const mapAnswer = (
  item: R4.IQuestionnaireResponse_Item,
  formValue: unknown,
  schemaProperty?: FhirJsonSchemaProperty,
): void => {
  if (!item.answer || item.answer.length === 0) {
    return;
  }

  const itemType =
    (schemaProperty?.fhir?.itemType as QuestionnaireItemType) ||
    inferItemTypeFromAnswer(item);
  const answerProperty = ITEM_TYPE_TO_ANSWER_PROPERTY[itemType];

  if (!answerProperty) {
    return;
  }

  if (Array.isArray(formValue)) {
    const template = JSON.stringify(item.answer[0]);
    item.answer = formValue.map((value) => {
      const answer: R4.IQuestionnaireResponse_Answer = JSON.parse(template);
      setAnswerValue(answer, value, itemType, answerProperty, schemaProperty);
      return answer;
    });
  } else {
    setAnswerValue(
      item.answer[0],
      formValue,
      itemType,
      answerProperty,
      schemaProperty,
    );
  }
};

/**
 * Sets the value of a single FHIR answer.
 */
const setAnswerValue = (
  answer: R4.IQuestionnaireResponse_Answer,
  formValue: unknown,
  itemType: QuestionnaireItemType,
  answerProperty: string,
  schemaProperty?: FhirJsonSchemaProperty,
): void => {
  // Handle different value types
  if (
    itemType === QuestionnaireItemType.Choice ||
    itemType === QuestionnaireItemType.OpenChoice
  ) {
    // For choice items, map to coding
    // Checkboxes have their options in the schema of the array items
    const options = schemaProperty?.items ?? schemaProperty;
    const enumValues = options?.enum as unknown[];
    const enumNames = options?.enumNames as string[];

    if (enumValues && enumNames) {
      const valueIndex = enumValues.indexOf(formValue);
      answer[answerProperty] = {
        code: String(formValue),
        display:
          valueIndex !== undefined && valueIndex >= 0
            ? enumNames[valueIndex]
            : undefined,
      } as R4.ICoding;
    } else {
      answer[answerProperty] = {
        code: String(formValue),
      } as R4.ICoding;
    }
  } else if (itemType === QuestionnaireItemType.Boolean) {
    answer[answerProperty] = Boolean(formValue);
  } else if (itemType === QuestionnaireItemType.Integer) {
    answer[answerProperty] = Number(formValue);
  } else if (itemType === QuestionnaireItemType.Decimal) {
    answer[answerProperty] = Number(formValue);
  } else if (itemType === QuestionnaireItemType.Attachment) {
    answer[answerProperty] = formValue as R4.IAttachment;
  } else if (itemType === QuestionnaireItemType.Quantity) {
    answer[answerProperty] = formValue as R4.IQuantity;
  } else if (itemType === QuestionnaireItemType.Reference) {
    answer[answerProperty] = formValue as R4.IReference;
  } else {
    // Default to string
    answer[answerProperty] = String(formValue);
  }
};

/**
 * Initializes an answer with empty/default values.
 */
const initializeAnswer = (
  item: R4.IQuestionnaireResponse_Item,
  itemType: QuestionnaireItemType,
): void => {
  if (!item.answer) {
    item.answer = [];
  }

  const answerProperty = ITEM_TYPE_TO_ANSWER_PROPERTY[itemType];

  // Skip if no answer property (for group/display items)
  if (!answerProperty) {
    return;
  }

  const answer: R4.IQuestionnaireResponse_Answer = {};

  if (
    itemType === QuestionnaireItemType.Choice ||
    itemType === QuestionnaireItemType.OpenChoice
  ) {
    answer[answerProperty] = { code: "", display: "" } as R4.ICoding;
  } else if (itemType === QuestionnaireItemType.Attachment) {
    answer[answerProperty] = {} as R4.IAttachment;
  } else if (itemType === QuestionnaireItemType.Quantity) {
    answer[answerProperty] = {} as R4.IQuantity;
  } else if (itemType === QuestionnaireItemType.Reference) {
    answer[answerProperty] = {} as R4.IReference;
  } else {
    answer[answerProperty] = "";
  }

  item.answer.push(answer);
};

/**
 * Infers the item type from the answer structure.
 */
const inferItemTypeFromAnswer = (
  item: R4.IQuestionnaireResponse_Item,
): QuestionnaireItemType => {
  if (!item.answer || item.answer.length === 0) {
    return QuestionnaireItemType.String;
  }

  const answer = item.answer[0];

  for (const [key] of Object.entries(answer)) {
    if (key === "valueBoolean") return QuestionnaireItemType.Boolean;
    if (key === "valueDecimal") return QuestionnaireItemType.Decimal;
    if (key === "valueInteger") return QuestionnaireItemType.Integer;
    if (key === "valueDate") return QuestionnaireItemType.Date;
    if (key === "valueDateTime") return QuestionnaireItemType.DateTime;
    if (key === "valueTime") return QuestionnaireItemType.Time;
    if (key === "valueString") return QuestionnaireItemType.String;
    if (key === "valueUri") return QuestionnaireItemType.Url;
    if (key === "valueCoding") return QuestionnaireItemType.Choice;
    if (key === "valueAttachment") return QuestionnaireItemType.Attachment;
    if (key === "valueQuantity") return QuestionnaireItemType.Quantity;
    if (key === "valueReference") return QuestionnaireItemType.Reference;
  }

  return QuestionnaireItemType.String;
};

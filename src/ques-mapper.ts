// Copyright (c) 2020 Bell Eapen
//
// This software is released under the MIT License.
// https://opensource.org/licenses/MIT

import { R4 } from "@ahryman40k/ts-fhir-types";
import { uuid } from "uuidv4";
import type FhirForm from "./fhirForm.js";
import type FhirJsonSchema from "./schema.js";
import {
  QuestionnaireItemType,
  ITEM_TYPE_TO_JSON_SCHEMA,
  ITEM_TYPE_TO_ANSWER_PROPERTY,
  EnableWhenBehavior,
} from "./types.js";
import type {
  FhirJsonFormOptions,
  FhirJsonSchemaProperty,
  FhirUiSchema,
  FhirMetadata,
} from "./types.js";

// Extension codes for widget types
const EXTENSION_DROPDOWN = "drop-down";
const EXTENSION_RADIOBUTTON = "radio-button";
const EXTENSION_CHECKBOX = "check-box";
const EXTENSION_SLIDER = "slider";

const extensionToWidget: Record<string, string> = {
  [EXTENSION_DROPDOWN]: "select",
  [EXTENSION_RADIOBUTTON]: "radio",
  [EXTENSION_CHECKBOX]: "checkboxes",
  [EXTENSION_SLIDER]: "range",
};

/**
 * Converts a FHIR Questionnaire to a FhirForm (JSON Schema + UI Schema + QuestionnaireResponse template).
 *
 * @param fhirQuestionnaire - The FHIR Questionnaire resource.
 * @param options - Optional configuration for the mapper.
 * @returns A FhirForm object with schema, uiSchema, and model (QuestionnaireResponse template).
 */
export const FhirJsonForm = (
  fhirQuestionnaire: R4.IQuestionnaire,
  options: FhirJsonFormOptions = {},
): FhirForm => {
  const { valueSetResolver, includeDisplayItems = false } = options;

  const ALL_PROPERTIES: Record<string, FhirJsonSchemaProperty> = {};
  const requiredProperties: string[] = [];
  const UISchema: Record<string, FhirUiSchema> = {};

  const fhirQuestionnaireResponse: R4.IQuestionnaireResponse = {
    resourceType: "QuestionnaireResponse",
    questionnaire: fhirQuestionnaire.url,
    item: [],
    status: R4.QuestionnaireResponseStatusKind._inProgress,
  };

  // Process items recursively
  processItems(
    fhirQuestionnaire.item || [],
    ALL_PROPERTIES,
    requiredProperties,
    UISchema,
    fhirQuestionnaireResponse.item!,
    valueSetResolver,
    includeDisplayItems,
    null, // No parent linkId at root
  );

  const fhirJsonSchema: FhirJsonSchema = {
    type: "object",
    title:
      fhirQuestionnaire.id?.toString() ||
      fhirQuestionnaire.name ||
      "Questionnaire",
    properties: ALL_PROPERTIES,
    required: requiredProperties.length > 0 ? requiredProperties : undefined,
  };

  const fhirForm: FhirForm = {
    model: fhirQuestionnaireResponse,
    schema: fhirJsonSchema,
    uiSchema: UISchema,
  };

  return fhirForm;
};

/**
 * Recursively processes Questionnaire items.
 */
const processItems = (
  items: R4.IQuestionnaire_Item[],
  allProperties: Record<string, FhirJsonSchemaProperty>,
  requiredProperties: string[],
  uiSchema: Record<string, FhirUiSchema>,
  responseItems: R4.IQuestionnaireResponse_Item[],
  valueSetResolver?: (
    url: string,
  ) => R4.IQuestionnaire_AnswerOption[] | undefined,
  includeDisplayItems: boolean = false,
  _parentLinkId: string | null = null,
): void => {
  for (const item of items) {
    const linkId = item.linkId?.toString() || uuid();

    // Skip display items unless explicitly included
    if (
      item.type === R4.Questionnaire_ItemTypeKind._display &&
      !includeDisplayItems
    ) {
      // Still add to response for structure, but no schema property
      const responseItem = createResponseItem(item, valueSetResolver);
      responseItems.push(responseItem);
      continue;
    }

    // Handle groups
    if (item.type === R4.Questionnaire_ItemTypeKind._group) {
      const groupProperty: FhirJsonSchemaProperty = {
        type: "object",
        title: item.text?.toString(),
        properties: {},
        fhir: {
          linkId,
          itemType: item.type as unknown as QuestionnaireItemType,
          required: item.required,
          repeats: item.repeats,
          prefix: item.prefix,
          definition: item.definition,
          code: item.code,
        },
      };

      allProperties[linkId] = groupProperty;
      // Don't add fhir metadata to uiSchema for groups either
      uiSchema[linkId] = {};

      // Add group response item FIRST
      const groupResponseItem: R4.IQuestionnaireResponse_Item = {
        linkId,
        text: item.text,
        item: [],
      };
      // Add FHIR metadata to group response item
      (groupResponseItem as unknown as Record<string, unknown>).fhir =
        groupProperty.fhir;
      responseItems.push(groupResponseItem);

      // Process nested items
      if (item.item && item.item.length > 0) {
        const groupRequired: string[] = [];
        processItems(
          item.item,
          groupProperty.properties!,
          groupRequired,
          uiSchema[linkId] as Record<string, FhirUiSchema>,
          groupResponseItem.item!, // Pass group's item array, not parent's
          valueSetResolver,
          includeDisplayItems,
          linkId,
        );
        if (groupRequired.length > 0) {
          groupProperty.required = groupRequired;
        }
      }

      if (item.required) {
        requiredProperties.push(linkId);
      }

      continue;
    }

    // Handle questions (non-group, non-display)
    const property = getItemProperties(item, valueSetResolver);
    allProperties[linkId] = property;
    uiSchema[linkId] = {};

    const uiWidget = getWidget(item);
    if (uiWidget !== "") {
      (uiSchema[linkId] as unknown as Record<string, unknown>)["ui:widget"] =
        uiWidget;
    }

    const uiOptions = getUIOptions(item);
    if (uiOptions && Object.keys(uiOptions).length > 0) {
      (uiSchema[linkId] as unknown as Record<string, unknown>)["ui:options"] =
        uiOptions;
      if (uiOptions.unit) {
        (uiSchema[linkId] as unknown as Record<string, unknown>)[
          "ui:placeholder"
        ] = uiOptions.unit;
      }
    }

    // Add FHIR metadata
    const fhirMeta: FhirMetadata = {
      linkId,
      itemType: item.type as unknown as QuestionnaireItemType,
      enableWhen: item.enableWhen,
      enableBehavior: item.enableBehavior
        ? (item.enableBehavior as unknown as EnableWhenBehavior)
        : undefined,
      required: item.required,
      repeats: item.repeats,
      readOnly: item.readOnly,
      maxLength: item.maxLength,
      answerValueSet: item.answerValueSet,
      initial: item.initial?.map((init) => getInitialValue(init)),
      prefix: item.prefix,
      definition: item.definition,
      code: item.code,
    };

    property.fhir = fhirMeta;
    // Don't add fhir metadata to uiSchema to keep it clean for form rendering
    // The fhir metadata is available in schema.properties[linkId].fhir if needed

    // Create response item
    const responseItem = createResponseItem(item, valueSetResolver);
    // Add FHIR metadata to response item for later use
    (responseItem as unknown as Record<string, unknown>).fhir = fhirMeta;

    responseItems.push(responseItem);

    // Handle nested items under questions (for complex answers)
    if (item.item && item.item.length > 0) {
      // For questions with nested items, we need to handle them under answer.item
      // This is a special case in FHIR where nested questions belong to each answer
      const nestedResponseItems: R4.IQuestionnaireResponse_Item[] = [];
      processItemsForResponse(
        item.item,
        nestedResponseItems,
        valueSetResolver,
        includeDisplayItems,
      );

      // Add nested items to the answer
      if (responseItem.answer && responseItem.answer.length > 0) {
        responseItem.answer[0].item = nestedResponseItems;
      }
    }

    if (item.required) {
      requiredProperties.push(linkId);
    }
  }
};

/**
 * Processes items for QuestionnaireResponse template only.
 */
const processItemsForResponse = (
  items: R4.IQuestionnaire_Item[],
  responseItems: R4.IQuestionnaireResponse_Item[],
  valueSetResolver?: (
    url: string,
  ) => R4.IQuestionnaire_AnswerOption[] | undefined,
  includeDisplayItems: boolean = false,
): void => {
  for (const item of items) {
    const linkId = item.linkId?.toString() || uuid();

    // Skip display items unless explicitly included
    if (
      item.type === R4.Questionnaire_ItemTypeKind._display &&
      !includeDisplayItems
    ) {
      continue;
    }

    // Handle groups
    if (item.type === R4.Questionnaire_ItemTypeKind._group) {
      const groupResponseItem: R4.IQuestionnaireResponse_Item = {
        linkId,
        text: item.text,
        item: [],
      };
      responseItems.push(groupResponseItem);

      if (item.item && item.item.length > 0) {
        processItemsForResponse(
          item.item,
          groupResponseItem.item!,
          valueSetResolver,
          includeDisplayItems,
        );
      }
      continue;
    }

    // Handle questions
    const responseItem = createResponseItem(item, valueSetResolver);
    responseItems.push(responseItem);

    // Handle nested items under questions
    if (item.item && item.item.length > 0) {
      const nestedResponseItems: R4.IQuestionnaireResponse_Item[] = [];
      processItemsForResponse(
        item.item,
        nestedResponseItems,
        valueSetResolver,
        includeDisplayItems,
      );

      if (responseItem.answer && responseItem.answer.length > 0) {
        responseItem.answer[0].item = nestedResponseItems;
      }
    }
  }
};

/**
 * Gets the JSON Schema properties for a Questionnaire item.
 */
const getItemProperties = (
  item: R4.IQuestionnaire_Item,
  valueSetResolver?: (
    url: string,
  ) => R4.IQuestionnaire_AnswerOption[] | undefined,
): FhirJsonSchemaProperty => {
  const properties: FhirJsonSchemaProperty = {
    type:
      ITEM_TYPE_TO_JSON_SCHEMA[item.type as unknown as QuestionnaireItemType] ||
      "string",
    title: item.text?.toString(),
  };

  // Apply constraints
  if (item.maxLength) {
    properties.maxLength = item.maxLength;
  }

  // Handle answer options
  const itemOptions = getOptions(item, valueSetResolver);
  if (itemOptions !== "") {
    Object.assign(properties, itemOptions);
  }

  // Handle initial values
  if (item.initial && item.initial.length > 0) {
    const initialValues = item.initial.map((init) => getInitialValue(init));
    if (initialValues.length === 1) {
      properties.default = initialValues[0];
    } else if (item.repeats) {
      properties.default = initialValues;
    }
  }

  return properties;
};

/**
 * Gets the answer options for a choice/open-choice item.
 */
const getOptions = (
  item: R4.IQuestionnaire_Item,
  valueSetResolver?: (
    url: string,
  ) => R4.IQuestionnaire_AnswerOption[] | undefined,
): Record<string, unknown> | "" => {
  const enumOptions: (string | number)[] = [];
  const enumNames: string[] = [];

  // Get answer options from answerOption or answerValueSet
  let answerOptions: R4.IQuestionnaire_AnswerOption[] = [];

  if (item.answerOption) {
    answerOptions = item.answerOption;
  } else if (item.answerValueSet && valueSetResolver) {
    const resolved = valueSetResolver(item.answerValueSet);
    if (resolved) {
      answerOptions = resolved;
    }
  }

  if (answerOptions.length > 0) {
    for (const choice of answerOptions) {
      let code: string | number | undefined;

      if (choice.valueCoding) {
        if (item.type === R4.Questionnaire_ItemTypeKind._integer) {
          code = choice.valueCoding.code
            ? parseInt(choice.valueCoding.code)
            : undefined;
        } else {
          code = choice.valueCoding.code;
        }
      } else if (choice.valueString) {
        code = choice.valueString;
      } else if (choice.valueInteger !== undefined) {
        code = choice.valueInteger;
      } else if (choice.valueDate) {
        code = choice.valueDate;
      } else if (choice.valueTime) {
        code = choice.valueTime;
      } else if (choice.valueReference) {
        code = choice.valueReference.reference;
      }

      if (code !== undefined) {
        enumOptions.push(code);
      }

      const display = choice.valueCoding?.display || choice.valueString;
      if (display) {
        enumNames.push(display.toString());
      }
    }

    const options: Record<string, unknown> = {
      enum: enumOptions,
      enumNames,
    };

    // Handle checkbox extension
    const ext: R4.IExtension | undefined = (item.extension || [])[0];
    const coding: R4.ICoding | undefined = (ext?.valueCodeableConcept?.coding ||
      [])[0];

    if (coding?.code === EXTENSION_CHECKBOX) {
      const jsonSchemaType =
        ITEM_TYPE_TO_JSON_SCHEMA[item.type as unknown as QuestionnaireItemType] ||
        "string";
      return {
        type: "array",
        uniqueItems: true,
        items: {
          type: jsonSchemaType,
          ...options,
        },
      };
    }

    return options;
  }

  return "";
};

/**
 * Gets the widget type for an item.
 */
const getWidget = (item: R4.IQuestionnaire_Item): string => {
  if (
    item.type === R4.Questionnaire_ItemTypeKind._date ||
    item.type === R4.Questionnaire_ItemTypeKind._dateTime ||
    item.type === R4.Questionnaire_ItemTypeKind._time
  ) {
    return "datetime";
  }

  if (
    item.type === R4.Questionnaire_ItemTypeKind._choice ||
    item.type === R4.Questionnaire_ItemTypeKind._openChoice ||
    item.type === R4.Questionnaire_ItemTypeKind._integer
  ) {
    const ext: R4.IExtension | undefined = (item.extension || [])[0];
    const coding: R4.ICoding | undefined = (ext?.valueCodeableConcept?.coding ||
      [])[0];

    if (coding?.code && extensionToWidget[coding?.code]) {
      return extensionToWidget[coding?.code];
    }
  }

  return "";
};

/**
 * Gets UI options from item extensions.
 */
const getUIOptions = (
  item: R4.IQuestionnaire_Item,
): Record<string, unknown> => {
  const extensions = item.extension || [];
  const uiOptions: Record<string, unknown> = {};

  for (const ext of extensions) {
    const splitUrl = ext?.url?.split("/");
    const extensionName = splitUrl && splitUrl[splitUrl.length - 1];

    switch (extensionName) {
      case "questionnaire-unit":
        uiOptions["unit"] = ext?.valueCoding?.display;
        break;
      case "questionnaire-sliderStepValue":
        uiOptions["step"] = ext?.valueInteger;
        break;
      case "minValue":
        uiOptions["min"] = ext?.valueInteger;
        break;
      case "maxValue":
        uiOptions["max"] = ext?.valueInteger;
        break;
    }
  }

  return Object.keys(uiOptions).length > 0 ? uiOptions : {};
};

/**
 * Gets the initial value from an initial element.
 */
const getInitialValue = (initial: R4.IQuestionnaire_Initial): unknown => {
  if (initial.valueBoolean !== undefined) return initial.valueBoolean;
  if (initial.valueDecimal !== undefined) return initial.valueDecimal;
  if (initial.valueInteger !== undefined) return initial.valueInteger;
  if (initial.valueDate !== undefined) return initial.valueDate;
  if (initial.valueDateTime !== undefined) return initial.valueDateTime;
  if (initial.valueTime !== undefined) return initial.valueTime;
  if (initial.valueString !== undefined) return initial.valueString;
  if (initial.valueUri !== undefined) return initial.valueUri;
  if (initial.valueAttachment !== undefined) return initial.valueAttachment;
  if (initial.valueCoding !== undefined) return initial.valueCoding;
  if (initial.valueQuantity !== undefined) return initial.valueQuantity;
  if (initial.valueReference !== undefined) return initial.valueReference;

  return undefined;
};

/**
 * Creates a QuestionnaireResponse item from a Questionnaire item.
 */
const createResponseItem = (
  item: R4.IQuestionnaire_Item,
  _valueSetResolver?: (
    url: string,
  ) => R4.IQuestionnaire_AnswerOption[] | undefined,
): R4.IQuestionnaireResponse_Item => {
  const responseItem: R4.IQuestionnaireResponse_Item = {
    linkId: item.linkId,
    text: item.text,
    answer: [],
  };

  // Skip display and group items for answers
  if (
    item.type === R4.Questionnaire_ItemTypeKind._display ||
    item.type === R4.Questionnaire_ItemTypeKind._group
  ) {
    return responseItem;
  }

  const answerProperty =
    ITEM_TYPE_TO_ANSWER_PROPERTY[item.type as unknown as QuestionnaireItemType];
  const answer: R4.IQuestionnaireResponse_Answer = {};

  // Skip if no answer property (shouldn't happen for non-group/display items)
  if (!answerProperty) {
    return responseItem;
  }

  // Initialize with empty/default value
  if (
    item.type === R4.Questionnaire_ItemTypeKind._choice ||
    item.type === R4.Questionnaire_ItemTypeKind._openChoice
  ) {
    // For choice items, initialize with empty coding
    const option = (item.answerOption || [])[0];
    if (option?.valueCoding) {
      answer[answerProperty] = {
        code: "",
        display: "",
        system: option.valueCoding.system || undefined,
      } as R4.ICoding;
    } else {
      answer[answerProperty] = { code: "", display: "" } as R4.ICoding;
    }
  } else if (item.type === R4.Questionnaire_ItemTypeKind._attachment) {
    answer[answerProperty] = {} as R4.IAttachment;
  } else if (item.type === R4.Questionnaire_ItemTypeKind._quantity) {
    answer[answerProperty] = {} as R4.IQuantity;
  } else if (item.type === R4.Questionnaire_ItemTypeKind._reference) {
    answer[answerProperty] = {} as R4.IReference;
  } else {
    answer[answerProperty] = "";
  }

  responseItem.answer?.push(answer);
  return responseItem;
};

/**
 * FHIR R4 Questionnaire Mapper Types
 *
 * Defines the public types and interfaces for the FHIR Questionnaire to JSON Schema
 * and QuestionnaireResponse mappers.
 */

import { R4 } from "@ahryman40k/ts-fhir-types";

/**
 * Supported FHIR R4 Questionnaire item types.
 */
export enum QuestionnaireItemType {
  Group = "group",
  Display = "display",
  Boolean = "boolean",
  Decimal = "decimal",
  Integer = "integer",
  Date = "date",
  DateTime = "dateTime",
  Time = "time",
  String = "string",
  Text = "text",
  Url = "url",
  Choice = "choice",
  OpenChoice = "open-choice",
  Attachment = "attachment",
  Quantity = "quantity",
  Reference = "reference",
}

/**
 * Mapping from FHIR Questionnaire item types to JSON Schema types.
 */
export const ITEM_TYPE_TO_JSON_SCHEMA: Record<QuestionnaireItemType, string> = {
  [QuestionnaireItemType.Group]: "object",
  [QuestionnaireItemType.Display]: "string",
  [QuestionnaireItemType.Boolean]: "boolean",
  [QuestionnaireItemType.Decimal]: "number",
  [QuestionnaireItemType.Integer]: "integer",
  [QuestionnaireItemType.Date]: "string",
  [QuestionnaireItemType.DateTime]: "string",
  [QuestionnaireItemType.Time]: "string",
  [QuestionnaireItemType.String]: "string",
  [QuestionnaireItemType.Text]: "string",
  [QuestionnaireItemType.Url]: "string",
  [QuestionnaireItemType.Choice]: "string",
  [QuestionnaireItemType.OpenChoice]: "string",
  [QuestionnaireItemType.Attachment]: "object",
  [QuestionnaireItemType.Quantity]: "object",
  [QuestionnaireItemType.Reference]: "object",
};

/**
 * Mapping from FHIR Questionnaire item types to QuestionnaireResponse answer[x] property names.
 * Note: Group and Display items don't have answer properties.
 */
export const ITEM_TYPE_TO_ANSWER_PROPERTY: Partial<
  Record<QuestionnaireItemType, string>
> = {
  [QuestionnaireItemType.Boolean]: "valueBoolean",
  [QuestionnaireItemType.Decimal]: "valueDecimal",
  [QuestionnaireItemType.Integer]: "valueInteger",
  [QuestionnaireItemType.Date]: "valueDate",
  [QuestionnaireItemType.DateTime]: "valueDateTime",
  [QuestionnaireItemType.Time]: "valueTime",
  [QuestionnaireItemType.String]: "valueString",
  [QuestionnaireItemType.Text]: "valueString",
  [QuestionnaireItemType.Url]: "valueUri",
  [QuestionnaireItemType.Choice]: "valueCoding",
  [QuestionnaireItemType.OpenChoice]: "valueCoding",
  [QuestionnaireItemType.Attachment]: "valueAttachment",
  [QuestionnaireItemType.Quantity]: "valueQuantity",
  [QuestionnaireItemType.Reference]: "valueReference",
};

/**
 * EnableWhen operator types from FHIR R4.
 */
export enum EnableWhenOperator {
  Exists = "exists",
  Equal = "=",
  NotEqual = "!=",
  Greater = ">",
  Less = "<",
  GreaterOrEqual = ">=",
  LessOrEqual = "<=",
}

/**
 * EnableWhen behavior from FHIR R4.
 */
export enum EnableWhenBehavior {
  All = "all",
  Any = "any",
}

/**
 * ValueSet resolver function type.
 *
 * @param valueSetUrl - The canonical URL of the ValueSet to resolve.
 * @returns An array of answer options, or undefined if the ValueSet cannot be resolved.
 */
export type ValueSetResolver = (
  valueSetUrl: string,
) => R4.IQuestionnaire_AnswerOption[] | undefined;

/**
 * EnableWhen evaluator function type.
 *
 * @param enableWhen - The enableWhen condition to evaluate.
 * @param formData - The current form data.
 * @param linkIdMap - A map of linkIds to their values in the form data.
 * @returns Whether the condition is satisfied.
 */
export type EnableWhenEvaluator = (
  enableWhen: R4.IQuestionnaire_EnableWhen,
  formData: Record<string, unknown>,
  linkIdMap: Map<string, unknown>,
) => boolean;

/**
 * Options for FhirJsonForm.
 */
export interface FhirJsonFormOptions {
  /**
   * Optional ValueSet resolver for resolving answerValueSet references.
   */
  valueSetResolver?: ValueSetResolver;

  /**
   * Optional enableWhen evaluator for conditional visibility.
   */
  enableWhenEvaluator?: EnableWhenEvaluator;

  /**
   * Whether to include display items in the generated schema.
   * Default: false (display items are informational only).
   */
  includeDisplayItems?: boolean;
}

/**
 * Options for FhirJsonResp.
 */
export interface FhirJsonRespOptions {
  /**
   * Whether to include unanswered items in the response.
   * Default: false (omit unanswered items).
   */
  includeUnanswered?: boolean;

  /**
   * Whether to preserve the original response structure.
   * Default: true (non-mutating transformation).
   */
  preserveOriginal?: boolean;
}

/**
 * Metadata preserved in the generated schema for FHIR-specific features.
 */
export interface FhirMetadata {
  /**
   * The FHIR linkId for this item.
   */
  linkId?: string;

  /**
   * The FHIR item type.
   */
  itemType?: QuestionnaireItemType;

  /**
   * EnableWhen conditions for conditional visibility.
   */
  enableWhen?: R4.IQuestionnaire_EnableWhen[];

  /**
   * EnableWhen behavior (all/any).
   */
  enableBehavior?: EnableWhenBehavior;

  /**
   * Whether the item is required.
   */
  required?: boolean;

  /**
   * Whether the item can repeat.
   */
  repeats?: boolean;

  /**
   * Whether the item is read-only.
   */
  readOnly?: boolean;

  /**
   * Maximum length constraint.
   */
  maxLength?: number;

  /**
   * AnswerValueSet reference.
   */
  answerValueSet?: string;

  /**
   * Initial values.
   */
  initial?: unknown[];

  /**
   * Item prefix.
   */
  prefix?: string;

  /**
   * Item definition reference.
   */
  definition?: string;

  /**
   * Item code.
   */
  code?: R4.ICoding[];
}

/**
 * Extended JSON Schema property with FHIR metadata.
 */
export interface FhirJsonSchemaProperty {
  type?: string;
  title?: string;
  default?: unknown;
  description?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  enum?: unknown[];
  enumNames?: string[];
  items?: FhirJsonSchemaProperty;
  uniqueItems?: boolean;
  properties?: Record<string, FhirJsonSchemaProperty>;
  required?: string[];
  fhir?: FhirMetadata;
}

/**
 * Extended JSON Schema with FHIR metadata.
 */
export interface FhirJsonSchemaWithMetadata {
  type?: string;
  title?: string;
  properties?: Record<string, FhirJsonSchemaProperty>;
  required?: string[];
  fhir?: FhirMetadata;
}

/**
 * UI Schema with FHIR metadata.
 */
export interface FhirUiSchema {
  "ui:widget"?: string;
  "ui:options"?: Record<string, unknown>;
  "ui:placeholder"?: string;
  "ui:help"?: string;
  "ui:disabled"?: boolean;
  fhir?: FhirMetadata;
}

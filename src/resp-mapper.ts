import { R4 } from "@ahryman40k/ts-fhir-types";
import { uuid } from "uuidv4";
import type FhirForm from "./fhirForm.js";

export const supportedValueTypes = [
  "valueString",
  "valueBoolean",
  "valueDate",
  "valueInteger",
  "valueDecimal",
  "valueCoding",
];

export const FhirJsonResp = (
  fhirResponse: R4.IQuestionnaireResponse,
  formData: any,
  schema: FhirForm["schema"],
): R4.IQuestionnaireResponse => {
  fhirResponse.item?.forEach(function (item, _) {
    const myProperty =
      typeof item.linkId === "undefined" ? uuid() : item.linkId.toString();

    const myValue = getObject(formData as Record<string, unknown>, myProperty);

    const myElement = item.answer?.pop();

    if (myElement && item.answer) {
      item.answer = item.answer.concat(
        formValueToFhirAnswer(
          myValue as string | Record<string, unknown>,
          myElement,
          schema,
          myProperty,
        ),
      );
    }
  });

  return fhirResponse;
};

// https://stackoverflow.com/questions/15523514/find-by-key-deep-in-a-nested-array
const getObject = function (
  theObject: Record<string, unknown> | Record<string, unknown>[],
  theProperty: string,
  returnObjects?: boolean,
): unknown {
  let result: unknown = null;
  if (Array.isArray(theObject)) {
    for (let i = 0; i < theObject.length; i++) {
      // end of the road of value is a string
      if (typeof theObject[i] === "string") {
        break;
      }

      result = getObject(theObject[i], theProperty, returnObjects);
      if (result) {
        break;
      }
    }
  } else {
    for (const prop in theObject) {
      if (
        prop === theProperty &&
        (!(theObject[prop] != null && typeof theObject[prop] === "object") ||
          returnObjects)
      ) {
        return theObject[prop];
      }
      if (
        (theObject[prop] != null && typeof theObject[prop] === "object") ||
        Array.isArray(theObject[prop])
      ) {
        result = getObject(
          theObject[prop] as Record<string, unknown>,
          theProperty,
          returnObjects,
        );
        if (result) {
          break;
        }
      }
    }
  }

  return result;
};

const formValueToFhirAnswer = (
  formDataValue: string | Record<string, unknown>,
  fhirElement: R4.IQuestionnaireResponse_Answer,
  jsonSchema: FhirForm["schema"],
  linkId: string,
) =>
  supportedValueTypes.reduce(
    (answer: Array<{ [x: string]: any }>, propertyName) => {
      if (fhirElement && propertyName in fhirElement) {
        const linkProperties = getObject(
          jsonSchema.properties,
          linkId,
          true,
        ) as { enumNames?: string[]; enum?: unknown[] } | undefined;
        const enumNames = linkProperties?.enumNames;
        if (enumNames) {
          const valueIndex = linkProperties.enum?.indexOf(formDataValue);
          answer.push({
            [propertyName]: {
              code:
                formDataValue !== null && formDataValue !== void 0
                  ? `${formDataValue}`
                  : formDataValue,
              display:
                valueIndex !== undefined && valueIndex >= 0
                  ? enumNames[valueIndex]
                  : null,
            },
          });
        } else {
          answer.push({
            [propertyName]: formDataValue,
          });
        }
      }
      return answer;
    },
    [],
  );

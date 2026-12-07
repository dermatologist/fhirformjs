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

describe("map", () => {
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

import axios from "axios";
import { FhirBackend } from "../src/fhir-backend";
import { R4 } from "@ahryman40k/ts-fhir-types";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("FhirBackend", () => {
  let backend: FhirBackend;

  beforeEach(() => {
    jest.clearAllMocks();
    backend = new FhirBackend("https://example.com/fhir");
  });

  describe("constructor", () => {
    it("initializes with empty baseUrl when empty string provided", () => {
      const emptyBackend = new FhirBackend("");
      expect((emptyBackend as unknown as { baseUrl: string }).baseUrl).toBe("");
    });

    it("initializes with provided baseUrl", () => {
      expect((backend as unknown as { baseUrl: string }).baseUrl).toBe(
        "https://example.com/fhir",
      );
    });
  });

  describe("initialize", () => {
    it("fetches questionnaires successfully", async () => {
      const mockBundle: R4.IBundle = {
        resourceType: "Bundle",
        type: R4.BundleTypeKind._searchset,
        entry: [
          {
            fullUrl: "https://example.com/fhir/Questionnaire/1",
            resource: {
              resourceType: "Questionnaire",
              id: "1",
              title: "Test Questionnaire 1",
            } as R4.IQuestionnaire,
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockBundle });

      await backend.initialize();

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "https://example.com/fhir/Questionnaire",
      );
      const questionnaires = backend.getQuestionnaires();
      expect(questionnaires.resourceType).toBe("Bundle");
      expect(questionnaires.entry).toHaveLength(1);
    });

    it("handles empty bundle response", async () => {
      const emptyBundle: R4.IBundle = {
        resourceType: "Bundle",
        type: R4.BundleTypeKind._searchset,
        entry: [],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: emptyBundle });

      await backend.initialize();

      const questionnaires = backend.getQuestionnaires();
      expect(questionnaires.entry).toHaveLength(0);
    });

    it("handles HTTP errors gracefully", async () => {
      mockedAxios.get.mockRejectedValueOnce(new Error("Network Error"));

      await expect(backend.initialize()).rejects.toThrow("Network Error");
    });

    it("handles 404 responses", async () => {
      const error = new Error("Not Found");
      (error as unknown as { response: { status: number } }).response = {
        status: 404,
      };
      mockedAxios.get.mockRejectedValueOnce(error);

      await expect(backend.initialize()).rejects.toThrow("Not Found");
    });
  });

  describe("getQuestionnaires", () => {
    it("returns initialized bundle", () => {
      const mockBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [],
      };
      mockedAxios.get.mockResolvedValueOnce({ data: mockBundle });

      backend.initialize().then(() => {
        const result = backend.getQuestionnaires();
        expect(result.resourceType).toBe("Bundle");
      });
    });

    it("returns empty bundle before initialization", () => {
      const result = backend.getQuestionnaires();
      expect(result.resourceType).toBe("Bundle");
      expect(result.entry).toBeUndefined();
    });
  });

  describe("getTableOfContents", () => {
    it("returns table of contents from bundle entries", async () => {
      const mockBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [
          {
            fullUrl: "https://example.com/fhir/Questionnaire/1",
            resource: {
              resourceType: "Questionnaire",
              id: "1",
            } as R4.IQuestionnaire,
          },
          {
            fullUrl: "https://example.com/fhir/Questionnaire/2",
            resource: {
              resourceType: "Questionnaire",
              id: "2",
            } as R4.IQuestionnaire,
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockBundle });
      await backend.initialize();

      const toc = backend.getTableOfContents();
      expect(toc).toHaveLength(2);
      if (!toc) return;
      expect(toc[0]).toEqual({
        fullUrl: "https://example.com/fhir/Questionnaire/1",
        id: "1",
      });
      expect(toc[1]).toEqual({
        fullUrl: "https://example.com/fhir/Questionnaire/2",
        id: "2",
      });
    });

    it("returns empty array when bundle has no entries", async () => {
      const emptyBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: emptyBundle });
      await backend.initialize();

      const toc = backend.getTableOfContents();
      expect(toc).toHaveLength(0);
    });

    it("handles entries without fullUrl or id", async () => {
      const mockBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [
          {
            resource: {
              resourceType: "Questionnaire",
              id: "1",
            } as R4.IQuestionnaire,
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockBundle });
      await backend.initialize();

      const toc = backend.getTableOfContents();
      expect(toc).toHaveLength(1);
      if (!toc) return;
      expect(toc[0].id).toBe("1");
      expect(toc[0].fullUrl).toBeUndefined();
    });
  });

  describe("getQuestionnaire", () => {
    it("finds questionnaire by id", async () => {
      const mockBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [
          {
            resource: {
              resourceType: "Questionnaire",
              id: "test-123",
            } as R4.IQuestionnaire,
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockBundle });
      await backend.initialize();

      const questionnaire = backend.getQuestionnaire("test-123");
      expect(questionnaire).toBeDefined();
      expect(questionnaire?.id).toBe("test-123");
    });

    it("returns undefined when questionnaire not found", async () => {
      const mockBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [
          {
            resource: {
              resourceType: "Questionnaire",
              id: "other",
            } as R4.IQuestionnaire,
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockBundle });
      await backend.initialize();

      const questionnaire = backend.getQuestionnaire("nonexistent");
      expect(questionnaire).toBeUndefined();
    });

    it("returns undefined when bundle is empty", async () => {
      const emptyBundle: R4.IBundle = {
        resourceType: "Bundle",
        entry: [],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: emptyBundle });
      await backend.initialize();

      const questionnaire = backend.getQuestionnaire("any-id");
      expect(questionnaire).toBeUndefined();
    });
  });
});

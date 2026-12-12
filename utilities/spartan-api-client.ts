import { APIRequestContext, APIResponse, expect } from '@playwright/test';
import {
  CreateSpartanPayload,
  PartialUpdateSpartanPayload,
  ResponseWrapper,
  Spartan,
  SpartanSearchParams,
} from '../types/spartan.types';
import { ENV } from './env';

/**
 * Typed wrapper around Playwright's `APIRequestContext` for all Spartan v2 endpoints.
 * Note: Live `GET /spartans` and `GET /spartans/search` return `data` directly as `Spartan[]`.
 */
export class SpartanApiClient {
  private readonly apiBasePath: string;

  constructor(
    private readonly request: APIRequestContext,
    apiBasePath: string = ENV.apiBasePath,
  ) {
    this.apiBasePath = apiBasePath;
  }

  async getHello(): Promise<APIResponse> {
    return this.request.get(`${this.apiBasePath}/hello`);
  }

  async getAllSpartans(): Promise<APIResponse> {
    return this.request.get(`${this.apiBasePath}/spartans`);
  }

  async getSpartanById(id: number): Promise<APIResponse> {
    return this.request.get(`${this.apiBasePath}/spartans/${id}`);
  }

  async searchSpartans(params: SpartanSearchParams): Promise<APIResponse> {
    const query: Record<string, string> = {};
    if (params.nameContains !== undefined) {
      query.nameContains = params.nameContains;
    }
    if (params.gender !== undefined) {
      query.gender = params.gender;
    }
    return this.request.get(`${this.apiBasePath}/spartans/search`, {
      params: query,
    });
  }

  async createSpartan(
    payload: CreateSpartanPayload | Record<string, unknown>,
  ): Promise<APIResponse> {
    return this.request.post(`${this.apiBasePath}/spartans`, {
      data: payload,
    });
  }

  async updateSpartan(
    id: number,
    payload: CreateSpartanPayload | Record<string, unknown>,
  ): Promise<APIResponse> {
    return this.request.put(`${this.apiBasePath}/spartans/${id}`, {
      data: payload,
    });
  }

  async patchSpartan(
    id: number,
    payload: PartialUpdateSpartanPayload | Record<string, unknown>,
  ): Promise<APIResponse> {
    return this.request.patch(`${this.apiBasePath}/spartans/${id}`, {
      data: payload,
    });
  }

  async deleteSpartan(id: number): Promise<APIResponse> {
    return this.request.delete(`${this.apiBasePath}/spartans/${id}`);
  }

  /** Creates a Spartan, asserts HTTP 201, and returns the created `Spartan` object. */
  async createSpartanAndGetData(
    payload: CreateSpartanPayload,
  ): Promise<Spartan> {
    const response = await this.createSpartan(payload);
    expect(
      response.status(),
      `Expected POST /spartans to return 201, got ${response.status()}`,
    ).toBe(201);

    const body = (await response.json()) as ResponseWrapper<Spartan>;
    expect(body.data).toBeTruthy();
    return body.data as Spartan;
  }

  /** Idempotent teardown helper: tolerates 200 (deleted) or 404 (already deleted). */
  async deleteSpartanIfExists(id: number): Promise<void> {
    const response = await this.deleteSpartan(id);
    const status = response.status();
    if (status !== 200 && status !== 404) {
      throw new Error(
        `Unexpected status ${status} while cleaning up Spartan ID ${id}`,
      );
    }
  }
}

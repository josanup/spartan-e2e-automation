/** Gender values accepted and returned by the Spartan REST API (`SpartanDTO`). */
export type ApiGender = 'Male' | 'Female';

/** Gender values submitted and displayed by the Spartan Web UI forms/tables. */
export type UiGender = 'MALE' | 'FEMALE';

/** Spartan entity returned by REST API endpoints (`SpartanDTO`). */
export interface Spartan {
  id: number;
  name: string;
  gender: ApiGender;
  phone: string;
}

/** Payload for creating (`POST /api/v2/spartans`) or replacing (`PUT /api/v2/spartans/{id}`) a Spartan. */
export interface CreateSpartanPayload {
  name: string;
  gender: ApiGender;
  phone: string;
}

/** Payload for partial updates (`PATCH /api/v2/spartans/{id}`). */
export interface PartialUpdateSpartanPayload {
  name?: string | null;
  gender?: ApiGender | null;
  phone?: string | null;
}

/** Query parameters for `GET /api/v2/spartans/search`. */
export interface SpartanSearchParams {
  nameContains?: string;
  gender?: string;
}

/** Standard success response envelope (`ResponseWrapper`). */
export interface ResponseWrapper<T> {
  message: string;
  totalElement?: number | null;
  data?: T | null;
}

/** Individual field validation failure inside `ExceptionWrapper`. */
export interface ValidationExceptionWrapper {
  errorField: string | null;
  rejectedValue: unknown;
  reason: string | null;
}

/** Standard error response envelope (`ExceptionWrapper`). */
export interface ExceptionWrapper {
  message: string;
  httpStatus: string;
  localDateTime: string;
  errorCount?: number | null;
  validationExceptions?: ValidationExceptionWrapper[] | null;
}

/** Parsed row values from `#myTable` on `/web/v2/spartans`. */
export interface UiSpartanRow {
  id: number;
  name: string;
  phone: string;
  gender: UiGender;
}

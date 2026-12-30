import { environment } from '../../environments/environment';
import type { ApiErrorBody } from './api-error-body';
import { translateApiError, translateValidationDetail } from './error-messages';

const TOKEN_KEY = 'ibero_access_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody | null,
  ) {
    super(body?.message ?? `Error ${status}`);
    this.name = 'ApiError';
  }
}

export function isNotFound(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404;
}

const SURVEY_NOT_FOUND_CODES = ['survey_not_found', 'harmonizer_dataset_not_found'];

/**
 * The survey or edition of a harmonizer address does not exist or the user cannot see it. Not just
 * any 404: those routes also answer it for a variable or a dictionary of a survey that is there.
 */
export function isSurveyNotFound(err: unknown): boolean {
  return err instanceof ApiError && SURVEY_NOT_FOUND_CODES.includes(String(err.body?.code));
}

/** Spanish text for an error on a public page: never the raw server or network message. */
export function publicErrorMessage(err: unknown, fallback: string): string {
  return (err instanceof ApiError ? translateApiError(err.body) : null) ?? fallback;
}

export function errorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return fallback;
  return translateApiError(err.body) ?? err.body?.message ?? fallback;
}

/**
 * Maps a NestJS/class-validator error to per-field messages. Each violation string
 * follows the "<field> <rule description>" convention (e.g. "sourceUrl must be a URL
 * address"), so a field is matched by that prefix. Returns {} when the error isn't a
 * field-level validation error (e.g. a network failure or a generic 500).
 */
export function fieldErrors(err: unknown, fields: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  if (!(err instanceof ApiError)) return result;
  const messages = err.body?.details ?? (err.body?.message ? [err.body.message] : []);
  for (const detail of messages) {
    const field = fields.find((f) => detail.startsWith(`${f} `));
    if (field && !result[field]) result[field] = translateValidationDetail(detail);
  }
  return result;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  /** The editVersion the page loaded: the API answers 409 stale_edit if someone saved since. */
  ifMatch?: number;
}

async function request<T>(
  path: string,
  { method = 'GET', body, signal, ifMatch }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (ifMatch !== undefined) headers['If-Match'] = `"${ifMatch}"`;

  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${environment.apiUrl}${path}`, {
    method,
    headers,
    signal,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (!res.ok) {
    let responseBody: ApiErrorBody | null = null;
    try {
      responseBody = (await res.json()) as ApiErrorBody;
    } catch {}
    throw new ApiError(res.status, responseBody);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** The name in `Content-Disposition`: the UTF-8 one (`filename*`) when there is one, else `filename`. */
function filenameOf(disposition: string | null): string | null {
  if (!disposition) return null;
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      // Malformed: the plain name below still works.
    }
  }
  return disposition.match(/filename="?([^";]+)"?/)?.[1] ?? null;
}

export interface DownloadedFile {
  blob: Blob;
  filename: string | null;
}

export async function downloadBlob(path: string): Promise<DownloadedFile> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${environment.apiUrl}${path}`, { headers });

  if (!res.ok) {
    let responseBody: ApiErrorBody | null = null;
    try {
      responseBody = (await res.json()) as ApiErrorBody;
    } catch {}
    throw new ApiError(res.status, responseBody);
  }

  const filename = filenameOf(res.headers.get('Content-Disposition'));
  const blob = await res.blob();
  return { blob, filename };
}

/** A file the server prepared for a direct download (README "Direct downloads"). */
export interface PreparedDownload {
  /** Link relative to the API; it needs no session, works once and expires. */
  url: string;
  filename: string;
  size: number | null;
  expiresAt: string;
}

/**
 * Asks the server to prepare a file (`POST <path>/download<query>`) and opens the link it returns,
 * so the browser saves the file as it arrives instead of holding it whole in memory (as
 * `downloadBlob` does), which large files such as the census do not fit. Errors come from the
 * POST, as `ApiError`, before anything is downloaded.
 */
export async function downloadPrepared(path: string, query = ''): Promise<PreparedDownload> {
  const prepared = await request<PreparedDownload>(`${path}/download${query}`, {
    method: 'POST',
  });
  const link = document.createElement('a');
  link.href = `${environment.apiUrl}${prepared.url}`;
  // The API is another origin, so the browser names the file from the server's
  // Content-Disposition and stays on this page (the response is an attachment).
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  return prepared;
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const http = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, body?: unknown, signal?: AbortSignal) =>
    request<T>(path, { method: 'POST', body, signal }),
  put: <T>(path: string, body?: unknown, ifMatch?: number) =>
    request<T>(path, { method: 'PUT', body, ifMatch }),
  patch: <T>(path: string, body?: unknown, ifMatch?: number) =>
    request<T>(path, { method: 'PATCH', body, ifMatch }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

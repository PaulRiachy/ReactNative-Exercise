import { cmsUrl, type Language } from './cmsLabels';
import type { Country } from './countries';

export type ReportPreview = {
  id: string;
  width: number;
  height: number;
  preview: string;
};

export type PreviewErrorLabel =
  | 'pdfLoadError'
  | 'pdfBrowserError'
  | 'pdfConnectionError'
  | 'pdfDataError'
  | 'pdfEndpointError'
  | 'pdfBusyError'
  | 'pdfTimeoutError';

export type SendErrorLabel =
  | 'pdfSendError'
  | 'pdfMailSetupError'
  | 'pdfMailAuthError'
  | 'pdfExpiredError'
  | 'pdfConnectionError'
  | 'pdfTimeoutError';

class ReportRequestError extends Error {
  constructor(readonly failure: number | 'connection' | 'timeout') {
    super(String(failure));
  }
}

const previewErrors: Partial<Record<number, PreviewErrorLabel>> = {
  400: 'pdfDataError',
  404: 'pdfEndpointError',
  413: 'pdfDataError',
  429: 'pdfBusyError',
  503: 'pdfBrowserError',
};

const sendErrors: Partial<Record<number, SendErrorLabel>> = {
  401: 'pdfMailAuthError',
  404: 'pdfExpiredError',
  503: 'pdfMailSetupError',
};

export function getPreviewErrorLabel(error: unknown): PreviewErrorLabel {
  return reportErrorLabel(error, previewErrors, 'pdfLoadError');
}

export function getSendErrorLabel(error: unknown): SendErrorLabel {
  return reportErrorLabel(error, sendErrors, 'pdfSendError');
}

function reportErrorLabel<Label extends PreviewErrorLabel | SendErrorLabel>(
  error: unknown,
  failures: Partial<Record<number, Label>>,
  fallback: Label,
): Label | 'pdfConnectionError' | 'pdfTimeoutError' {
  if (!(error instanceof ReportRequestError)) return fallback;
  if (error.failure === 'connection') return 'pdfConnectionError';
  if (error.failure === 'timeout') return 'pdfTimeoutError';
  return failures[error.failure] ?? fallback;
}

async function postJson(path: string, body: unknown, controller: AbortController) {
  if (!cmsUrl) throw new ReportRequestError('connection');
  const deadline = setTimeout(() => controller.abort(), 40000);
  try {
    const response = await fetch(cmsUrl + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    }).catch(() => {
      throw new ReportRequestError(controller.signal.aborted ? 'timeout' : 'connection');
    });
    if (!response.ok) throw new ReportRequestError(response.status);
    return await response.json();
  } finally {
    clearTimeout(deadline);
  }
}

export async function generateCountryReport(
  countries: Country[],
  email: string | null,
  language: Language,
  controller: AbortController,
): Promise<ReportPreview> {
  const rows = countries.map(({ id, name, population }) => ({ id, name, population }));
  const value: Partial<ReportPreview> | null = await postJson(
    '/api/reports', { countries: rows, email, language }, controller,
  );
  if (
    !value || typeof value.id !== 'string' || typeof value.preview !== 'string' ||
    !value.preview || typeof value.width !== 'number' || value.width < 1 ||
    typeof value.height !== 'number' || value.height < 1
  ) {
    throw new Error('Invalid report preview.');
  }
  return { id: value.id, preview: value.preview, width: value.width, height: value.height };
}

export async function sendCountryReport(id: string, controller: AbortController) {
  const response = await postJson('/api/reports/send', { id }, controller);
  if (response?.sent !== true) throw new Error('The report was not sent.');
}

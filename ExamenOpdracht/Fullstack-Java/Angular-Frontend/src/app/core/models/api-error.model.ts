import { HttpErrorResponse } from '@angular/common/http';

// Het vaste foutobject dat de backend teruggeeft (zie openapi.yaml: ApiError), bv.
// { "status": 409, "code": "INSUFFICIENT_STOCK", "message": "...", "details": ["arborio: nodig 360 g, beschikbaar 200 g"] }
export interface ApiError {
  status: number;
  code: string;
  message: string;
  details: string[]; // veldfouten bij 400, tekorten bij INSUFFICIENT_STOCK, anders leeg
}

/** Zet elke fout (HTTP of anders) om naar één ApiError, zodat de UI er altijd mee kan werken. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'De server is niet bereikbaar. Probeer het later opnieuw.',
        details: [],
      };
    }
    const body = error.error as Partial<ApiError> | null;
    return {
      status: error.status,
      code: body?.code ?? 'HTTP_' + error.status,
      message: body?.message ?? 'Er ging iets mis (' + error.status + ').',
      details: Array.isArray(body?.details) ? body.details : [],
    };
  }
  return { status: -1, code: 'UNKNOWN', message: 'Er ging iets onverwacht mis.', details: [] };
}

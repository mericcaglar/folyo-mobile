/** Sunucunun döndürdüğü hata. Ekranlar `code` alanına bakar. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message = code) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Sunucuya hiç ulaşılamadı. */
export class OfflineError extends Error {
  constructor() {
    super('offline');
    this.name = 'OfflineError';
  }
}

export const errorCode = (error: unknown) => (error instanceof ApiError ? error.code : null);

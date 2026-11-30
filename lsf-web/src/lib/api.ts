// En production, le front et l'API sont servis sur le même domaine (Caddy envoie /api vers l'API) :
// URLs relatives, le cookie de session est donc lisible par proxy.ts.
// En dev, l'API tourne à part sur le port 5097.
export const API_URL =
  process.env.NODE_ENV === 'production' ? '' : (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5097');

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

// Seul le champ « message » de l'API est écrit pour l'utilisateur : le reste (ProblemDetails,
// page d'erreur du proxy) est remplacé par un message générique, jamais affiché tel quel
export function errorMessage(body: string, status: number): string {
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && 'message' in parsed && typeof parsed.message === 'string' && parsed.message) {
      return parsed.message;
    }
  } catch {
    // corps non JSON
  }
  return status >= 400 && status < 500
    ? 'Une erreur est survenue. Vérifie les informations saisies.'
    : 'Une erreur est survenue. Réessaie dans un instant.';
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include', // envoie le cookie httpOnly automatiquement
  });

  if (!res.ok) {
    throw new ApiError(errorMessage(await res.text(), res.status), res.status);
  }

  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

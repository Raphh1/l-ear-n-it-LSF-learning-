import { describe, it, expect } from 'vitest';
import { ApiError, errorMessage } from '@/lib/api';

describe('errorMessage', () => {
  it('uses the message written by the API for people', () => {
    expect(errorMessage('{"error":"invalid_credentials","message":"Email ou mot de passe incorrect."}', 401))
      .toBe('Email ou mot de passe incorrect.');
  });

  it('never shows a raw technical body', () => {
    expect(errorMessage('{"title":"One or more validation errors occurred.","status":400}', 400))
      .toBe('Une erreur est survenue. Vérifie les informations saisies.');
    expect(errorMessage('<html>Bad Gateway</html>', 502)).toBe('Une erreur est survenue. Réessaie dans un instant.');
    expect(errorMessage('', 500)).toBe('Une erreur est survenue. Réessaie dans un instant.');
  });
});

describe('ApiError', () => {
  it('keeps the HTTP status for callers that branch on it', () => {
    const error = new ApiError('Introuvable', 404);
    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(404);
    expect(error.message).toBe('Introuvable');
  });
});

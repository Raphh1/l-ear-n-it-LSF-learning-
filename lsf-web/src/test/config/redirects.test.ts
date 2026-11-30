import { describe, it, expect } from 'vitest';
import nextConfig from '../../../next.config';

describe('next.config redirects', () => {
  it('sends the old quiz addresses to /jeux/quiz', async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toEqual(expect.arrayContaining([
      { source: '/quiz', destination: '/jeux/quiz', permanent: true },
      { source: '/quiz/:lessonId', destination: '/jeux/quiz/:lessonId', permanent: true },
    ]));
  });
});

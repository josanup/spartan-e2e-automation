import { expect, test } from '../../fixtures/spartan.fixtures';

test.describe('Hello API', () => {
  test('GET /api/v2/hello returns 200 text/plain Hello World!', async ({
    spartanApi,
  }) => {
    const response = await spartanApi.getHello();

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/plain');
    expect((await response.text()).trim()).toBe('Hello World!');
  });
});

import { request } from '@playwright/test';
import { ENV } from './utilities/env';

/**
 * Wakes up the Render-hosted Spartan service via `GET /api/v2/hello` before
 * the test suite executes so cold-start delays do not cause flaky timeouts.
 */
async function globalSetup(): Promise<void> {
  const apiContext = await request.newContext({
    baseURL: ENV.baseUrl,
    timeout: 15_000,
  });

  const deadline = Date.now() + ENV.warmupTimeoutMs;
  let lastError: string | undefined;

  try {
    while (Date.now() < deadline) {
      try {
        const response = await apiContext.get(`${ENV.apiBasePath}/hello`);
        if (response.status() === 200) {
          const text = await response.text();
          if (text.trim() === 'Hello World!') {
            return;
          }
        }
        lastError = `HTTP ${response.status()}`;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
      }

      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }

    throw new Error(
      `Spartan service at ${ENV.baseUrl}${ENV.apiBasePath}/hello did not become ready within ${ENV.warmupTimeoutMs}ms (last error: ${lastError ?? 'unknown'})`,
    );
  } finally {
    await apiContext.dispose();
  }
}

export default globalSetup;

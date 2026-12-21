import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

let server: Server;
let baseUrl: string;

before(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('Express API integration and security checks', () => {
  it('GET /api/health returns 200 and security headers without X-Powered-By', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    const body = (await res.json()) as { status: string; service: string };
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'llm-cost-optimizer-api');
  });

  it('GET /api/pricing/catalogue returns versioned official catalogue', async () => {
    const res = await fetch(`${baseUrl}/api/pricing/catalogue`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      version: string;
      verifiedDate: string;
      currency: string;
      count: number;
      models: unknown[];
    };
    assert.equal(body.currency, 'USD');
    assert.match(body.verifiedDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(body.count, body.models.length);
    assert.ok(body.count >= 15);
  });

  it('GET /api/ai/status reports configuration without exposing keys', async () => {
    const res = await fetch(`${baseUrl}/api/ai/status`);
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.ok(!text.includes('AIza'), 'Response must never leak API keys');
    const body = JSON.parse(text) as { configured: boolean; provider: string; model: string | null };
    assert.equal(typeof body.configured, 'boolean');
    assert.equal(body.provider, 'Gemini');
    assert.ok(body.model === null || typeof body.model === 'string');
  });

  it('POST /api/ai/parse rejects empty and short descriptions with 400', async () => {
    const emptyRes = await fetch(`${baseUrl}/api/ai/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: '   ' }),
    });
    assert.equal(emptyRes.status, 400);
    const emptyBody = (await emptyRes.json()) as {
      error: { code: string; message: string; fieldErrors?: { description?: string } };
    };
    assert.equal(emptyBody.error.code, 'INVALID_REQUEST');
    assert.match(emptyBody.error.message, /provide a workload description/i);
    assert.ok(emptyBody.error.fieldErrors?.description);

    const shortRes = await fetch(`${baseUrl}/api/ai/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'too short' }),
    });
    assert.equal(shortRes.status, 400);
    const shortBody = (await shortRes.json()) as { error: { code: string; message: string } };
    assert.equal(shortBody.error.code, 'INVALID_REQUEST');
    assert.match(shortBody.error.message, /at least 10 characters/i);
  });

  it('POST /api/ai/parse handles missing Gemini key, missing model, success, and upstream errors', async () => {
    const originalFetch = globalThis.fetch;
    const originalApiKey = env.geminiApiKey;
    const originalModel = env.geminiModel;
    const validDescription =
      'Our company runs a customer support chatbot using OpenAI with around 100,000 monthly requests, 2,000 input tokens, and 500 output tokens.';

    const withGeminiMock = async (
      apiKey: string,
      model: string,
      mockHandler: (url: string, init?: RequestInit) => Promise<Response>,
      run: () => Promise<void>,
    ) => {
      env.geminiApiKey = apiKey;
      env.geminiModel = model;
      globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url.startsWith('https://generativelanguage.googleapis.com/')) {
          return mockHandler(url, init);
        }
        return originalFetch(input, init);
      };
      try {
        await run();
      } finally {
        globalThis.fetch = originalFetch;
        env.geminiApiKey = originalApiKey;
        env.geminiModel = originalModel;
      }
    };

    const postParse = async () =>
      fetch(`${baseUrl}/api/ai/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: validDescription }),
      });

    // 1. Missing API key
    await withGeminiMock(
      '',
      'gemini-2.5-flash',
      async () => new Response('{}', { status: 500 }),
      async () => {
        const res = await postParse();
        assert.equal(res.status, 503);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_NOT_CONFIGURED');
        assert.match(body.error.message, /GEMINI_API_KEY/i);
      },
    );

    // 2. Placeholder / missing model
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'your_supported_gemini_model',
      async () => new Response('{}', { status: 500 }),
      async () => {
        const res = await postParse();
        assert.equal(res.status, 503);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_INVALID_MODEL');
        assert.match(body.error.message, /GEMINI_MODEL/i);
      },
    );

    // 3. Valid Gemini structured response (including thought part filtering & header-only key)
    let capturedUrl = '';
    let capturedKeyHeader: string | null = null;
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'gemini-2.5-flash',
      async (url, init) => {
        capturedUrl = url;
        capturedKeyHeader = new Headers(init?.headers).get('x-goog-api-key');
        return new Response(
          JSON.stringify({
            candidates: [
              {
                finishReason: 'STOP',
                content: {
                  parts: [
                    { thought: true, text: 'Internal reasoning text to ignore' },
                    {
                      text: JSON.stringify({
                        extractedWorkload: {
                          name: 'Customer Support Chatbot',
                          provider: 'OpenAI',
                          modelIdentifier: null,
                          monthlyRequests: 100000,
                          avgInputTokens: 2000,
                          avgOutputTokens: 500,
                          taskType: 'Chat',
                          qualityRequirement: null,
                          repeatedPromptPrefixPercent: null,
                          batchEligiblePercent: null,
                          optionalMonthlyBillUsd: null,
                        },
                        flaggedFields: [
                          { field: 'monthlyRequests', reason: 'Approximate volume stated.' },
                        ],
                        summaryNotes: ['Model identifier not specified.'],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      },
      async () => {
        const res = await postParse();
        assert.equal(res.status, 200);
        assert.equal(
          capturedUrl,
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        );
        assert.ok(!capturedUrl.includes('fake-test-gemini-key-123456'));
        assert.equal(capturedKeyHeader, 'fake-test-gemini-key-123456');

        const body = (await res.json()) as {
          data: {
            extractedWorkload: { name: string; monthlyRequests: number; provider: string };
            missingFields: string[];
            flaggedFields: Array<{ field: string; reason: string }>;
          };
        };
        assert.equal(body.data.extractedWorkload.name, 'Customer Support Chatbot');
        assert.equal(body.data.extractedWorkload.provider, 'OpenAI');
        assert.equal(body.data.extractedWorkload.monthlyRequests, 100000);
        assert.ok(body.data.missingFields.includes('modelIdentifier'));
        assert.equal(body.data.flaggedFields.length, 1);
      },
    );

    // 4. Invalid / unsupported model (404)
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'bad-model-name',
      async () =>
        new Response(
          JSON.stringify({
            error: {
              code: 404,
              status: 'NOT_FOUND',
              message: 'models/bad-model-name is not found for API version v1beta.',
            },
          }),
          { status: 404 },
        ),
      async () => {
        const res = await postParse();
        assert.equal(res.status, 502);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_INVALID_MODEL');
        assert.match(body.error.message, /bad-model-name/);
      },
    );

    // 5. Quota exceeded (429)
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'gemini-2.5-flash',
      async () =>
        new Response(
          JSON.stringify({
            error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded.' },
          }),
          { status: 429 },
        ),
      async () => {
        const res = await postParse();
        assert.equal(res.status, 429);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_QUOTA_EXCEEDED');
        assert.match(body.error.message, /quota/i);
      },
    );

    // 6. Invalid API key / auth failure (403)
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'gemini-2.5-flash',
      async () =>
        new Response(
          JSON.stringify({
            error: { code: 403, status: 'PERMISSION_DENIED', message: 'API key not valid.' },
          }),
          { status: 403 },
        ),
      async () => {
        const res = await postParse();
        assert.equal(res.status, 503);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_AUTH_FAILED');
      },
    );

    // 7. Invalid Gemini JSON response
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'gemini-2.5-flash',
      async () =>
        new Response(
          JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'not-valid-json' }] } }],
          }),
          { status: 200 },
        ),
      async () => {
        const res = await postParse();
        assert.equal(res.status, 502);
        const body = (await res.json()) as { error: { code: string } };
        assert.equal(body.error.code, 'AI_INVALID_RESPONSE');
      },
    );

    // 8. Network error
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'gemini-2.5-flash',
      async () => {
        throw new TypeError('fetch failed');
      },
      async () => {
        const res = await postParse();
        assert.equal(res.status, 503);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_UNAVAILABLE');
        assert.match(body.error.message, /network/i);
      },
    );

    // 9. Request timeout
    await withGeminiMock(
      'fake-test-gemini-key-123456',
      'gemini-2.5-flash',
      async () => {
        const err = new Error('The operation was aborted due to timeout');
        err.name = 'TimeoutError';
        throw err;
      },
      async () => {
        const res = await postParse();
        assert.equal(res.status, 504);
        const body = (await res.json()) as { error: { code: string; message: string } };
        assert.equal(body.error.code, 'AI_TIMEOUT');
        assert.match(body.error.message, /timed out/i);
      },
    );
  });

  it('POST /api/analysis/calculate returns deterministic costs and strategy breakdown', async () => {
    const res = await fetch(`${baseUrl}/api/analysis/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workloads: [
          {
            id: 'api-wl-1',
            name: 'Support Bot',
            provider: 'OpenAI',
            modelIdentifier: 'gpt-4o',
            monthlyRequests: '100000',
            avgInputTokens: '2000',
            avgOutputTokens: '500',
            taskType: 'Chat',
            qualityRequirement: 'Balanced',
            repeatedPromptPrefixPercent: '40',
            batchEligiblePercent: '20',
            optionalMonthlyBillUsd: '1100',
          },
        ],
        options: {
          enableCommittedCapacityDiscount: true,
          committedCapacityDiscountPercent: 20,
        },
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        isEstimate: boolean;
        summary: {
          currentMonthlyCostUsd: number;
          potentialOptimizedMonthlyCostUsd: number;
          estimatedMonthlySavingsUsd: number;
          estimatedAnnualSavingsUsd: number;
          calculatedWorkloads: number;
          reportedReferenceBillTotalUsd: number | null;
        };
      };
    };
    assert.equal(body.data.isEstimate, true);
    assert.equal(body.data.summary.calculatedWorkloads, 1);
    assert.equal(body.data.summary.currentMonthlyCostUsd, 1000);
    assert.equal(body.data.summary.reportedReferenceBillTotalUsd, 1100);
    assert.ok(body.data.summary.potentialOptimizedMonthlyCostUsd >= 0);
    assert.equal(
      Number((body.data.summary.estimatedMonthlySavingsUsd * 12).toFixed(2)),
      Number(body.data.summary.estimatedAnnualSavingsUsd.toFixed(2)),
    );
  });

  it('POST /api/analysis/calculate returns 400 on invalid input without stack trace', async () => {
    const res = await fetch(`${baseUrl}/api/analysis/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workloads: [
          {
            id: 'bad-wl',
            name: 'X',
            provider: 'OpenAI',
            modelIdentifier: 'gpt 4o',
            monthlyRequests: '-1',
            avgInputTokens: '100',
            avgOutputTokens: '50',
            taskType: 'Chat',
            qualityRequirement: 'Balanced',
            repeatedPromptPrefixPercent: '10',
            batchEligiblePercent: '0',
            optionalMonthlyBillUsd: '',
          },
        ],
      }),
    });
    assert.equal(res.status, 400);
    const text = await res.text();
    assert.ok(!text.includes('"stack"'), 'Error response must not expose stack field');
    assert.ok(!/\bat\s+\w+\s+\(/.test(text), 'Error response must not leak stack trace frames');
    const body = JSON.parse(text) as { error: { code: string; errorsById: Record<string, unknown> } };
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.ok(body.error.errorsById['bad-wl']);
  });

  it('rejects oversized JSON payloads with 413', async () => {
    const oversized = JSON.stringify({ data: 'x'.repeat(120 * 1024) });
    const res = await fetch(`${baseUrl}/api/workloads/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversized,
    });
    assert.equal(res.status, 413);
  });

  it('rejects malformed JSON (400), unknown routes (404), and disallowed CORS origins (403)', async () => {
    const badJson = await fetch(`${baseUrl}/api/workloads/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    assert.equal(badJson.status, 400);

    const notFound = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFound.status, 404);

    const corsBlocked = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(corsBlocked.status, 403);
  });
});

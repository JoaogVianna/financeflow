import test from 'node:test';
import assert from 'node:assert/strict';

process.env.EXPO_PUBLIC_API_URL = 'https://api.financeflow.test';
const api = await import('../src/services/api.ts');

test('coalesces concurrent 401 responses into one refresh and retries with rotated token', async () => {
  const originalFetch = globalThis.fetch;
  let refreshCalls = 0;
  const authHeaders = [];
  api.setTokens('access-old', 'refresh-old');
  api.setTokensUpdatedHandler(() => {});
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const headers = new Headers(init.headers);
    if (url.endsWith('/api/auth/refresh')) {
      refreshCalls += 1;
      await new Promise(resolve => setTimeout(resolve, 15));
      return new Response(JSON.stringify({ token: 'access-new', refreshToken: 'refresh-new', expiresInSeconds: 300 }), { status: 200 });
    }
    authHeaders.push(headers.get('Authorization'));
    return headers.get('Authorization') === 'Bearer access-old'
      ? new Response('', { status: 401 })
      : new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const [a, b] = await Promise.all([api.request('/private/a'), api.request('/private/b')]);
    assert.deepEqual(a, { ok: true });
    assert.deepEqual(b, { ok: true });
    assert.equal(refreshCalls, 1);
    assert.equal(authHeaders.filter(header => header === 'Bearer access-old').length, 2);
    assert.equal(authHeaders.filter(header => header === 'Bearer access-new').length, 2);
  } finally {
    globalThis.fetch = originalFetch;
    api.setTokens(null, null);
  }
});

test('clears the session when refresh is rejected', async () => {
  const originalFetch = globalThis.fetch;
  let expired = false;
  api.setTokens('expired-access', 'revoked-refresh');
  api.setSessionExpiredHandler(() => { expired = true; });
  globalThis.fetch = async input => new Response('', { status: String(input).endsWith('/api/auth/refresh') ? 401 : 401 });
  try {
    await assert.rejects(api.request('/private/data'), error => error instanceof api.ApiError && error.status === 401);
    assert.equal(expired, true);
  } finally {
    globalThis.fetch = originalFetch;
    api.setTokens(null, null);
    api.setSessionExpiredHandler(() => {});
  }
});

test('serializes server-side transaction filters into the request URL', async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  api.setTokens('access-token', 'refresh-token');
  globalThis.fetch = async input => {
    requestedUrl = new URL(String(input));
    return new Response(JSON.stringify({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true }), { status: 200 });
  };
  try {
    await api.api.transactions(2, 15, { q: 'luz', type: 'EXPENSE', categoryId: 7, minAmount: 10, maxAmount: 120, startDate: '2026-01-01', endDate: '2026-01-31' });
    assert.equal(requestedUrl.searchParams.get('q'), 'luz');
    assert.equal(requestedUrl.searchParams.get('type'), 'EXPENSE');
    assert.equal(requestedUrl.searchParams.get('categoryId'), '7');
    assert.equal(requestedUrl.searchParams.get('minAmount'), '10');
    assert.equal(requestedUrl.searchParams.get('maxAmount'), '120');
    assert.equal(requestedUrl.searchParams.get('startDate'), '2026-01-01');
    assert.equal(requestedUrl.searchParams.get('endDate'), '2026-01-31');
  } finally {
    globalThis.fetch = originalFetch;
    api.setTokens(null, null);
  }
});

test('does not report a successful logout when the backend could not revoke the session', async () => {
  const originalFetch = globalThis.fetch;
  const authorizationHeaders = [];
  api.setTokens('still-valid-token', 'still-valid-refresh');
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith('/api/auth/logout')) return new Response(JSON.stringify({ detail: 'API indisponível' }), { status: 503 });
    authorizationHeaders.push(new Headers(init.headers).get('Authorization'));
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  try {
    await assert.rejects(api.api.logout(), error => error instanceof api.ApiError && error.status === 503);
    await api.request('/private/profile');
    assert.deepEqual(authorizationHeaders, ['Bearer still-valid-token']);
  } finally {
    globalThis.fetch = originalFetch;
    api.setTokens(null, null);
  }
});

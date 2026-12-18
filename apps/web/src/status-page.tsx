import { useEffect, useState } from 'react';

type Status = 'loading' | 'connected' | 'error';

const messages: Record<Status, string> = {
  loading: 'Memeriksa koneksi…',
  connected: 'API terhubung.',
  error: 'API tidak dapat dihubungi. Periksa server lokal, lalu coba lagi.',
};

export function StatusPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);

    async function checkConnection() {
      try {
        const response = await fetch('/api/health', { signal, cache: 'no-store' });
        const body: unknown = response.ok ? await response.json() : null;
        const healthy = typeof body === 'object' && body !== null && 'status' in body && body.status === 'ok';
        if (!controller.signal.aborted) setStatus(healthy ? 'connected' : 'error');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }

    void checkConnection();
    return () => controller.abort();
  }, [attempt]);

  return (
    <main className="mx-auto w-full max-w-xl px-5 pt-16 sm:pt-24">
      <p className="mb-3 text-sm font-semibold text-ara-green">ARA Innovation</p>
      <section className="rounded-xl border border-ara-border bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Status koneksi API</h1>
        <p role="status" className="mt-4 min-h-12 leading-relaxed">{messages[status]}</p>
        <button
          className="mt-3 min-h-11 rounded-md bg-ara-green px-4 text-sm font-semibold text-white hover:bg-ara-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ara-green disabled:opacity-60"
          type="button"
          disabled={status === 'loading'}
          onClick={() => {
            setStatus('loading');
            setAttempt((value) => value + 1);
          }}
        >
          Periksa lagi
        </button>
      </section>
    </main>
  );
}

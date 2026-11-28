'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100 p-6 text-center">
        <h1 className="text-2xl font-bold">Critical Application Error</h1>
        <p className="mt-2 text-sm text-slate-400">{error.message || 'Unexpected failure'}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Reload Application
        </button>
      </body>
    </html>
  );
}

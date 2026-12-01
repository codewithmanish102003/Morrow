export default function HomePage() {
  return (
    <main style={{ maxWidth: '640px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '24px', letterSpacing: '1px' }}>MORROW ✳ NEXT.JS API</h1>
      <p style={{ color: '#555', lineHeight: 1.6 }}>
        Morrow Editorial Commerce backend is running on Next.js App Router with SQLite (<code>morrow.db</code>).
      </p>
      <p>
        Health endpoint: <a href="/api/health">/api/health</a>
      </p>
    </main>
  );
}

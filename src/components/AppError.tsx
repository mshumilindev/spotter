export function AppError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : 'Unexpected runtime error.'

  return (
    <main className="app-shell error-shell">
      <section className="screen-hero">
        <div>
          <span>Runtime guard</span>
          <h2>Something needs recovery</h2>
          <p>{message}</p>
        </div>
        <button className="primary-action hero-link" type="button" onClick={() => window.location.reload()}>
          Reload app
        </button>
      </section>
    </main>
  )
}

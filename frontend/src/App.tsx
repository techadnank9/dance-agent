export const App = () => {
  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">DanceAgent AI</p>
        <h1>Turn a YouTube dance into a live 3D performance.</h1>
        <p className="description">
          Paste a link, analyze the motion, and preview the result in a Mixamo-ready viewer.
        </p>
      </section>

      <section className="panel">
        <label className="label" htmlFor="youtubeUrl">
          YouTube URL
        </label>
        <input
          id="youtubeUrl"
          className="input"
          type="url"
          placeholder="https://www.youtube.com/watch?v=..."
        />
        <button className="button" type="button">
          Generate Dance
        </button>
      </section>
    </main>
  );
};

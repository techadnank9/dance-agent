import { useEffect, useMemo, useState } from "react";

import { fetchJob, fetchJobResult, submitDanceJob, type DanceResult, type JobRecord } from "./api";
import { DanceViewer } from "./DanceViewer";

const getJobIdFromPath = () => {
  const match = window.location.pathname.match(/^\/jobs\/([^/]+)$/);
  return match?.[1] ?? null;
};

const formatError = (error: unknown) => {
  return error instanceof Error ? error.message : "Unknown error";
};

export const App = () => {
  const initialJobId = useMemo(() => getJobIdFromPath(), []);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [job, setJob] = useState<JobRecord | null>(null);
  const [result, setResult] = useState<DanceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    if (!initialJobId) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const nextJob = await fetchJob(initialJobId);
        if (cancelled) return;
        setJob(nextJob);

        if (nextJob.status === "completed") {
          const nextResult = await fetchJobResult(initialJobId);
          if (!cancelled) {
            setResult(nextResult);
          }
        }
      } catch (nextError) {
        if (!cancelled) {
          setError(formatError(nextError));
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [initialJobId]);

  useEffect(() => {
    if (!job || job.status === "completed" || job.status === "failed") {
      return;
    }

    const intervalId = window.setInterval(async () => {
      try {
        const nextJob = await fetchJob(job.jobId);
        setJob(nextJob);

        if (nextJob.status === "completed") {
          const nextResult = await fetchJobResult(nextJob.jobId);
          setResult(nextResult);
          window.history.replaceState({}, "", `/jobs/${nextJob.jobId}`);
          window.clearInterval(intervalId);
        }

        if (nextJob.status === "failed") {
          window.clearInterval(intervalId);
        }
      } catch (nextError) {
        setError(formatError(nextError));
        window.clearInterval(intervalId);
      }
    }, 2000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [job]);

  const handleSubmit = async () => {
    setError(null);
    setResult(null);
    setIsSubmitting(true);

    try {
      const created = await submitDanceJob(youtubeUrl);
      const nextJob = await fetchJob(created.jobId);
      setJob(nextJob);
    } catch (submitError) {
      setError(formatError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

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
          value={youtubeUrl}
          onChange={(event) => setYoutubeUrl(event.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
        />
        <button className="button" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting || !youtubeUrl}>
          {isSubmitting ? "Starting..." : "Generate Dance"}
        </button>
        {job ? (
          <p className="status-line">
            Job `{job.jobId}` is currently <strong>{job.status}</strong>.
          </p>
        ) : null}
        {error ? <p className="error-text">{error}</p> : null}
      </section>

      <section className="panel panel-grid">
        <div>
          <h2 className="section-title">Agent Logs</h2>
          <div className="logs-panel">
            {job?.logs.length ? (
              job.logs.map((log, index) => (
                <p key={`${log}-${index}`} className="log-line">
                  {log}
                </p>
              ))
            ) : (
              <p className="log-line muted">Submit a job to watch the pipeline progress.</p>
            )}
          </div>
        </div>
        <div>
          <h2 className="section-title">Analysis</h2>
          {result ? (
            <div className="analysis-card">
              <p><strong>Style:</strong> {result.analysis.style}</p>
              <p><strong>Tempo:</strong> {result.analysis.tempo} BPM</p>
              <p><strong>Confidence:</strong> {Math.round(result.analysis.confidence * 100)}%</p>
              <p>{result.analysis.summary}</p>
              <p className="tags-row">{result.analysis.suggestedTags.map((tag) => `#${tag}`).join(" ")}</p>
            </div>
          ) : (
            <p className="log-line muted">Analysis will appear after the backend completes.</p>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="viewer-header">
          <div>
            <h2 className="section-title">3D Viewer</h2>
            <p className="description">
              Completed jobs render the generated motion frames here. If no Mixamo GLB is present, a fallback avatar is used.
            </p>
          </div>
          <label className="speed-control">
            <span>Speed</span>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.25"
              value={playbackRate}
              onChange={(event) => setPlaybackRate(Number(event.target.value))}
            />
            <span>{playbackRate.toFixed(2)}x</span>
          </label>
        </div>
        {result ? (
          <DanceViewer result={result} playbackRate={playbackRate} />
        ) : (
          <div className="viewer-placeholder">
            <p>Run a job to preview the generated motion data.</p>
          </div>
        )}
      </section>
    </main>
  );
};

import { Router } from "express";

import { JobQueue } from "../jobs/jobQueue.ts";
import { processDance } from "../processDance.ts";

const isValidYouTubeUrl = (value: string) => {
  try {
    const url = new URL(value);
    return (
      url.hostname === "www.youtube.com" ||
      url.hostname === "youtube.com" ||
      url.hostname === "youtu.be"
    );
  } catch {
    return false;
  }
};

export type ProcessJob = (input: { jobId: string; youtubeUrl: string }) => Promise<unknown>;

export const createProcessRouter = (jobQueue: JobQueue, runProcess: ProcessJob = processDance) => {
  const router = Router();

  router.post("/process", (req, res) => {
    const youtubeUrl = typeof req.body?.youtubeUrl === "string" ? req.body.youtubeUrl : "";

    if (!isValidYouTubeUrl(youtubeUrl)) {
      res.status(400).json({ error: "Invalid YouTube URL" });
      return;
    }

    const job = jobQueue.enqueue(youtubeUrl);
    queueMicrotask(async () => {
      jobQueue.markProcessing(job.jobId, "Analyzing dance using Kimi...");

      try {
        const result = await runProcess({ jobId: job.jobId, youtubeUrl });
        jobQueue.markCompleted(job.jobId, result, "Dance processing completed");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown processing error";
        jobQueue.markFailed(job.jobId, message, "Dance processing failed");
      }
    });

    res.status(200).json({ jobId: job.jobId, status: job.status });
  });

  return router;
};

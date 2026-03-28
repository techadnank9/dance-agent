import { Router } from "express";

import { JobQueue } from "../jobs/jobQueue.ts";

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

export const createProcessRouter = (jobQueue: JobQueue) => {
  const router = Router();

  router.post("/process", (req, res) => {
    const youtubeUrl = typeof req.body?.youtubeUrl === "string" ? req.body.youtubeUrl : "";

    if (!isValidYouTubeUrl(youtubeUrl)) {
      res.status(400).json({ error: "Invalid YouTube URL" });
      return;
    }

    const job = jobQueue.enqueue(youtubeUrl);
    res.status(200).json({ jobId: job.jobId, status: job.status });
  });

  return router;
};

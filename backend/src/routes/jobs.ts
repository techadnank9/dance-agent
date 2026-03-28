import { Router } from "express";

import { JobQueue } from "../jobs/jobQueue.ts";

export const createJobsRouter = (jobQueue: JobQueue) => {
  const router = Router();

  router.get("/jobs/:jobId", (req, res) => {
    const job = jobQueue.get(req.params.jobId);

    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }

    res.status(200).json(job);
  });

  router.get("/jobs/:jobId/result", (req, res) => {
    const job = jobQueue.get(req.params.jobId);

    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }

    if (job.status !== "completed" || !job.result) {
      res.status(409).json({
        error: "Job result is not ready",
        status: job.status,
      });
      return;
    }

    res.status(200).json(job.result);
  });

  return router;
};

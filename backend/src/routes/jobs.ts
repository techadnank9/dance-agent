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

  return router;
};

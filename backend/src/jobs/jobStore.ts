import type { JobRecord } from "../types.ts";

export class JobStore {
  #jobs = new Map<string, JobRecord>();

  save(job: JobRecord) {
    this.#jobs.set(job.jobId, job);
    return job;
  }

  get(jobId: string) {
    return this.#jobs.get(jobId) ?? null;
  }
}

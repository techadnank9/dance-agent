import { JobQueue } from "./jobs/jobQueue.ts";
import type { ProcessJob } from "./routes/process.ts";

export type PhotonConfig = {
  enabled: boolean;
  pollIntervalMs: number;
  appBaseUrl: string;
};

export type PhotonMessage = {
  chatId?: string;
  sender: string;
  text: string | null;
  isFromMe?: boolean;
};

export type PhotonWatcherEvents = {
  onDirectMessage: (message: PhotonMessage) => Promise<void>;
  onError: (error: Error) => void;
};

type PhotonSdkLike = {
  startWatching: (events: {
    onDirectMessage: (message: PhotonMessage) => Promise<void>;
    onError: (error: Error) => void;
  }) => Promise<void>;
  send: (to: string, content: string) => Promise<unknown>;
  close?: () => Promise<void>;
};

export const loadPhotonConfig = (env: NodeJS.ProcessEnv = process.env): PhotonConfig => {
  return {
    enabled: env.PHOTON_ENABLED === "true",
    pollIntervalMs: env.PHOTON_POLL_INTERVAL_MS ? Number(env.PHOTON_POLL_INTERVAL_MS) : 2000,
    appBaseUrl: env.APP_BASE_URL ?? "http://localhost:4000",
  };
};

export const extractYoutubeUrlFromText = (text: string | null | undefined) => {
  if (!text) {
    return null;
  }

  const match = text.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=[\w-]+[^\s]*|youtu\.be\/[\w-]+[^\s]*)/i);
  return match ? match[0] : null;
};

export const buildPhotonResultUrl = (appBaseUrl: string, jobId: string) => {
  return `${appBaseUrl.replace(/\/$/, "")}/jobs/${jobId}`;
};

const BOT_PREFIX = "[DanceAgent AI]";

export const createPhotonWatcherHandlers = ({
  jobQueue,
  runProcess,
  sendMessage,
  appBaseUrl,
}: {
  jobQueue: JobQueue;
  runProcess: ProcessJob;
  sendMessage: (to: string, content: string) => Promise<unknown>;
  appBaseUrl: string;
}): PhotonWatcherEvents => {
  return {
    onDirectMessage: async (message) => {
      if (message.isFromMe) {
        return;
      }

      const youtubeUrl = extractYoutubeUrlFromText(message.text);

      if (!youtubeUrl) {
        return;
      }

      const target = message.chatId ?? message.sender;
      const job = jobQueue.enqueue(youtubeUrl);
      const jobUrl = buildPhotonResultUrl(appBaseUrl, job.jobId);

      await sendMessage(target, `${BOT_PREFIX} Started job ${job.jobId}. Track it here: ${jobUrl}`);
      jobQueue.markProcessing(job.jobId, "Triggered from iMessage");

      try {
        const result = await runProcess({ jobId: job.jobId, youtubeUrl });
        jobQueue.markCompleted(job.jobId, result, "Dance processing completed");
        await sendMessage(target, `${BOT_PREFIX} Completed job ${job.jobId}. Result: ${jobUrl}`);
      } catch (error) {
        const messageText = error instanceof Error ? error.message : "Unknown processing error";
        jobQueue.markFailed(job.jobId, messageText, "Dance processing failed");
        await sendMessage(target, `${BOT_PREFIX} Job ${job.jobId} failed: ${messageText}`);
      }
    },
    onError: (error) => {
      process.stderr.write(`Photon watcher error: ${error.message}\n`);
    },
  };
};

const createPhotonSdk = async (config: PhotonConfig): Promise<PhotonSdkLike> => {
  const module = await import("@photon-ai/imessage-kit");
  const IMessageSDK = module.IMessageSDK as new (config: {
    watcher: { pollInterval: number; excludeOwnMessages: boolean };
  }) => PhotonSdkLike;

  return new IMessageSDK({
    watcher: {
      pollInterval: config.pollIntervalMs,
      excludeOwnMessages: true,
    },
  });
};

export const startPhotonWatcher = async ({
  jobQueue,
  runProcess,
  config = loadPhotonConfig(),
  sdkFactory = createPhotonSdk,
}: {
  jobQueue: JobQueue;
  runProcess: ProcessJob;
  config?: PhotonConfig;
  sdkFactory?: (config: PhotonConfig) => Promise<PhotonSdkLike>;
}) => {
  if (!config.enabled) {
    return null;
  }

  const sdk = await sdkFactory(config);
  const handlers = createPhotonWatcherHandlers({
    jobQueue,
    runProcess,
    sendMessage: (to, content) => sdk.send(to, content),
    appBaseUrl: config.appBaseUrl,
  });

  await sdk.startWatching(handlers);
  return sdk;
};

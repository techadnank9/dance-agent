import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDownloadPaths,
  parseYoutubeMetadata,
  validateYouTubeUrl,
} from "./youtube.ts";

test("validateYouTubeUrl accepts common youtube hostnames", () => {
  assert.equal(validateYouTubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), true);
  assert.equal(validateYouTubeUrl("https://youtube.com/watch?v=dQw4w9WgXcQ"), true);
  assert.equal(validateYouTubeUrl("https://youtu.be/dQw4w9WgXcQ"), true);
  assert.equal(validateYouTubeUrl("https://example.com/watch?v=dQw4w9WgXcQ"), false);
});

test("parseYoutubeMetadata extracts typed metadata from fixture output", () => {
  const fixture = JSON.stringify({
    id: "abc123",
    title: "Freestyle Dance",
    duration: 97,
    uploader: "Dance Lab",
    webpage_url: "https://www.youtube.com/watch?v=abc123",
  });

  assert.deepEqual(parseYoutubeMetadata(fixture), {
    id: "abc123",
    title: "Freestyle Dance",
    durationSeconds: 97,
    uploader: "Dance Lab",
    webpageUrl: "https://www.youtube.com/watch?v=abc123",
  });
});

test("buildDownloadPaths returns stable local paths", () => {
  const paths = buildDownloadPaths("/tmp/dance-agent/jobs/job_123", "abc123");

  assert.equal(paths.workspaceDir, "/tmp/dance-agent/jobs/job_123");
  assert.equal(paths.videoFile, "/tmp/dance-agent/jobs/job_123/abc123.mp4");
  assert.equal(paths.metadataFile, "/tmp/dance-agent/jobs/job_123/abc123.json");
});

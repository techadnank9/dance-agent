# DanceAgent AI Design

## Goal

Build a full-stack AI agent system that accepts a YouTube dance link, downloads and analyzes the dance, extracts approximate motion, animates a Mixamo-rigged character in the browser, stores dance memory in HydraDB, and returns the result through both a web UI and Photon iMessage integration.

## Product Scope

The first version prioritizes a working end-to-end system with real integrations over perfect motion fidelity. The system should:

- Accept a YouTube URL from the web app or iMessage.
- Download and inspect the source video with `yt-dlp`.
- Send metadata and prior memory context to a Dify workflow.
- Use Kimi on GMI Cloud inside the Dify workflow to infer dance style, tempo, and reasoning summary.
- Run MediaPipe Pose over extracted video frames and serialize per-frame keypoints.
- Map approximate pose landmarks to `mixamorig` bone rotations for a Mixamo GLB character.
- Save the processed dance as a memory record in HydraDB.
- Expose live processing status over polling and WebSockets.
- Render the final animation in a React + Three.js frontend.
- Reply back through Photon iMessage with the result URL.

## Architecture

The system uses a Dify-centric orchestration approach. Dify owns the reasoning workflow for classifying the dance and synthesizing structured metadata, while the Node.js backend owns all media access, pose extraction, persistence, status tracking, and external interface delivery.

### Backend Responsibilities

The Express backend serves as the integration bridge for every non-LLM concern:

- REST API for job submission and result retrieval.
- WebSocket server for real-time job status updates.
- `yt-dlp` and `ffmpeg` execution for video ingestion and frame extraction.
- MediaPipe Pose execution for pose keypoint extraction.
- Motion conversion from pose landmarks to Mixamo-compatible skeleton transforms.
- HydraDB integration for dance-memory persistence and similarity lookup.
- Dify client for workflow execution.
- Photon iMessage listener and reply handler.
- Static hosting for exported animation JSON and generated media artifacts.

### Frontend Responsibilities

The React app is a thin client focused on:

- YouTube URL submission.
- Displaying agent-like progress logs and job state.
- Opening a WebSocket connection for live updates.
- Rendering the Mixamo GLB inside a Three.js scene.
- Applying animation frames to skeleton bones at a controllable playback rate.
- Replaying prior saved dances and future memory-based suggestions.

### Dify Responsibilities

The Dify workflow is the orchestration layer for dance analysis. It receives sanitized video metadata and optional similar-memory context from the backend, then prompts Kimi through GMI Cloud to return strict JSON that includes:

- `style`
- `tempo`
- `confidence`
- `summary`
- `suggestedTags`

The backend validates the workflow response before using it in downstream storage or UI rendering.

## Data Flow

1. A user sends a YouTube URL through the web UI or Photon iMessage.
2. The backend creates a job record and returns a `jobId`.
3. The frontend begins polling and subscribes to WebSocket updates.
4. The backend downloads the video and extracts metadata.
5. The backend optionally queries HydraDB for similar prior dances.
6. The backend calls the Dify workflow, which uses Kimi through GMI Cloud.
7. The backend extracts frames and runs MediaPipe Pose.
8. The backend converts pose landmarks into approximate Mixamo bone rotations.
9. The backend writes the final record to HydraDB.
10. The backend publishes result assets and marks the job complete.
11. The frontend loads the animation and plays it on the GLB character.
12. Photon sends the result URL back to the originating iMessage thread when applicable.

## Contracts

### REST API

`POST /process`

Request:

```json
{
  "youtubeUrl": "https://www.youtube.com/watch?v=..."
}
```

Response:

```json
{
  "jobId": "job_123",
  "status": "queued"
}
```

`GET /jobs/:jobId`

Response:

```json
{
  "jobId": "job_123",
  "status": "extracting_pose",
  "progress": 65,
  "logs": [
    "Analyzing dance using Kimi...",
    "Extracting pose..."
  ]
}
```

`GET /jobs/:jobId/result`

Response:

```json
{
  "jobId": "job_123",
  "youtubeUrl": "https://www.youtube.com/watch?v=...",
  "videoMeta": {
    "title": "Example Dance",
    "durationSeconds": 18
  },
  "analysis": {
    "style": "hip-hop",
    "tempo": 122,
    "confidence": 0.88,
    "summary": "Fast upper-body driven routine."
  },
  "animation": {
    "fps": 24,
    "frames": []
  },
  "memoryId": "mem_123",
  "resultUrl": "/jobs/job_123/result"
}
```

### WebSocket Events

```json
{
  "type": "job:update",
  "jobId": "job_123",
  "status": "saving_memory",
  "message": "Saving memory to HydraDB...",
  "progress": 90
}
```

### Pose Data

```json
{
  "frames": [
    {
      "timestampMs": 0,
      "keypoints": [
        { "x": 0.1, "y": 0.2, "z": -0.1, "visibility": 0.9 }
      ]
    }
  ]
}
```

### Motion Data

```json
{
  "fps": 24,
  "frames": [
    {
      "mixamorigHips": { "rotation": [0, 0, 0] },
      "mixamorigSpine": { "rotation": [0.1, 0, 0] }
    }
  ]
}
```

## Persistence Design

HydraDB stores one memory document per processed dance:

```json
{
  "youtubeUrl": "https://www.youtube.com/watch?v=...",
  "source": "web",
  "style": "hip-hop",
  "tempo": 122,
  "summary": "Fast upper-body driven routine.",
  "tags": ["hip-hop", "fast", "urban"],
  "motionData": {},
  "videoMeta": {},
  "createdAt": "2026-03-28T00:00:00.000Z"
}
```

The backend should also support `getSimilarDance(query)` by forwarding a search query to HydraDB and normalizing returned memories into a frontend-safe format.

## Failure Handling

The job system should expose stage-specific failure states:

- `download_failed`
- `analysis_failed`
- `pose_failed`
- `mapping_failed`
- `memory_failed`
- `reply_failed`

Each failure should capture:

- human-readable message
- raw error detail for server logs
- last successful stage
- safe client-facing status

Photon replies should degrade gracefully: if a job completes but the reply cannot be sent, the system should preserve the completed result and mark only the message delivery stage as failed.

## Testing Strategy

The system should be covered by:

- backend route tests for job creation and retrieval
- integration tests for Dify response parsing and HydraDB persistence
- motion-mapping unit tests that verify landmark-to-bone conversion shape
- frontend tests for URL submission, live log rendering, and viewer state transitions
- one sample-video end-to-end pipeline test for a stable local verification path

## Provisioning Plan

The implementation must include a runbook covering:

- Dify app and workflow creation
- GMI Cloud API key configuration for Kimi
- HydraDB project and collection setup
- Photon iMessage Kit listener setup and credential placement
- `yt-dlp` and `ffmpeg` installation
- backend and frontend environment variables
- local boot commands and smoke-test steps

## Key Tradeoffs

- Real integrations are prioritized over offline fallback behavior.
- Motion quality can be approximate as long as playback is coherent and visible.
- Dify owns reasoning orchestration, but not binary-media processing.
- The first version uses a single backend process with an in-process async queue to keep setup manageable while still supporting polling and WebSockets.

# DanceAgent AI Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a full-stack DanceAgent AI system that processes YouTube dance videos through real Dify, GMI Cloud, HydraDB, MediaPipe, and Photon integrations, then renders the resulting animation in a React + Three.js frontend.

**Architecture:** A TypeScript Express backend handles jobs, media ingestion, pose extraction, motion mapping, persistence, and external adapters. A Dify workflow orchestrates the reasoning step through Kimi on GMI Cloud. A React frontend submits jobs, receives live updates, and plays a Mixamo-targeted animation. The system uses an in-process async job queue with polling and WebSocket updates.

**Tech Stack:** Node.js, Express, TypeScript, ws or Socket.IO, React, Vite, Three.js, @react-three/fiber, @react-three/drei, MediaPipe Pose, HydraDB SDK or HTTP API, Dify API, Photon iMessage Kit, `yt-dlp`, `ffmpeg`, Vitest, Testing Library.

---

### Task 1: Initialize Repository Structure

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/src/server.ts`
- Create: `backend/src/config.ts`
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/styles.css`
- Create: `.gitignore`
- Create: `README.md`

**Step 1: Write the failing test**

Create a backend smoke test file at `backend/src/server.test.ts` that imports the server app factory and expects it to expose a health route returning `200`.

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- server.test.ts`
Expected: FAIL because the backend app and test tooling do not exist yet.

**Step 3: Write minimal implementation**

Create the initial backend and frontend scaffolds, including a health route in the backend and a minimal React app shell in the frontend.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- server.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add .
git commit -m "chore: scaffold dance agent apps"
```

### Task 2: Build Job Domain And Polling API

**Files:**
- Create: `backend/src/types.ts`
- Create: `backend/src/jobs/jobStore.ts`
- Create: `backend/src/jobs/jobQueue.ts`
- Modify: `backend/src/server.ts`
- Create: `backend/src/routes/process.ts`
- Create: `backend/src/routes/jobs.ts`
- Test: `backend/src/routes/process.test.ts`

**Step 1: Write the failing test**

Write tests that:

- `POST /process` returns a `jobId` and `queued` status
- `GET /jobs/:jobId` returns the stored job
- invalid YouTube URLs are rejected with `400`

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- process.test.ts`
Expected: FAIL because process and job routes do not exist yet.

**Step 3: Write minimal implementation**

Add typed job records, an in-memory queue/store for v1, and process/job routes that create and fetch jobs.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- process.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: add job queue and polling api"
```

### Task 3: Add WebSocket Job Updates

**Files:**
- Create: `backend/src/ws.ts`
- Modify: `backend/src/server.ts`
- Modify: `backend/src/jobs/jobQueue.ts`
- Test: `backend/src/ws.test.ts`

**Step 1: Write the failing test**

Write a test that starts the server, opens a WebSocket connection, triggers a job state transition, and expects a `job:update` event.

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- ws.test.ts`
Expected: FAIL because no socket update mechanism exists yet.

**Step 3: Write minimal implementation**

Add a WebSocket broadcaster that emits structured job events on state/log changes.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- ws.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: stream job status updates over websockets"
```

### Task 4: Implement YouTube Download And Metadata Extraction

**Files:**
- Create: `backend/src/processDance.ts`
- Create: `backend/src/services/youtube.ts`
- Create: `backend/src/services/files.ts`
- Modify: `backend/src/jobs/jobQueue.ts`
- Test: `backend/src/services/youtube.test.ts`

**Step 1: Write the failing test**

Write tests that verify the YouTube service:

- validates a URL shape
- parses metadata command output
- returns local file paths for downloaded assets

Use fixture command output for unit testing.

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- youtube.test.ts`
Expected: FAIL because the service does not exist.

**Step 3: Write minimal implementation**

Wrap `yt-dlp` in a service that:

- probes metadata
- downloads the target video
- stores outputs under a job-specific workspace directory

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- youtube.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: add youtube ingestion pipeline"
```

### Task 5: Implement Dify And GMI Cloud Analysis

**Files:**
- Create: `backend/src/dify.ts`
- Create: `backend/src/services/gmi.ts`
- Create: `backend/src/services/analysisSchema.ts`
- Modify: `backend/src/processDance.ts`
- Test: `backend/src/dify.test.ts`

**Step 1: Write the failing test**

Write tests that verify:

- Dify request payload includes video metadata and similar-memory context
- analysis JSON is schema-validated
- malformed analysis responses are rejected

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- dify.test.ts`
Expected: FAIL because no analysis adapter exists.

**Step 3: Write minimal implementation**

Implement:

- a Dify client that triggers the workflow
- a GMI configuration module for Kimi model metadata
- strict validation for the returned analysis object

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- dify.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: integrate dify workflow for dance analysis"
```

### Task 6: Implement HydraDB Memory Storage

**Files:**
- Create: `backend/src/hydra.ts`
- Modify: `backend/src/processDance.ts`
- Test: `backend/src/hydra.test.ts`

**Step 1: Write the failing test**

Write tests for:

- `saveDanceMemory`
- `getSimilarDance`
- normalization of HydraDB result payloads

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- hydra.test.ts`
Expected: FAIL because the Hydra adapter does not exist.

**Step 3: Write minimal implementation**

Implement real HydraDB calls with typed helpers:

- `saveDanceMemory({ youtubeUrl, style, tempo, motionData })`
- `getSimilarDance(query)`

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- hydra.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: add hydradb dance memory integration"
```

### Task 7: Add MediaPipe Pose Extraction

**Files:**
- Create: `backend/src/pose.ts`
- Create: `backend/src/services/frames.ts`
- Modify: `backend/src/processDance.ts`
- Test: `backend/src/pose.test.ts`

**Step 1: Write the failing test**

Write tests that verify:

- extracted pose payload contains `frames`
- each frame contains normalized keypoints
- empty or unreadable frame sets raise a typed error

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- pose.test.ts`
Expected: FAIL because pose extraction is not implemented.

**Step 3: Write minimal implementation**

Add frame extraction with `ffmpeg` and MediaPipe Pose processing that serializes per-frame landmarks into the backend pose format.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- pose.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: extract pose landmarks from video frames"
```

### Task 8: Map Pose To Mixamo Motion

**Files:**
- Create: `backend/src/services/motionMapping.ts`
- Modify: `backend/src/processDance.ts`
- Test: `backend/src/services/motionMapping.test.ts`

**Step 1: Write the failing test**

Write tests that verify:

- motion output preserves frame count
- output includes expected `mixamorig` targets
- missing landmarks degrade to neutral rotations instead of crashing

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- motionMapping.test.ts`
Expected: FAIL because motion mapping does not exist.

**Step 3: Write minimal implementation**

Implement approximate landmark-to-bone rotation mapping for key upper-body and hip chains.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- motionMapping.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: map pose landmarks to mixamo skeleton motion"
```

### Task 9: Complete The End-To-End Processing Pipeline

**Files:**
- Modify: `backend/src/processDance.ts`
- Modify: `backend/src/jobs/jobQueue.ts`
- Modify: `backend/src/routes/jobs.ts`
- Create: `backend/src/routes/result.ts`
- Test: `backend/src/processDance.test.ts`

**Step 1: Write the failing test**

Write an integration-style pipeline test using a stable local sample fixture that verifies:

- job state transitions occur in order
- final result includes analysis, animation, and memory id
- logs include the required agent messages

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- processDance.test.ts`
Expected: FAIL because the stages are not connected yet.

**Step 3: Write minimal implementation**

Connect the full pipeline from job creation to result publishing with structured stage updates and artifact storage.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- processDance.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: connect end-to-end dance processing pipeline"
```

### Task 10: Add Photon iMessage Integration

**Files:**
- Create: `backend/src/imessage.ts`
- Create: `backend/src/routes/photonWebhook.ts`
- Modify: `backend/src/server.ts`
- Test: `backend/src/imessage.test.ts`

**Step 1: Write the failing test**

Write tests that verify:

- an incoming Photon message containing a YouTube URL triggers job creation
- completion causes a result URL reply attempt
- malformed messages are ignored safely

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- imessage.test.ts`
Expected: FAIL because Photon integration does not exist.

**Step 3: Write minimal implementation**

Implement the Photon listener/webhook adapter and reply sender using the same pipeline entrypoint as web jobs.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- imessage.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend/src
git commit -m "feat: trigger dance jobs from imessage"
```

### Task 11: Build Frontend Submission And Live Logs

**Files:**
- Create: `frontend/src/api.ts`
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/components/LogsPanel.tsx`
- Create: `frontend/src/components/JobStatus.tsx`
- Test: `frontend/src/App.test.tsx`

**Step 1: Write the failing test**

Write tests that verify:

- URL submission calls the backend
- logs render incoming status text
- completed jobs transition the UI into result mode

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test -- App.test.tsx`
Expected: FAIL because the UI behavior is not implemented.

**Step 3: Write minimal implementation**

Add the main UI with:

- input field
- generate button
- logs panel
- job status display

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test -- App.test.tsx`
Expected: PASS.

**Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat: add dance job submission ui"
```

### Task 12: Build Three.js Dance Viewer

**Files:**
- Create: `frontend/src/DanceViewer.tsx`
- Create: `frontend/src/hooks/useDanceAnimation.ts`
- Create: `frontend/public/character.glb`
- Modify: `frontend/src/App.tsx`
- Test: `frontend/src/DanceViewer.test.tsx`

**Step 1: Write the failing test**

Write tests that verify:

- animation data is fetched after job completion
- frame playback loops
- speed control changes the playback rate

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test -- DanceViewer.test.tsx`
Expected: FAIL because the viewer and playback logic do not exist.

**Step 3: Write minimal implementation**

Implement the Three.js viewer with GLTF loading and per-frame bone rotation application for the Mixamo skeleton.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test -- DanceViewer.test.tsx`
Expected: PASS.

**Step 5: Commit**

```bash
git add frontend
git commit -m "feat: render mixamo dance playback in threejs"
```

### Task 13: Add Replay And Memory Suggestions

**Files:**
- Modify: `backend/src/routes/jobs.ts`
- Create: `backend/src/routes/memories.ts`
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/components/MemorySuggestions.tsx`
- Test: `backend/src/routes/memories.test.ts`
- Test: `frontend/src/components/MemorySuggestions.test.tsx`

**Step 1: Write the failing test**

Write tests that verify:

- similar memories can be fetched by query
- the frontend renders suggestion cards
- selecting a suggestion loads a saved dance result

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- memories.test.ts`
Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test -- MemorySuggestions.test.tsx`
Expected: FAIL because replay and suggestions are not implemented.

**Step 3: Write minimal implementation**

Expose a memories API backed by HydraDB similarity lookup and render saved dance suggestions in the UI.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- memories.test.ts`
Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test -- MemorySuggestions.test.tsx`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend frontend
git commit -m "feat: add dance replay and memory suggestions"
```

### Task 14: Add Export Output Support

**Files:**
- Create: `backend/src/services/export.ts`
- Modify: `backend/src/processDance.ts`
- Modify: `frontend/src/App.tsx`
- Test: `backend/src/services/export.test.ts`

**Step 1: Write the failing test**

Write tests that verify:

- an export command is generated for completed jobs
- export artifacts are attached to the result payload

**Step 2: Run test to verify it fails**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- export.test.ts`
Expected: FAIL because export support does not exist.

**Step 3: Write minimal implementation**

Add optional GIF or video export generation using saved animation frames and make the generated URL visible in the UI.

**Step 4: Run test to verify it passes**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test -- export.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add backend frontend
git commit -m "feat: export generated dance results"
```

### Task 15: Add Provisioning Runbook And Environment Setup

**Files:**
- Create: `.env.example`
- Create: `docs/provisioning.md`
- Modify: `README.md`
- Test: manual verification checklist in `docs/provisioning.md`

**Step 1: Write the failing test**

Write a manual checklist section that can only pass once:

- required environment variables are documented
- external setup steps are explicit
- smoke test instructions work end-to-end

**Step 2: Run test to verify it fails**

Run: Read the docs and verify the missing setup details are not yet present.
Expected: FAIL because the provisioning guide is incomplete.

**Step 3: Write minimal implementation**

Document exact provisioning and runtime setup for:

- Dify
- GMI Cloud Kimi
- HydraDB
- Photon
- `yt-dlp`
- `ffmpeg`
- frontend/backend startup

**Step 4: Run test to verify it passes**

Run: Follow the manual checklist line by line.
Expected: PASS.

**Step 5: Commit**

```bash
git add .env.example docs/provisioning.md README.md
git commit -m "docs: add provisioning guide for real integrations"
```

### Task 16: Final Verification

**Files:**
- Verify all files created above

**Step 1: Run backend tests**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm test`
Expected: PASS.

**Step 2: Run frontend tests**

Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm test`
Expected: PASS.

**Step 3: Run production builds**

Run: `cd /Users/adnan/Documents/dance-agent/backend && npm run build`
Run: `cd /Users/adnan/Documents/dance-agent/frontend && npm run build`
Expected: PASS.

**Step 4: Run local smoke test**

Run the backend and frontend with real environment variables, submit a known YouTube dance URL, and verify:

- job creation
- live logs
- completed animation
- HydraDB memory write
- Photon reply path for iMessage-originated jobs

**Step 5: Commit**

```bash
git add .
git commit -m "chore: verify dance agent end-to-end"
```

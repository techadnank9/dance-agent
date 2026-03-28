# DanceAgent AI

DanceAgent AI is a full-stack AI agent that turns a YouTube dance into a 3D Mixamo-style animation, stores it as memory, and can reply over web and iMessage.

## Layout

- `backend/` - TypeScript runtime, job queue, ingestion, pose analysis, HydraDB, Dify, and Photon integration
- `frontend/` - React + Three.js viewer and job submission UI
- `docs/plans/` - design and implementation plans

## Development

- Backend test: `cd backend && npm test -- src/server.test.ts`
- Backend dev: `cd backend && npm run dev`
- Frontend dev: `cd frontend && npm run dev`

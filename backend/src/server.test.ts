import assert from "node:assert/strict";
import test from "node:test";
import httpMocks from "node-mocks-http";

import { createApp } from "./server.ts";

test("createApp serves health route", async () => {
  const app = createApp();
  const req = httpMocks.createRequest({
    method: "GET",
    url: "/health",
  });
  const res = httpMocks.createResponse();

  app(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.getHeader("content-type"), "application/json");
  assert.deepEqual(res._getJSONData(), { ok: true });
});

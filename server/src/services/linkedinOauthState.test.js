import test, { mock } from "node:test";
import assert from "node:assert/strict";
import LinkedInOAuthState from "../models/LinkedInOAuthState.js";
import { issueState, consumeState } from "./linkedinOauthState.js";
import { escapeCommentary } from "./linkedinService.js";

// In-memory stand-in for the two model calls, so no database is needed.
const rows = new Map();
mock.method(LinkedInOAuthState, "create", async (doc) => rows.set(doc.stateHash, doc));
mock.method(LinkedInOAuthState, "findOneAndDelete", async ({ stateHash, expiresAt }) => {
  const row = rows.get(stateHash);
  if (!row || row.expiresAt <= expiresAt.$gt) return null;
  rows.delete(stateHash);
  return row;
});

const FOUNDER = "507f1f77bcf86cd799439011";

test("valid state returns the founder who started the flow, once", async () => {
  const state = await issueState(FOUNDER);
  assert.equal(await consumeState(state, state), FOUNDER);
  assert.equal(await consumeState(state, state), null, "reused state");
});

test("forged state is rejected, including a bare founder id", async () => {
  assert.equal(await consumeState(FOUNDER, FOUNDER), null);
  assert.equal(await consumeState("made-up", "made-up"), null);
});

test("state from another browser (cookie missing or different) is rejected", async () => {
  const state = await issueState(FOUNDER);
  assert.equal(await consumeState(state, undefined), null);
  assert.equal(await consumeState(state, "other"), null);
});

test("expired state is rejected", async () => {
  const state = await issueState(FOUNDER);
  for (const row of rows.values()) row.expiresAt = new Date(Date.now() - 1000);
  assert.equal(await consumeState(state, state), null);
});

test("commentary escapes reserved characters but keeps hashtags", () => {
  assert.equal(escapeCommentary("Beta (v2) is_live [now] #launch # 1"), "Beta \\(v2\\) is\\_live \\[now\\] #launch \\# 1");
});

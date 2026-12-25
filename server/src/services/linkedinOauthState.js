import crypto from "crypto";
import LinkedInOAuthState from "../models/LinkedInOAuthState.js";

export const STATE_TTL_MS = 10 * 60 * 1000;
export const STATE_COOKIE = "li_oauth_state";

/** Options shared by res.cookie and res.clearCookie. Lax so it survives the redirect back from LinkedIn. */
export const stateCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/integrations/linkedin",
});

const hash = (state) => crypto.createHash("sha256").update(state).digest("hex");

export async function issueState(founderId) {
  const state = crypto.randomBytes(32).toString("base64url");
  await LinkedInOAuthState.create({
    stateHash: hash(state),
    founderId,
    expiresAt: new Date(Date.now() + STATE_TTL_MS),
  });
  return state;
}

/**
 * Returns the founder id that started the flow, or null. The state must match the
 * cookie set in the same browser, be unexpired, and not have been used before.
 */
export async function consumeState(state, cookieState) {
  if (typeof state !== "string" || !state || state !== cookieState) return null;
  // Atomic delete: of two concurrent callbacks, only one gets the row.
  const row = await LinkedInOAuthState.findOneAndDelete({
    stateHash: hash(state),
    expiresAt: { $gt: new Date() },
  });
  return row ? String(row.founderId) : null;
}

import mongoose from "mongoose";

/** One pending LinkedIn OAuth flow. Deleted on first use; expired rows are swept by the TTL index. */
const linkedInOAuthStateSchema = new mongoose.Schema({
  stateHash: { type: String, required: true, unique: true },
  founderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

const LinkedInOAuthState =
  mongoose.models.LinkedInOAuthState ||
  mongoose.model("LinkedInOAuthState", linkedInOAuthStateSchema);

export default LinkedInOAuthState;

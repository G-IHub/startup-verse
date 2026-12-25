import { Router } from "express";
import asyncHandler from "../utils/asyncHandler.js";
import requireAuth from "../middleware/requireAuth.js";
import requireSelfOrAdmin from "../middleware/requireSelfOrAdmin.js";
import {
  listIntegrations,
  connectGmail,
  disconnectGmail,
  sendOutreachEmail,
  sendOutreachSequence,
  getEmailHistory,
  connectWhatsApp,
  disconnectWhatsApp,
  sendWhatsAppOutreach,
  connectSocial,
  disconnectSocial,
  linkedInOAuthStart,
  linkedInOAuthCallback,
  postToLinkedIn,
  disconnectLinkedIn,
} from "../controllers/integrations.controller.js";

const integrationsRouter = Router();
// Every founder-scoped route: the founder themselves or an admin. requireAuth alone
// only proves someone is logged in, not that :founderId is theirs.
const ownerOnly = [requireAuth, requireSelfOrAdmin("founderId")];

integrationsRouter.get("/founders/:founderId/integrations", ownerOnly, asyncHandler(listIntegrations));
integrationsRouter.post("/founders/:founderId/integrations/gmail/connect", ownerOnly, asyncHandler(connectGmail));
integrationsRouter.delete("/founders/:founderId/integrations/gmail", ownerOnly, asyncHandler(disconnectGmail));
integrationsRouter.post("/founders/:founderId/integrations/email/send", ownerOnly, asyncHandler(sendOutreachEmail));
integrationsRouter.post("/founders/:founderId/integrations/email/sequence", ownerOnly, asyncHandler(sendOutreachSequence));
integrationsRouter.get("/founders/:founderId/integrations/email/history", ownerOnly, asyncHandler(getEmailHistory));

// WhatsApp
integrationsRouter.post("/founders/:founderId/integrations/whatsapp/connect", ownerOnly, asyncHandler(connectWhatsApp));
integrationsRouter.delete("/founders/:founderId/integrations/whatsapp", ownerOnly, asyncHandler(disconnectWhatsApp));
integrationsRouter.post("/founders/:founderId/integrations/whatsapp/send", ownerOnly, asyncHandler(sendWhatsAppOutreach));

// Social profiles (Instagram, Facebook) — manual / copy mode
integrationsRouter.post("/founders/:founderId/integrations/social/connect", ownerOnly, asyncHandler(connectSocial));
integrationsRouter.delete("/founders/:founderId/integrations/social/:type", ownerOnly, asyncHandler(disconnectSocial));

// LinkedIn — real OAuth posting
integrationsRouter.get("/founders/:founderId/integrations/linkedin/oauth/start", ownerOnly, asyncHandler(linkedInOAuthStart));
integrationsRouter.get("/integrations/linkedin/oauth/callback", asyncHandler(linkedInOAuthCallback));
integrationsRouter.post("/founders/:founderId/integrations/linkedin/post", ownerOnly, asyncHandler(postToLinkedIn));
integrationsRouter.delete("/founders/:founderId/integrations/linkedin", ownerOnly, asyncHandler(disconnectLinkedIn));

export default integrationsRouter;

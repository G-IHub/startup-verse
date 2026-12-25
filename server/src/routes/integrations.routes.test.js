import test, { after, before } from "node:test";
import assert from "node:assert/strict";

// config/env.js refuses to load without these; nothing here connects to a database.
Object.assign(process.env, {
  NODE_ENV: "test",
  PORT: "5999",
  CORS_ORIGIN: "http://localhost:5173",
  JWT_SECRET: "test-only-secret",
  JWT_EXPIRES_IN: "1h",
  MONGODB_CONNECTION_URI: "mongodb://127.0.0.1:1/unused",
});

const { default: express } = await import("express");
const { default: request } = await import("supertest");
const { default: router } = await import("./integrations.routes.js");
const { default: calendlyRouter } = await import("./calendly.routes.js");
const { signAuthToken } = await import("../config/jwt.js");

const OWNER = "507f1f77bcf86cd799439011";
const INTRUDER = "507f1f77bcf86cd799439012";

const app = express();
app.use(express.json());
app.use(router);
app.use(calendlyRouter);

// Read the routes off the router so a newly added one is covered automatically.
const routes = [...router.stack, ...calendlyRouter.stack]
  .filter((l) => l.route?.path.startsWith("/founders/:founderId"))
  .map((l) => ({
    method: Object.keys(l.route.methods)[0],
    path: l.route.path.replace(":founderId", OWNER).replace(":type", "facebook"),
  }));

const bearer = (userId, isAdmin = false) => `Bearer ${signAuthToken({ userId, role: "founder", isAdmin })}`;

let server;
before(() => { server = app.listen(0); });
after(() => server.close());

test("every founder route rejects another logged-in user with 403", async () => {
  assert.ok(routes.length >= 16, `only found ${routes.length} routes`);
  for (const { method, path } of routes) {
    const res = await request(server)[method](path).set("Authorization", bearer(INTRUDER)).send({});
    assert.equal(res.status, 403, `${method.toUpperCase()} ${path}`);
  }
});

test("every founder route rejects a logged-out caller with 401", async () => {
  for (const { method, path } of routes) {
    const res = await request(server)[method](path).send({});
    assert.equal(res.status, 401, `${method.toUpperCase()} ${path}`);
  }
});

// An empty body makes this handler answer 400 before touching the database,
// which shows the request got past the ownership check.
test("the founder and an admin get through", async () => {
  const path = `/founders/${OWNER}/integrations/linkedin/post`;
  for (const auth of [bearer(OWNER), bearer(INTRUDER, true)]) {
    const res = await request(server).post(path).set("Authorization", auth).send({});
    assert.equal(res.status, 400);
  }
});

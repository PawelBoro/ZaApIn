const express = require("express");
const path = require("path");

const helmet = require("helmet");
const negotiation = require("./middleware/negotiation");
const { apiNotFound, errorHandler } = require("./middleware/errors");
const authRouter = require("./routes/auth");
const seriesRouter = require("./routes/series");
const sensorsRouter = require("./routes/sensors");
const measurementsRouter = require("./routes/measurements");

const app = express();
// Render puts one proxy in front of the app. Trust exactly that one hop, so
// req.ip is the client from X-Forwarded-For and req.protocol is "https".
app.set("trust proxy", 1);
app.use(helmet());

/*
Frontend: the built Vue app (run `npm run build` in frontend/ first).
Serves index.html for "/" and the hashed files from dist/assets.
*/
const frontendDist = path.join(__dirname, "..", "..", "frontend", "dist");
app.use(express.static(frontendDist));

/*
Trasowanie
 */
app.use("/api", negotiation);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/series", seriesRouter);
app.use("/api/sensors", sensorsRouter);
app.use("/api/measurements", measurementsRouter);

// Unknown /api paths get a 404 Problem Details response. This must come
// before the SPA fallback, otherwise API clients would receive index.html.
app.use("/api", apiNotFound);

// SPA fallback: any other GET that is not a file (e.g. /admin after a page
// refresh) gets index.html, and Vue Router picks the view from the URL.
// Paths with a file extension (e.g. /assets/old.js) are missing files,
// so they fall through to the 404 below instead of getting HTML.
app.get("/{*path}", (req, res, next) => {
  if (path.extname(req.path)) {
    return next();
  }
  res.sendFile(path.join(frontendDist, "index.html"));
});

// Anything else (e.g. POST /something outside /api).
app.use((req, res) => {
  res.status(404).send("Not Found");
});

app.use(errorHandler);

module.exports = app;

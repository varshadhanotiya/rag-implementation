import express, { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { config } from "./config.js";
import { ingestRouter } from "./routes/ingest.js";
import { queryRouter } from "./routes/query.js";
import { healthRouter } from "./routes/health.js";

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  const start = performance.now();
  res.on("finish", () => {
    const duration = Math.round(performance.now() - start);
    console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });
  next();
});

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "beem-rag-microservice",
    endpoints: ["POST /ingest", "POST /query", "GET /health"]
  });
});

app.use("/ingest", ingestRouter);
app.use("/query", queryRouter);
app.use("/health", healthRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Invalid request body.",
      details: err.issues
    });
  }

  const message = err instanceof Error ? err.message : "Unexpected server error.";
  return res.status(500).json({ error: message });
});

app.listen(config.port, () => {
  console.log(`Server started on http://localhost:${config.port}`);
});

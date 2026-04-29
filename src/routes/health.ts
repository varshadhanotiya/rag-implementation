import { Router } from "express";
import { vectorStore } from "../store.js";

const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  res.status(200).json({
    status: "ok",
    documents: vectorStore.count()
  });
});

export { healthRouter };

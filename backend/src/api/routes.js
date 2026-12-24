import express from "express";
import authRoutes from "./auth/routes/auth.routes.js";
import questionRoutes from "./question/routes/question.routes.js";
import answerRoutes from "./answer/routes/answer.routes.js";
import ragRoutes from "./rag/routes/rag.routes.js";
import { authenticateUser } from "../middleware/authentication.js";

export const mainRouter = express.Router();

mainRouter.use("/auth", authRoutes);
mainRouter.use("/questions", authenticateUser, questionRoutes);
mainRouter.use("/answers", authenticateUser, answerRoutes);
mainRouter.use("/rag", authenticateUser, ragRoutes);

import express from "express";
import { createAnswerValidation } from "../validations/answer.validation.js";
import { createAnswerController } from "../controller/answer.controller.js";

const router = express.Router();

router.post("/", createAnswerValidation, createAnswerController);

export default router;

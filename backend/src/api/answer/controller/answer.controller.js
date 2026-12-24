import { StatusCodes } from "http-status-codes";
import { createAnswerService } from "../service/answer.service.js";

export const createAnswerController = async (req, res) => {
  const { questionId, content } = req.body;

  const answer = await createAnswerService({
    userId: req.user.id,
    questionId,
    content,
  });

  res.status(StatusCodes.CREATED).json({
    success: true,
    message: "Answer posted successfully",
    data: answer,
  });
};

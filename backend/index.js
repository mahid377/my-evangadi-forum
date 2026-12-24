import "dotenv/config";
import express from "express";
import cors from "cors";
import { db } from "./db/config.js";
import { errorHandler } from "./src/middleware/error-handler.js";


const app = express();
const port = process.env.PORT || 3777;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date() });
});

import { mainRouter } from "./src/api/routes.js";

app.use("/api", mainRouter);
app.use(errorHandler);

const startServer = async () => {
  try {
    const connection = await db.getConnection();
    console.log("Database connection established successfully.");
    connection.release();

    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error(
      "Failed to connect to the database. Server not started.",
      error.message,
    );
    process.exit(1);
  }
};

startServer();

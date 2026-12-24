import dotenv from "dotenv";
dotenv.config();
import mysql from "mysql2/promise";

// Connection pool: 
export const db = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "evangadi_forum",
});

// SQL run helper function
export const safeExecute = async (sql, params = []) => {
  const [result] = await db.execute(sql, params);
  return result;
};

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { safeExecute } from "../../../../db/config.js";
import {
  BadRequestError,
  UnauthenticatedError,
} from "../../../utils/errors/index.js";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required");
}

const normalizeEmail = (email) => email.trim().toLowerCase();

export const registerService = async ({
  firstName,
  lastName,
  email,
  password,
}) => {
  const normalizedEmail = normalizeEmail(email);

  const existing = await safeExecute(
    "SELECT user_id FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail],
  );
  if (existing.length > 0) {
    throw new BadRequestError("User already exists with this email.");
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const result = await safeExecute(
    "INSERT INTO users (first_name, last_name, email, password_hash) VALUES (?, ?, ?, ?)",
    [firstName, lastName, normalizedEmail, passwordHash],
  );

  return { id: result.insertId, firstName, lastName, email: normalizedEmail };
};

export const loginService = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);

  // 1. ተጠቃሚውን በ email ፈልግ
  const rows = await safeExecute(
    "SELECT user_id, first_name, last_name, email, password_hash FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail],
  );
  if (rows.length === 0) {
    throw new UnauthenticatedError("Invalid email or password");
  }

  // 2. ፓስወርዱን ከተቀመጠው hash ጋር አወዳድር
  const user = rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new UnauthenticatedError("Invalid email or password");
  }

  // 3. token create (payload: id + firstName + lastName)
  const payload = {
    id: user.user_id,
    firstName: user.first_name,
    lastName: user.last_name,
  };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  return {
    user: {
      id: user.user_id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
    },
    token,
  };
};

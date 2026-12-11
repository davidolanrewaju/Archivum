import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { v4 as uuid } from "uuid";
import express, { type Request, type Response } from "express";

import { createUserSchema, loginUserSchema } from "../schema/userSchema.js";
import { authRepository } from "../repositories/authRepository.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;

router.post("/register", async (req: Request, res: Response) => {
  try {
    const parsedInput = createUserSchema.safeParse(req.body);
    if (!parsedInput.success) {
      return res.status(400).json({
        status: 400,
        message: "Validation failed",
        errors: parsedInput.error.issues.map(({ path, message }) => ({
          field: path.join("."),
          message,
        })),
      });
    }

    const { password, ...userFields } = parsedInput.data;
    const password_hash = await bcrypt.hash(password, 10);
    const userId = uuid();

    const createdUser = await authRepository.create({
      id: userId,
      ...userFields,
      password_hash,
    });

    return res.status(201).json({ status: 201, data: createdUser });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ status: 500, message: "Failed to create user" });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const parsedInput = loginUserSchema.safeParse(req.body);
    if (!parsedInput.success) {
      return res.status(400).json({
        status: 400,
        message: "Validation failed",
        errors: parsedInput.error.issues.map(({ path, message }) => ({
          field: path.join("."),
          message,
        })),
      });
    }

    const {password, ...userFields} = parsedInput.data;
    const user = await authRepository.findUser(userFields);

    if (!user || !(await(bcrypt.compare(password, user.password_hash)))) {
      return res.status(401).json({
        status:401,
        message: "Invalid credentials"
      })
    }

    const {password_hash, created_at, updated_at, ...safeUser} = user

    const jwt_payload = {userId: safeUser.id, userEmail:safeUser.email, userRole: safeUser.role};
    const token = jwt.sign(jwt_payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN as SignOptions["expiresIn"],
    });

    return res.status(200).json({
      status:200,
      token,
      data: safeUser
    })
  } catch (error) {
    console.error(error);
    return res.status(500).json({ 
      status: 500,
      message: "Internal server error",
    });
  }
});

export default router;

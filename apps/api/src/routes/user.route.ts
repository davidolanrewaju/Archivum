import bcrypt from "bcrypt";
import express, { type Request, type Response } from "express";

import { userRepository } from "../repositories/userRepository.js";
import type { UpdateUserRecord } from "../schema/userSchema.js";
import { updateUserSchema } from "../schema/userSchema.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const users = await userRepository.findAll();
    return res.status(200).json({ status: 200, data: users });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 500, message: "Database error" });
  }
});

router.get("/:id", requireAuth, async(req:Request<{id: string}>, res:Response) => {
  try {
    const userId = req.params.id;
    const user = await userRepository.findById(userId);

    return res.status(200).json({
      status: 200,
      data: user
    })
  } catch(error){
    return res.status(500).json({
      status: 500,
      message: "Failed to fetch user",
      error
    })
  }
})

router.put("/:id", requireAuth, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const userId = req.params.id;
    const existingUser = await userRepository.findById(userId);

    if (!existingUser) {
      return res.status(404).json({ status: 404, message: "User not found" });
    }

    const parsedInput = updateUserSchema.safeParse(req.body);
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

    const { password, ...restFields } = parsedInput.data;
    const updatePayload: UpdateUserRecord = { ...restFields };

    if (password) {
      updatePayload.password_hash = await bcrypt.hash(password, 10);
    }

    const updatedUser = await userRepository.update(userId, updatePayload);
    return res.status(200).json({ status: 200, data: updatedUser });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ status: 500, message: "Failed to update user" });
  }
});

export default router;

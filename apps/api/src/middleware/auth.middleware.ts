import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

interface JwtUserPayload {
  userId: string;
  userEmail: string;
  userRole: string;
}

interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next:NextFunction){
    const authHeader = req.headers.authorization;
    const JWT_SECRET = process.env.JWT_SECRET as string;

    if(!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 401,
            message: "Authorization header missing or malformed"
        })
    }

    const token = authHeader.split(" ")[1] as string;

    try{
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded as JwtUserPayload;
        next()
    }catch {
        return res.status(401).json({
            status: 401,
            message: "Invalid or expired token"
        })
    }
}
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import userRoutes from "./routes/user.route.js";
import authRoutes from "./routes/auth.route.js";

const app: Express = express();

app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: 200,
    message: "API is healthy",
  });
});

app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/users", userRoutes);

app.use(
  (
    err: SyntaxError & { status?: number; body?: unknown },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      res.status(400).json({
        status: 400,
        message: "Invalid JSON payload",
      });
      return;
    }

    console.error(err.stack);
    res.status(500).json({
      status: 500,
      message: "Internal Server Error",
    });
  },
);

export default app;

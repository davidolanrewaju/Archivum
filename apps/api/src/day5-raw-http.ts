import http from "node:http";

type HTTPMethod = "GET" | "POST" | "PATCH" | "DELETE";

interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface RouteDefinition {
  method: HTTPMethod;
  route: string;
  handler: (
    req: http.IncomingMessage,
    res: http.ServerResponse,
    params: Record<string, string>,
  ) => void | Promise<void>;
}

const userData: { users: User[] } = {
  users: [
    {
      id: "1",
      username: "amaka_okafor",
      email: "amaka.okafor@example.com",
      firstName: "Amaka",
      lastName: "Okafor",
    },
    {
      id: "2",
      username: "david_olanrewaju",
      email: "david.o@example.com",
      firstName: "David",
      lastName: "Olanrewaju",
    },
    {
      id: "3",
      username: "sarah_jenkins",
      email: "sarah.jenkins@example.com",
      firstName: "Sarah",
      lastName: "Jenkins",
    },
  ],
};

const PORT = Number(process.env.PORT || process.env.port) || 3000;

function sendJson(
  res: http.ServerResponse,
  statusCode: number,
  data: unknown,
): void {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      statusCode,
      data,
    }),
  );
}

function parseJsonBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk.toString();
    });

    req.on("end", () => {
      if (!body.trim()) {
        reject(new Error("Empty body"));
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });

    req.on("error", (err) => reject(err));
  });
}

function matchRoute(
  pattern: string,
  pathname: string,
): Record<string, string> | null {
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = pathname.split("/").filter(Boolean);

  if (patternParts.length !== pathParts.length) {
    return null;
  }

  const params: Record<string, string> = {};

  for (let i = 0; i < patternParts.length; i++) {
    const patternPart = patternParts[i]!;
    const pathPart = pathParts[i]!;

    if (patternPart.startsWith(":")) {
      params[patternPart.slice(1)] = decodeURIComponent(pathPart);
    } else if (patternPart !== pathPart) {
      return null;
    }
  }

  return params;
}

function listUsers(_req: http.IncomingMessage, res: http.ServerResponse): void {
  sendJson(res, 200, userData.users);
}

function getUserById(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  params: Record<string, string>,
): void {
  const user = userData.users.find((u) => u.id === params.id);
  if (!user) {
    sendJson(res, 404, { error: "User not found" });
    return;
  }
  sendJson(res, 200, user);
}

async function createUser(
  req: http.IncomingMessage,
  res: http.ServerResponse,
): Promise<void> {
  try {
    const raw = (await parseJsonBody(req)) as Partial<User>;
    if (!raw.username || !raw.email || !raw.firstName || !raw.lastName) {
      sendJson(res, 400, {
        error: "username, email, firstName, and lastName are required",
      });
      return;
    }

    const nextId = String(
      userData.users.reduce((max, u) => Math.max(max, Number(u.id) || 0), 0) +
        1,
    );

    const newUser: User = {
      id: raw.id ?? nextId,
      username: raw.username,
      email: raw.email,
      firstName: raw.firstName,
      lastName: raw.lastName,
    };

    userData.users.push(newUser);
    sendJson(res, 201, newUser);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON" });
  }
}

async function updateUser(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  params: Record<string, string>,
): Promise<void> {
  const userIndex = userData.users.findIndex((u) => u.id === params.id);
  if (userIndex === -1) {
    sendJson(res, 404, { error: "User not found" });
    return;
  }

  try {
    const updates = (await parseJsonBody(req)) as Partial<User>;
    const { id: _ignoredId, ...safeUpdates } = updates;
    const currentUser = userData.users[userIndex]!;

    userData.users[userIndex] = {
      ...currentUser,
      ...safeUpdates,
    };

    sendJson(res, 200, userData.users[userIndex]);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON" });
  }
}

function deleteUser(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  params: Record<string, string>,
): void {
  const userIndex = userData.users.findIndex((u) => u.id === params.id);
  if (userIndex === -1) {
    sendJson(res, 404, { error: "User not found" });
    return;
  }

  const [deletedUser] = userData.users.splice(userIndex, 1);
  sendJson(res, 200, deletedUser);
}

const routes: RouteDefinition[] = [
  { method: "GET", route: "/users", handler: listUsers },
  { method: "POST", route: "/users", handler: createUser },
  { method: "GET", route: "/users/:id", handler: getUserById },
  { method: "PATCH", route: "/users/:id", handler: updateUser },
  { method: "DELETE", route: "/users/:id", handler: deleteUser },
];

const server = http.createServer(async (req, res) => {
  const method = req.method?.toUpperCase() as HTTPMethod | undefined;
  const pathname = new URL(req.url ?? "/", `http://localhost:${PORT}`).pathname;

  for (const routeDef of routes) {
    if (routeDef.method !== method) continue;
    const params = matchRoute(routeDef.route, pathname);
    if (params) {
      await routeDef.handler(req, res, params);
      return;
    }
  }

  sendJson(res, 404, { error: "Route not found" });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

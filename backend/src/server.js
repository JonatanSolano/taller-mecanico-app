import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config.js";
import { authRouter } from "./routes/auth.routes.js";
import { catalogRouter } from "./routes/catalog.routes.js";
import { operationsRouter } from "./routes/operations.routes.js";
import { reportsRouter } from "./routes/reports.routes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(cors({ origin: config.corsOrigin === "*" ? true : config.corsOrigin, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(morgan("dev"));
app.use("/assets", express.static("public/assets"));

app.get("/health", (req, res) => res.json({ status: "ok", service: "taller-mecanico-api" }));
app.get("/", (req, res) => {
  res.sendFile("login.html", { root: "public" });
});
app.get("/login-test", (req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Prueba de Login</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; background: #f7f8fa; color: #1f2933; }
    main { max-width: 520px; margin: auto; background: white; border: 1px solid #d9e2ec; border-radius: 8px; padding: 24px; }
    label { display: block; margin-top: 14px; font-weight: 700; }
    input { width: 100%; box-sizing: border-box; padding: 10px; margin-top: 6px; border: 1px solid #bcccdc; border-radius: 6px; }
    button { margin-top: 18px; padding: 10px 16px; border: 0; border-radius: 6px; background: #1f6f78; color: white; font-weight: 700; cursor: pointer; }
    pre { white-space: pre-wrap; background: #102a43; color: #d9e2ec; padding: 14px; border-radius: 6px; overflow: auto; }
  </style>
</head>
<body>
  <main>
    <h1>Prueba de Login</h1>
    <label>Usuario</label>
    <input id="user" value="admin" />
    <label>Contrasena</label>
    <input id="password" type="password" value="Admin12345" />
    <button id="loginButton" type="button">Entrar</button>
    <h2>Resultado</h2>
    <pre id="result">Pendiente</pre>
  </main>
  <script>
    async function login() {
      const result = document.getElementById('result');
      result.textContent = 'Enviando...';
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            usernameOrEmail: document.getElementById('user').value,
            password: document.getElementById('password').value
          })
        });
        const json = await response.json();
        if (json.token) json.token = json.token.slice(0, 24) + '...';
        result.textContent = JSON.stringify(json, null, 2);
      } catch (error) {
        result.textContent = error.message;
      }
    }
    document.getElementById('loginButton').addEventListener('click', login);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') login();
    });
  </script>
</body>
</html>`);
});
app.get("/app-test", (req, res) => {
  res.sendFile("app-test.html", { root: "public" });
});
app.use("/api/auth", authRouter);
app.use("/api", catalogRouter);
app.use("/api", operationsRouter);
app.use("/api/reports", reportsRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`API running on port ${config.port}`);
});

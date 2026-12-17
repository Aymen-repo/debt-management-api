
import "dotenv/config";
import app from "./app.js";

function validateEnvironment() {
  const errors = [];

  if (!process.env.DATABASE_URL) {
    errors.push("DATABASE_URL is missing");
  }

  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
  ) {
    errors.push("JWT_SECRET is missing or too short (minimum 32 characters)");
  }

  if (process.env.PORT) {
    const port = Number(process.env.PORT);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push("PORT must be a valid number between 1 and 65535");
    }
  }

  if (errors.length > 0) {
    console.error("Environment configuration error:");

    for (const error of errors) {
      console.error(`- ${error}`);
    }

    process.exit(1);
  }
}

validateEnvironment();

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const server = app.listen(PORT, HOST, () => {
  console.log(`Server running on ${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} received. Closing server...`);

  server.close((error) => {
    if (error) {
      console.error("Error while closing server:", error);
      process.exit(1);
    }

    console.log("Server closed successfully.");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

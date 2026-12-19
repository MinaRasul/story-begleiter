// Loads .env (if present) before any other server module reads process.env.
try {
  process.loadEnvFile(".env");
} catch {
  /* no .env file: use the real environment */
}

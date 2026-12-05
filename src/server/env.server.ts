/**
 * Load .env into process.env for local development (Node's built-in loader).
 * In production, set variables on the host; a missing .env file is fine.
 */
let loaded = false;

export function loadEnv() {
  if (loaded) return;
  loaded = true;
  try {
    process.loadEnvFile(".env");
  } catch {
    /* no .env file */
  }
}

loadEnv();

export function env(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

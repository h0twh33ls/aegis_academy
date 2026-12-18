// Vercel serverless entry point: re-exports the Express app so all
// /api/* routes run as a single Node function on Vercel.
// Database connections come from DATABASE_URL (Neon, provisioned via the
// Vercel Marketplace and injected as project environment variables).
import app from '../server/src/index.js';

export default app;

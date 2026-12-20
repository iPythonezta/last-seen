import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Vite does not run the Vercel function in api/, so in development /api goes to the live site.
  // That way Ask Historian works locally with the same answers and the same daily limits.
  server: {
    proxy: {
      "/api": { target: process.env.WASAPP_API ?? "https://wasappchat.vercel.app", changeOrigin: true, secure: true },
    },
  },
});

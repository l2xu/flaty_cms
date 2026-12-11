import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

/**
 * Die Oberfläche wird zu statischen Dateien gebaut (dist/).
 * base "./" sorgt dafür, dass sie in jedem Unterordner läuft (z. B. /cms/).
 * Im Entwicklungsmodus leitet Vite API- und Upload-Anfragen an den PHP-Server weiter.
 */
const PHP_DEV_SERVER = "http://127.0.0.1:8080";

export default defineConfig({
	base: "./",
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: { "@": path.resolve(__dirname, "src") },
	},
	server: {
		port: 5173,
		proxy: {
			"/api.php": PHP_DEV_SERVER,
			"/uploads": PHP_DEV_SERVER,
		},
	},
	build: {
		outDir: "dist",
		emptyOutDir: true,
		chunkSizeWarningLimit: 1500,
	},
});

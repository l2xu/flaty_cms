/**
 * Startet für die Entwicklung den PHP-Server (Backend) und Vite (Oberfläche).
 *   npm run dev       → http://localhost:5173  (Oberfläche mit Hot Reload)
 *   npm run preview   → http://localhost:8080  (gebautes dist/ wie auf dem Webhoster)
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const useDist = process.argv.includes("--dist");
const root = useDist ? "dist" : "server";

if (!existsSync(`${root}/config.php`)) {
	console.error(
		`\n⚠  ${root}/config.php fehlt. Bitte ${root}/config.sample.php nach ${root}/config.php kopieren und ein Passwort setzen.\n`,
	);
	process.exit(1);
}

const children = [];
const run = (cmd, args) => {
	const child = spawn(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
	child.on("exit", (code) => {
		children.forEach((c) => c.kill());
		process.exit(code ?? 0);
	});
	children.push(child);
};

run("php", ["-S", "127.0.0.1:8080", "-t", root]);
if (useDist) {
	console.log("\n→ Gebaute Version: http://127.0.0.1:8080/index.html\n");
} else {
	run("npx", ["vite"]);
}

process.on("SIGINT", () => children.forEach((c) => c.kill("SIGINT")));

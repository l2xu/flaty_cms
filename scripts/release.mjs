/**
 * Nach `vite build`: kopiert das PHP-Backend nach dist/, sodass dist/ genau
 * der Ordner ist, der auf den Webhoster hochgeladen wird.
 *
 * Bewusst NICHT kopiert: config.php, Inhalte aus data/, uploads/ und branding/ –
 * ein Update überschreibt so nie Zugangsdaten oder Beiträge.
 * Zusätzlich entsteht release/flaty-cms-<version>.zip (falls `zip` verfügbar ist).
 */
import { cpSync, mkdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "server");
const dist = path.join(root, "dist");
const { version } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

const keepInData = new Set([".htaccess", "index.html"]);

cpSync(src, dist, {
	recursive: true,
	filter: (file) => {
		const rel = path.relative(src, file).split(path.sep);
		if (rel[0] === "config.php") return false;
		if (["data", "uploads", "branding"].includes(rel[0]) && rel.length > 1) {
			return rel.length === 2 && keepInData.has(rel[1]);
		}
		return true;
	},
});
mkdirSync(path.join(dist, "data"), { recursive: true });
mkdirSync(path.join(dist, "uploads"), { recursive: true });
mkdirSync(path.join(dist, "branding"), { recursive: true });

console.log(`✓ PHP-Backend nach dist/ kopiert (Flaty CMS ${version})`);

// Zip für den Upload (z. B. im Plesk-Dateimanager hochladen und entpacken)
const releaseDir = path.join(root, "release");
const zipFile = path.join(releaseDir, `flaty-cms-${version}.zip`);
try {
	mkdirSync(releaseDir, { recursive: true });
	if (existsSync(zipFile)) rmSync(zipFile);
	execFileSync("zip", ["-qr", zipFile, "."], { cwd: dist });
	console.log(`✓ ${path.relative(root, zipFile)} erstellt`);
} catch {
	console.log("ℹ zip nicht verfügbar – bitte den Ordner dist/ direkt hochladen.");
}

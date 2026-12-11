import { cn } from "@/lib/utils";

interface PreviewProps {
	title: string;
	description: string;
	slug: string;
	websiteUrl: string | null;
}

function hostOf(url: string | null): string {
	if (!url) return "deine-website.de";
	try {
		return new URL(url).host.replace(/^www\./, "");
	} catch {
		return url;
	}
}

/** Text aus HTML (für eine Beschreibung, wenn keine eingegeben ist) */
export function plainText(html: string, max = 160): string {
	const div = document.createElement("div");
	div.innerHTML = html.replace(/<\/(p|h[1-6]|li|div)>/gi, "$& ");
	const text = (div.textContent ?? "").replace(/\s+/g, " ").trim();
	return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function Counter({ length, ideal, max }: { length: number; ideal: [number, number]; max: number }) {
	const tone = length === 0 ? "text-muted-foreground" : length > max ? "text-red-600" : length < ideal[0] || length > ideal[1] ? "text-amber-700" : "text-emerald-700";
	return <span className={cn("tabular-nums", tone)}>{length}</span>;
}

/** So ungefähr erscheint der Eintrag bei Google */
export function GooglePreview({ title, description, slug, websiteUrl }: PreviewProps) {
	const host = hostOf(websiteUrl);
	return (
		<div className="rounded-lg border bg-white p-4">
			<p className="text-muted-foreground mb-3 text-xs font-medium tracking-wide uppercase">Vorschau bei Google</p>
			<div className="max-w-[600px] font-[arial,sans-serif]">
				<div className="flex items-center gap-2">
					<span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-gray-50 text-xs font-semibold text-gray-600">
						{host.charAt(0).toUpperCase()}
					</span>
					<div className="min-w-0 leading-tight">
						<p className="truncate text-sm text-[#202124]">{host}</p>
						<p className="truncate text-xs text-[#4d5156]">
							https://{host}
							{slug ? ` › ${slug}` : ""}
						</p>
					</div>
				</div>
				<p className="mt-1.5 line-clamp-1 text-xl leading-snug text-[#1a0dab]">{title || "Titel des Eintrags"}</p>
				<p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#4d5156]">
					{description || <span className="italic">Ohne Beschreibung zeigt Google meist einen Ausschnitt aus dem Text.</span>}
				</p>
			</div>
		</div>
	);
}

interface SocialPreviewProps extends PreviewProps {
	image: string;
}

/** So ungefähr sieht ein geteilter Link aus (Facebook, LinkedIn, Messenger) */
export function SocialPreview({ title, description, websiteUrl, image }: SocialPreviewProps) {
	return (
		<div className="rounded-lg border bg-white p-4">
			<p className="text-muted-foreground mb-3 text-xs font-medium tracking-wide uppercase">Vorschau beim Teilen</p>
			<div className="max-w-[500px] overflow-hidden rounded-lg border">
				{image ? (
					<img src={image} alt="" className="aspect-[1.91/1] w-full object-cover" />
				) : (
					<div className="text-muted-foreground flex aspect-[1.91/1] w-full items-center justify-center bg-gray-100 px-6 text-center text-sm">
						Kein Bild – Titelbild oder Social-Media-Bild auswählen
					</div>
				)}
				<div className="space-y-0.5 bg-gray-50 px-3 py-2.5">
					<p className="text-xs text-gray-500 uppercase">{hostOf(websiteUrl)}</p>
					<p className="line-clamp-2 font-semibold text-gray-900">{title || "Titel des Eintrags"}</p>
					{description && <p className="line-clamp-1 text-sm text-gray-600">{description}</p>}
				</div>
			</div>
		</div>
	);
}

export function LengthHint({ length, ideal, max, unit = "Zeichen" }: { length: number; ideal: [number, number]; max: number; unit?: string }) {
	return (
		<>
			<Counter length={length} ideal={ideal} max={max} /> / {max} {unit} · ideal {ideal[0]}–{ideal[1]}
		</>
	);
}

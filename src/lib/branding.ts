/**
 * White-Labeling: Werte aus config.php (branding / fields), geliefert von api.php?action=session.
 */

export interface Branding {
	name: string;
	showName: boolean;
	logo: string | null;
	favicon: string | null;
	primaryColor: string | null;
	customCss: string | null;
	websiteUrl: string | null;
	welcome: string | null;
	support: { name?: string; email?: string; phone?: string; url?: string } | null;
}

export interface Labels {
	/** Einzahl, z. B. „Beitrag“ */
	post: string;
	/** Mehrzahl, z. B. „Beiträge“ */
	posts: string;
	/** z. B. „Neuer Beitrag“ – eigenes Label wegen der Artikel (Neuer/Neue/Neues) */
	newPost: string;
}

export interface Fields {
	slug: boolean;
	tags: boolean;
	featuredImage: boolean;
	date: boolean;
	seo: boolean;
	og: boolean;
}

export const DEFAULT_BRANDING: Branding = {
	name: "Flaty CMS",
	showName: true,
	logo: null,
	favicon: null,
	primaryColor: null,
	customCss: null,
	websiteUrl: null,
	welcome: null,
	support: null,
};

export const DEFAULT_LABELS: Labels = {
	post: "Beitrag",
	posts: "Beiträge",
	newPost: "Neuer Beitrag",
};

export const DEFAULT_FIELDS: Fields = {
	slug: true,
	tags: true,
	featuredImage: true,
	date: true,
	seo: true,
	og: true,
};

/** Relative Leuchtdichte nach WCAG */
function luminance(hex: string): number {
	const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Weiß oder fast Schwarz – je nachdem, was auf der Hintergrundfarbe besser lesbar ist. */
export function readableTextColor(hex: string): string {
	const l = luminance(hex);
	const contrastWhite = 1.05 / (l + 0.05);
	const contrastBlack = (l + 0.05) / 0.05;
	return contrastWhite >= contrastBlack ? "#ffffff" : "#171717";
}

function upsertElement<T extends HTMLElement>(id: string, create: () => T): T {
	const existing = document.getElementById(id) as T | null;
	if (existing) return existing;
	const element = create();
	element.id = id;
	document.head.appendChild(element);
	return element;
}

/**
 * Wendet Name, Farbe, Favicon und eigenes CSS an.
 * Reihenfolge im <head>: App-CSS → Branding-Farben → custom.css,
 * damit custom.css alles überschreiben kann.
 */
export function applyBranding(branding: Branding) {
	document.title = branding.name;

	const style = upsertElement("flaty-branding", () => document.createElement("style"));
	style.textContent = branding.primaryColor
		? `:root{--primary:${branding.primaryColor};--primary-foreground:${readableTextColor(
				branding.primaryColor,
			)};--ring:${branding.primaryColor};}`
		: "";

	if (branding.favicon) {
		const icon =
			document.querySelector<HTMLLinkElement>('link[rel="icon"]') ??
			upsertElement("flaty-favicon", () => {
				const link = document.createElement("link");
				link.rel = "icon";
				return link;
			});
		icon.href = branding.favicon;
	}

	const existingCss = document.getElementById("flaty-custom-css");
	if (branding.customCss) {
		const link = upsertElement("flaty-custom-css", () => {
			const el = document.createElement("link");
			el.rel = "stylesheet";
			return el;
		});
		link.href = branding.customCss;
		document.head.appendChild(link); // immer ans Ende, nach dem Branding-Style
	} else {
		existingCss?.remove();
	}
}

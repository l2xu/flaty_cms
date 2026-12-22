/**
 * ButtonNode — Custom TipTap Node for CTA buttons
 *
 * Renders visually as a styled button in the editor.
 * Outputs clean HTML: <a href="..." class="btn" target="...">Label</a>
 */

import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ButtonNodeView } from "./ButtonNodeView";

export const ButtonNode = Node.create({
	name: "customButton",
	group: "inline",
	inline: true,
	atom: true, // treated as a single unit — no cursor inside

	addAttributes() {
		return {
			label: {
				default: "Mehr erfahren",
			},
			href: {
				default: "#",
			},
			target: {
				default: "_self",
			},
		};
	},

	/**
	 * Recognises <a class="btn ..."> when pasting existing HTML,
	 * converting it back into a ButtonNode.
	 */
	parseHTML() {
		return [
			{
				tag: "a.btn",
				// Vor der Link-Erweiterung (Standard 50) prüfen, sonst wird der Button
				// beim erneuten Öffnen zu einem normalen Link
				priority: 100,
				getAttrs: (element) => {
					const el = element as HTMLAnchorElement;
					return {
						label: el.textContent?.trim() || "Mehr erfahren",
						href: el.getAttribute("href") || "#",
						target: el.getAttribute("target") || "_self",
					};
				},
			},
		];
	},

	/**
	 * HTML output stored in the JSON file and served via the Content API.
	 */
	renderHTML({ HTMLAttributes }) {
		const { label, href, target } = HTMLAttributes;
		return [
			"a",
			mergeAttributes({
				href,
				class: "btn",
				target,
				...(target === "_blank" ? { rel: "noopener noreferrer" } : {}),
			}),
			label,
		];
	},

	addNodeView() {
		return ReactNodeViewRenderer(ButtonNodeView);
	},
});

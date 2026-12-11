/**
 * TipTap Editor Extensions Configuration
 * Configures all extensions for a Notion-like editing experience
 */

import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import Typography from "@tiptap/extension-typography";
import Youtube from "@tiptap/extension-youtube";
import { ButtonNode } from "./extensions/ButtonNode";
import { CalloutNode } from "./extensions/CalloutNode";

/**
 * Returns configured TipTap extensions array
 */
export const getExtensions = (placeholder?: string) => {
	return [
		// StarterKit includes: Bold, Italic, Strike, Code, Paragraph, Heading, BulletList, OrderedList, etc.
		StarterKit.configure({
			// StarterKit 3 bringt Link schon mit – wir konfigurieren Link unten selbst
			link: false,
			heading: {
				levels: [1, 2, 3, 4, 5, 6],
			},
			bulletList: {
				keepMarks: true,
				keepAttributes: false,
			},
			orderedList: {
				keepMarks: true,
				keepAttributes: false,
			},
			blockquote: {
				HTMLAttributes: {
					class: "border-l-4 border-gray-300 pl-4 italic",
				},
			},
			codeBlock: {
				HTMLAttributes: {
					class:
						"bg-gray-100 dark:bg-gray-800 rounded-md p-4 font-mono text-sm",
				},
			},
			horizontalRule: {
				HTMLAttributes: {
					class: "my-8 border-gray-300 dark:border-gray-700",
				},
			},
		}),

		// Link extension with auto-detection
		Link.configure({
			openOnClick: false,
			HTMLAttributes: {
				class: "text-blue-600 dark:text-blue-400 underline cursor-pointer",
			},
			linkOnPaste: true,
		}),

		// Image extension
		Image.configure({
			allowBase64: false,
			HTMLAttributes: {
				class: "rounded-lg max-w-full h-auto",
			},
		}),

		// Placeholder text
		Placeholder.configure({
			placeholder: placeholder || "Hier schreiben …",
			showOnlyWhenEditable: true,
		}),

		// Character count for stats
		CharacterCount,

		// Typografie: deutsche Anführungszeichen „…“, Gedankenstrich, Auslassungspunkte
		Typography.configure({
			openDoubleQuote: "„",
			closeDoubleQuote: "“",
			openSingleQuote: "‚",
			closeSingleQuote: "‘",
		}),

		// YouTube-Videos (datensparsam über youtube-nocookie.com); YouTube-Links beim Einfügen werden eingebettet
		Youtube.configure({
			nocookie: true,
			modestBranding: true,
			width: 640,
			height: 360,
			HTMLAttributes: { class: "video-embed" },
		}),

		// Custom: CTA Button node
		ButtonNode,

		// Custom: Callout / info box
		CalloutNode,
	];
};

/**
 * „/“-Menü: Tippt man „/“, erscheint eine Liste mit Bausteinen (Überschrift, Bild,
 * Button …). Weitertippen filtert, Pfeiltasten wählen, Enter fügt ein.
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Extension, type Editor, type Range } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import {
	Heading2,
	Heading3,
	Image as ImageIcon,
	Info,
	Library,
	List,
	ListOrdered,
	Minus,
	MousePointerClick,
	Pilcrow,
	Quote,
	Youtube,
	type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { EditorDialog } from "../EditorDialogs";

export interface SlashItem {
	title: string;
	description: string;
	icon: LucideIcon;
	keywords: string[];
	run: (editor: Editor, range: Range) => void;
}

function slashItems(openDialog: (dialog: EditorDialog) => void): SlashItem[] {
	const block = (fn: (editor: Editor) => void) => (editor: Editor, range: Range) => {
		editor.chain().focus().deleteRange(range).run();
		fn(editor);
	};
	const dialog = (name: EditorDialog) => (editor: Editor, range: Range) => {
		editor.chain().focus().deleteRange(range).run();
		openDialog(name);
	};
	return [
		{ title: "Text", description: "Normaler Absatz", icon: Pilcrow, keywords: ["absatz", "paragraph"], run: block((e) => e.chain().setParagraph().run()) },
		{ title: "Überschrift", description: "Große Zwischenüberschrift", icon: Heading2, keywords: ["h2", "titel", "heading"], run: block((e) => e.chain().setNode("heading", { level: 2 }).run()) },
		{ title: "Kleine Überschrift", description: "Für Unterabschnitte", icon: Heading3, keywords: ["h3", "heading"], run: block((e) => e.chain().setNode("heading", { level: 3 }).run()) },
		{ title: "Aufzählung", description: "Liste mit Punkten", icon: List, keywords: ["liste", "bullet", "punkte"], run: block((e) => e.chain().toggleBulletList().run()) },
		{ title: "Nummerierte Liste", description: "1., 2., 3. …", icon: ListOrdered, keywords: ["liste", "zahlen", "ordered"], run: block((e) => e.chain().toggleOrderedList().run()) },
		{ title: "Bild hochladen", description: "Foto oder Grafik vom Gerät", icon: ImageIcon, keywords: ["foto", "image", "upload", "grafik"], run: dialog("upload") },
		{ title: "Bild aus Mediathek", description: "Bereits hochgeladenes Bild", icon: Library, keywords: ["foto", "image", "medien"], run: dialog("library") },
		{ title: "Button", description: "Auffälliger Link, z. B. zur Anmeldung", icon: MousePointerClick, keywords: ["link", "cta", "knopf", "schaltfläche"], run: dialog("button") },
		{ title: "Hinweisbox", description: "Hervorgehobener Kasten", icon: Info, keywords: ["callout", "info", "kasten", "box"], run: block((e) => e.chain().toggleCallout().run()) },
		{ title: "Zitat", description: "Eingerücktes Zitat", icon: Quote, keywords: ["quote", "blockquote"], run: block((e) => e.chain().toggleBlockquote().run()) },
		{ title: "YouTube-Video", description: "Video einbetten", icon: Youtube, keywords: ["video", "film", "embed"], run: dialog("youtube") },
		{ title: "Trennlinie", description: "Horizontale Linie", icon: Minus, keywords: ["linie", "divider", "hr"], run: block((e) => e.chain().setHorizontalRule().run()) },
	];
}

interface SlashMenuProps extends SuggestionProps<SlashItem, SlashItem> {}

export interface SlashMenuHandle {
	onKeyDown: (event: KeyboardEvent) => boolean;
}

const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>(function SlashMenu({ items, command }, ref) {
	const [active, setActive] = useState(0);
	const listRef = useRef<HTMLDivElement>(null);

	useEffect(() => setActive(0), [items]);
	useEffect(() => {
		listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
	}, [active]);

	useImperativeHandle(ref, () => ({
		onKeyDown: (event) => {
			if (!items.length) return false;
			if (event.key === "ArrowDown") {
				setActive((i) => (i + 1) % items.length);
				return true;
			}
			if (event.key === "ArrowUp") {
				setActive((i) => (i - 1 + items.length) % items.length);
				return true;
			}
			if (event.key === "Enter" || event.key === "Tab") {
				command(items[active]);
				return true;
			}
			return false;
		},
	}));

	if (!items.length) {
		return <div className="text-muted-foreground px-3 py-2 text-sm">Nichts gefunden</div>;
	}

	return (
		<div ref={listRef} className="max-h-80 overflow-y-auto p-1" role="listbox" aria-label="Bausteine">
			{items.map((item, index) => {
				const Icon = item.icon;
				return (
					<button
						key={item.title}
						type="button"
						data-index={index}
						role="option"
						aria-selected={index === active}
						className={cn(
							"flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left",
							index === active ? "bg-accent text-accent-foreground" : "hover:bg-muted",
						)}
						onMouseEnter={() => setActive(index)}
						onMouseDown={(e) => {
							e.preventDefault();
							command(item);
						}}
					>
						<span className="bg-background flex h-8 w-8 shrink-0 items-center justify-center rounded-md border">
							<Icon className="h-4 w-4" />
						</span>
						<span className="min-w-0">
							<span className="block text-sm font-medium">{item.title}</span>
							<span className="text-muted-foreground block truncate text-xs">{item.description}</span>
						</span>
					</button>
				);
			})}
		</div>
	);
});

/** Platziert das Menü unter (oder, wenn unten kein Platz ist, über) dem Cursor */
function place(element: HTMLElement, rect: DOMRect | null | undefined) {
	if (!rect) return;
	const width = Math.min(288, window.innerWidth - 16);
	const height = element.offsetHeight || 320;
	const below = rect.bottom + 6 + height <= window.innerHeight;
	element.style.width = `${width}px`;
	element.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`;
	element.style.top = `${below ? rect.bottom + 6 : Math.max(8, rect.top - height - 6)}px`;
}

export interface SlashCommandOptions {
	openDialog: (dialog: EditorDialog) => void;
}

export const SlashCommand = Extension.create<SlashCommandOptions>({
	name: "slashCommand",

	addOptions() {
		return { openDialog: () => {} };
	},

	addProseMirrorPlugins() {
		const all = slashItems((dialog) => this.options.openDialog(dialog));
		return [
			Suggestion<SlashItem, SlashItem>({
				editor: this.editor,
				pluginKey: new PluginKey("slashCommand"),
				char: "/",
				// Nicht in Code und nicht mitten in Adressen wie „und/oder“
				allow: ({ state, range }) => {
					const $from = state.doc.resolve(range.from);
					if ($from.parent.type.spec.code) return false;
					const before = state.doc.textBetween(Math.max(0, range.from - 1), range.from, "\n", "\n");
					return before === "" || /\s/.test(before);
				},
				items: ({ query }) => {
					const q = query.toLocaleLowerCase("de-DE").trim();
					if (!q) return all;
					return all.filter(
						(item) =>
							item.title.toLocaleLowerCase("de-DE").includes(q) ||
							item.keywords.some((keyword) => keyword.startsWith(q)),
					);
				},
				command: ({ editor, range, props }) => props.run(editor, range),
				render: () => {
					let component: ReactRenderer<SlashMenuHandle, SlashMenuProps> | null = null;
					let hidden = false;

					return {
						onStart: (props) => {
							hidden = false;
							component = new ReactRenderer(SlashMenu, { props, editor: props.editor });
							const el = component.element as HTMLElement;
							el.className = "bg-popover text-popover-foreground fixed z-50 rounded-lg border shadow-lg";
							document.body.appendChild(el);
							requestAnimationFrame(() => place(el, props.clientRect?.()));
						},
						onUpdate: (props) => {
							component?.updateProps(props);
							if (component && !hidden) {
								const el = component.element as HTMLElement;
								requestAnimationFrame(() => place(el, props.clientRect?.()));
							}
						},
						onKeyDown: ({ event }) => {
							if (!component) return false;
							if (event.key === "Escape") {
								hidden = true;
								(component.element as HTMLElement).style.display = "none";
								return true;
							}
							if (hidden) return false;
							return component.ref?.onKeyDown(event) ?? false;
						},
						onExit: () => {
							component?.element.remove();
							component?.destroy();
							component = null;
						},
					};
				},
			}),
		];
	},
});

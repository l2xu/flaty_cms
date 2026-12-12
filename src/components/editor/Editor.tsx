/**
 * Rich-Text-Editor (TipTap) mit Werkzeugleiste, „/“-Menü, Menüs am markierten
 * Text bzw. Bild und Bild-Upload per Ziehen oder Einfügen.
 */

import { useEditor, EditorContent, type Editor as TiptapEditor } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { getExtensions } from "./extensions";
import { EditorToolbar } from "./EditorToolbar";
import { EditorBubbleMenus } from "./EditorBubbleMenus";
import { EditorDialogs, type EditorDialog } from "./EditorDialogs";
import { SlashCommand } from "./extensions/SlashCommand";
import { getEditorStats, formatReadingTime } from "@/lib/editor-utils";

interface EditorProps {
	/** Initial content in HTML format */
	content?: string;
	/** Callback when content changes (HTML) */
	onChange?: (html: string) => void;
	/** Placeholder text */
	placeholder?: string;
	/** Whether to show stats (word count, reading time) */
	showStats?: boolean;
	/** Editable state */
	editable?: boolean;
	/** Kleiner Editor für eigene Textfelder (niedriger, ohne Statistik) */
	compact?: boolean;
}

function imageFiles(list: FileList | null | undefined): File[] {
	return Array.from(list ?? []).filter((file) => file.type.startsWith("image/"));
}

/** Lädt Bilder hoch und fügt sie an der Stelle ein (z. B. dort, wo sie hingezogen wurden). */
async function uploadAndInsert(editor: TiptapEditor, files: File[], pos?: number) {
	for (const file of files) {
		const id = toast.loading(`${file.name} wird hochgeladen …`);
		try {
			const form = new FormData();
			form.append("file", file);
			const uploaded = await api<{ url: string }>("media-upload", { form });
			const node = { type: "image", attrs: { src: uploaded.url } };
			if (pos !== undefined) {
				editor.chain().focus().insertContentAt(pos, node).run();
				pos += 1;
			} else {
				editor.chain().focus().insertContent(node).run();
			}
			toast.success("Bild eingefügt", {
				id,
				description: "Bild anklicken, um eine Beschreibung (Alt-Text) hinzuzufügen.",
			});
		} catch (error) {
			toast.error(errorMessage(error, `${file.name} konnte nicht hochgeladen werden`), { id });
		}
	}
}

export function Editor({
	content,
	onChange,
	placeholder,
	showStats,
	editable = true,
	compact = false,
}: EditorProps) {
	showStats ??= !compact;
	// Zuletzt bekannter Inhalt: Updates ohne echte Änderung (z. B. Normalisierungen
	// durch Erweiterungen beim Laden) lösen kein onChange aus.
	const lastHtml = useRef(content || "");
	const [dialog, setDialog] = useState<EditorDialog | null>(null);
	const [dragging, setDragging] = useState(false);
	const editorRef = useRef<TiptapEditor | null>(null);

	const extensions = useMemo(
		() => [
			...getExtensions(placeholder),
			SlashCommand.configure({ openDialog: (name: EditorDialog) => setDialog(name) }),
			// ⌘K / Strg+K: Link einfügen
			Extension.create({
				name: "linkShortcut",
				addKeyboardShortcuts: () => ({
					"Mod-k": () => {
						setDialog("link");
						return true;
					},
				}),
			}),
		],
		[placeholder],
	);

	const editor = useEditor({
		extensions,
		content: content || "",
		editable,
		immediatelyRender: false,
		editorProps: {
			attributes: {
				class: `tiptap-editor focus:outline-none ${compact ? "min-h-[120px]" : "min-h-[300px]"} px-4 py-3`,
			},
			handleDrop: (view, event, _slice, moved) => {
				const files = imageFiles(event.dataTransfer?.files);
				setDragging(false);
				if (moved || !files.length || !editorRef.current) return false;
				event.preventDefault();
				const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
				void uploadAndInsert(editorRef.current, files, pos);
				return true;
			},
			handlePaste: (_view, event) => {
				const files = imageFiles(event.clipboardData?.files);
				if (!files.length || !editorRef.current) return false;
				event.preventDefault();
				void uploadAndInsert(editorRef.current, files);
				return true;
			},
		},
		onUpdate: ({ editor }) => {
			const html = editor.getHTML();
			if (html === lastHtml.current) return;
			lastHtml.current = html;
			onChange?.(html);
		},
	});
	editorRef.current = editor;

	// Update content when prop changes
	useEffect(() => {
		if (editor && content !== undefined) {
			if (editor.getHTML() !== content) {
				// Von außen gesetzter Inhalt ist keine Bearbeitung → kein onChange auslösen
				editor.commands.setContent(content, { emitUpdate: false });
			}
			// Ausgangsstand in TipTaps normalisierter Form merken
			lastHtml.current = editor.getHTML();
		}
	}, [content, editor]);

	// Update editable state
	useEffect(() => {
		if (editor) {
			editor.setEditable(editable);
		}
	}, [editable, editor]);

	const stats = getEditorStats(editor);

	return (
		<div
			className={`relative w-full min-w-0 rounded-lg border bg-white ${dragging ? "ring-primary ring-2 ring-offset-2" : ""}`}
			onDragOver={(e) => {
				if (Array.from(e.dataTransfer.items).some((item) => item.kind === "file")) setDragging(true);
			}}
			onDragLeave={(e) => {
				if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
			}}
			onDrop={() => setDragging(false)}
		>
			{/* Toolbar */}
			{editable && <EditorToolbar editor={editor} onOpenDialog={setDialog} />}

			{/* Editor Content */}
			<EditorContent editor={editor} />

			{dragging && (
				<div className="bg-primary/5 text-primary pointer-events-none absolute inset-0 top-12 flex items-start justify-center rounded-b-lg pt-16 text-sm font-medium">
					Bild hier ablegen, um es einzufügen
				</div>
			)}

			{/* Stats Footer */}
			{showStats && (
				<div className="border-t px-4 py-2 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
					<span>{stats.words.toLocaleString("de-DE")} {stats.words === 1 ? "Wort" : "Wörter"}</span>
					<span>{stats.characters.toLocaleString("de-DE")} Zeichen</span>
					<span>{formatReadingTime(stats.readingTime)}</span>
					{editable && <span className="hidden md:inline">Tipp: „/“ tippen für Bilder, Überschriften und mehr</span>}
				</div>
			)}

			{editor && editable && (
				<>
					<EditorBubbleMenus editor={editor} onOpenDialog={setDialog} />
					<EditorDialogs editor={editor} dialog={dialog} onClose={() => setDialog(null)} />
				</>
			)}
		</div>
	);
}

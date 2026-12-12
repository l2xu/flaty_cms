/**
 * Dialoge des Editors: Bild hochladen, Mediathek, Link, Button, YouTube, Bildbeschreibung.
 * Werden von der Werkzeugleiste, dem „/“-Menü und den Bubble-Menüs geöffnet.
 */

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MediaUpload, type UploadedFileData } from "@/components/MediaUpload";
import { MediaSelector } from "@/components/MediaSelector";
import type { MediaFile } from "@/types/media";

export type EditorDialog = "upload" | "library" | "link" | "button" | "youtube" | "imageAlt";

interface EditorDialogsProps {
	editor: Editor;
	dialog: EditorDialog | null;
	onClose: () => void;
}

/** Ergänzt https://, wenn nur „example.com“ eingegeben wurde */
export function normalizeUrl(value: string): string {
	const url = value.trim();
	if (!url) return "";
	if (/^(https?:|mailto:|tel:|\/|#)/i.test(url)) return url;
	if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url)) return `mailto:${url}`;
	if (/^\+?[\d\s/()-]{6,}$/.test(url)) return `tel:${url.replace(/[^\d+]/g, "")}`;
	return `https://${url}`;
}

function DialogFooter({ onCancel, submitLabel, disabled, extra }: { onCancel: () => void; submitLabel: string; disabled?: boolean; extra?: React.ReactNode }) {
	return (
		<div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
			<div>{extra}</div>
			<div className="flex flex-col-reverse gap-2 sm:flex-row">
				<Button type="button" variant="outline" onClick={onCancel}>
					Abbrechen
				</Button>
				<Button type="submit" disabled={disabled}>
					{submitLabel}
				</Button>
			</div>
		</div>
	);
}

function LinkDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
	const [href, setHref] = useState("");
	const [text, setText] = useState("");
	const [newTab, setNewTab] = useState(false);
	const hasSelection = !editor.state.selection.empty;
	const isLink = editor.isActive("link");

	useEffect(() => {
		if (!open) return;
		const attrs = editor.getAttributes("link");
		setHref(attrs.href ?? "");
		setNewTab(attrs.target === "_blank");
		setText("");
	}, [open, editor]);

	const submit = (e: React.FormEvent) => {
		e.preventDefault();
		e.stopPropagation();
		const url = normalizeUrl(href);
		if (!url) return;
		const attrs = { href: url, target: newTab ? "_blank" : null };
		if (!hasSelection && !isLink) {
			// Nichts markiert: Linktext einfügen
			const label = text.trim() || url.replace(/^(https?:\/\/|mailto:|tel:)/, "");
			editor
				.chain()
				.focus()
				.insertContent({ type: "text", text: label, marks: [{ type: "link", attrs }] })
				.run();
		} else {
			editor.chain().focus().extendMarkRange("link").setLink(attrs).run();
		}
		onClose();
	};

	return (
		<Dialog open={open} onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{isLink ? "Link bearbeiten" : "Link einfügen"}</DialogTitle>
					<DialogDescription>Webadresse, E-Mail-Adresse oder Telefonnummer</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="flex flex-col gap-4">
					{!hasSelection && !isLink && (
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="link-text">Linktext</Label>
							<Input id="link-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. Zum Anmeldeformular" />
						</div>
					)}
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="link-href">Adresse</Label>
						<Input
							id="link-href"
							value={href}
							autoFocus
							autoCapitalize="none"
							autoCorrect="off"
							inputMode="url"
							onChange={(e) => setHref(e.target.value)}
							placeholder="https://… oder name@example.com"
						/>
					</div>
					<label className="flex items-center gap-2 text-sm">
						<input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} className="h-4 w-4" />
						In neuem Tab öffnen
					</label>
					<DialogFooter
						onCancel={onClose}
						submitLabel="Übernehmen"
						disabled={!href.trim()}
						extra={
							isLink && (
								<Button
									type="button"
									variant="ghost"
									className="text-destructive"
									onClick={() => {
										editor.chain().focus().extendMarkRange("link").unsetLink().run();
										onClose();
									}}
								>
									Link entfernen
								</Button>
							)
						}
					/>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function ButtonDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
	const [label, setLabel] = useState("Mehr erfahren");
	const [href, setHref] = useState("");
	const [newTab, setNewTab] = useState(false);

	useEffect(() => {
		if (open) {
			setLabel("Mehr erfahren");
			setHref("");
			setNewTab(false);
		}
	}, [open]);

	const submit = (e: React.FormEvent) => {
		e.preventDefault();
		e.stopPropagation();
		const url = normalizeUrl(href);
		if (!url) return;
		editor
			.chain()
			.focus()
			.insertContent({
				type: "customButton",
				attrs: { label: label.trim() || "Mehr erfahren", href: url, target: newTab ? "_blank" : "_self" },
			})
			.run();
		onClose();
	};

	return (
		<Dialog open={open} onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Button einfügen</DialogTitle>
					<DialogDescription>Ein auffälliger Link, z. B. zur Anmeldung oder zum Kontakt.</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="btn-insert-label">Beschriftung</Label>
						<Input id="btn-insert-label" value={label} onChange={(e) => setLabel(e.target.value)} />
					</div>
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="btn-insert-href">Link-Adresse *</Label>
						<Input
							id="btn-insert-href"
							value={href}
							autoFocus
							autoCapitalize="none"
							inputMode="url"
							onChange={(e) => setHref(e.target.value)}
							placeholder="https://…"
						/>
					</div>
					<label className="flex items-center gap-2 text-sm">
						<input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} className="h-4 w-4" />
						In neuem Tab öffnen
					</label>
					<DialogFooter onCancel={onClose} submitLabel="Einfügen" disabled={!href.trim()} />
				</form>
			</DialogContent>
		</Dialog>
	);
}

function YoutubeDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
	const [url, setUrl] = useState("");
	const [error, setError] = useState("");

	useEffect(() => {
		if (open) {
			setUrl("");
			setError("");
		}
	}, [open]);

	const submit = (e: React.FormEvent) => {
		e.preventDefault();
		e.stopPropagation();
		const ok = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
		if (!ok) {
			setError("Das sieht nicht nach einem YouTube-Link aus.");
			return;
		}
		onClose();
	};

	return (
		<Dialog open={open} onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>YouTube-Video einbetten</DialogTitle>
					<DialogDescription>
						Link zum Video einfügen. Es wird über youtube-nocookie.com eingebunden. Tipp: Ein YouTube-Link lässt sich auch direkt in den Text einfügen.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="yt-url">Link zum Video</Label>
						<Input
							id="yt-url"
							value={url}
							autoFocus
							autoCapitalize="none"
							inputMode="url"
							onChange={(e) => {
								setUrl(e.target.value);
								setError("");
							}}
							placeholder="https://www.youtube.com/watch?v=…"
						/>
						{error && <p className="text-destructive text-sm">{error}</p>}
					</div>
					<DialogFooter onCancel={onClose} submitLabel="Einbetten" disabled={!url.trim()} />
				</form>
			</DialogContent>
		</Dialog>
	);
}

function ImageAltDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
	const [alt, setAlt] = useState("");
	const src = editor.getAttributes("image").src as string | undefined;

	useEffect(() => {
		if (open) setAlt(editor.getAttributes("image").alt ?? "");
	}, [open, editor]);

	const submit = (e: React.FormEvent) => {
		e.preventDefault();
		e.stopPropagation();
		editor.chain().focus().updateAttributes("image", { alt: alt.trim() || null }).run();
		onClose();
	};

	return (
		<Dialog open={open} onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Bildbeschreibung</DialogTitle>
					<DialogDescription>
						Was ist auf dem Bild zu sehen? Wird von Screenreadern vorgelesen und hilft Suchmaschinen.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="flex flex-col gap-4">
					{src && <img src={src} alt="" className="max-h-40 self-start rounded-md border object-contain" />}
					<Input
						value={alt}
						autoFocus
						maxLength={300}
						onChange={(e) => setAlt(e.target.value)}
						placeholder="z. B. Gruppenfoto der Jugendmannschaft nach dem Turnier"
					/>
					<DialogFooter onCancel={onClose} submitLabel="Übernehmen" />
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function EditorDialogs({ editor, dialog, onClose }: EditorDialogsProps) {
	const insertImage = (src: string) => {
		editor.chain().focus().setImage({ src }).run();
	};

	return (
		<>
			<Dialog open={dialog === "upload"} onOpenChange={(o) => !o && onClose()}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Bild hochladen</DialogTitle>
						<DialogDescription>
							JPG, PNG, WebP, GIF oder SVG. Große Bilder werden automatisch verkleinert. Bilder lassen sich auch direkt in den Text ziehen oder einfügen.
						</DialogDescription>
					</DialogHeader>
					<MediaUpload
						onUploadComplete={(file: UploadedFileData) => {
							insertImage(file.url);
							onClose();
						}}
						autoUpload={true}
						showUploadButton={false}
						maxFiles={1}
					/>
				</DialogContent>
			</Dialog>

			<MediaSelector
				open={dialog === "library"}
				onOpenChange={(o) => !o && onClose()}
				filter="images"
				onSelect={(file: MediaFile) => {
					if (file.isImage) insertImage(file.url);
					onClose();
				}}
			/>

			<LinkDialog editor={editor} open={dialog === "link"} onClose={onClose} />
			<ButtonDialog editor={editor} open={dialog === "button"} onClose={onClose} />
			<YoutubeDialog editor={editor} open={dialog === "youtube"} onClose={onClose} />
			<ImageAltDialog editor={editor} open={dialog === "imageAlt"} onClose={onClose} />
		</>
	);
}

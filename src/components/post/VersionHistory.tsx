import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { ArrowLeft, History, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { formatWhen, statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getExtensions } from "@/components/editor/extensions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatFieldValue, isImageValue, type ContentType, type FieldDef } from "@/lib/content-types";
import type { Post, PostVersion, PostVersionSummary } from "@/types/post";

interface VersionHistoryProps {
	postId: string;
	type: ContentType;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Übernimmt einen früheren Stand ins Formular (noch nicht gespeichert) */
	onRestore: (post: Partial<Post>, version: PostVersionSummary) => void;
}

/** Nur-Lese-Ansicht eines früheren Inhalts (über den Editor, damit nur erlaubtes HTML erscheint) */
function ContentPreview({ html }: { html: string }) {
	const editor = useEditor({
		extensions: getExtensions(),
		content: html,
		editable: false,
		immediatelyRender: false,
		editorProps: { attributes: { class: "tiptap-editor px-0 py-0" } },
	});
	useEffect(() => {
		if (editor && editor.getHTML() !== html) editor.commands.setContent(html, { emitUpdate: false });
	}, [editor, html]);
	return <EditorContent editor={editor} />;
}

/** Eigene Felder einer Version als Liste „Bezeichnung: Wert“ */
function FieldValues({ fields, values }: { fields: FieldDef[]; values: Record<string, unknown> }) {
	const rows = fields
		.map((field) => ({ field, value: values[field.key] }))
		.filter(({ field, value }) => formatFieldValue(field, value) !== "" || (field.type === "toggle" && value === true));
	if (!rows.length) return null;
	return (
		<dl className="grid gap-x-4 gap-y-2 rounded-lg border p-3 text-sm sm:grid-cols-[auto_1fr]">
			{rows.map(({ field, value }) => (
				<div key={field.key} className="contents">
					<dt className="text-muted-foreground">{field.label}</dt>
					<dd className="min-w-0 break-words">
						{field.type === "image" && isImageValue(value) ? (
							<img src={value.src} alt={value.alt ?? ""} className="h-16 rounded border object-cover" />
						) : field.type === "list" && Array.isArray(value) ? (
							<ul className="space-y-0.5">
								{value.map((row, index) => (
									<li key={index}>
										{(field.fields ?? [])
											.map((sub) => formatFieldValue(sub, (row as Record<string, unknown>)[sub.key]))
											.filter(Boolean)
											.join(" · ")}
									</li>
								))}
							</ul>
						) : (
							formatFieldValue(field, value)
						)}
					</dd>
				</div>
			))}
		</dl>
	);
}

export function VersionHistory({ postId, type, open, onOpenChange, onRestore }: VersionHistoryProps) {
	const [versions, setVersions] = useState<PostVersionSummary[] | null>(null);
	const [selected, setSelected] = useState<PostVersionSummary | null>(null);
	const [detail, setDetail] = useState<PostVersion | null>(null);
	const [loadingDetail, setLoadingDetail] = useState(false);

	useEffect(() => {
		if (!open) return;
		setVersions(null);
		setSelected(null);
		setDetail(null);
		api<PostVersionSummary[]>("post-versions", { query: { id: postId, type: type.key } })
			.then(setVersions)
			.catch((error) => {
				toast.error(errorMessage(error, "Versionen konnten nicht geladen werden"));
				setVersions([]);
			});
	}, [open, postId, type.key]);

	const show = async (version: PostVersionSummary) => {
		setSelected(version);
		setDetail(null);
		setLoadingDetail(true);
		try {
			setDetail(await api<PostVersion>("post-version", { query: { id: postId, type: type.key, version: version.id } }));
		} catch (error) {
			toast.error(errorMessage(error, "Version konnte nicht geladen werden"));
			setSelected(null);
		} finally {
			setLoadingDetail(false);
		}
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="sm:max-w-xl">
				<SheetHeader>
					<SheetTitle className="flex items-center gap-2">
						<History className="h-4 w-4" />
						Frühere Versionen
					</SheetTitle>
					<SheetDescription>
						Gesichert wird beim Veröffentlichen und während des Schreibens etwa alle 10 Minuten.
					</SheetDescription>
				</SheetHeader>

				{selected ? (
					<div className="flex min-h-0 flex-1 flex-col">
						<div className="flex items-center gap-2 border-b px-3 py-2">
							<Button type="button" variant="ghost" size="sm" onClick={() => setSelected(null)}>
								<ArrowLeft className="mr-1 h-4 w-4" />
								Alle Versionen
							</Button>
						</div>
						<div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
							{loadingDetail || !detail ? (
								<div className="text-muted-foreground flex justify-center py-12">
									<Loader2 className="h-5 w-5 animate-spin" />
								</div>
							) : (
								<article className="space-y-3">
									<p className="text-muted-foreground text-sm">
										Stand vom {formatWhen(selected.savedAt)}
										{selected.savedBy ? ` · ${selected.savedBy}` : ""}
									</p>
									{!type.single && <h2 className="text-2xl font-bold">{detail.post.title}</h2>}
									<FieldValues fields={type.fields} values={(detail.post.fields as Record<string, unknown>) ?? {}} />
									{type.standard.content && <ContentPreview html={detail.post.content ?? ""} />}
								</article>
							)}
						</div>
						<div className="border-t px-5 py-3">
							<Button
								type="button"
								className="w-full"
								disabled={!detail}
								onClick={() => {
									if (!detail) return;
									onRestore(detail.post, selected);
									onOpenChange(false);
								}}
							>
								<RotateCcw className="mr-2 h-4 w-4" />
								Diesen Stand übernehmen
							</Button>
							<p className="text-muted-foreground mt-2 text-center text-xs">
								Der Stand wird ins Formular geladen. Erst mit Speichern bzw. Veröffentlichen wird er übernommen.
							</p>
						</div>
					</div>
				) : (
					<div className="min-h-0 flex-1 overflow-y-auto p-2">
						{versions === null ? (
							<div className="text-muted-foreground flex justify-center py-12">
								<Loader2 className="h-5 w-5 animate-spin" />
							</div>
						) : versions.length === 0 ? (
							<p className="text-muted-foreground px-3 py-8 text-center text-sm">
								Noch keine früheren Versionen. Sie entstehen, sobald der Eintrag geändert wird.
							</p>
						) : (
							<ul className="space-y-1">
								{versions.map((version) => (
									<li key={version.id}>
										<button
											type="button"
											onClick={() => show(version)}
											className={cn(
												"hover:bg-muted flex w-full items-start justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
											)}
										>
											<div className="min-w-0">
												<p className="font-medium">{formatWhen(version.savedAt)}</p>
												<p className="text-muted-foreground truncate text-sm">
													{type.single ? `${version.words} Wörter` : `${version.title || "Ohne Titel"} · ${version.words} Wörter`}
												</p>
												{version.savedBy && <p className="text-muted-foreground text-xs">{version.savedBy}</p>}
											</div>
											{!type.single && (
												<Badge variant={version.status === "published" ? "default" : "secondary"} className="shrink-0">
													{statusLabel(version.status)}
												</Badge>
											)}
										</button>
									</li>
								))}
							</ul>
						)}
					</div>
				)}
			</SheetContent>
		</Sheet>
	);
}

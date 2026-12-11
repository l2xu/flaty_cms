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
import type { Post, PostVersion, PostVersionSummary } from "@/types/post";

interface VersionHistoryProps {
	postId: string;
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

export function VersionHistory({ postId, open, onOpenChange, onRestore }: VersionHistoryProps) {
	const [versions, setVersions] = useState<PostVersionSummary[] | null>(null);
	const [selected, setSelected] = useState<PostVersionSummary | null>(null);
	const [detail, setDetail] = useState<PostVersion | null>(null);
	const [loadingDetail, setLoadingDetail] = useState(false);

	useEffect(() => {
		if (!open) return;
		setVersions(null);
		setSelected(null);
		setDetail(null);
		api<PostVersionSummary[]>("post-versions", { query: { id: postId } })
			.then(setVersions)
			.catch((error) => {
				toast.error(errorMessage(error, "Versionen konnten nicht geladen werden"));
				setVersions([]);
			});
	}, [open, postId]);

	const show = async (version: PostVersionSummary) => {
		setSelected(version);
		setDetail(null);
		setLoadingDetail(true);
		try {
			setDetail(await api<PostVersion>("post-version", { query: { id: postId, version: version.id } }));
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
									<h2 className="text-2xl font-bold">{detail.post.title}</h2>
									<ContentPreview html={detail.post.content ?? ""} />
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
													{version.title || "Ohne Titel"} · {version.words} Wörter
												</p>
												{version.savedBy && <p className="text-muted-foreground text-xs">{version.savedBy}</p>}
											</div>
											<Badge variant={version.status === "published" ? "default" : "secondary"} className="shrink-0">
												{statusLabel(version.status)}
											</Badge>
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

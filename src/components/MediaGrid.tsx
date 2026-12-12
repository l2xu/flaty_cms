import { useState, useCallback } from "react";
import { Link } from "react-router";
import type { MediaFile } from "@/types/media";
import { formatFileSize, formatDate } from "@/types/media";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Copy,
	Download,
	Trash2,
	Edit2,
	FileText,
	Check,
	AlertTriangle,
	Loader2,
	ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { absoluteUrl, api } from "@/lib/api";
import { entryPath, typePath } from "@/lib/content-types";

/** Wo eine Datei verwendet wird (Eintrag eines Inhaltstyps) */
interface PostUsage {
	id: string;
	type: string;
	typeLabel: string;
	single: boolean;
	title: string;
	slug: string;
	status: string;
}

interface MediaGridProps {
	files: MediaFile[];
	onDelete: (filename: string) => void;
	onRename: (oldFilename: string, newFilename: string) => void;
}

export function MediaGrid({ files, onDelete, onRename }: MediaGridProps) {
	const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);
	const [deleteFile, setDeleteFile] = useState<MediaFile | null>(null);
	const [usagePosts, setUsagePosts] = useState<PostUsage[]>([]);
	const [usageLoading, setUsageLoading] = useState(false);
	const [renameFile, setRenameFile] = useState<MediaFile | null>(null);
	const [newFilename, setNewFilename] = useState("");

	const copyUrl = (url: string, filename: string) => {
		navigator.clipboard.writeText(absoluteUrl(url));
		toast.success(`URL kopiert: ${filename}`);
	};

	const downloadFile = (url: string, filename: string) => {
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		toast.success(`Download gestartet: ${filename}`);
	};

	const openDeleteDialog = useCallback(async (file: MediaFile) => {
		setPreviewFile(null);
		setDeleteFile(file);
		setUsageLoading(true);
		setUsagePosts([]);
		try {
			const data = await api<{ posts: PostUsage[] }>("media-usage", {
				query: { file: file.filename },
			});
			setUsagePosts(data.posts);
		} catch {
			// Usage check failed – show dialog without usage info
		} finally {
			setUsageLoading(false);
		}
	}, []);

	const handleDelete = () => {
		if (deleteFile) {
			onDelete(deleteFile.filename);
			setDeleteFile(null);
			setUsagePosts([]);
		}
	};

	const handleRename = () => {
		if (renameFile && newFilename.trim()) {
			onRename(renameFile.filename, newFilename);
			setRenameFile(null);
			setNewFilename("");
		}
	};

	const openRenameDialog = (file: MediaFile) => {
		setPreviewFile(null);
		setRenameFile(file);
		const match = file.filename.match(/^\d+-(.+)(\.[^.]+)$/);
		if (match) {
			setNewFilename(match[1] + match[2]);
		} else {
			setNewFilename(file.filename);
		}
	};

	const displayName = (filename: string) => filename.replace(/^\d+-/, "");

	if (files.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center py-16 text-center">
				<FileText className="h-16 w-16 text-muted-foreground mb-4" />
				<h3 className="text-lg font-semibold mb-2">Keine Dateien</h3>
				<p className="text-sm text-muted-foreground">
					Lade dein erstes Bild oder Dokument hoch
				</p>
			</div>
		);
	}

	return (
		<>
			{/* ── Grid ───────────────────────────────────────────────── */}
			<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
				{files.map((file) => (
					<div
						key={file.filename}
						className="group relative border rounded-lg overflow-hidden bg-card hover:shadow-md transition-shadow cursor-pointer"
						onClick={() => setPreviewFile(file)}
					>
						{/* Thumbnail */}
						<div className="aspect-square bg-muted flex items-center justify-center relative">
							{file.isImage ? (
								<img
									src={file.url}
									alt={file.filename}
									loading="lazy"
									className="absolute inset-0 h-full w-full object-cover"
								/>
							) : (
								<FileText className="h-12 w-12 text-muted-foreground" />
							)}
							<div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
								<span className="text-white text-xs font-medium px-2 text-center">
									Vorschau
								</span>
							</div>
						</div>

						{/* File info */}
						<div className="p-2.5">
							<p
								className="text-xs font-medium truncate mb-1 leading-snug"
								title={displayName(file.filename)}
							>
								{displayName(file.filename)}
							</p>
							<div className="flex items-center justify-between text-xs text-muted-foreground">
								<span>{formatFileSize(file.size)}</span>
								<span>{formatDate(file.createdAt)}</span>
							</div>
						</div>
					</div>
				))}
			</div>

			{/* ── Preview Overlay ───────────────────────────────────── */}
			{previewFile && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
					onClick={() => setPreviewFile(null)}
				>
					<div
						className="relative flex flex-col bg-white rounded-xl shadow-2xl overflow-hidden"
						style={{ width: "min(900px, 94vw)", maxHeight: "90vh" }}
						onClick={(e) => e.stopPropagation()}
					>
						{/* Header */}
						<div className="flex items-start justify-between gap-4 px-5 py-4 border-b shrink-0">
							<div className="min-w-0">
								<p
									className="font-semibold text-base leading-tight truncate"
									title={displayName(previewFile.filename)}
								>
									{displayName(previewFile.filename)}
								</p>
								<p className="text-xs text-muted-foreground mt-0.5">
									{formatFileSize(previewFile.size)} &bull;{" "}
									{formatDate(previewFile.createdAt)}
								</p>
							</div>
							<button
								type="button"
								className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
								onClick={() => setPreviewFile(null)}
								aria-label="Schließen"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="18"
									height="18"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
								>
									<line x1="18" y1="6" x2="6" y2="18" />
									<line x1="6" y1="6" x2="18" y2="18" />
								</svg>
							</button>
						</div>

						{/* Preview area – grows to fill available space */}
						<div className="relative flex-1 min-h-0 bg-muted/40 flex items-center justify-center">
							{previewFile.isImage ? (
								<img
									src={previewFile.url}
									alt={displayName(previewFile.filename)}
									className="max-w-full max-h-full object-contain"
									style={{ maxHeight: "calc(90vh - 130px)" }}
								/>
							) : (
								<div className="flex flex-col items-center justify-center py-20 px-8 text-center">
									<FileText className="h-20 w-20 text-muted-foreground mb-4" />
									<p className="text-sm text-muted-foreground">
										Vorschau für diesen Dateityp nicht verfügbar
									</p>
								</div>
							)}
						</div>

						{/* Action bar */}
						<div className="flex items-center justify-between gap-3 px-5 py-3 border-t bg-white shrink-0">
							<div className="flex items-center gap-2 flex-wrap">
								<Button
									variant="outline"
									size="sm"
									onClick={() => copyUrl(previewFile.url, previewFile.filename)}
								>
									<Copy className="h-4 w-4 mr-1.5" />
									URL kopieren
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() =>
										downloadFile(previewFile.url, previewFile.filename)
									}
								>
									<Download className="h-4 w-4 mr-1.5" />
									Download
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => openRenameDialog(previewFile)}
								>
									<Edit2 className="h-4 w-4 mr-1.5" />
									Umbenennen
								</Button>
							</div>
							<Button
								variant="destructive"
								size="sm"
								onClick={() => openDeleteDialog(previewFile)}
							>
								<Trash2 className="h-4 w-4 mr-1.5" />
								Löschen
							</Button>
						</div>
					</div>
				</div>
			)}

			{/* ── Delete Confirmation Dialog ────────────────────────── */}
			<Dialog
				open={!!deleteFile}
				onOpenChange={(open) => {
					if (!open) {
						setDeleteFile(null);
						setUsagePosts([]);
					}
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle>Datei löschen?</DialogTitle>
						<DialogDescription>
							<span className="font-semibold text-foreground">
								{deleteFile ? displayName(deleteFile.filename) : ""}
							</span>{" "}
							wird permanent gelöscht.
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-4 py-1">
						{usageLoading ? (
							<div className="flex items-center gap-2 text-sm text-muted-foreground">
								<Loader2 className="h-4 w-4 animate-spin" />
								<span>Prüfe, wo die Datei verwendet wird…</span>
							</div>
						) : usagePosts.length > 0 ? (
							<div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 p-4 space-y-3">
								<div className="flex items-start gap-2">
									<AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500 mt-0.5 shrink-0" />
									<p className="text-sm font-medium text-amber-800 dark:text-amber-400">
										Wird an {usagePosts.length === 1 ? "einer Stelle" : `${usagePosts.length} Stellen`}{" "}
										verwendet:
									</p>
								</div>
								<ul className="space-y-1.5 ml-6">
									{usagePosts.map((post) => (
										<li key={post.id} className="flex items-center gap-1.5">
											<span className="text-sm text-amber-900 dark:text-amber-300 font-medium truncate flex-1">
												{post.single ? post.typeLabel : post.title}
												{!post.single && (
													<span className="ml-1.5 text-xs font-normal opacity-75">({post.typeLabel})</span>
												)}
											</span>
											<Link
												to={post.single ? typePath(post.type) : entryPath(post.type, post.id)}
												target="_blank"
												className="shrink-0 text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200"
												title="Bearbeiten"
											>
												<ExternalLink className="h-3.5 w-3.5" />
											</Link>
										</li>
									))}
								</ul>
								<p className="text-xs text-amber-700 dark:text-amber-400 ml-6">
									Beim Löschen wird die Datei dort automatisch entfernt.
								</p>
							</div>
						) : (
							<p className="text-sm text-muted-foreground">
								Diese Aktion kann nicht rückgängig gemacht werden.
							</p>
						)}
					</div>

					<DialogFooter className="gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setDeleteFile(null);
								setUsagePosts([]);
							}}
						>
							Abbrechen
						</Button>
						<Button
							variant="destructive"
							onClick={handleDelete}
							disabled={usageLoading}
						>
							<Trash2 className="h-4 w-4 mr-1.5" />
							{usageLoading ? "Prüfe…" : "Löschen"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* ── Rename Dialog ─────────────────────────────────────── */}
			<Dialog
				open={!!renameFile}
				onOpenChange={(open) => {
					if (!open) {
						setRenameFile(null);
						setNewFilename("");
					}
				}}
			>
				<DialogContent className="max-w-sm">
					<DialogHeader>
						<DialogTitle>Datei umbenennen</DialogTitle>
						<DialogDescription>
							Neuen Namen für{" "}
							<span className="font-semibold text-foreground">
								{renameFile ? displayName(renameFile.filename) : ""}
							</span>{" "}
							eingeben
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-2 py-2">
						<Label htmlFor="filename">Neuer Dateiname</Label>
						<Input
							id="filename"
							value={newFilename}
							onChange={(e) => setNewFilename(e.target.value)}
							placeholder="Dateiname eingeben"
							autoFocus
							onKeyDown={(e) => {
								if (e.key === "Enter") handleRename();
							}}
						/>
					</div>
					<DialogFooter className="gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setRenameFile(null);
								setNewFilename("");
							}}
						>
							Abbrechen
						</Button>
						<Button onClick={handleRename} disabled={!newFilename.trim()}>
							<Check className="h-4 w-4 mr-1.5" />
							Umbenennen
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

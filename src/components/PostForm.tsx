import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { toast } from "sonner";
import { createPostSchema, type CreatePostInput } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { liveHint, useDeploy, type AutoDeployResult } from "@/lib/deploy";
import { formatWhen, statusLabel } from "@/lib/format";
import {
	clearLocalDraft,
	differsFrom,
	localDraftKey,
	readLocalDraft,
	writeLocalDraft,
	type LocalDraft,
} from "@/lib/local-draft";
import type { Post, PostVersionSummary } from "@/types/post";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Editor } from "@/components/editor/Editor";
import { TagInput, invalidateTagSuggestions } from "@/components/post/TagInput";
import { ImagePicker } from "@/components/post/ImagePicker";
import { GooglePreview, LengthHint, SocialPreview, plainText } from "@/components/post/SearchPreview";
import { VersionHistory } from "@/components/post/VersionHistory";
import {
	ChevronDown,
	ChevronUp,
	Search,
	ArrowLeft,
	FileText,
	History,
	Loader2,
	Send,
	Trash2,
	CloudOff,
} from "lucide-react";

interface PostFormProps {
	/** Existing post for edit mode, undefined for create mode */
	post?: Post;
}

/** Entwürfe werden nach einer kurzen Tipp-Pause automatisch gespeichert */
const AUTOSAVE_DELAY_MS = 2500;
/** Sicherheitskopie im Browser (auch für neue und veröffentlichte Einträge) */
const LOCAL_BACKUP_DELAY_MS = 600;

/** Felder, die beim Wiederherstellen einer Version übernommen werden */
const RESTORABLE_FIELDS = [
	"title", "slug", "content", "excerpt", "featuredImage", "featuredImageAlt", "tags", "date",
	"metaTitle", "metaDescription", "keywords", "ogTitle", "ogDescription", "ogImage",
] as const;

const SEO_FIELDS = ["metaTitle", "metaDescription", "keywords", "ogTitle", "ogDescription", "ogImage"];

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const SAVE_SHORTCUT = isMac ? "⌘S" : "Strg+S";

/** save: als Entwurf speichern · publish: veröffentlichen bzw. Änderungen übernehmen · unpublish: zurückziehen */
type SaveMode = "save" | "publish" | "unpublish";

interface PublishResponse {
	post: Post;
	deploy: AutoDeployResult | null;
}

function initialValues(post: Post | undefined, author: string): CreatePostInput {
	return {
		title: post?.title || "",
		slug: post?.slug || "",
		content: post?.content || "",
		author: post?.author || author,
		status: post?.status || "draft",
		featuredImage: post?.featuredImage || "",
		featuredImageAlt: post?.featuredImageAlt || "",
		tags: post?.tags || [],
		date: post?.date || "",
		metaTitle: post?.metaTitle || "",
		metaDescription: post?.metaDescription || "",
		keywords: post?.keywords || [],
		ogTitle: post?.ogTitle || "",
		ogDescription: post?.ogDescription || "",
		ogImage: post?.ogImage || "",
		// Ältere Dateien können metadata als [] enthalten – das Formular braucht ein Objekt
		metadata: post?.metadata && !Array.isArray(post.metadata) ? post.metadata : {},
	};
}

export function PostForm({ post }: PostFormProps) {
	const navigate = useNavigate();
	const { user, labels, fields, branding } = useAuth();
	const showSeoSection = fields.seo || fields.og;
	const seoSectionTitle =
		fields.seo && fields.og ? "SEO & Social Media" : fields.seo ? "SEO" : "Social Media";
	const { status: deployStatus, announce } = useDeploy();
	const isEditMode = !!post;
	const draftKey = localDraftKey(user?.username, post?.id);

	/** Zuletzt gespeicherter Stand vom Server (für den Hinweis „noch nicht auf der Website“) */
	const [savedPost, setSavedPost] = useState<Post | undefined>(post);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitMode, setSubmitMode] = useState<SaveMode | null>(null);
	const [isAutoSaving, setIsAutoSaving] = useState(false);
	const [autoSaveFailed, setAutoSaveFailed] = useState(false);
	const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
	const [lastSaved, setLastSaved] = useState<Date | null>(null);
	const [seoOpen, setSeoOpen] = useState(false);
	const [generalOpen, setGeneralOpen] = useState(true);
	const [historyOpen, setHistoryOpen] = useState(false);
	// Slug folgt dem Titel, bis er von Hand geändert wurde (nur bei neuen Beiträgen)
	const slugTouched = useRef(isEditMode);

	const defaults = useMemo(() => initialValues(post, user?.name ?? ""), []); // eslint-disable-line react-hooks/exhaustive-deps

	const form = useForm<CreatePostInput>({
		resolver: zodResolver(createPostSchema),
		defaultValues: defaults,
	});

	// Sicherheitskopie aus dem Browser anbieten, wenn sie sich vom geladenen Stand unterscheidet
	const [localDraft, setLocalDraft] = useState<LocalDraft | null>(() => {
		const draft = readLocalDraft(draftKey);
		return draft && differsFrom(draft, defaults) ? draft : null;
	});

	// ── Änderungen verfolgen ────────────────────────────────────────────────
	/** Zählt jede Bearbeitung – so merkt das Speichern, ob währenddessen weitergetippt wurde */
	const editTick = useRef(0);
	const [pendingTick, setPendingTick] = useState(0);
	/** Nach dem Wiederherstellen: beim nächsten Speichern den bisherigen Stand sicher als Version behalten */
	const forceSnapshot = useRef(false);
	const saveQuery = (id: string | undefined) => ({ id, snapshot: forceSnapshot.current ? "1" : undefined });

	const markChanged = useCallback(() => {
		editTick.current += 1;
		setHasUnsavedChanges(true);
		setPendingTick(editTick.current);
	}, []);

	// Nur echte Eingaben (type "change"), nicht der automatisch erzeugte Slug.
	// formState.isDirty taugt hier nicht – React Hook Form berechnet es nur, wenn es gelesen wird.
	useEffect(() => {
		const subscription = form.watch((_value, { type }) => {
			if (type === "change") markChanged();
		});
		return () => subscription.unsubscribe();
	}, [form, markChanged]);

	// Auto-generate slug from title
	const watchTitle = form.watch("title");
	useEffect(() => {
		if (!slugTouched.current) {
			form.setValue("slug", slugify(watchTitle || ""), { shouldDirty: false });
		}
	}, [watchTitle, form]);

	// Warn before leaving with unsaved changes
	useEffect(() => {
		const handleBeforeUnload = (e: BeforeUnloadEvent) => {
			if (hasUnsavedChanges) {
				e.preventDefault();
				e.returnValue = "";
			}
		};
		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [hasUnsavedChanges]);

	/** Übernimmt den gespeicherten Stand, ohne in der Zwischenzeit Getipptes zu überschreiben. */
	const applySaved = useCallback(
		(saved: Post, tickAtStart: number) => {
			if (form.getValues("slug") !== saved.slug) form.setValue("slug", saved.slug);
			if (form.getValues("status") !== saved.status) form.setValue("status", saved.status);
			setSavedPost(saved);
			setLastSaved(new Date());
			setAutoSaveFailed(false);
			forceSnapshot.current = false;
			if (editTick.current === tickAtStart) {
				setHasUnsavedChanges(false);
				clearLocalDraft(draftKey);
			}
			invalidateTagSuggestions();
		},
		[form, draftKey],
	);

	const status = form.watch("status");
	const isPublished = status === "published";
	const hint = liveHint(isPublished, savedPost?.updatedAt, deployStatus);

	// ── Automatisch speichern ───────────────────────────────────────────────
	// Nur Entwürfe: Änderungen an veröffentlichten Inhalten gehen erst mit
	// „Änderungen veröffentlichen“ raus. Für alles gibt es die Kopie im Browser.
	const autoSave = async () => {
		if (!post || isSubmitting || isAutoSaving) return;
		const values = form.getValues();
		if (values.status === "published" || !createPostSchema.safeParse(values).success) return;
		const tick = editTick.current;
		setIsAutoSaving(true);
		try {
			const saved = await api<Post>("post-save", { query: saveQuery(post.id), body: values });
			applySaved(saved, tick);
		} catch (error) {
			console.error("Auto-save error:", error);
			setAutoSaveFailed(true);
		} finally {
			setIsAutoSaving(false);
		}
	};
	const autoSaveRef = useRef(autoSave);
	autoSaveRef.current = autoSave;

	useEffect(() => {
		if (!pendingTick) return;
		const backup = setTimeout(
			() => writeLocalDraft(draftKey, form.getValues(), savedPost?.updatedAt),
			LOCAL_BACKUP_DELAY_MS,
		);
		const auto = setTimeout(() => autoSaveRef.current(), AUTOSAVE_DELAY_MS);
		return () => {
			clearTimeout(backup);
			clearTimeout(auto);
		};
	}, [pendingTick]); // eslint-disable-line react-hooks/exhaustive-deps

	// ── Speichern / Veröffentlichen ─────────────────────────────────────────
	const save = async (values: CreatePostInput, mode: SaveMode) => {
		if (
			mode === "unpublish" &&
			!confirm(`„${values.title}“ von der Website nehmen? Der Inhalt bleibt als Entwurf erhalten.`)
		) {
			return;
		}
		const wasPublished = values.status === "published";
		const tick = editTick.current;
		setIsSubmitting(true);
		setSubmitMode(mode);
		try {
			let saved: Post;
			if (mode === "save") {
				saved = await api<Post>("post-save", { query: saveQuery(post?.id), body: values });
				toast.success(isEditMode ? "Entwurf gespeichert" : "Entwurf angelegt");
			} else {
				const result = await api<PublishResponse>(mode === "publish" ? "post-publish" : "post-unpublish", {
					query: saveQuery(post?.id),
					body: values,
				});
				saved = result.post;
				announce(
					mode === "unpublish"
						? `${labels.post} zurückgezogen`
						: wasPublished
							? "Änderungen veröffentlicht"
							: `${labels.post} veröffentlicht`,
					result.deploy,
				);
			}
			applySaved(saved, tick);
			if (!isEditMode) {
				clearLocalDraft(draftKey);
				navigate(`/posts/${saved.id}`, { replace: true });
			}
		} catch (error) {
			toast.error(errorMessage(error, `${labels.post} konnte nicht gespeichert werden`));
		} finally {
			setIsSubmitting(false);
			setSubmitMode(null);
		}
	};

	const submitAs = (mode: SaveMode) =>
		form.handleSubmit(
			(values) => save(values, mode),
			// Ungültige Felder nie still verschlucken: Bereich aufklappen und sagen, was fehlt
			(errors) => {
				const names = Object.keys(errors);
				if (names.some((name) => SEO_FIELDS.includes(name))) setSeoOpen(true);
				if (names.some((name) => !SEO_FIELDS.includes(name))) setGeneralOpen(true);
				const messages = names.map((name) => errors[name as keyof typeof errors]?.message).filter(Boolean);
				toast.error("Bitte die markierten Felder prüfen", {
					description: messages.length ? messages.join(" · ") : `Ungültige Angaben: ${names.join(", ")}`,
				});
			},
		);

	// Strg+S / ⌘S: das, was der Hauptknopf gerade tut
	const shortcutRef = useRef<() => void>(() => {});
	shortcutRef.current = () => {
		if (isSubmitting) return;
		if (isEditMode && !hasUnsavedChanges) {
			toast("Alles gespeichert", { duration: 1500 });
			return;
		}
		submitAs(isPublished ? "publish" : "save")();
	};
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "s") {
				e.preventDefault();
				shortcutRef.current();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	// ── Löschen (Papierkorb) ────────────────────────────────────────────────
	const handleDelete = async () => {
		if (!post) return;
		const title = form.getValues("title");
		const wasPublished = savedPost?.status === "published";
		if (
			wasPublished &&
			!confirm(
				`„${title}“ löschen? Der Eintrag verschwindet mit dem nächsten Website-Update von der Website. Im Papierkorb lässt er sich wiederherstellen.`,
			)
		) {
			return;
		}
		setIsSubmitting(true);
		try {
			const result = await api<{ deploy: AutoDeployResult | null }>("post-delete", {
				query: { id: post.id },
				post: true,
			});
			setHasUnsavedChanges(false);
			clearLocalDraft(draftKey);
			const undo = async () => {
				try {
					const restored = await api<PublishResponse>("trash-restore", {
						query: { id: post.id },
						body: { keepStatus: true },
					});
					announce(`${labels.post} wiederhergestellt`, restored.deploy);
					navigate(`/posts/${post.id}`);
				} catch (error) {
					toast.error(errorMessage(error, "Konnte nicht wiederhergestellt werden"));
				}
			};
			announce(`„${title}“ in den Papierkorb gelegt`, result.deploy, {
				action: { label: "Rückgängig", onClick: undo },
				duration: 8000,
			});
			navigate("/");
		} catch (error) {
			toast.error(errorMessage(error, `${labels.post} konnte nicht gelöscht werden`));
		} finally {
			setIsSubmitting(false);
		}
	};

	// ── Versionen und Sicherheitskopie ──────────────────────────────────────
	const loadValues = (values: Partial<CreatePostInput>) => {
		for (const field of RESTORABLE_FIELDS) {
			const value = values[field];
			const empty = field === "tags" || field === "keywords" ? [] : "";
			form.setValue(field, (value ?? empty) as never);
		}
		slugTouched.current = true;
		forceSnapshot.current = true;
		markChanged();
	};

	const restoreVersion = (restored: Partial<Post>, version: PostVersionSummary) => {
		loadValues(restored as Partial<CreatePostInput>);
		toast.success(`Stand vom ${formatWhen(version.savedAt)} geladen`, {
			description: isPublished
				? "Mit „Änderungen veröffentlichen“ wird er übernommen."
				: "Wird gleich automatisch als Entwurf gespeichert.",
		});
	};

	const restoreLocalDraft = () => {
		if (!localDraft) return;
		loadValues(localDraft.values);
		setLocalDraft(null);
		toast.success("Ungespeicherte Änderungen wiederhergestellt");
	};

	const goBack = () => {
		if (hasUnsavedChanges && !confirm("Ungespeicherte Änderungen verwerfen?")) return;
		if (hasUnsavedChanges) clearLocalDraft(draftKey);
		navigate("/");
	};

	// ── Vorschau-Werte ──────────────────────────────────────────────────────
	const [title, metaTitle, metaDescription, ogTitle, ogDescription, ogImage, featuredImage, slug, content] = form.watch([
		"title", "metaTitle", "metaDescription", "ogTitle", "ogDescription", "ogImage", "featuredImage", "slug", "content",
	]);
	const previewDescription = useMemo(
		() => (seoOpen ? metaDescription || plainText(content ?? "") : ""),
		[seoOpen, metaDescription, content],
	);

	const saveStateText = isAutoSaving
		? "Speichert …"
		: hasUnsavedChanges
			? isPublished
				? "Ungespeicherte Änderungen – noch nicht veröffentlicht"
				: "Ungespeicherte Änderungen"
			: lastSaved
				? `Gespeichert um ${lastSaved.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`
				: "";

	/** Haupt-Knöpfe: oben rechts am Desktop, unten fixiert auf dem Handy */
	const actionButtons = (
		<>
			{isPublished ? (
				<>
					<Button
						type="button"
						variant="outline"
						disabled={isSubmitting}
						onClick={submitAs("unpublish")}
						title="Von der Website nehmen, als Entwurf behalten"
						className="flex-1 md:flex-none"
					>
						{submitMode === "unpublish" ? "Wird zurückgezogen…" : "Zurückziehen"}
					</Button>
					<Button
						type="button"
						disabled={isSubmitting}
						onClick={submitAs("publish")}
						title={`Speichern und veröffentlichen (${SAVE_SHORTCUT})`}
						className="flex-[2] md:flex-none"
					>
						{submitMode === "publish" ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Send className="mr-2 h-4 w-4" />
						)}
						{deployStatus?.autoDeploy ? (
							<>
								<span className="md:hidden">Veröffentlichen</span>
								<span className="hidden md:inline">Änderungen veröffentlichen</span>
							</>
						) : (
							"Speichern"
						)}
					</Button>
				</>
			) : (
				<>
					<Button
						type="button"
						variant="outline"
						disabled={isSubmitting}
						onClick={submitAs("save")}
						title={`Speichern, ohne zu veröffentlichen (${SAVE_SHORTCUT})`}
						className="flex-1 md:flex-none"
					>
						{submitMode === "save" ? "Speichert…" : "Speichern"}
					</Button>
					<Button type="button" disabled={isSubmitting} onClick={submitAs("publish")} className="flex-1 md:flex-none">
						{submitMode === "publish" ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Send className="mr-2 h-4 w-4" />
						)}
						Veröffentlichen
					</Button>
				</>
			)}
		</>
	);

	return (
		<Form {...form}>
			<form
				onSubmit={(e) => {
					e.preventDefault();
					// Enter in einem Feld speichert Entwürfe; Veröffentlichtes nur per Button
					if (!isPublished) submitAs("save")();
				}}
				className="space-y-6 pb-24 md:space-y-8 md:pb-0"
			>
				{/* ── Header ─────────────────────────────────────────── */}
				<div className="flex flex-col gap-3 border-b pb-4 md:flex-row md:items-center md:justify-between md:pb-6">
					<div className="flex min-w-0 items-start gap-1 md:items-center md:gap-3">
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={goBack}
							title="Zurück zur Übersicht"
							className="-ml-2 shrink-0 md:ml-0"
						>
							<ArrowLeft className="h-5 w-5" />
						</Button>
						<div className="min-w-0 flex-1">
							<h1 className="text-2xl font-bold md:text-3xl">
								{isEditMode ? `${labels.post} bearbeiten` : labels.newPost}
							</h1>
							<div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
								<Badge variant={isPublished ? "default" : "secondary"}>{statusLabel(status)}</Badge>
								{hint === "pending" && (
									<span className="font-medium text-amber-700">Noch nicht auf der Website</span>
								)}
								{hint === "updating" && (
									<span className="flex items-center gap-1">
										<Loader2 className="h-3 w-3 animate-spin" />
										Wird auf die Website gebracht …
									</span>
								)}
								{autoSaveFailed && hasUnsavedChanges ? (
									<span className="flex items-center gap-1 font-medium text-amber-700">
										<CloudOff className="h-3.5 w-3.5" />
										Nicht automatisch gespeichert
									</span>
								) : (
									<span aria-live="polite">{saveStateText}</span>
								)}
							</div>
						</div>
						{/* Nebenaktionen */}
						<div className="flex shrink-0 items-center md:hidden">
							{isEditMode && (
								<>
									<Button type="button" variant="ghost" size="icon" onClick={() => setHistoryOpen(true)} title="Frühere Versionen">
										<History className="h-4 w-4" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										disabled={isSubmitting}
										onClick={handleDelete}
										title="In den Papierkorb"
										className="text-muted-foreground hover:text-destructive"
									>
										<Trash2 className="h-4 w-4" />
									</Button>
								</>
							)}
						</div>
					</div>
					<div className="hidden items-center gap-2 md:flex">
						{isEditMode && (
							<>
								<Button type="button" variant="ghost" size="icon" onClick={() => setHistoryOpen(true)} title="Frühere Versionen">
									<History className="h-4 w-4" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									disabled={isSubmitting}
									onClick={handleDelete}
									title="In den Papierkorb"
									className="text-muted-foreground hover:text-destructive"
								>
									<Trash2 className="h-4 w-4" />
								</Button>
							</>
						)}
						{actionButtons}
					</div>
				</div>

				{/* Handy: Knöpfe immer erreichbar */}
				<div className="bg-background/95 fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
					{actionButtons}
				</div>

				{/* ── Sicherheitskopie gefunden ──────────────────────── */}
				{localDraft && (
					<div className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
						<p>
							<span className="font-medium">Nicht gespeicherte Änderungen vom {formatWhen(localDraft.savedAt)} gefunden.</span>{" "}
							{localDraft.baseUpdatedAt && post?.updatedAt && localDraft.baseUpdatedAt !== post.updatedAt
								? "Achtung: Der Eintrag wurde seitdem gespeichert."
								: "Sie wurden in diesem Browser gesichert."}
						</p>
						<div className="flex shrink-0 gap-2">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() => {
									clearLocalDraft(draftKey);
									setLocalDraft(null);
								}}
							>
								Verwerfen
							</Button>
							<Button type="button" size="sm" onClick={restoreLocalDraft}>
								Wiederherstellen
							</Button>
						</div>
					</div>
				)}

				{/* ── General Information ────────────────────────────── */}
				<div className="border rounded-lg">
					<button
						type="button"
						className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors rounded-lg"
						onClick={() => setGeneralOpen((v) => !v)}
					>
						<div className="flex items-center gap-2">
							<FileText className="h-4 w-4 text-muted-foreground" />
							<span className="font-semibold">Allgemein</span>
						</div>
						{generalOpen ? (
							<ChevronUp className="h-4 w-4 text-muted-foreground" />
						) : (
							<ChevronDown className="h-4 w-4 text-muted-foreground" />
						)}
					</button>

					{generalOpen && (
						<div className="px-4 pb-6 pt-4 border-t space-y-6">
							<div className="grid gap-6 md:grid-cols-2">
								{/* Title */}
								<FormField
									control={form.control}
									name="title"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Titel *</FormLabel>
											<FormControl>
												<Input placeholder="Titel eingeben" {...field} className="text-lg md:text-lg" />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								{/* Slug */}
								{fields.slug && (
									<FormField
										control={form.control}
										name="slug"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Slug (URL)</FormLabel>
												<FormControl>
													<Input
														placeholder="wird-aus-dem-titel-erzeugt"
														autoCapitalize="none"
														autoCorrect="off"
														{...field}
														onChange={(e) => {
															slugTouched.current = true;
															field.onChange(e);
														}}
														onBlur={(e) => {
															field.onChange(slugify(e.target.value));
															field.onBlur();
														}}
													/>
												</FormControl>
												<FormDescription>
													{isEditMode && savedPost?.status === "published"
														? "Achtung: Eine Änderung ändert die Adresse auf der Website – alte Links funktionieren dann nicht mehr."
														: "Teil der Adresse auf der Website"}
												</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								)}

								{/* Publication Date */}
								{fields.date && (
									<FormField
										control={form.control}
										name="date"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Datum</FormLabel>
												<FormControl>
													<Input type="date" {...field} />
												</FormControl>
												<FormDescription>Datum, das auf der Website angezeigt wird</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								)}

								{/* Tags */}
								{fields.tags && (
									<FormField
										control={form.control}
										name="tags"
										render={({ field }) => (
											<FormItem className="md:col-span-2">
												<FormLabel>Tags</FormLabel>
												<FormControl>
													<TagInput
														value={field.value ?? []}
														onChange={field.onChange}
														placeholder="Tag eingeben und mit Enter übernehmen"
													/>
												</FormControl>
												<FormDescription>Vorhandene Tags werden beim Tippen vorgeschlagen</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								)}

								{/* Featured Image */}
								{fields.featuredImage && (
									<FormField
										control={form.control}
										name="featuredImage"
										render={({ field }) => (
											<FormItem className="md:col-span-2">
												<FormLabel>Titelbild</FormLabel>
												<FormControl>
													<ImagePicker
														value={field.value ?? ""}
														onChange={(url) => {
															field.onChange(url);
															markChanged();
														}}
														alt={form.watch("featuredImageAlt") ?? ""}
														onAltChange={(alt) => {
															form.setValue("featuredImageAlt", alt, { shouldValidate: true });
															markChanged();
														}}
														previewLabel="Vorschau Titelbild"
													/>
												</FormControl>
												<FormDescription>Wird z. B. in Übersichten als Vorschaubild verwendet</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								)}
							</div>
						</div>
					)}
				</div>

				{/* ── Content ────────────────────────────────────────── */}
				<div>
					<FormField
						control={form.control}
						name="content"
						render={({ field }) => (
							<FormItem>
								<FormLabel className="text-lg">Inhalt *</FormLabel>
								<FormControl>
									<Editor content={field.value} onChange={field.onChange} placeholder="Hier schreiben … oder „/“ für Bilder, Überschriften und mehr" />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				{/* ── SEO & Social Media ──────────────────────────────── */}
				{showSeoSection && (
					<div className="border rounded-lg">
						<button
							type="button"
							className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors rounded-lg"
							onClick={() => setSeoOpen((v) => !v)}
						>
							<div className="flex items-center gap-2">
								<Search className="h-4 w-4 text-muted-foreground" />
								<span className="font-semibold">{seoSectionTitle}</span>
							</div>
							{seoOpen ? (
								<ChevronUp className="h-4 w-4 text-muted-foreground" />
							) : (
								<ChevronDown className="h-4 w-4 text-muted-foreground" />
							)}
						</button>

						{seoOpen && (
							<div className="px-4 pb-6 pt-4 space-y-6 border-t">
								{fields.seo && (
									<>
										<GooglePreview
											title={metaTitle || title}
											description={previewDescription}
											slug={slug ?? ""}
											websiteUrl={branding.websiteUrl}
										/>

										<div className="grid gap-4 md:grid-cols-2">
											<FormField
												control={form.control}
												name="metaTitle"
												render={({ field }) => (
													<FormItem className="md:col-span-2">
														<FormLabel>Titel für Suchmaschinen</FormLabel>
														<FormControl>
															<Input placeholder={title || "Standard: Titel"} {...field} />
														</FormControl>
														<FormDescription>
															Leer lassen = Titel · <LengthHint length={(field.value || title || "").length} ideal={[30, 60]} max={70} />
														</FormDescription>
														<FormMessage />
													</FormItem>
												)}
											/>

											<FormField
												control={form.control}
												name="metaDescription"
												render={({ field }) => (
													<FormItem className="md:col-span-2">
														<FormLabel>Beschreibung für Suchmaschinen</FormLabel>
														<FormControl>
															<Textarea
																placeholder="Ein bis zwei Sätze, die Lust auf den Eintrag machen"
																className="min-h-20 resize-none"
																{...field}
															/>
														</FormControl>
														<FormDescription>
															<LengthHint length={field.value?.length ?? 0} ideal={[70, 155]} max={160} />
														</FormDescription>
														<FormMessage />
													</FormItem>
												)}
											/>

											<FormField
												control={form.control}
												name="keywords"
												render={({ field }) => (
													<FormItem className="md:col-span-2">
														<FormLabel>Keywords</FormLabel>
														<FormControl>
															<TagInput
																value={field.value ?? []}
																onChange={field.onChange}
																suggest={false}
																placeholder="Keyword eingeben und mit Enter übernehmen"
															/>
														</FormControl>
														<FormMessage />
													</FormItem>
												)}
											/>
										</div>
									</>
								)}

								{fields.og && (
									<>
										<div className={fields.seo ? "border-t pt-6" : ""}>
											<SocialPreview
												title={ogTitle || metaTitle || title}
												description={ogDescription || metaDescription || ""}
												slug={slug ?? ""}
												websiteUrl={branding.websiteUrl}
												image={ogImage || featuredImage || ""}
											/>
										</div>

										<div className="grid gap-4 md:grid-cols-2">
											<FormField
												control={form.control}
												name="ogTitle"
												render={({ field }) => (
													<FormItem className="md:col-span-2">
														<FormLabel>Titel beim Teilen</FormLabel>
														<FormControl>
															<Input placeholder={metaTitle || title || "Standard: Titel"} {...field} />
														</FormControl>
														<FormDescription>
															Leer lassen = Titel für Suchmaschinen · <LengthHint length={field.value?.length ?? 0} ideal={[30, 90]} max={95} />
														</FormDescription>
														<FormMessage />
													</FormItem>
												)}
											/>

											<FormField
												control={form.control}
												name="ogDescription"
												render={({ field }) => (
													<FormItem className="md:col-span-2">
														<FormLabel>Beschreibung beim Teilen</FormLabel>
														<FormControl>
															<Textarea
																placeholder={metaDescription || "Standard: Beschreibung für Suchmaschinen"}
																className="min-h-20 resize-none"
																{...field}
															/>
														</FormControl>
														<FormDescription>
															<LengthHint length={field.value?.length ?? 0} ideal={[50, 200]} max={200} />
														</FormDescription>
														<FormMessage />
													</FormItem>
												)}
											/>

											<FormField
												control={form.control}
												name="ogImage"
												render={({ field }) => (
													<FormItem className="md:col-span-2">
														<FormLabel>Bild beim Teilen</FormLabel>
														<FormControl>
															<ImagePicker
																value={field.value ?? ""}
																onChange={(url) => {
																	field.onChange(url);
																	markChanged();
																}}
																previewLabel="Vorschau Bild beim Teilen"
															/>
														</FormControl>
														<FormDescription>Leer lassen = Titelbild · empfohlen: 1200 × 630 px</FormDescription>
														<FormMessage />
													</FormItem>
												)}
											/>
										</div>
									</>
								)}
							</div>
						)}
					</div>
				)}
			</form>

			{post && (
				<VersionHistory postId={post.id} open={historyOpen} onOpenChange={setHistoryOpen} onRestore={restoreVersion} />
			)}
		</Form>
	);
}

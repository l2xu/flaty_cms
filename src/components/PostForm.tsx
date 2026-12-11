import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import { createPostSchema, type CreatePostInput } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Post } from "@/types/post";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Editor } from "@/components/editor/Editor";
import { MediaUpload, type UploadedFileData } from "@/components/MediaUpload";
import { MediaSelector } from "@/components/MediaSelector";
import {
	X,
	Upload,
	ChevronDown,
	ChevronUp,
	Search,
	ArrowLeft,
	FileText,
	Images,
} from "lucide-react";

interface PostFormProps {
	/** Existing post for edit mode, undefined for create mode */
	post?: Post;
}

const AUTOSAVE_INTERVAL_MS = 30000;

export function PostForm({ post }: PostFormProps) {
	const navigate = useNavigate();
	const { user, labels, fields } = useAuth();
	const showSeoSection = fields.seo || fields.og;
	const seoSectionTitle =
		fields.seo && fields.og ? "SEO & Social Media" : fields.seo ? "SEO" : "Social Media";
	const isEditMode = !!post;
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isAutoSaving, setIsAutoSaving] = useState(false);
	const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
	const [lastSaved, setLastSaved] = useState<Date | null>(null);
	const [showFeaturedImageUpload, setShowFeaturedImageUpload] = useState(false);
	const [showFeaturedImageSelector, setShowFeaturedImageSelector] =
		useState(false);
	const [showOgImageUpload, setShowOgImageUpload] = useState(false);
	const [showOgImageSelector, setShowOgImageSelector] = useState(false);
	const [seoOpen, setSeoOpen] = useState(false);
	const [generalOpen, setGeneralOpen] = useState(true);
	const [tagsInput, setTagsInput] = useState(post?.tags?.join(", ") || "");
	const [keywordsInput, setKeywordsInput] = useState(
		post?.keywords?.join(", ") || "",
	);
	// Slug folgt dem Titel, bis er von Hand geändert wurde (nur bei neuen Beiträgen)
	const slugTouched = useRef(isEditMode);

	// Initialize form with default values
	const form = useForm<CreatePostInput>({
		resolver: zodResolver(createPostSchema),
		defaultValues: {
			title: post?.title || "",
			slug: post?.slug || "",
			content: post?.content || "",
			author: post?.author || user?.name || "",
			status: post?.status || "draft",
			featuredImage: post?.featuredImage || "",
			tags: post?.tags || [],
			date: post?.date || "",
			metaTitle: post?.metaTitle || "",
			metaDescription: post?.metaDescription || "",
			keywords: post?.keywords || [],
			ogTitle: post?.ogTitle || "",
			ogDescription: post?.ogDescription || "",
			ogImage: post?.ogImage || "",
			metadata: post?.metadata || {},
		},
	});

	// Auto-generate slug from title
	const watchTitle = form.watch("title");
	useEffect(() => {
		if (!slugTouched.current) {
			form.setValue("slug", slugify(watchTitle || ""), { shouldDirty: false });
		}
	}, [watchTitle, form]);

	// Track unsaved changes
	useEffect(() => {
		const subscription = form.watch(() => {
			if (form.formState.isDirty) {
				setHasUnsavedChanges(true);
			}
		});
		return () => subscription.unsubscribe();
	}, [form]);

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

	/** Übernimmt vom Server angepasste Werte (z. B. eindeutiger Slug) ins Formular. */
	const applySaved = useCallback(
		(values: CreatePostInput, saved: Post) => {
			form.reset({ ...values, slug: saved.slug });
			setHasUnsavedChanges(false);
			setLastSaved(new Date());
		},
		[form],
	);

	// Auto-save (behält den Status bei – ein veröffentlichter Beitrag bleibt veröffentlicht)
	const autoSave = useCallback(async () => {
		if (!isEditMode || !hasUnsavedChanges || isSubmitting) return;
		const values = form.getValues();
		if (!values.title?.trim()) return;
		setIsAutoSaving(true);
		try {
			const saved = await api<Post>("post-save", { query: { id: post.id }, body: values });
			applySaved(values, saved);
		} catch (error) {
			console.error("Auto-save error:", error);
		} finally {
			setIsAutoSaving(false);
		}
	}, [isEditMode, hasUnsavedChanges, isSubmitting, form, post?.id, applySaved]);

	useEffect(() => {
		if (!isEditMode) return;
		const interval = setInterval(() => {
			autoSave();
		}, AUTOSAVE_INTERVAL_MS);
		return () => clearInterval(interval);
	}, [autoSave, isEditMode]);

	// Save post (create or update)
	const onSubmit = async (values: CreatePostInput) => {
		setIsSubmitting(true);
		try {
			const saved = await api<Post>("post-save", {
				query: { id: post?.id },
				body: values,
			});
			applySaved(values, saved);
			toast.success(isEditMode ? `${labels.post} gespeichert` : `${labels.post} angelegt`);
			if (!isEditMode) {
				navigate(`/posts/${saved.id}`, { replace: true });
			}
		} catch (error) {
			toast.error(errorMessage(error, `${labels.post} konnte nicht gespeichert werden`));
		} finally {
			setIsSubmitting(false);
		}
	};

	// Delete post
	const handleDelete = async () => {
		if (!isEditMode) return;
		if (!confirm(`${labels.post} „${form.getValues("title")}“ wirklich löschen?`)) return;
		setIsSubmitting(true);
		try {
			await api("post-delete", { query: { id: post.id }, post: true });
			setHasUnsavedChanges(false);
			toast.success(`${labels.post} gelöscht`);
			navigate("/");
		} catch (error) {
			toast.error(errorMessage(error, `${labels.post} konnte nicht gelöscht werden`));
		} finally {
			setIsSubmitting(false);
		}
	};

	const goBack = () => {
		if (hasUnsavedChanges && !confirm("Ungespeicherte Änderungen verwerfen?")) return;
		navigate("/");
	};

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
				{/* ── Header ─────────────────────────────────────────── */}
				<div className="flex items-center justify-between pb-6 border-b">
					<div className="flex items-center gap-3">
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={goBack}
							title="Zurück zur Übersicht"
						>
							<ArrowLeft className="h-5 w-5" />
						</Button>
						<div>
							<h1 className="text-3xl font-bold">
								{isEditMode ? `${labels.post} bearbeiten` : labels.newPost}
							</h1>
							{isEditMode && (
								<p className="text-sm text-muted-foreground mt-1">
									{isAutoSaving && "Speichert…"}
									{lastSaved && !isAutoSaving && (
										<>Zuletzt gespeichert: {lastSaved.toLocaleTimeString("de-DE")}</>
									)}
									{hasUnsavedChanges && !isAutoSaving && !lastSaved && (
										<>Ungespeicherte Änderungen</>
									)}
								</p>
							)}
						</div>
					</div>
					<div className="flex gap-2">
						{isEditMode && (
							<Button
								type="button"
								variant="destructive"
								disabled={isSubmitting}
								onClick={handleDelete}
							>
								Löschen
							</Button>
						)}
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Speichert…" : "Speichern"}
						</Button>
					</div>
				</div>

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
												<Input
													placeholder="Titel eingeben"
													{...field}
													className="text-lg"
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								{/* Slug */}
								{fields.slug && <FormField
									control={form.control}
									name="slug"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Slug (URL)</FormLabel>
											<FormControl>
												<Input
													placeholder="wird-aus-dem-titel-erzeugt"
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
												{isEditMode && post?.status === "published"
													? "Achtung: Eine Änderung ändert die Adresse auf der Website – alte Links funktionieren dann nicht mehr."
													: "Teil der Adresse auf der Website"}
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>}

								{/* Author */}
								{/* <FormField
									control={form.control}
									name="author"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Author *</FormLabel>
											<FormControl>
												<Input placeholder="Author name" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/> */}

								{/* Status */}
								<FormField
									control={form.control}
									name="status"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Status</FormLabel>
											<Select
												onValueChange={field.onChange}
												defaultValue={field.value}
											>
												<FormControl>
													<SelectTrigger>
														<SelectValue placeholder="Status wählen" />
													</SelectTrigger>
												</FormControl>
												<SelectContent>
													<SelectItem value="draft">Entwurf</SelectItem>
													<SelectItem value="published">Veröffentlicht</SelectItem>
												</SelectContent>
											</Select>
											<FormMessage />
										</FormItem>
									)}
								/>

								{/* Publication Date */}
								{fields.date && <FormField
									control={form.control}
									name="date"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Datum</FormLabel>
											<FormControl>
												<Input type="date" {...field} />
											</FormControl>
											<FormDescription>
												Datum, das auf der Website angezeigt wird
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>}

								{/* Tags */}
								{fields.tags && <FormField
									control={form.control}
									name="tags"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Tags</FormLabel>
											<FormControl>
												<Input
													placeholder="tag1, tag2, tag3"
													value={tagsInput}
													onChange={(e) => {
														setTagsInput(e.target.value);
														const tags = e.target.value
															.split(",")
															.map((t) => t.trim())
															.filter((t) => t.length > 0);
														field.onChange(tags);
													}}
												/>
											</FormControl>
											<FormDescription>
												Mehrere Tags mit Komma trennen
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>}

								{/* Featured Image */}
								{fields.featuredImage && <FormField
									control={form.control}
									name="featuredImage"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Titelbild</FormLabel>
											<FormControl>
												<div className="space-y-4">
													{field.value && (
														<div className="relative inline-block">
															<img
																src={field.value}
																alt="Vorschau Titelbild"
																className="max-w-sm rounded-lg border border-gray-200 dark:border-gray-800"
															/>
															<button
																type="button"
																onClick={() => {
																	field.onChange("");
																	setShowFeaturedImageUpload(false);
																}}
																className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
															>
																<X className="h-4 w-4" />
															</button>
														</div>
													)}
													{!field.value && showFeaturedImageUpload && (
														<div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
															<MediaUpload
																onUploadComplete={(file: UploadedFileData) => {
																	field.onChange(file.url);
																	setShowFeaturedImageUpload(false);
																	setHasUnsavedChanges(true);
																}}
																autoUpload={true}
																showUploadButton={false}
																maxFiles={1}
															/>
														</div>
													)}
													{!field.value && !showFeaturedImageUpload && (
														<div className="flex gap-2">
															<Button
																type="button"
																variant="outline"
																onClick={() => setShowFeaturedImageUpload(true)}
															>
																<Upload className="mr-2 h-4 w-4" />
																Bild hochladen
															</Button>
															<Button
																type="button"
																variant="outline"
																onClick={() =>
																	setShowFeaturedImageSelector(true)
																}
															>
																<Images className="mr-2 h-4 w-4" />
																Aus Mediathek
															</Button>
														</div>
													)}
												</div>
											</FormControl>
											<FormDescription>
												Wird z. B. in Übersichten als Vorschaubild verwendet
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>}
							</div>

							{/* Excerpt */}
							{/* <FormField
								control={form.control}
								name="excerpt"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Excerpt</FormLabel>
										<FormControl>
											<Textarea
												placeholder="Optional short excerpt"
												className="min-h-20"
												{...field}
											/>
										</FormControl>
										<FormDescription>
											A short summary of the post (max. 500 characters)
										</FormDescription>
										<FormMessage />
									</FormItem>
								)}
							/> */}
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
									<Editor
										content={field.value}
										onChange={field.onChange}
										placeholder="Hier schreiben…"
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				{/* ── SEO & Social Media ──────────────────────────────── */}
				{showSeoSection && <div className="border rounded-lg">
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
						<div className="px-4 pb-6 pt-2 space-y-6 border-t">
							{fields.seo && <>
							{/* Meta Tags */}
							<div>
								<h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
									Meta-Tags
								</h3>
							</div>

							<div className="grid gap-4 md:grid-cols-2">
								<FormField
									control={form.control}
									name="metaTitle"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Meta-Titel</FormLabel>
											<FormControl>
												<Input
													placeholder="SEO-Titel (Standard: Titel)"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 70 Zeichen · aktuell: {field.value?.length ?? 0}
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
											<FormLabel>Meta-Description</FormLabel>
											<FormControl>
												<Textarea
													placeholder="Kurze Beschreibung für Suchmaschinen"
													className="min-h-20 resize-none"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 160 Zeichen · aktuell:{" "}
												{field.value?.length ?? 0}
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								{/* Keywords */}
								<FormField
									control={form.control}
									name="keywords"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Keywords</FormLabel>
											<FormControl>
												<Input
													placeholder="keyword1, keyword2, keyword3"
													value={keywordsInput}
													onChange={(e) => {
														setKeywordsInput(e.target.value);
														const kw = e.target.value
															.split(",")
															.map((k) => k.trim())
															.filter((k) => k.length > 0);
														field.onChange(kw);
													}}
												/>
											</FormControl>
											<FormDescription>
												Mehrere Keywords mit Komma trennen
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>

							</>}

							{fields.og && <>
							{/* Open Graph */}
							<div className="pt-2">
								<h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
									Open Graph (Social Media)
								</h3>
							</div>

							<div className="grid gap-4 md:grid-cols-2">
								<FormField
									control={form.control}
									name="ogTitle"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>OG-Titel</FormLabel>
											<FormControl>
												<Input
													placeholder="Titel für Social-Media-Vorschau (Standard: Meta-Titel)"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 95 Zeichen · aktuell: {field.value?.length ?? 0}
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
											<FormLabel>OG-Beschreibung</FormLabel>
											<FormControl>
												<Textarea
													placeholder="Beschreibung für Social-Media-Vorschau (Standard: Meta-Description)"
													className="min-h-20 resize-none"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 200 Zeichen · aktuell:{" "}
												{field.value?.length ?? 0}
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
											<FormLabel>OG-Bild</FormLabel>
											<FormControl>
												<div className="space-y-4">
													{field.value && (
														<div className="relative inline-block">
															<img
																src={field.value}
																alt="Vorschau OG-Bild"
																className="max-w-sm rounded-lg border border-gray-200 dark:border-gray-800"
															/>
															<button
																type="button"
																onClick={() => {
																	field.onChange("");
																	setShowOgImageUpload(false);
																}}
																className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
															>
																<X className="h-4 w-4" />
															</button>
														</div>
													)}
													{!field.value && showOgImageUpload && (
														<div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
															<MediaUpload
																onUploadComplete={(file: UploadedFileData) => {
																	field.onChange(file.url);
																	setShowOgImageUpload(false);
																	setHasUnsavedChanges(true);
																}}
																autoUpload={true}
																showUploadButton={false}
																maxFiles={1}
															/>
														</div>
													)}
													{!field.value && !showOgImageUpload && (
														<div className="flex gap-2">
															<Button
																type="button"
																variant="outline"
																onClick={() => setShowOgImageUpload(true)}
															>
																<Upload className="mr-2 h-4 w-4" />
																Bild hochladen
															</Button>
															<Button
																type="button"
																variant="outline"
																onClick={() => setShowOgImageSelector(true)}
															>
																<Images className="mr-2 h-4 w-4" />
																Aus Mediathek
															</Button>
														</div>
													)}
												</div>
											</FormControl>
											<FormDescription>
												Bild für Social-Media-Vorschau (empfohlen: 1200×630 px)
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>
							</>}
						</div>
					)}
				</div>}
			</form>

			{/* Media Selector for Featured Image */}
			<MediaSelector
				open={showFeaturedImageSelector}
				onOpenChange={setShowFeaturedImageSelector}
				filter="images"
				onSelect={(file) => {
					form.setValue("featuredImage", file.url, { shouldDirty: true });
					setHasUnsavedChanges(true);
				}}
			/>

			{/* Media Selector for OG Image */}
			<MediaSelector
				open={showOgImageSelector}
				onOpenChange={setShowOgImageSelector}
				filter="images"
				onSelect={(file) => {
					form.setValue("ogImage", file.url, { shouldDirty: true });
					setHasUnsavedChanges(true);
				}}
			/>
		</Form>
	);
}

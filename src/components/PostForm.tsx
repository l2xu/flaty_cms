"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { createPostSchema, type CreatePostInput } from "@/lib/validation";
import { slugify } from "@/lib/utils";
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
	/** Callback after successful save */
	onSuccess?: (post: Post) => void;
}

export function PostForm({ post, onSuccess }: PostFormProps) {
	const router = useRouter();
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

	// Initialize form with default values
	const form = useForm<CreatePostInput>({
		resolver: zodResolver(createPostSchema),
		defaultValues: {
			title: post?.title || "",
			content: post?.content || "",
			author: post?.author || "Katrin Fritsche",
			// excerpt: post?.excerpt || "",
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
		if (watchTitle && !isEditMode) {
			const slug = slugify(watchTitle);
			form.setValue("metadata.slug", slug, { shouldDirty: false });
		}
	}, [watchTitle, isEditMode, form]);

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

	// Auto-save function
	const autoSave = useCallback(async () => {
		if (!isEditMode || !hasUnsavedChanges || isSubmitting) return;
		setIsAutoSaving(true);
		try {
			const values = form.getValues();
			const response = await fetch(`/api/posts/${post.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ ...values, status: "draft" }),
			});
			if (!response.ok) throw new Error("Auto-save failed");
			setLastSaved(new Date());
			setHasUnsavedChanges(false);
			form.reset(values);
		} catch (error) {
			console.error("Auto-save error:", error);
		} finally {
			setIsAutoSaving(false);
		}
	}, [isEditMode, hasUnsavedChanges, isSubmitting, form, post?.id]);

	// Auto-save interval (every 30 seconds)
	useEffect(() => {
		if (!isEditMode) return;
		const interval = setInterval(() => {
			autoSave();
		}, 30000);
		return () => clearInterval(interval);
	}, [autoSave, isEditMode]);

	// Save post (create or update)
	const onSubmit = async (values: CreatePostInput) => {
		setIsSubmitting(true);
		try {
			const url = isEditMode ? `/api/posts/${post.id}` : "/api/posts";
			const method = isEditMode ? "PATCH" : "POST";
			const response = await fetch(url, {
				method,
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(values),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to save post");
			}
			const result = await response.json();
			const savedPost: Post = result.data;
			setHasUnsavedChanges(false);
			form.reset(values);
			setLastSaved(new Date());
			toast.success(
				isEditMode ? "Post updated successfully" : "Post created successfully",
			);
			if (onSuccess) {
				onSuccess(savedPost);
			} else if (!isEditMode) {
				router.push(`/posts/${savedPost.id}/edit`);
			}
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to save post",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	// Delete post
	const handleDelete = async () => {
		if (!isEditMode) return;
		if (!confirm("Are you sure you want to delete this post?")) return;
		setIsSubmitting(true);
		try {
			const response = await fetch(`/api/posts/${post.id}`, {
				method: "DELETE",
			});
			if (!response.ok) throw new Error("Failed to delete post");
			toast.success("Post deleted successfully");
			router.push("/posts");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to delete post",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	// Publish post (kept for status-based publishing via form)
	const handlePublish = async () => {
		if (!isEditMode) {
			const values = form.getValues();
			await onSubmit({ ...values, status: "published" });
		} else {
			setIsSubmitting(true);
			try {
				const response = await fetch(`/api/posts/${post.id}/publish`, {
					method: "POST",
				});
				if (!response.ok) throw new Error("Failed to publish post");
				const result = await response.json();
				const publishedPost: Post = result.data.post;
				toast.success("Post published successfully");
				if (onSuccess) {
					onSuccess(publishedPost);
				} else {
					router.refresh();
				}
			} catch (error) {
				toast.error(
					error instanceof Error ? error.message : "Failed to publish post",
				);
			} finally {
				setIsSubmitting(false);
			}
		}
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
							onClick={() => router.push("/")}
							title="Back to Posts"
						>
							<ArrowLeft className="h-5 w-5" />
						</Button>
						<div>
							<h1 className="text-3xl font-bold">
								{isEditMode ? "Edit Post" : "New Post"}
							</h1>
							{isEditMode && (
								<p className="text-sm text-muted-foreground mt-1">
									{isAutoSaving && "Saving..."}
									{lastSaved && !isAutoSaving && (
										<>Last saved: {lastSaved.toLocaleTimeString()}</>
									)}
									{hasUnsavedChanges && !isAutoSaving && !lastSaved && (
										<>Unsaved changes</>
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
								Delete
							</Button>
						)}
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Saving..." : "Save"}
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
							<span className="font-semibold">General Information</span>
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
											<FormLabel>Title *</FormLabel>
											<FormControl>
												<Input
													placeholder="Enter title"
													{...field}
													className="text-lg"
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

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
														<SelectValue placeholder="Select status" />
													</SelectTrigger>
												</FormControl>
												<SelectContent>
													<SelectItem value="draft">Draft</SelectItem>
													<SelectItem value="published">Published</SelectItem>
												</SelectContent>
											</Select>
											<FormMessage />
										</FormItem>
									)}
								/>

								{/* Tags */}
								<FormField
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
												Comma-separated list of tags
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								{/* Featured Image */}
								<FormField
									control={form.control}
									name="featuredImage"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Featured Image</FormLabel>
											<FormControl>
												<div className="space-y-4">
													{field.value && (
														<div className="relative inline-block">
															<img
																src={field.value}
																alt="Featured image preview"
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
																Upload image
															</Button>
															<Button
																type="button"
																variant="outline"
																onClick={() =>
																	setShowFeaturedImageSelector(true)
																}
															>
																<Images className="mr-2 h-4 w-4" />
																Select from library
															</Button>
														</div>
													)}
												</div>
											</FormControl>
											<FormDescription>
												Upload an image to use as the post&apos;s featured image
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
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
								<FormLabel className="text-lg">Content *</FormLabel>
								<FormControl>
									<Editor
										content={field.value}
										onChange={field.onChange}
										placeholder="Write your post..."
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				{/* ── SEO & Meta ──────────────────────────────────────── */}
				<div className="border rounded-lg">
					<button
						type="button"
						className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors rounded-lg"
						onClick={() => setSeoOpen((v) => !v)}
					>
						<div className="flex items-center gap-2">
							<Search className="h-4 w-4 text-muted-foreground" />
							<span className="font-semibold">SEO &amp; Meta</span>
						</div>
						{seoOpen ? (
							<ChevronUp className="h-4 w-4 text-muted-foreground" />
						) : (
							<ChevronDown className="h-4 w-4 text-muted-foreground" />
						)}
					</button>

					{seoOpen && (
						<div className="px-4 pb-6 pt-2 space-y-6 border-t">
							{/* Publication Date */}
							<FormField
								control={form.control}
								name="date"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Publication Date</FormLabel>
										<FormControl>
											<Input type="date" {...field} />
										</FormControl>
										<FormDescription>
											Date displayed externally as the publication date
										</FormDescription>
										<FormMessage />
									</FormItem>
								)}
							/>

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
											<FormLabel>Meta Title</FormLabel>
											<FormControl>
												<Input
													placeholder="SEO title (defaults to post title)"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 70 characters · current: {field.value?.length ?? 0}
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
													placeholder="Short description for search engines"
													className="min-h-20 resize-none"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 160 characters · current:{" "}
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
												Comma-separated list of keywords
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>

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
											<FormLabel>OG Title</FormLabel>
											<FormControl>
												<Input
													placeholder="Title for social media preview (defaults to meta title)"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 95 characters · current: {field.value?.length ?? 0}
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
											<FormLabel>OG Description</FormLabel>
											<FormControl>
												<Textarea
													placeholder="Description for social media preview (defaults to meta description)"
													className="min-h-20 resize-none"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Max. 200 characters · current:{" "}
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
											<FormLabel>OG Image</FormLabel>
											<FormControl>
												<div className="space-y-4">
													{field.value && (
														<div className="relative inline-block">
															<img
																src={field.value}
																alt="OG image preview"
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
																Upload image
															</Button>
															<Button
																type="button"
																variant="outline"
																onClick={() => setShowOgImageSelector(true)}
															>
																<Images className="mr-2 h-4 w-4" />
																Select from library
															</Button>
														</div>
													)}
												</div>
											</FormControl>
											<FormDescription>
												Image for social media preview (recommended: 1200×630
												px)
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>
						</div>
					)}
				</div>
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

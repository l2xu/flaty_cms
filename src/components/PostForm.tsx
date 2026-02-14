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
import { X, Upload } from "lucide-react";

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

	// Initialize form with default values
	const form = useForm<CreatePostInput>({
		resolver: zodResolver(createPostSchema),
		defaultValues: {
			title: post?.title || "",
			content: post?.content || "",
			author: post?.author || "",
			excerpt: post?.excerpt || "",
			status: post?.status || "draft",
			featuredImage: post?.featuredImage || "",
			tags: post?.tags || [],
			metadata: post?.metadata || {},
		},
	});

	// Auto-generate slug from title
	const watchTitle = form.watch("title");
	useEffect(() => {
		if (watchTitle && !isEditMode) {
			// Only auto-generate slug in create mode
			const slug = slugify(watchTitle);
			// Store it in metadata for now (will be used by backend)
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
			form.reset(values); // Reset dirty state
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
		}, 30000); // 30 seconds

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
				// Redirect to edit page after creation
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

	// Publish post
	const handlePublish = async () => {
		if (!isEditMode) {
			// Create as published
			const values = form.getValues();
			await onSubmit({ ...values, status: "published" });
		} else {
			// Update and publish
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
				{/* Header with Action Buttons */}
				<div className="flex flex-col gap-4 pb-6 border-b">
					<div className="flex items-center justify-between">
						<div>
							<h1 className="text-3xl font-bold">
								{isEditMode ? "Post bearbeiten" : "Neuer Post"}
							</h1>
							{isEditMode && (
								<p className="text-sm text-muted-foreground mt-1">
									{isAutoSaving && "Wird gespeichert..."}
									{lastSaved && !isAutoSaving && (
										<>Zuletzt gespeichert: {lastSaved.toLocaleTimeString()}</>
									)}
									{hasUnsavedChanges && !isAutoSaving && !lastSaved && (
										<>Nicht gespeicherte Änderungen</>
									)}
								</p>
							)}
						</div>
						<div className="flex flex-wrap gap-2">
							<Button
								type="button"
								variant="outline"
								onClick={() => router.push("/")}
							>
								Zurück zu Posts
							</Button>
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
							<Button type="submit" variant="secondary" disabled={isSubmitting}>
								{isSubmitting ? "Wird gespeichert..." : "Als Entwurf speichern"}
							</Button>
							<Button
								type="button"
								variant="default"
								disabled={isSubmitting}
								onClick={handlePublish}
							>
								{isSubmitting ? "Wird veröffentlicht..." : "Veröffentlichen"}
							</Button>
						</div>
					</div>
				</div>

				{/* Important Info Section */}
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

					{/* Author */}
					<FormField
						control={form.control}
						name="author"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Autor *</FormLabel>
								<FormControl>
									<Input placeholder="Autor Name" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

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
											<SelectValue placeholder="Status auswählen" />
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
										value={field.value?.join(", ") || ""}
										onChange={(e) => {
											const tags = e.target.value
												.split(",")
												.map((tag) => tag.trim())
												.filter((tag) => tag.length > 0);
											field.onChange(tags);
										}}
									/>
								</FormControl>
								<FormDescription>Kommagetrennte Liste von Tags</FormDescription>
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
								<FormLabel>Titelbild</FormLabel>
								<FormControl>
									<div className="space-y-4">
										{/* Image Preview */}
										{field.value && (
											<div className="relative inline-block">
												<img
													src={field.value}
													alt="Titelbild Vorschau"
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

										{/* Upload Component */}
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

										{/* Upload Button */}
										{!field.value && !showFeaturedImageUpload && (
											<Button
												type="button"
												variant="outline"
												onClick={() => setShowFeaturedImageUpload(true)}
											>
												<Upload className="mr-2 h-4 w-4" />
												Titelbild hochladen
											</Button>
										)}
									</div>
								</FormControl>
								<FormDescription>
									Bild hochladen, das als Titelbild des Posts erscheint
								</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				{/* Excerpt */}
				<FormField
					control={form.control}
					name="excerpt"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Zusammenfassung</FormLabel>
							<FormControl>
								<Textarea
									placeholder="Optionale kurze Zusammenfassung"
									className="min-h-20"
									{...field}
								/>
							</FormControl>
							<FormDescription>
								Eine kurze Zusammenfassung des Posts (max. 500 Zeichen)
							</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>

				{/* Content Section */}
				<div className="pt-6 border-t">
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
										placeholder="Schreibe deinen Post..."
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>
			</form>
		</Form>
	);
}

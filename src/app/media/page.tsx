import { Suspense } from "react";
import { getMediaFiles } from "@/lib/media";
import { MediaLibrary } from "@/components/MediaLibrary";
import { MediaUploadButton } from "@/components/MediaUploadButton";
import { ImageIcon } from "lucide-react";

export const metadata = {
	title: "Media Library - Flaty CMS",
	description: "Manage your uploaded images and documents",
};

export default async function MediaPage() {
	const mediaFiles = await getMediaFiles();

	return (
		<div className="container mx-auto py-8 px-4 ">
			{/* Header */}
			<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
				<div>
					<h1 className="text-3xl font-bold mb-2">Media Library</h1>
					<p className="text-muted-foreground">
						Manage your images and documents
					</p>
				</div>
				<MediaUploadButton />
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
				<div className="border rounded-lg p-4">
					<div className="flex items-center gap-2 mb-2">
						<ImageIcon className="h-4 w-4 text-muted-foreground" />
						<span className="text-sm font-medium text-muted-foreground">
							Total Files
						</span>
					</div>
					<p className="text-2xl font-bold">{mediaFiles.length}</p>
				</div>
				<div className="border rounded-lg p-4">
					<div className="flex items-center gap-2 mb-2">
						<ImageIcon className="h-4 w-4 text-muted-foreground" />
						<span className="text-sm font-medium text-muted-foreground">
							Images
						</span>
					</div>
					<p className="text-2xl font-bold">
						{mediaFiles.filter((f) => f.isImage).length}
					</p>
				</div>
				<div className="border rounded-lg p-4">
					<div className="flex items-center gap-2 mb-2">
						<ImageIcon className="h-4 w-4 text-muted-foreground" />
						<span className="text-sm font-medium text-muted-foreground">
							Documents
						</span>
					</div>
					<p className="text-2xl font-bold">
						{mediaFiles.filter((f) => !f.isImage).length}
					</p>
				</div>
			</div>

			{/* Media Library */}
			<Suspense fallback={<div>Loading...</div>}>
				<MediaLibrary initialFiles={mediaFiles} />
			</Suspense>
		</div>
	);
}

"use client";

import { MediaUpload } from "@/components/MediaUpload";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

export function MediaUploadButton() {
	return (
		<MediaUpload
			onUploadComplete={() => {
				// Reload page to show new file
				window.location.reload();
			}}
		>
			<Button>
				<Upload className="h-4 w-4 mr-2" />
				Upload Files
			</Button>
		</MediaUpload>
	);
}

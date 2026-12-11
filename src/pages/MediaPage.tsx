import { useCallback, useEffect, useState } from "react";
import { ImageIcon, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { MediaFile } from "@/types/media";
import { api, errorMessage } from "@/lib/api";
import { MediaLibrary } from "@/components/MediaLibrary";
import { MediaUpload } from "@/components/MediaUpload";
import { Button } from "@/components/ui/button";

export function MediaPage() {
	const [files, setFiles] = useState<MediaFile[] | null>(null);

	const loadFiles = useCallback(async () => {
		try {
			const data = await api<{ files: MediaFile[] }>("media");
			setFiles(data.files);
		} catch (error) {
			toast.error(errorMessage(error, "Medien konnten nicht geladen werden"));
			setFiles([]);
		}
	}, []);

	useEffect(() => {
		loadFiles();
	}, [loadFiles]);

	const stats = [
		{ label: "Dateien gesamt", value: files?.length ?? 0 },
		{ label: "Bilder", value: files?.filter((f) => f.isImage).length ?? 0 },
		{ label: "Dokumente", value: files?.filter((f) => !f.isImage).length ?? 0 },
	];

	return (
		<div className="container mx-auto px-4 py-4 md:py-8">
			<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold mb-2">Medien</h1>
					<p className="text-muted-foreground">Bilder und Dokumente verwalten</p>
				</div>
				<MediaUpload maxFiles={10} onUploadComplete={loadFiles}>
					<Button>
						<Upload className="h-4 w-4 mr-2" />
						Dateien hochladen
					</Button>
				</MediaUpload>
			</div>

			<div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6 sm:mb-8">
				{stats.map((stat) => (
					<div key={stat.label} className="border rounded-lg p-3 sm:p-4">
						<div className="flex items-center gap-2 mb-2">
							<ImageIcon className="hidden sm:block h-4 w-4 text-muted-foreground" />
							<span className="text-xs sm:text-sm font-medium text-muted-foreground">{stat.label}</span>
						</div>
						<p className="text-xl sm:text-2xl font-bold">{stat.value}</p>
					</div>
				))}
			</div>

			{files === null ? (
				<div className="flex justify-center py-12 text-muted-foreground">
					<Loader2 className="h-6 w-6 animate-spin" />
				</div>
			) : (
				<MediaLibrary files={files} onChanged={loadFiles} />
			)}
		</div>
	);
}

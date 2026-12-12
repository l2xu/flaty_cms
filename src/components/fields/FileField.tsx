import { useState } from "react";
import { FileText, Images, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaUpload, type UploadedFileData } from "@/components/MediaUpload";
import { MediaSelector } from "@/components/MediaSelector";
import { fileName } from "@/lib/content-types";

interface FileFieldProps {
	value: string;
	onChange: (path: string) => void;
	id?: string;
}

/** Datei (z. B. PDF) hochladen oder aus der Mediathek wählen */
export function FileField({ value, onChange, id }: FileFieldProps) {
	const [uploading, setUploading] = useState(false);
	const [selecting, setSelecting] = useState(false);

	return (
		<div className="space-y-2" id={id}>
			{value ? (
				<div className="flex max-w-md items-center gap-3 rounded-lg border px-3 py-2">
					<FileText className="text-muted-foreground h-5 w-5 shrink-0" />
					<a
						href={value}
						target="_blank"
						rel="noopener noreferrer"
						className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
					>
						{fileName(value)}
					</a>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-8 w-8 shrink-0"
						onClick={() => onChange("")}
						title="Datei entfernen"
						aria-label="Datei entfernen"
					>
						<X className="h-4 w-4" />
					</Button>
				</div>
			) : uploading ? (
				<div className="rounded-lg border p-4">
					<MediaUpload
						onUploadComplete={(file: UploadedFileData) => {
							onChange(file.url);
							setUploading(false);
						}}
						autoUpload={true}
						showUploadButton={false}
						maxFiles={1}
					/>
					<Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setUploading(false)}>
						Abbrechen
					</Button>
				</div>
			) : (
				<div className="flex flex-wrap gap-2">
					<Button type="button" variant="outline" onClick={() => setUploading(true)}>
						<Upload className="mr-2 h-4 w-4" />
						Datei hochladen
					</Button>
					<Button type="button" variant="outline" onClick={() => setSelecting(true)}>
						<Images className="mr-2 h-4 w-4" />
						Aus Mediathek
					</Button>
				</div>
			)}

			<MediaSelector open={selecting} onOpenChange={setSelecting} filter="all" onSelect={(file) => onChange(file.url)} />
		</div>
	);
}

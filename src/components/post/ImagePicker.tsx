import { useState } from "react";
import { Images, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MediaUpload, type UploadedFileData } from "@/components/MediaUpload";
import { MediaSelector } from "@/components/MediaSelector";

interface ImagePickerProps {
	value: string;
	onChange: (url: string) => void;
	/** Alternativtext (nur anzeigen, wenn onAltChange gesetzt ist) */
	alt?: string;
	onAltChange?: (alt: string) => void;
	previewLabel: string;
	/** id des Alt-Text-Felds (muss im Formular eindeutig sein) */
	altId?: string;
	/** kleinere Vorschau, z. B. in Listen */
	compact?: boolean;
}

/** Bild auswählen (hochladen oder aus der Mediathek) – für Titelbild und Social-Media-Bild */
export function ImagePicker({
	value,
	onChange,
	alt,
	onAltChange,
	previewLabel,
	altId = "featured-image-alt",
	compact = false,
}: ImagePickerProps) {
	const [uploading, setUploading] = useState(false);
	const [selecting, setSelecting] = useState(false);

	return (
		<div className="space-y-3">
			{value ? (
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
					<div className="relative inline-block self-start">
						<img
							src={value}
							alt={alt || previewLabel}
							className={compact ? "max-h-32 w-full max-w-48 rounded-lg border object-cover" : "max-h-56 w-full max-w-sm rounded-lg border object-cover"}
						/>
						<button
							type="button"
							onClick={() => onChange("")}
							className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white transition-colors hover:bg-red-600"
							title="Bild entfernen"
							aria-label="Bild entfernen"
						>
							<X className="h-4 w-4" />
						</button>
					</div>
					{onAltChange && (
						<div className="flex-1 space-y-1.5">
							<label className="text-sm font-medium" htmlFor={altId}>
								Bildbeschreibung (Alt-Text)
							</label>
							<Input
								id={altId}
								value={alt ?? ""}
								maxLength={300}
								placeholder="z. B. Kinder beim Basteln am Vereinsstand"
								onChange={(e) => onAltChange(e.target.value)}
							/>
							<p className="text-muted-foreground text-xs">
								Beschreibt das Bild für Menschen, die es nicht sehen können – und für Suchmaschinen.
							</p>
						</div>
					)}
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
						Bild hochladen
					</Button>
					<Button type="button" variant="outline" onClick={() => setSelecting(true)}>
						<Images className="mr-2 h-4 w-4" />
						Aus Mediathek
					</Button>
				</div>
			)}

			<MediaSelector
				open={selecting}
				onOpenChange={setSelecting}
				filter="images"
				onSelect={(file) => onChange(file.url)}
			/>
		</div>
	);
}

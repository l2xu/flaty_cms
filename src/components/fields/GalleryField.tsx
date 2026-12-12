import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Images, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MediaUpload, type UploadedFileData } from "@/components/MediaUpload";
import { MediaSelector } from "@/components/MediaSelector";
import type { ImageValue } from "@/lib/validation";

interface GalleryFieldProps {
	value: ImageValue[];
	onChange: (images: ImageValue[]) => void;
	/** höchstens so viele Bilder */
	max?: number | null;
	id?: string;
}

/** Mehrere Bilder mit Bildbeschreibung, Reihenfolge per Pfeil änderbar */
export function GalleryField({ value, onChange, max, id }: GalleryFieldProps) {
	const [uploading, setUploading] = useState(false);
	const [selecting, setSelecting] = useState(false);
	// Mehrere Uploads hintereinander: immer an den neuesten Stand anhängen
	const latest = useRef(value);
	latest.current = value;

	const images = value ?? [];
	const full = !!max && images.length >= max;

	const add = (src: string) => {
		const next = [...(latest.current ?? []), { src }];
		latest.current = next;
		onChange(next);
	};
	const update = (index: number, image: ImageValue) => onChange(images.map((item, i) => (i === index ? image : item)));
	const remove = (index: number) => onChange(images.filter((_, i) => i !== index));
	const move = (index: number, by: number) => {
		const target = index + by;
		if (target < 0 || target >= images.length) return;
		const next = [...images];
		[next[index], next[target]] = [next[target], next[index]];
		onChange(next);
	};

	return (
		<div className="space-y-3" id={id}>
			{images.length > 0 && (
				<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
					{images.map((image, index) => (
						<li key={`${image.src}-${index}`} className="space-y-1.5">
							<div className="group relative">
								<img
									src={image.src}
									alt={image.alt || `Bild ${index + 1}`}
									className="aspect-[4/3] w-full rounded-lg border object-cover"
								/>
								<button
									type="button"
									onClick={() => remove(index)}
									className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1 text-white transition-colors hover:bg-red-600"
									title="Bild entfernen"
									aria-label={`Bild ${index + 1} entfernen`}
								>
									<X className="h-3.5 w-3.5" />
								</button>
								<div className="absolute bottom-1.5 left-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
									<button
										type="button"
										onClick={() => move(index, -1)}
										disabled={index === 0}
										className="rounded-full bg-black/60 p-1 text-white disabled:opacity-30"
										title="Nach vorne"
										aria-label={`Bild ${index + 1} nach vorne`}
									>
										<ChevronLeft className="h-3.5 w-3.5" />
									</button>
									<button
										type="button"
										onClick={() => move(index, 1)}
										disabled={index === images.length - 1}
										className="rounded-full bg-black/60 p-1 text-white disabled:opacity-30"
										title="Nach hinten"
										aria-label={`Bild ${index + 1} nach hinten`}
									>
										<ChevronRight className="h-3.5 w-3.5" />
									</button>
								</div>
							</div>
							<Input
								value={image.alt ?? ""}
								maxLength={300}
								placeholder="Bildbeschreibung"
								aria-label={`Bildbeschreibung für Bild ${index + 1}`}
								className={`h-8 text-xs md:text-xs ${image.alt ? "" : "border-amber-300"}`}
								onChange={(e) => update(index, { ...image, alt: e.target.value })}
							/>
						</li>
					))}
				</ul>
			)}

			{uploading ? (
				<div className="rounded-lg border p-4">
					<MediaUpload
						onUploadComplete={(file: UploadedFileData) => add(file.url)}
						autoUpload={true}
						showUploadButton={false}
						maxFiles={max ? Math.max(1, max - images.length) : 20}
					/>
					<Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setUploading(false)}>
						Fertig
					</Button>
				</div>
			) : (
				!full && (
					<div className="flex flex-wrap gap-2">
						<Button type="button" variant="outline" onClick={() => setUploading(true)}>
							<Upload className="mr-2 h-4 w-4" />
							Bilder hochladen
						</Button>
						<Button type="button" variant="outline" onClick={() => setSelecting(true)}>
							<Images className="mr-2 h-4 w-4" />
							Aus Mediathek
						</Button>
					</div>
				)
			)}
			{full && <p className="text-muted-foreground text-xs">Höchstens {max} Bilder.</p>}

			<MediaSelector open={selecting} onOpenChange={setSelecting} filter="images" onSelect={(file) => add(file.url)} />
		</div>
	);
}

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FieldDef } from "@/lib/content-types";
import { isEmptyRow, type ImageValue } from "@/lib/validation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Editor } from "@/components/editor/Editor";
import { normalizeUrl } from "@/components/editor/EditorDialogs";
import { ImagePicker } from "@/components/post/ImagePicker";
import { TagInput } from "@/components/post/TagInput";
import { FileField } from "./FileField";
import { GalleryField } from "./GalleryField";

/** Gleiche Optik wie <Input> für native Auswahllisten (auf dem Handy die bessere Bedienung) */
const selectClass =
	"border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:ring-[3px] md:text-sm";

export interface FieldInputProps {
	field: FieldDef;
	value: unknown;
	onChange: (value: unknown) => void;
	id: string;
	/** Fehler je Zeile (nur bei Listen): rowErrors[zeile][unterfeld] */
	rowErrors?: Record<number, Record<string, string>>;
	"aria-invalid"?: boolean;
	"aria-describedby"?: string;
}

/** Startwert eines Felds für neue Einträge bzw. neue Listenzeilen */
export function defaultFieldValue(field: FieldDef): unknown {
	if (field.default !== undefined) return field.default;
	switch (field.type) {
		case "gallery":
		case "tags":
		case "list":
			return [];
		case "select":
			return field.multiple ? [] : "";
		case "toggle":
			return false;
		case "image":
		case "number":
			return null;
		default:
			return "";
	}
}

export function defaultFieldValues(fields: FieldDef[]): Record<string, unknown> {
	return Object.fromEntries(fields.map((field) => [field.key, defaultFieldValue(field)]));
}

/** Eingabe für ein eigenes Feld – je nach Feldtyp */
export function FieldInput({ field, value, onChange, id, rowErrors, ...aria }: FieldInputProps) {
	const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
	const placeholder = field.placeholder ?? undefined;

	switch (field.type) {
		case "text":
		case "tel":
		case "email":
			return (
				<Input
					id={id}
					{...aria}
					type={field.type === "text" ? "text" : field.type}
					inputMode={field.type === "tel" ? "tel" : field.type === "email" ? "email" : undefined}
					autoComplete="off"
					value={text}
					maxLength={field.max ?? undefined}
					placeholder={placeholder}
					onChange={(e) => onChange(e.target.value)}
				/>
			);

		case "url":
			return (
				<Input
					id={id}
					{...aria}
					type="url"
					inputMode="url"
					autoCapitalize="none"
					autoCorrect="off"
					value={text}
					placeholder={placeholder ?? "https://"}
					onChange={(e) => onChange(e.target.value)}
					onBlur={() => text && onChange(normalizeUrl(text))}
				/>
			);

		case "textarea":
			return (
				<Textarea
					id={id}
					{...aria}
					value={text}
					maxLength={field.max ?? undefined}
					placeholder={placeholder}
					className="min-h-24"
					onChange={(e) => onChange(e.target.value)}
				/>
			);

		case "richtext":
			return (
				<div id={id}>
					<Editor content={text} onChange={onChange} placeholder={placeholder ?? "Hier schreiben …"} compact />
				</div>
			);

		case "number":
			return (
				<Input
					id={id}
					{...aria}
					type="number"
					inputMode="decimal"
					className="max-w-48"
					value={value === null || value === undefined ? "" : String(value)}
					min={field.min ?? undefined}
					max={field.max ?? undefined}
					step={field.step ?? "any"}
					placeholder={placeholder}
					onChange={(e) => onChange(e.target.value === "" ? null : e.target.valueAsNumber)}
				/>
			);

		case "date":
		case "datetime":
		case "time":
			return (
				<Input
					id={id}
					{...aria}
					type={field.type === "datetime" ? "datetime-local" : field.type}
					className="max-w-60"
					value={text}
					onChange={(e) => onChange(e.target.value)}
				/>
			);

		case "select":
			if (field.multiple) {
				const selected = Array.isArray(value) ? (value as string[]) : [];
				return (
					<div id={id} className="flex flex-wrap gap-x-5 gap-y-2 pt-1" role="group" aria-describedby={aria["aria-describedby"]}>
						{field.options?.map((option) => (
							<label key={option.value} className="flex items-center gap-2 text-sm">
								<input
									type="checkbox"
									className="accent-primary h-4 w-4"
									checked={selected.includes(option.value)}
									onChange={(e) =>
										onChange(
											e.target.checked
												? [...selected, option.value]
												: selected.filter((v) => v !== option.value),
										)
									}
								/>
								{option.label}
							</label>
						))}
					</div>
				);
			}
			return (
				<select id={id} {...aria} className={cn(selectClass, "max-w-sm")} value={text} onChange={(e) => onChange(e.target.value)}>
					<option value="">{placeholder ?? "– bitte wählen –"}</option>
					{field.options?.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
			);

		case "toggle":
			return (
				<input
					id={id}
					{...aria}
					type="checkbox"
					className="accent-primary mt-0.5 h-4 w-4 shrink-0"
					checked={value === true}
					onChange={(e) => onChange(e.target.checked)}
				/>
			);

		case "image": {
			const image = (value && typeof value === "object" ? value : null) as ImageValue | null;
			return (
				<div id={id}>
					<ImagePicker
						value={image?.src ?? ""}
						onChange={(src) => onChange(src ? { ...image, src } : null)}
						alt={image?.alt ?? ""}
						onAltChange={(alt) => onChange({ ...(image ?? { src: "" }), alt })}
						previewLabel={field.label}
						altId={`${id}-alt`}
						compact
					/>
				</div>
			);
		}

		case "gallery":
			return <GalleryField id={id} value={(Array.isArray(value) ? value : []) as ImageValue[]} onChange={onChange} max={field.max} />;

		case "file":
			return <FileField id={id} value={text} onChange={onChange} />;

		case "tags":
			return (
				<TagInput
					id={id}
					value={(Array.isArray(value) ? value : []) as string[]}
					onChange={onChange}
					suggest={false}
					placeholder={placeholder ?? "Eingeben und mit Enter übernehmen"}
				/>
			);

		case "list":
			return <ListField id={id} field={field} value={value} onChange={onChange} rowErrors={rowErrors} />;
	}
}

/** Wiederholbare Zeilen, z. B. Öffnungszeiten (Tag + Uhrzeit) oder Preise */
function ListField({
	field,
	value,
	onChange,
	id,
	rowErrors,
}: {
	field: FieldDef;
	value: unknown;
	onChange: (value: unknown) => void;
	id: string;
	rowErrors?: Record<number, Record<string, string>>;
}) {
	const rows = (Array.isArray(value) ? value : []) as Record<string, unknown>[];
	const subfields = field.fields ?? [];
	const full = !!field.max && rows.filter((row) => !isEmptyRow(field, row)).length >= field.max;

	const setRow = (index: number, row: Record<string, unknown>) => onChange(rows.map((r, i) => (i === index ? row : r)));
	const move = (index: number, by: number) => {
		const target = index + by;
		if (target < 0 || target >= rows.length) return;
		const next = [...rows];
		[next[index], next[target]] = [next[target], next[index]];
		onChange(next);
	};

	return (
		<div id={id} className="space-y-3">
			{rows.length === 0 && <p className="text-muted-foreground text-sm">Noch nichts eingetragen.</p>}
			{rows.map((row, index) => (
				<div key={index} className="rounded-lg border bg-muted/20 p-3">
					<div className="mb-2 flex items-center justify-between gap-2">
						<span className="text-muted-foreground text-xs font-medium">{index + 1}.</span>
						<div className="flex items-center">
							<Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={index === 0} onClick={() => move(index, -1)} title="Nach oben" aria-label={`Zeile ${index + 1} nach oben`}>
								<ArrowUp className="h-3.5 w-3.5" />
							</Button>
							<Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={index === rows.length - 1} onClick={() => move(index, 1)} title="Nach unten" aria-label={`Zeile ${index + 1} nach unten`}>
								<ArrowDown className="h-3.5 w-3.5" />
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="hover:text-destructive h-7 w-7"
								onClick={() => onChange(rows.filter((_, i) => i !== index))}
								title="Zeile entfernen"
								aria-label={`Zeile ${index + 1} entfernen`}
							>
								<Trash2 className="h-3.5 w-3.5" />
							</Button>
						</div>
					</div>
					<div className="grid gap-3 sm:grid-cols-2">
						{subfields.map((sub) => {
							const subId = `${id}-${index}-${sub.key}`;
							const error = rowErrors?.[index]?.[sub.key];
							const input = (
								<FieldInput
									field={sub}
									id={subId}
									value={row[sub.key]}
									aria-invalid={!!error}
									onChange={(v) => setRow(index, { ...row, [sub.key]: v })}
								/>
							);
							return (
								<div key={sub.key} className={cn("space-y-1.5", sub.width === "half" ? "" : "sm:col-span-2")}>
									{sub.type === "toggle" ? (
										<label htmlFor={subId} className="flex items-start gap-2 text-sm font-medium">
											{input}
											{sub.label}
										</label>
									) : (
										<>
											<label htmlFor={subId} className="text-sm font-medium">
												{sub.label}
												{sub.required && " *"}
											</label>
											{input}
										</>
									)}
									{sub.help && <p className="text-muted-foreground text-xs">{sub.help}</p>}
									{error && <p className="text-destructive text-xs">{error.replace(/^.*?: /, "")}</p>}
								</div>
							);
						})}
					</div>
				</div>
			))}
			{!full && (
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => onChange([...rows, Object.fromEntries(subfields.map((sub) => [sub.key, defaultFieldValue(sub)]))])}
				>
					<Plus className="mr-1.5 h-4 w-4" />
					{field.add ?? "Zeile hinzufügen"}
				</Button>
			)}
		</div>
	);
}

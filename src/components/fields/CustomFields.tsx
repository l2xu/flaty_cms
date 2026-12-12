import type { Control, FieldErrors } from "react-hook-form";
import { cn } from "@/lib/utils";
import type { FieldDef } from "@/lib/content-types";
import type { EntryValues } from "@/lib/validation";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { FieldInput } from "./FieldInput";

interface CustomFieldsProps {
	fields: FieldDef[];
	control: Control<EntryValues>;
	errors: FieldErrors<EntryValues>;
	/** nach jeder Eingabe (für das automatische Speichern) */
	onEdited: () => void;
}

/** Fehler einer Liste je Zeile und Unterfeld: { 0: { tag: "Tag: Pflichtfeld" } } */
function rowErrorsOf(error: unknown): Record<number, Record<string, string>> | undefined {
	if (!Array.isArray(error)) return undefined;
	const result: Record<number, Record<string, string>> = {};
	error.forEach((row, index) => {
		if (!row || typeof row !== "object") return;
		result[index] = Object.fromEntries(
			Object.entries(row as Record<string, { message?: string }>)
				.filter(([, value]) => value?.message)
				.map(([key, value]) => [key, value.message as string]),
		);
	});
	return result;
}

/** Eigene Felder eines Inhaltstyps aus config.php – im Raster des Formulars */
export function CustomFields({ fields, control, errors, onEdited }: CustomFieldsProps) {
	return (
		<>
			{fields.map((def) => (
				<FormField
					key={def.key}
					control={control}
					name={`fields.${def.key}`}
					render={({ field }) => {
						const onChange = (value: unknown) => {
							field.onChange(value);
							onEdited();
						};
						const input = (
							<FormControl>
								<FieldInput
									field={def}
									id={`field-${def.key}`}
									value={field.value}
									onChange={onChange}
									rowErrors={def.type === "list" ? rowErrorsOf((errors.fields as Record<string, unknown> | undefined)?.[def.key]) : undefined}
								/>
							</FormControl>
						);
						return (
							<FormItem className={cn(def.width === "half" ? "" : "md:col-span-2")}>
								{def.type === "toggle" ? (
									<div className="flex items-start gap-3">
										{input}
										<div className="space-y-1">
											<FormLabel className="leading-tight">
												{def.label}
												{def.required && " *"}
											</FormLabel>
											{def.help && <FormDescription>{def.help}</FormDescription>}
										</div>
									</div>
								) : (
									<>
										<FormLabel>
											{def.label}
											{def.required && " *"}
										</FormLabel>
										{input}
										{def.help && <FormDescription>{def.help}</FormDescription>}
									</>
								)}
								<FormMessage />
							</FormItem>
						);
					}}
				/>
			))}
		</>
	);
}

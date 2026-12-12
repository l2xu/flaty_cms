import { useEffect, useId, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TagCount } from "@/types/post";

interface TagInputProps {
	value: string[];
	onChange: (tags: string[]) => void;
	placeholder?: string;
	/** Vorschläge aus allen Einträgen des Inhaltstyps laden (für Tags); aus für Keywords */
	suggest?: boolean;
	/** Inhaltstyp, dessen Tags vorgeschlagen werden */
	typeKey?: string;
	id?: string;
}

const tagCache = new Map<string, Promise<TagCount[]>>();

/** Alle verwendeten Tags eines Inhaltstyps (einmal geladen, nach dem Speichern neu) */
function loadTags(typeKey: string): Promise<TagCount[]> {
	let cached = tagCache.get(typeKey);
	if (!cached) {
		cached = api<TagCount[]>("tags", { query: { type: typeKey } }).catch(() => {
			tagCache.delete(typeKey);
			return [];
		});
		tagCache.set(typeKey, cached);
	}
	return cached;
}

export function invalidateTagSuggestions() {
	tagCache.clear();
}

const lower = (value: string) => value.toLocaleLowerCase("de-DE");

/**
 * Eingabe für Tags als „Chips“: Enter, Komma oder Tab übernimmt,
 * Rücktaste im leeren Feld entfernt den letzten. Schlägt vorhandene Tags vor,
 * damit nicht „Verein“, „verein“ und „Vereine“ nebeneinander entstehen.
 */
export function TagInput({ value, onChange, placeholder, suggest = true, typeKey = "posts", id }: TagInputProps) {
	const [text, setText] = useState("");
	const [known, setKnown] = useState<TagCount[]>([]);
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(0);
	const inputRef = useRef<HTMLInputElement>(null);
	const listId = useId();

	useEffect(() => {
		if (suggest) loadTags(typeKey).then(setKnown);
	}, [suggest, typeKey]);

	const suggestions = useMemo(() => {
		if (!suggest) return [];
		const taken = new Set(value.map(lower));
		const query = lower(text.trim());
		return known
			.filter((tag) => !taken.has(lower(tag.name)) && (query === "" || lower(tag.name).includes(query)))
			.sort((a, b) => {
				// Treffer am Wortanfang zuerst
				if (query) {
					const diff = Number(lower(b.name).startsWith(query)) - Number(lower(a.name).startsWith(query));
					if (diff) return diff;
				}
				return b.count - a.count;
			})
			.slice(0, 8);
	}, [known, value, text, suggest]);

	const add = (raw: string) => {
		const tag = raw.trim().replace(/,+$/, "").trim();
		if (!tag) return;
		// Vorhandene Schreibweise übernehmen
		const existing = known.find((k) => lower(k.name) === lower(tag));
		const name = existing?.name ?? tag;
		if (!value.some((v) => lower(v) === lower(name))) onChange([...value, name]);
		setText("");
		setActive(0);
	};

	const remove = (tag: string) => onChange(value.filter((v) => v !== tag));

	const showList = open && suggestions.length > 0;

	return (
		<div className="relative">
			<div
				className="border-input focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border bg-transparent px-2 py-1.5 shadow-xs transition-[color,box-shadow] focus-within:ring-[3px]"
				onClick={() => inputRef.current?.focus()}
			>
				{value.map((tag) => (
					<span
						key={tag}
						className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-md py-0.5 pr-1 pl-2 text-sm"
					>
						{tag}
						<button
							type="button"
							className="text-muted-foreground hover:text-foreground rounded p-0.5"
							onClick={(e) => {
								e.stopPropagation();
								remove(tag);
							}}
							aria-label={`${tag} entfernen`}
						>
							<X className="h-3 w-3" />
						</button>
					</span>
				))}
				<input
					ref={inputRef}
					id={id}
					value={text}
					role="combobox"
					aria-expanded={showList}
					aria-controls={listId}
					aria-autocomplete="list"
					placeholder={value.length === 0 ? placeholder : ""}
					className="placeholder:text-muted-foreground min-w-[8rem] flex-1 bg-transparent px-1 text-base outline-none md:text-sm"
					onChange={(e) => {
						const next = e.target.value;
						if (next.includes(",")) {
							next.split(",").slice(0, -1).forEach(add);
							setText(next.split(",").pop() ?? "");
						} else {
							setText(next);
						}
						setOpen(true);
						setActive(0);
					}}
					onFocus={() => setOpen(true)}
					onBlur={() => {
						// Klick auf einen Vorschlag abwarten
						setTimeout(() => setOpen(false), 150);
						if (text.trim()) add(text);
					}}
					onKeyDown={(e) => {
						if (e.key === "ArrowDown" && showList) {
							e.preventDefault();
							setActive((i) => (i + 1) % suggestions.length);
						} else if (e.key === "ArrowUp" && showList) {
							e.preventDefault();
							setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
						} else if (e.key === "Enter" || (e.key === "Tab" && text.trim())) {
							e.preventDefault();
							const typed = text.trim();
							const exact = suggestions.find((s) => lower(s.name) === lower(typed));
							if (showList && (!typed || exact || lower(suggestions[active]?.name ?? "").startsWith(lower(typed)))) {
								add(exact?.name ?? suggestions[active].name);
							} else {
								add(typed);
							}
						} else if (e.key === "Backspace" && text === "" && value.length > 0) {
							remove(value[value.length - 1]);
						} else if (e.key === "Escape") {
							setOpen(false);
						}
					}}
				/>
			</div>
			{showList && (
				<ul
					id={listId}
					role="listbox"
					className="bg-popover text-popover-foreground absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-md border p-1 shadow-md"
				>
					{suggestions.map((tag, index) => (
						<li
							key={tag.name}
							role="option"
							aria-selected={index === active}
							className={cn(
								"flex cursor-pointer items-center justify-between rounded-sm px-2 py-1.5 text-sm",
								index === active && "bg-accent text-accent-foreground",
							)}
							onMouseDown={(e) => {
								e.preventDefault();
								add(tag.name);
							}}
							onMouseEnter={() => setActive(index)}
						>
							<span>{tag.name}</span>
							<span className="text-muted-foreground text-xs">{tag.count}×</span>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/auth";

/**
 * Hinweise zu fehlerhaften Angaben in config.php (z. B. unbekannter Feldtyp).
 * Solche Felder bzw. Typen werden übersprungen – damit das auffällt, steht es hier.
 */
export function ConfigWarnings() {
	const { warnings } = useAuth();
	const [open, setOpen] = useState(false);
	if (!warnings.length) return null;

	return (
		<div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
			<button
				type="button"
				onClick={() => setOpen((v) => !v)}
				className="flex w-full items-center gap-2 text-left font-medium"
				aria-expanded={open}
			>
				<AlertTriangle className="h-4 w-4 shrink-0" />
				<span className="flex-1">
					{warnings.length === 1 ? "1 Hinweis" : `${warnings.length} Hinweise`} zur Konfiguration (config.php)
				</span>
				{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
			</button>
			{open && (
				<ul className="mt-2 list-disc space-y-1 pl-8">
					{warnings.map((warning) => (
						<li key={warning}>{warning}</li>
					))}
				</ul>
			)}
		</div>
	);
}

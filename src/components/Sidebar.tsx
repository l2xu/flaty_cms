import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Menu } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDeploy } from "@/lib/deploy";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { BrandMark } from "./BrandMark";
import { SidebarNavLinks } from "./SidebarNavLinks";
import { LogoutButton } from "./LogoutButton";
import { DeployButton } from "./DeployButton";
import { SupportInfo } from "./SupportInfo";

/** Inhalt der Seitenleiste – am Desktop fest, auf dem Handy als ausklappbares Menü */
function SidebarBody() {
	const { user, version } = useAuth();

	return (
		<>
			{/* Navigation */}
			<div className="flex-1 overflow-y-auto py-4">
				<SidebarNavLinks />
			</div>

			{/* Website aktualisieren */}
			<div className="border-t px-4 py-4">
				<DeployButton />
			</div>

			{/* Ansprechpartner */}
			<SupportInfo title="Fragen? Melde dich gern:" className="border-t px-4 py-3" />

			{/* Benutzer + Logout */}
			<div className="space-y-2 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
				<p
					className="truncate px-1 text-xs font-medium text-muted-foreground"
					title={version ? `Flaty CMS v${version}` : undefined}
				>
					{user?.name}
				</p>
				<LogoutButton className="w-full justify-start" />
			</div>
		</>
	);
}

export function Sidebar() {
	return (
		<aside className="hidden h-dvh w-60 shrink-0 flex-col border-r bg-white md:flex">
			{/* Logo / Name */}
			<div className="flex h-14 items-center border-b px-5">
				<BrandMark />
			</div>
			<SidebarBody />
		</aside>
	);
}

/** Kopfzeile auf dem Handy: Menü und Logo */
export function MobileHeader() {
	const [open, setOpen] = useState(false);
	const { pathname } = useLocation();
	const { status } = useDeploy();

	// Nach dem Navigieren Menü schließen
	useEffect(() => setOpen(false), [pathname]);

	const building = status?.state === "building";
	const pending = !!status?.pendingChanges;

	return (
		<header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b bg-white/95 px-2 backdrop-blur md:hidden">
			<Sheet open={open} onOpenChange={setOpen}>
				<Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Menü öffnen" className="relative">
					<Menu className="h-5 w-5" />
					{(building || pending) && (
						<span
							className={cn(
								"absolute top-2 right-2 h-2 w-2 rounded-full",
								building ? "animate-pulse bg-blue-500" : "bg-amber-500",
							)}
						/>
					)}
				</Button>
				<SheetContent side="left" className="w-72 p-0">
					<SheetTitle className="sr-only">Menü</SheetTitle>
					<SheetDescription className="sr-only">Navigation und Website aktualisieren</SheetDescription>
					<div className="flex h-14 items-center border-b px-5 pr-12">
						<BrandMark />
					</div>
					<SidebarBody />
				</SheetContent>
			</Sheet>

			<div className="min-w-0 flex-1">
				<BrandMark />
			</div>

		</header>
	);
}

import Link from "next/link";
import { LogoutButton } from "./LogoutButton";
import { auth } from "@/lib/auth";
import { FileText, Rocket, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TriggerDeploymentButton } from "./TriggerDeploymentButton";

export async function Header() {
	const session = await auth();

	// Don't render header if user is not logged in
	if (!session?.user) {
		return null;
	}

	return (
		<header className="border-b bg-white">
			<div className="container mx-auto flex h-16 items-center justify-between px-4">
				<div className="flex items-center gap-8">
					<Link href="/" className="flex items-center gap-2 font-semibold">
						<FileText className="h-6 w-6" />
						<span className="text-xl">Flaty CMS</span>
					</Link>

					{/* Navigation */}
					<nav className="flex items-center gap-1">
						<Link href="/">
							<Button variant="ghost" size="sm">
								<FileText className="h-4 w-4 mr-2" />
								Posts
							</Button>
						</Link>
						<Link href="/media">
							<Button variant="ghost" size="sm">
								<ImageIcon className="h-4 w-4 mr-2" />
								Media
							</Button>
						</Link>
					</nav>
				</div>

				<div className="flex items-center gap-3">
					<TriggerDeploymentButton />
					<span className="text-sm text-gray-600">{session.user.name}</span>
					<LogoutButton />
				</div>
			</div>
		</header>
	);
}

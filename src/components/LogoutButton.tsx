"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

interface LogoutButtonProps {
	className?: string;
}

export function LogoutButton({ className }: LogoutButtonProps = {}) {
	const handleLogout = async () => {
		try {
			await signOut({ callbackUrl: "/login" });
			toast.success("Successfully logged out");
		} catch (error) {
			console.error("Logout error:", error);
			toast.error("Failed to log out");
		}
	};

	return (
		<Button
			variant="outline"
			size="sm"
			onClick={handleLogout}
			className={className}
		>
			<LogOut className="mr-2 h-4 w-4" />
			Logout
		</Button>
	);
}

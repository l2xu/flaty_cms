import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";

const loginSchema = z.object({
	username: z.string().min(1, "Bitte Benutzernamen eingeben"),
	password: z.string().min(1, "Bitte Passwort eingeben"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
	const { login } = useAuth();
	const [isLoading, setIsLoading] = useState(false);

	const form = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { username: "", password: "" },
	});

	async function onSubmit(data: LoginFormValues) {
		setIsLoading(true);
		try {
			await login(data.username, data.password);
			toast.success("Willkommen zurück!");
		} catch (error) {
			toast.error(errorMessage(error, "Anmeldung fehlgeschlagen"));
			form.setValue("password", "");
			setIsLoading(false);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
				<FormField
					control={form.control}
					name="username"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Benutzername</FormLabel>
							<FormControl>
								<Input type="text" autoComplete="username" autoFocus disabled={isLoading} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="password"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Passwort</FormLabel>
							<FormControl>
								<Input
									type="password"
									placeholder="••••••••"
									autoComplete="current-password"
									disabled={isLoading}
									{...field}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<Button type="submit" className="w-full" disabled={isLoading}>
					{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
					{isLoading ? "Anmelden…" : "Anmelden"}
				</Button>
			</form>
		</Form>
	);
}

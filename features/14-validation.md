# Validation & Error Handling

**Status:** ⏳ Pending  
**Priority:** P2  
**Estimated Time:** 2-3 hours

## Beschreibung

Umfassende Validierung mit Zod und konsistentes Error Handling über die gesamte Anwendung.

## Zod Schemas

### Post Schemas (`src/lib/validation.ts`)

```ts
import { z } from "zod";

export const createPostSchema = z.object({
	title: z
		.string()
		.min(1, "Title is required")
		.max(200, "Title must be less than 200 characters"),

	content: z.string().min(1, "Content is required"),

	excerpt: z
		.string()
		.max(500, "Excerpt must be less than 500 characters")
		.optional(),

	slug: z
		.string()
		.regex(
			/^[a-z0-9-]+$/,
			"Slug must only contain lowercase letters, numbers, and hyphens",
		)
		.optional(),

	author: z.string().min(1, "Author is required").default("Admin"),

	status: z.enum(["draft", "published"]).default("draft"),

	featuredImage: z.string().url().optional(),

	tags: z.array(z.string()).max(10, "Maximum 10 tags allowed").optional(),

	metadata: z.record(z.any()).optional(),
});

export const updatePostSchema = createPostSchema.partial();

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
```

### Media Upload Schema

```ts
export const mediaUploadSchema = z.object({
	file: z
		.instanceof(File)
		.refine(
			(file) => file.size <= 10 * 1024 * 1024,
			"File must be less than 10MB",
		)
		.refine(
			(file) =>
				["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(
					file.type,
				),
			"Invalid file type",
		),
});
```

## API Error Handling

### Standard Error Response

```ts
// src/lib/api-response.ts
export interface APIError {
	message: string;
	code: string;
	details?: any;
}

export interface APIResponse<T = any> {
	success: boolean;
	data?: T;
	error?: APIError;
}

export function successResponse<T>(data: T): APIResponse<T> {
	return { success: true, data };
}

export function errorResponse(
	message: string,
	code: string,
	details?: any,
): APIResponse {
	return {
		success: false,
		error: { message, code, details },
	};
}
```

### Error Codes

```ts
export enum ErrorCode {
	VALIDATION_ERROR = "VALIDATION_ERROR",
	NOT_FOUND = "NOT_FOUND",
	UNAUTHORIZED = "UNAUTHORIZED",
	FORBIDDEN = "FORBIDDEN",
	INTERNAL_ERROR = "INTERNAL_ERROR",
	CONFLICT = "CONFLICT",
}
```

### API Route Example

```ts
export async function POST(request: Request) {
	try {
		const body = await request.json();
		const validated = createPostSchema.safeParse(body);

		if (!validated.success) {
			return NextResponse.json(
				errorResponse(
					"Validation failed",
					ErrorCode.VALIDATION_ERROR,
					validated.error.flatten(),
				),
				{ status: 400 },
			);
		}

		const post = await createPost(validated.data);
		return NextResponse.json(successResponse(post), { status: 201 });
	} catch (error) {
		console.error("Error creating post:", error);
		return NextResponse.json(
			errorResponse("Internal server error", ErrorCode.INTERNAL_ERROR),
			{ status: 500 },
		);
	}
}
```

## Frontend Validation

### Form with React Hook Form

```tsx
import { zodResolver } from "@hookform/resolvers/zod";

const form = useForm<CreatePostInput>({
	resolver: zodResolver(createPostSchema),
	defaultValues: {
		title: "",
		content: "",
		status: "draft",
		author: "Admin",
	},
});
```

### Error Display

```tsx
<FormField
	control={form.control}
	name="title"
	render={({ field }) => (
		<FormItem>
			<FormLabel>Title</FormLabel>
			<FormControl>
				<Input {...field} />
			</FormControl>
			<FormMessage /> {/* Auto-displays Zod errors */}
		</FormItem>
	)}
/>
```

## Toast Notifications

### Setup

```bash
npx shadcn@latest add toast
```

### Usage

```tsx
import { useToast } from "@/components/ui/use-toast";

const { toast } = useToast();

toast({
	title: "Success!",
	description: "Post created successfully",
});

toast({
	title: "Error",
	description: error.message,
	variant: "destructive",
});
```

## Global Error Boundary

```tsx
// src/app/error.tsx
"use client";

export default function Error({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<div className="flex min-h-screen items-center justify-center">
			<div className="text-center">
				<h2 className="text-2xl font-bold">Something went wrong!</h2>
				<p className="mt-2 text-gray-600">{error.message}</p>
				<button
					onClick={reset}
					className="mt-4 px-4 py-2 bg-blue-600 text-white rounded"
				>
					Try again
				</button>
			</div>
		</div>
	);
}
```

## Dateien zu erstellen

- `src/lib/validation.ts` - Alle Zod Schemas
- `src/lib/api-response.ts` - Response Helpers
- `src/lib/error-codes.ts` - Error Code Enum
- `src/app/error.tsx` - Global Error Boundary
- `src/app/not-found.tsx` - 404 Page

## Testing

```ts
describe("Post Validation", () => {
	it("should validate correct post data", () => {
		const result = createPostSchema.safeParse({
			title: "Test Post",
			content: "Test Content",
		});
		expect(result.success).toBe(true);
	});

	it("should reject empty title", () => {
		const result = createPostSchema.safeParse({
			title: "",
			content: "Test",
		});
		expect(result.success).toBe(false);
	});
});
```

## Nice-to-have

- Custom error messages per field
- i18n for error messages
- Retry logic for failed requests
- Sentry/Error Tracking Integration

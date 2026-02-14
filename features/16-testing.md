# Testing Strategy

**Status:** ⏳ Pending  
**Priority:** P2  
**Estimated Time:** 4-6 hours

## Beschreibung

Test-Setup für Unit Tests, Integration Tests und End-to-End Tests.

## Testing Stack

### Unit & Integration Tests

- **Jest** - Test Runner
- **React Testing Library** - Component Testing
- **MSW** (Mock Service Worker) - API Mocking

### E2E Tests (Optional)

- **Playwright** - Browser Automation
- Alternative: Cypress

## Setup

### Installation

```bash
npm install -D jest @testing-library/react @testing-library/jest-dom
npm install -D @testing-library/user-event
npm install -D jest-environment-jsdom
npm install -D msw
```

### Jest Config

```ts
// jest.config.ts
import type { Config } from "jest";
import nextJest from "next/jest";

const createJestConfig = nextJest({
	dir: "./",
});

const config: Config = {
	testEnvironment: "jsdom",
	setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
	moduleNameMapper: {
		"^@/(.*)$": "<rootDir>/src/$1",
	},
	collectCoverageFrom: [
		"src/**/*.{ts,tsx}",
		"!src/**/*.d.ts",
		"!src/**/*.stories.tsx",
	],
	coverageThreshold: {
		global: {
			branches: 70,
			functions: 70,
			lines: 70,
			statements: 70,
		},
	},
};

export default createJestConfig(config);
```

## Test Examples

### Component Test

```tsx
// src/components/__tests__/PostCard.test.tsx
import { render, screen } from "@testing-library/react";
import { PostCard } from "../PostCard";

describe("PostCard", () => {
	const mockPost = {
		id: "1",
		title: "Test Post",
		excerpt: "Test excerpt",
		status: "published" as const,
		author: "Test Author",
		createdAt: "2024-02-14T12:00:00Z",
		updatedAt: "2024-02-14T12:00:00Z",
		slug: "test-post",
		content: "Test content",
	};

	it("renders post title", () => {
		render(<PostCard post={mockPost} />);
		expect(screen.getByText("Test Post")).toBeInTheDocument();
	});

	it("shows published badge for published posts", () => {
		render(<PostCard post={mockPost} />);
		expect(screen.getByText("published")).toBeInTheDocument();
	});
});
```

### API Route Test

```ts
// src/app/api/posts/__tests__/route.test.ts
import { POST } from "../route";
import { NextRequest } from "next/server";

jest.mock("@/lib/content", () => ({
	savePost: jest.fn(),
}));

describe("POST /api/posts", () => {
	it("creates a new post", async () => {
		const request = new NextRequest("http://localhost/api/posts", {
			method: "POST",
			body: JSON.stringify({
				title: "New Post",
				content: "Content here",
			}),
		});

		const response = await POST(request);
		const data = await response.json();

		expect(response.status).toBe(201);
		expect(data.success).toBe(true);
		expect(data.data.title).toBe("New Post");
	});

	it("returns 400 for invalid data", async () => {
		const request = new NextRequest("http://localhost/api/posts", {
			method: "POST",
			body: JSON.stringify({ title: "" }), // Invalid
		});

		const response = await POST(request);
		expect(response.status).toBe(400);
	});
});
```

### Utility Function Test

```ts
// src/lib/__tests__/content.test.ts
import { generateSlug } from "../content";

describe("generateSlug", () => {
	it("converts title to slug", () => {
		expect(generateSlug("Hello World")).toBe("hello-world");
	});

	it("removes special characters", () => {
		expect(generateSlug("Hello! @World?")).toBe("hello-world");
	});

	it("handles multiple spaces", () => {
		expect(generateSlug("Hello    World")).toBe("hello-world");
	});
});
```

### Form Test

```tsx
// src/components/__tests__/PostForm.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PostForm } from "../PostForm";

describe("PostForm", () => {
	it("submits form with valid data", async () => {
		const onSubmit = jest.fn();
		const user = userEvent.setup();

		render(<PostForm onSubmit={onSubmit} />);

		await user.type(screen.getByLabelText("Title"), "Test Post");
		await user.type(screen.getByLabelText("Content"), "Test content");
		await user.click(screen.getByRole("button", { name: /save/i }));

		expect(onSubmit).toHaveBeenCalledWith({
			title: "Test Post",
			content: "Test content",
			// ...
		});
	});

	it("shows validation errors", async () => {
		render(<PostForm onSubmit={jest.fn()} />);
		const user = userEvent.setup();

		await user.click(screen.getByRole("button", { name: /save/i }));

		expect(screen.getByText("Title is required")).toBeInTheDocument();
	});
});
```

## MSW Setup

```ts
// src/mocks/handlers.ts
import { http, HttpResponse } from "msw";

export const handlers = [
	http.get("/api/posts", () => {
		return HttpResponse.json({
			success: true,
			data: [{ id: "1", title: "Test Post" /* ... */ }],
		});
	}),

	http.post("/api/posts", async ({ request }) => {
		const body = await request.json();
		return HttpResponse.json(
			{
				success: true,
				data: { id: "123", ...body },
			},
			{ status: 201 },
		);
	}),
];
```

## E2E Tests (Playwright)

```ts
// e2e/post-creation.spec.ts
import { test, expect } from "@playwright/test";

test("create new post", async ({ page }) => {
	await page.goto("/login");
	await page.fill('[name="email"]', "admin@example.com");
	await page.fill('[name="password"]', "password");
	await page.click('button[type="submit"]');

	await page.goto("/posts/new");
	await page.fill('[name="title"]', "E2E Test Post");
	await page.fill('[name="content"]', "This is a test");
	await page.click('button:has-text("Save")');

	await expect(page).toHaveURL(/\/posts\/.*\/edit/);
	await expect(page.locator("text=Post saved")).toBeVisible();
});
```

## Test Scripts

```json
{
	"scripts": {
		"test": "jest",
		"test:watch": "jest --watch",
		"test:coverage": "jest --coverage",
		"test:e2e": "playwright test",
		"test:e2e:ui": "playwright test --ui"
	}
}
```

## Coverage Reports

- HTML Report: `coverage/lcov-report/index.html`
- CI Integration: Upload to Codecov/Coveralls

## Dateien zu erstellen

- `jest.config.ts`
- `jest.setup.ts`
- `src/mocks/handlers.ts`
- `src/mocks/server.ts`
- `playwright.config.ts`
- `e2e/*.spec.ts`

## CI Integration

```yaml
# .github/workflows/ci.yml
- name: Run tests
  run: npm test -- --coverage
- name: Upload coverage
  uses: codecov/codecov-action@v3
```

## Best Practices

- Test behavior, not implementation
- Mock external dependencies
- Use data-testid sparingly
- Write descriptive test names
- Aim for 70%+ coverage

## Nice-to-have

- Visual Regression Testing (Chromatic)
- Performance Testing
- Accessibility Testing (jest-axe)
- Snapshot Testing

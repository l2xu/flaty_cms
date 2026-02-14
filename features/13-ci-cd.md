# CI/CD Pipeline

**Status:** ⏳ Pending  
**Priority:** P2  
**Estimated Time:** 2-3 hours

## Beschreibung

GitHub Actions Workflows für automatisches Testing, Linting und Building bei jedem Push/PR.

## Workflows

### 1. CI Pipeline (`.github/workflows/ci.yml`)

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
      - run: npm ci
      - run: npm run lint

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
      - run: npm ci
      - run: npm run type-check

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
      - run: npm ci
      - run: npm test
        env:
          CI: true

  build:
    runs-on: ubuntu-latest
    needs: [lint, typecheck, test]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v3
        with:
          name: build
          path: .next/
```

### 2. Docker Build (`.github/workflows/docker.yml`)

```yaml
name: Docker Build

on:
  push:
    tags:
      - "v*"

jobs:
  docker:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build Docker Image
        uses: docker/build-push-action@v5
        with:
          context: .
          push: false
          tags: flaty-cms:${{ github.ref_name }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

## Scripts in package.json

```json
{
	"scripts": {
		"dev": "next dev",
		"build": "next build",
		"start": "next start",
		"lint": "next lint",
		"type-check": "tsc --noEmit",
		"test": "jest",
		"test:watch": "jest --watch",
		"format": "prettier --write \"src/**/*.{ts,tsx,js,jsx,json,css,md}\"",
		"format:check": "prettier --check \"src/**/*.{ts,tsx,js,jsx,json,css,md}\""
	}
}
```

## Pre-commit Hooks (Husky)

### Installation

```bash
npm install -D husky lint-staged
npx husky init
```

### `.husky/pre-commit`

```bash
#!/bin/sh
npm run lint-staged
```

### `package.json`

```json
{
	"lint-staged": {
		"*.{ts,tsx}": ["eslint --fix", "prettier --write"],
		"*.{json,md,css}": ["prettier --write"]
	}
}
```

## Branch Protection Rules

### main branch

- Require PR reviews (1 approver)
- Require status checks to pass:
  - lint
  - typecheck
  - test
  - build
- No direct pushes

## Deployment Trigger

### Webhook to Coolify (optional)

```yaml
- name: Deploy to Production
  if: github.ref == 'refs/heads/main'
  run: |
    curl -X POST ${{ secrets.COOLIFY_WEBHOOK_URL }}
```

## Testing Setup

### Jest Configuration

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
};

export default createJestConfig(config);
```

## Dateien zu erstellen

- `.github/workflows/ci.yml`
- `.github/workflows/docker.yml`
- `jest.config.ts`
- `jest.setup.ts`
- `.husky/pre-commit`

## Dependencies

```bash
npm install -D jest @testing-library/react @testing-library/jest-dom
npm install -D husky lint-staged
```

## Nice-to-have

- Code Coverage Reports
- Lighthouse CI (Performance)
- Security Scanning (Snyk/Dependabot)
- Automatic Dependency Updates

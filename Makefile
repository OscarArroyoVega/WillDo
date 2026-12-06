# Single entry point for the common tasks.
# Every target wraps a command that already exists in gateway/ or frontend/.
# There is no `lint` or `gen` target yet: the project has no linter and no
# machine-readable contract to generate types from.

.PHONY: install dev dev-gateway dev-frontend test build

# Install both components from their lock files.
install:
	npm --prefix gateway ci
	npm --prefix frontend ci

# Start the API (port 3101) and the web app (port 5174) together.
dev:
	$(MAKE) -j2 dev-gateway dev-frontend

dev-gateway:
	npm --prefix gateway start

dev-frontend:
	npm --prefix frontend run dev

# Offline regression tests of the API.
test:
	npm --prefix gateway test

# Production bundle of the web app.
build:
	npm --prefix frontend run build

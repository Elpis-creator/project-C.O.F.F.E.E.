# Changelog

## v1.1.0 — Stability & Security Update

**Unreleased.** See the [release notes and upgrade checklist](docs/releases/v1.1.0.md).

### Added

- PostgreSQL readiness checks and automatic EF Core migrations when the backend starts in Development.
- xUnit tests, isolated API regression tests with PostgreSQL and Redis, and GitHub Actions CI with TRX and Cobertura reports.
- Project documentation covering configuration, the roadmap, verification results and [test execution](docs/TESTING.md).

### Changed

- The Vite development server forwards relative `/api` requests to the backend.
- Cart mutations acquire a per-user database lock inside the transaction to serialize concurrent operations.

### Fixed

- Cart and order quantities must be whole numbers from 1 to 100. Only an explicit zero on a cart update removes an item. Clearing an input no longer triggers removal.
- PostgreSQL CHECK constraints enforce the stored quantity range for cart and order items.

### Security

- Order endpoints enforce ownership and role checks.
- Startup rejects missing or unsafe runtime configuration. The development database password and JWT signing key were rotated and existing refresh sessions revoked in the verified environment.
- Backend and frontend dependencies were updated to address known vulnerabilities. CI audits both ecosystems.

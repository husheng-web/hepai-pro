# Phase 5 Audit Report

Generated: 2026-05-28T08:44:33.148Z

## Summary

- Errors: 0
- Warnings: 0
- Checks: 22

## Errors

- None

## Warnings

- None

## Checks

- ✓ **env-default-mock**: .env.example sets VITE_MOCK_MODE=true
- ✓ **env-example**: .env.example contains all required variables
- ✓ **config-ts**: config.ts exports apiConfig
- ✓ **config-default**: config.ts defaults mockMode to true
- ✓ **http-client**: httpClient.ts exports httpRequest
- ✓ **request-mock-branch**: request.ts branches on apiConfig.mockMode
- ✓ **request-mock-handler**: request.ts retains local mock handler path
- ✓ **request-http-guard**: httpRequest only used in runHttp; mockMode=true returns early
- ✓ **pages-no-httpclient**: No page imports httpClient (24 files checked)
- ✓ **pages-no-fetch**: No page directly uses fetch()
- ✓ **pages-no-api-v1**: No page hardcodes /api/v1
- ✓ **auth-http-paths**: authService configured 7 HTTP paths
- ✓ **activity-http-paths**: activityService configured HTTP paths for all 4 methods
- ✓ **match-http-paths**: src/services/matchService.ts HTTP paths configured
- ✓ **meetup-http-paths**: src/services/meetupService.ts HTTP paths configured
- ✓ **crm-http-paths**: src/services/crmService.ts HTTP paths configured
- ✓ **scan-http-paths**: src/services/scanService.ts HTTP paths configured
- ✓ **ai-http-paths**: src/services/aiService.ts HTTP paths configured
- ✓ **notification-http-paths**: src/services/notificationService.ts HTTP paths configured
- ✓ **scan-invalid-no-http**: invalid/expired scan handlers remain local-only
- ✓ **npm-script**: package.json has audit:phase-5 script
- ✓ **gitignore-env**: .gitignore ignores .env and keeps .env.example

## Notes

- Default runtime (`VITE_MOCK_MODE` unset or `true`) produces **zero** `/api/v1` fetch calls.
- Pages must use `useAppActions` — never import `httpClient` directly.
- Set `VITE_MOCK_MODE=false` only when services pass `options.http` (Phase 5.2+ auth/activity; Phase 5.3+ all 8 services).
- All 8 domain services include `options.http` for future HTTP routing.

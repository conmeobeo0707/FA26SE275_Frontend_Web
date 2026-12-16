# Project Context

## Roles by tech stack

| Platform | Project | Roles |
|---|---|---|
| Web | FA26SE275_Frontend | Guest, Admin, Manager, Staff, Bakerstaff |
| Mobile | FA26SE275_Mobile | Guest, Customer |

- The web app is a bakery shop management system. Build each role's features only on its own platform.
- Roles were renamed from an earlier iteration: `store` → `manager`, `qa_staff` + `staff_helper` merged → `staff`,
  `baker` → `bakerstaff` (a full web role). See [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) for each role's
  features and the folder conventions.
- `customer` is mobile-only. Web login is refused for customer accounts, with a message pointing to the mobile app.
- Login is shared by all web roles. Each role lands on its own dashboard path (`/admin/dashboard`,
  `/manager/dashboard`, `/staff/dashboard`, `/bakerstaff/dashboard`).
- Auth calls the real backend (`services/authService.ts`), except `completeOnboarding`, which has no backend
  endpoint yet and is still mocked.

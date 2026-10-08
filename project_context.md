# Project Context

## Roles by tech stack

| Platform | Project | Roles |
|---|---|---|
<<<<<<< Updated upstream
| Web | FA26SE275_Frontend | Guest, Store, all kinds of Staff, Admin, Baker (optional) |
| Mobile | FA26SE275_Mobile | Guest/Learner, Baker |

- Baker on web is optional: after logging in, the web app only displays a "coming soon" page.
- Build each role's features only on its own platform.
=======
| Web | FA26SE275_Frontend | Guest, Admin, Manager, Staff, Bakerstaff |
| Mobile | FA26SE275_Mobile | Guest/Learner, Customer |

- The web app is a bakery shop management system. Build each role's features only on its own platform.
- Roles were renamed from an earlier iteration: `store` → `manager`, `qa_staff` + `staff_helper` merged → `staff`,
  `baker` → `bakerstaff` (now a full web role, not a mobile-only placeholder). `customer` stays mobile-only and
  is never added to the web app. See [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) for each role's feature list.
- Manager, Staff and Bakerstaff are internal/operational roles (not customer-facing). Admin, Staff and
  Bakerstaff accounts have no public sign-up.
- Only Manager can self-register on web: Register -> Verify email (OTP) -> Store setup (`/store/setup`) ->
  Manager dashboard (store starts as pending review).
- Login is shared by all web roles; every role lands on `/dashboard`, which renders a role-specific view.
- Auth is mock/frontend-only (`services/authService.ts`, mock OTP `123456`, `000000` = expired, mock login
  password `123456` for all seeded accounts).
>>>>>>> Stashed changes

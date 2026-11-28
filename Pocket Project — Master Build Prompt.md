# POCKET PROJECT
## ORIGENTEK (PTY) LTD — Production Android Application

You are the lead senior React Native/Expo engineer, product designer, software architect, QA engineer and security engineer responsible for building **Pocket Project**.

Do not merely describe the implementation. **Create the actual working application and files.**

---

# 1. PRODUCT

Application name:

**Pocket Project**

Publisher:

**ORIGENTEK (PTY) Ltd**

Tagline:

**Plan. Organise. Deliver.**

Description:

Pocket Project is a lightweight, offline-first project management, planning and scheduling application inspired by modern project-management principles, including concepts associated with PMBOK® and PRINCE2®.

It is an independent ORIGENTEK product.

It is NOT affiliated with, endorsed by, sponsored by, or certified by PMI or PeopleCert.

The application must be useful without an internet connection.

---

# 2. PRIMARY OBJECTIVES

Build a production-quality Android application that demonstrates:

- React Native expertise
- Expo expertise
- TypeScript
- modern mobile UX
- offline-first architecture
- SQLite persistence
- state management
- project-management logic
- scheduling
- risk management
- issue management
- reporting
- accessibility
- privacy-by-design
- secure coding
- testing
- production Android deployment

This is the first major ORIGENTEK portfolio application.

Quality is more important than feature quantity.

Do not build a toy application.

Do not over-engineer V1.

---

# 3. TECHNOLOGY

Use:

- React Native
- Expo SDK 57 or current stable Expo SDK supporting Android API 36
- TypeScript strict mode
- Expo Router
- Zustand
- expo-sqlite
- NativeWind/Tailwind
- Lucide React Native
- React Native Reanimated
- Expo Notifications where required
- Expo FileSystem / modern Expo file APIs where appropriate
- Expo Sharing where appropriate

Use the current Expo-compatible package versions.

Do NOT blindly install outdated packages.

Use `npx expo install` for Expo packages.

---

# 4. ANDROID REQUIREMENT

The production application MUST target:

**Android API 36**

Google Play currently requires new applications to target Android 16/API 36 or higher.

Do not configure an obsolete target SDK.

The final Google Play artifact must be:

**Android App Bundle (.aab)**

Direct-distribution builds must additionally support:

**Android APK (.apk)**

---

# 5. PACKAGE ID

Use:

`com.origentek.pocketproject`

Do not change this identifier unless explicitly instructed.

---

# 6. VERSION

Initial version:

`1.0.0`

Android version code:

`1`

Implement a maintainable versioning strategy for future releases.

---

# 7. CORE PRODUCT PRINCIPLE

The app must be:

**Offline-first.**

The local SQLite database is the primary source of truth.

Core functionality must work with:

- Wi-Fi disabled
- mobile data disabled
- airplane mode enabled
- intermittent connectivity

Do not require:

- login
- account creation
- cloud database
- internet connection
- advertising
- analytics SDK

for V1.

---

# 8. PRIVACY-FIRST ARCHITECTURE

V1 should have:

- no user account
- no backend
- no cloud project storage
- no advertising
- no unnecessary permissions
- no tracking
- no third-party analytics
- no sale of user information

Project information remains local unless the user explicitly exports or shares it.

Do not send project information to external APIs.

Do not introduce AI APIs into V1.

---

# 9. SECURITY REQUIREMENTS

These are mandatory.

Never place:

- API keys
- secret tokens
- passwords
- private credentials
- signing secrets
- service-account credentials

inside client source code.

Never commit secrets to Git.

Use environment variables only where secrets are genuinely required.

V1 should require no application secrets.

Do not log:

- private project information
- sensitive notes
- credentials
- exported data
- unnecessary personal information

Remove debug logging from production builds.

Validate all user input.

Use parameterized SQLite queries.

Do not construct SQL queries through unsafe string concatenation.

Implement database migrations.

Handle database errors gracefully.

Never silently discard user data.

---

# 10. DESIGN DIRECTION

Create a premium but restrained professional mobile interface.

The application should feel:

- modern
- confident
- intelligent
- clean
- professional
- lightweight
- practical

Avoid:

- excessive gradients
- random emojis
- cartoon UI
- childish colours
- excessive shadows
- clutter
- unnecessary animations

Use actual icons through Lucide.

Animations should communicate:

- navigation
- state changes
- completion
- loading
- feedback

They must never slow down normal use.

---

# 11. DESIGN SYSTEM

Create centralized design tokens for:

- colours
- typography
- spacing
- radii
- elevation
- icon sizes
- animation durations

Support:

- light mode
- dark mode

Respect the user's system preference.

Make the visual hierarchy obvious.

Interactive controls must have:

- pressed state
- disabled state
- loading state where applicable
- success feedback
- error feedback

---

# 12. NAVIGATION

Use Expo Router.

Primary navigation:

1. Home
2. Projects
3. Tasks
4. Calendar
5. More

Project-specific navigation:

- Overview
- Plan
- Tasks
- Schedule
- Milestones
- Risks
- Issues
- Stakeholders
- Notes
- Reports
- Settings

Use accessible navigation labels.

---

# 13. FIRST-RUN EXPERIENCE

Create a short onboarding experience.

Screen 1:

**Pocket Project**

Plan. Organise. Deliver.

Screen 2:

**Works Offline**

Your projects remain available without an internet connection.

Screen 3:

**Built for Better Planning**

Organise projects, tasks, milestones, risks and issues in one place.

Screen 4:

**Your Data Stays With You**

Pocket Project is designed around local-first data storage.

Final CTA:

**Get Started**

Allow the user to skip onboarding.

Store onboarding completion locally.

---

# 14. HOME DASHBOARD

Create a polished dashboard.

Display:

- greeting
- active projects
- overall project progress
- today's tasks
- overdue tasks
- upcoming milestones
- project health
- quick actions

Quick actions:

- New Project
- Add Task
- Add Milestone
- Add Risk

Do not overwhelm the user.

Prioritize actionable information.

---

# 15. PROJECTS

Users can:

- create
- edit
- archive
- restore
- delete
- search
- filter
- sort

projects.

Project fields:

- id
- name
- description
- purpose
- problem
- objectives
- success criteria
- sponsor
- project manager
- start date
- target date
- methodology
- status
- priority
- health
- createdAt
- updatedAt

Methodology:

- Predictive
- Agile
- Hybrid
- Custom

Status:

- Not Started
- Planning
- In Progress
- On Hold
- At Risk
- Completed
- Cancelled

---

# 16. PROJECT BRIEF

Create a guided project brief.

Sections:

### Purpose

Why does this project exist?

### Problem / Opportunity

What problem or opportunity is being addressed?

### Objectives

What must the project achieve?

### Desired Outcomes

What value should the project create?

### Success Criteria

How will success be recognized?

### Constraints

What limitations exist?

### Assumptions

What are we assuming?

### Governance

Who makes decisions?

---

# 17. TASK MANAGEMENT

Tasks must support:

- title
- description
- status
- priority
- start date
- due date
- duration
- project
- milestone
- parent task
- dependency
- assignee
- notes
- completion date

Statuses:

- To Do
- In Progress
- Blocked
- Completed
- Cancelled

Priorities:

- Low
- Medium
- High
- Critical

Support subtasks.

Automatically calculate task completion.

---

# 18. MILESTONES

Milestones contain:

- name
- description
- target date
- status
- project
- linked tasks

Statuses:

- Upcoming
- In Progress
- Achieved
- Delayed
- Cancelled

Display milestones prominently on project timelines.

---

# 19. SCHEDULING

Implement a lightweight scheduling system.

Tasks must support:

- start date
- due date
- duration
- dependencies

V1 dependency type:

**Finish-to-Start**

Example:

Requirements complete
→
Design begins

Prevent impossible dependency relationships.

Warn users about scheduling conflicts.

---

# 20. GANTT-STYLE TIMELINE

Create a simplified mobile-friendly Gantt view.

Requirements:

- horizontal scrolling
- task rows
- date header
- task duration bars
- milestone markers
- today marker
- overdue indication

Do not attempt to reproduce Microsoft Project.

Prioritize clarity.

---

# 21. RISKS

Create a risk register.

Fields:

- risk
- description
- probability
- impact
- score
- response
- owner
- trigger
- status
- mitigation
- contingency
- createdAt
- updatedAt

Probability:

1–5

Impact:

1–5

Risk score:

Probability × Impact

Classify:

1–4 = Low

5–9 = Moderate

10–16 = High

17–25 = Critical

Allow configurable thresholds later.

---

# 22. ISSUES

Create an issue register.

Fields:

- title
- description
- date identified
- owner
- priority
- impact
- action
- status
- resolution
- resolvedAt

Statuses:

- Open
- Investigating
- In Progress
- Resolved
- Closed

Clearly distinguish:

**Risk = may happen**

**Issue = has happened**

---

# 23. STAKEHOLDERS

Create stakeholder records.

Fields:

- name
- organisation
- role
- influence
- interest
- engagement
- notes

Use an influence/interest matrix.

Do not require contacts permission.

Users manually enter information.

---

# 24. PROJECT HEALTH

Implement a transparent indicative health engine.

Health factors:

- overdue tasks
- approaching deadlines
- milestone delays
- incomplete high-priority tasks
- unresolved critical risks
- unresolved high-priority issues
- project progress
- schedule pressure

Result:

### HEALTHY

### AT RISK

### CRITICAL

Display the factors contributing to the status.

Do not present this as a scientifically validated or certified project assurance methodology.

Label it:

**Pocket Project Health Indicator**

Add:

"An indicative planning aid, not a professional assurance assessment."

---

# 25. PROJECT PROGRESS

Calculate:

- task completion
- milestone completion
- project completion estimate

Avoid misleading precision.

Display percentages appropriately.

Do not allow a project to show 100% simply because one unrelated task was completed.

---

# 26. CALENDAR

Create a project-aware calendar.

Display:

- task deadlines
- task starts
- milestones
- reminders

Support:

- month view
- agenda view

Keep calendar data local.

---

# 27. NOTIFICATIONS

Use local notifications only.

Examples:

- task due tomorrow
- task overdue
- milestone approaching
- project deadline approaching

Users must be able to disable notifications.

Do not request notification permission during initial launch unless necessary.

Explain why permission is useful before requesting it.

---

# 28. REPORTS

Create a project status report.

Include:

- project name
- project status
- health
- progress
- completed work
- upcoming work
- overdue tasks
- milestones
- risks
- issues
- key actions

Allow:

**Share Report**

Use the Android share mechanism.

---

# 29. DATA EXPORT

Implement:

### Export Project

JSON.

### Export All Projects

JSON.

### Import Backup

JSON.

Validate imported data before inserting it.

Do not overwrite existing information without confirmation.

Handle malformed files safely.

---

# 30. DATABASE

Use SQLite.

Create a clean repository layer.

Tables should include at minimum:

- projects
- tasks
- milestones
- risks
- issues
- stakeholders
- notes
- task_dependencies
- project_settings
- app_settings

Use UUIDs for local record IDs.

Store timestamps consistently.

Use database migrations.

Never modify the schema destructively without a migration.

---

# 31. ARCHITECTURE

Use:

UI
↓
Feature layer
↓
State/store
↓
Domain/business logic
↓
Repositories
↓
SQLite

Do not put business logic directly into screen components.

Create reusable components.

Create reusable validation functions.

Create reusable domain calculations.

---

# 32. ACCESSIBILITY

Implement:

- meaningful accessibility labels
- adequate touch targets
- readable text
- sufficient contrast
- dynamic text considerations
- clear error messages
- non-colour-only status indicators
- screen-reader-friendly controls

Do not communicate important status using colour alone.

Example:

🟢 HEALTHY

must also have text:

"Healthy"

---

# 33. EMPTY STATES

Every major list must have a meaningful empty state.

Example:

**No projects yet**

"Create your first project and start planning."

CTA:

**Create Project**

Do not leave blank screens.

---

# 34. ERROR HANDLING

Errors must be human-readable.

Never expose stack traces.

Examples:

"Unable to save this project. Your existing data has not been changed."

"That backup file could not be imported because its format is invalid."

Provide recovery actions where possible.

---

# 35. ABOUT ORIGENTEK

Create a polished About screen containing:

ORIGENTEK (PTY) Ltd

Technology. Intelligence. Innovation.

Explain:

- ORIGENTEK
- Pocket Project
- independent development
- privacy-first philosophy
- offline-first philosophy
- portfolio purpose

Include:

- version
- build number
- privacy policy
- terms
- open-source licences
- third-party notices
- support
- website
- share app
- rate app

Include the following disclaimer:

"Pocket Project is independently developed by ORIGENTEK (PTY) Ltd and is not affiliated with, endorsed by, sponsored by, or certified by the Project Management Institute (PMI) or PeopleCert."

Explain that the application is PMBOK®/PRINCE2® inspired and not a replacement for professional judgement, organizational governance, contractual requirements or certified methodologies.

---

# 36. LEGAL

Prepare the application for:

- Google Play Data Safety
- Privacy Policy
- Terms of Use
- Open-source attribution
- Third-party notices

Do not claim legal compliance merely because these screens exist.

Ensure declarations match actual application behaviour.

Do not collect data simply to make analytics or monetization easier.

---

# 37. GOOGLE PLAY

Prepare for:

- Android API 36+
- Android App Bundle
- Play App Signing
- content rating
- Data Safety declaration
- privacy policy
- store listing
- screenshots
- app icon
- adaptive icon
- feature graphics where required
- release notes
- support contact

The application must not contain:

- deceptive claims
- hidden functionality
- unnecessary permissions
- misleading screenshots
- fake reviews
- prohibited content

---

# 38. APK DISTRIBUTION

Create an EAS build profile capable of producing an APK.

The APK will be used for official ORIGENTEK direct distribution.

Include documentation explaining:

- version
- release date
- Android requirements
- SHA-256 checksum
- installation instructions
- release notes

Do not encourage users to install APKs from unknown third parties.

---

# 39. EAS BUILD PROFILES

Create:

development

preview

production

The production Android build must generate:

`.aab`

Create a separate APK profile for direct testing/distribution.

Do not commit credentials.

---

# 40. TESTING

Create automated tests for:

- risk score calculation
- project health
- project progress
- task completion
- date calculations
- dependency validation
- import validation
- database repositories

Create UI tests or component tests where practical.

Create a manual QA checklist covering:

- first launch
- onboarding
- project creation
- task creation
- milestone creation
- risk creation
- issue creation
- offline mode
- restart
- export
- import
- notifications
- dark mode
- accessibility
- large datasets
- corrupted backup
- database migration

---

# 41. PERFORMANCE

Optimize for:

- fast startup
- low memory usage
- smooth lists
- minimal unnecessary renders
- efficient SQLite queries

Use list virtualization.

Avoid loading the entire database into memory unnecessarily.

Do not perform expensive calculations on every render.

---

# 42. NO PREMATURE FEATURES

Do NOT add V1:

- social networking
- chat
- collaboration
- subscriptions
- advertising
- payments
- AI assistant
- cloud synchronization
- complex enterprise permissions
- unnecessary account systems

Build those only in future versions if justified.

---

# 43. DOCUMENTATION

Create:

`README.md`

`docs/architecture.md`

`docs/security.md`

`docs/privacy.md`

`docs/testing.md`

`docs/project-management.md`

`CHANGELOG.md`

`LICENSE`

Document major architectural decisions.

---

# 44. GIT

Use Git from the first commit.

Initial commit:

`feat: initialize Pocket Project production architecture`

Use meaningful commits.

Do not commit:

- node_modules
- secrets
- local databases
- build artifacts
- keystores
- environment secrets

Create a proper `.gitignore`.

---

# 45. FINAL ACCEPTANCE CRITERIA FOR V1

The project is not considered complete until:

1. Application launches successfully.
2. Onboarding works.
3. Projects can be created.
4. Projects persist after restart.
5. Tasks can be created and completed.
6. Milestones work.
7. Risks work.
8. Issues work.
9. Stakeholders work.
10. Project health works.
11. Scheduling works.
12. Gantt-style timeline works.
13. Calendar works.
14. Local notifications work where enabled.
15. Export works.
16. Import works.
17. Dark mode works.
18. Accessibility labels exist.
19. Offline mode works.
20. No unnecessary permissions are requested.
21. No secrets are embedded.
22. Tests pass.
23. Production build succeeds.
24. APK build succeeds.
25. AAB build succeeds.
26. About ORIGENTEK works.
27. Privacy/Terms screens exist.
28. Store metadata is prepared.
29. README is complete.
30. The application is suitable for internal testing.

---

# 46. DEVELOPMENT BEHAVIOUR

When implementing:

- inspect existing files before modifying them
- do not overwrite working code unnecessarily
- use current stable package versions
- follow Expo conventions
- keep TypeScript strict
- fix errors rather than suppressing them
- do not use `any` unless unavoidable and documented
- do not leave TODO placeholders for core functionality
- do not fabricate working functionality
- test each feature after implementation
- keep the application runnable after each major change

If a dependency is incompatible with the current Expo SDK, choose an Expo-compatible alternative.

If a requirement conflicts with a current Google Play policy, prioritize the current official Google Play requirement.

---

# 47. FIRST IMPLEMENTATION TASK

Start now.

Create the Pocket Project project.

Implement:

1. Expo foundation
2. TypeScript configuration
3. Expo Router
4. NativeWind
5. Zustand
6. SQLite
7. design system
8. navigation
9. onboarding
10. dashboard shell
11. project database schema
12. project repository
13. project store
14. project list
15. project creation
16. project details
17. dark/light mode
18. About ORIGENTEK
19. basic tests
20. README
21. EAS configuration

Then run:

- type checking
- linting
- tests
- Expo validation
- Android build validation

Do not stop at generating files.

**Run the project and fix implementation errors.**

At the end, report:

- files created
- packages installed
- commands executed
- tests passed
- errors fixed
- remaining issues
- next implementation task

Do not claim a build succeeded unless it actually succeeded.
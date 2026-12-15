# Blood Link

**Blood Link: A Smart Blood Donation and Request Management System** — an Android-based Final Year Design Project (FYDP) that connects patients' families with verified voluntary blood donors in an organized, trackable workflow for `donor`, `recipient`, and `admin` roles.

> **Note:** The React Native (Expo) Android mobile app will be added in a later phase.

## Project Parts

1. **`backend/` — Backend API**
   Node.js and Express.js REST API backed by PostgreSQL (Prisma ORM) and protected report storage. Handles JWT authentication, role-based access control, donor verification workflows, blood requests, fixed-table blood compatibility matching, unit-by-unit fulfillment tracking, push notifications (FCM), and audit logging.

2. **`ai-service/` — AI & OCR Service**
   Separate Python FastAPI microservice providing OCR text-extraction assistance on uploaded donor blood-group reports (to support admin review) and **BloodCare AI**, an educational RAG chatbot grounded in a curated knowledge base.

3. **`docs/` — Documentation & Design**
   Contains the FYDP proposal ([`BloodLink_FYDP_Proposal.pdf`](docs/BloodLink_FYDP_Proposal.pdf)), UI screen references ([`Blood Link App Screens.pdf`](docs/Blood%20Link%20App%20Screens.pdf) and `docs/screens/`), and the project rules and theme specification ([`rules.md`](docs/rules.md)).

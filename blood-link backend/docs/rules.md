# Blood Link — Project Rules & Constraints

These rules apply across the entire Blood Link system (backend, AI service, and upcoming mobile app) and must be followed in all design and implementation work.

## 1. User Roles & Access Control
- **Roles:** The system has exactly three user roles: `donor`, `recipient`, and `admin`.
- **Route Protection:** Every API route requires a valid **JWT** and an explicit **role check**.
- **Password Security:** All user passwords must be hashed using **bcrypt**.
- **Secrets Management:** All secrets, API keys, database credentials, and tokens must be stored exclusively in `.env` files and never hardcoded or committed to version control.

## 2. Medical & Domain Rules
- **Blood Compatibility:** Blood-group compatibility matching is governed by a **fixed lookup table in backend code** (not dynamically guessed or decided by AI).
- **Verification Authority:** The **admin** makes the final donor blood-group verification decision (Verified or Rejected with a reason). OCR only assists by extracting text from uploaded reports.
- **Consent-Based Contact Sharing:** A donor's phone number is revealed to the recipient **only after the donor accepts** the blood request.
- **Fulfillment Counting:** **Only confirmed donations** count toward request fulfillment. Pending, accepted, or declined responses do not count as fulfilled units.
- **Voluntary Donation Only:** There are **no payments or financial rewards** anywhere in the platform. Donor recognition is strictly non-monetary (levels and badges).

## 3. UI Theme Colours
| Token | Hex Value | Usage |
| :--- | :--- | :--- |
| Primary Red | `#B31F2A` | Brand accent, primary actions, blood-related highlights |
| Background | `#FAF6F5` | App screen background |
| Text | `#1F1B1B` | Primary text |
| Muted | `#5E5656` | Secondary / supporting text |
| Border | `#EADFDD` | Dividers, card borders, input outlines |
| Success Green | `#1E7A4B` | Verified badges, confirmed / fulfilled states |

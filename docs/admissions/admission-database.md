# SMART SCHOOL ERP — Admission Database Schema & Architecture

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    AdmissionEnquiry ||--o| AdmissionApplication : "converted to"
    AdmissionApplication ||--o{ AdmissionDocument : "contains"
    AdmissionApplication ||--o{ AdmissionStatusHistory : "records"
    AdmissionApplication ||--o| Student : "generates upon approval"

    AdmissionEnquiry {
        int id PK
        string enquiry_number UK
        string student_name
        date date_of_birth
        string gender
        string interested_class
        string academic_session
        string contact_number
        string email
        string enquiry_source
        string status
        datetime created_at
    }

    AdmissionApplication {
        int id PK
        string application_number UK
        int enquiry_id FK
        string student_name
        date date_of_birth
        string gender
        string requested_class
        string academic_session
        string contact_number
        string address
        string status
        string admission_number UK
        datetime submitted_at
        datetime reviewed_at
    }

    AdmissionDocument {
        int id PK
        int application_id FK
        string document_type
        string stored_filename UK
        string original_filename
        string content_type
        int file_size
        string verification_status
        string verified_by
        datetime verified_at
        string rejection_reason
    }

    AdmissionStatusHistory {
        int id PK
        int application_id FK
        string previous_status
        string new_status
        string changed_by
        string reason
        datetime created_at
    }

    Student {
        int id PK
        string admission_number UK
        int application_id FK
        string full_name
        date date_of_birth
        string gender
        string current_class
        string academic_session
        date admission_date
        string status
    }
```

---

## 2. Table Specifications

### `admission_enquiries`
- Tracks initial prospective parent/student inquiries.
- Includes follow-up scheduling, counselor assignment, and source attribution (`Walk-in`, `Phone`, `Website`, `Referral`, `Social media`).

### `admission_applications`
- Full formal application dossier.
- Stores detailed guardian information, previous schooling history, emergency contacts, and medical notes.

### `admission_documents`
- Stores verification documents outside public web roots (`uploads/admissions/`).
- Prevents path traversal via UUID-based safe server filenames.
- Tracks reviewer signatures and rejection reasons.

### `admission_status_history`
- Immutable append-only audit trail for all application status changes.

### `students`
- Created atomically upon admission confirmation.
- Direct foreign key reference to originating `admission_applications.id`.

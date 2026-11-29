# SMART SCHOOL ERP — Student Admission Workflow

> **Module:** Student Admission & Enquiry Management  
> **Milestone:** Day 4 Milestone Complete ✅  
> **School:** Shaheed Rajpal DAV Public School, Dayanand Vihar (DL-004)  

---

## 1. Complete Admission Lifecycle

```
[Parent / Student Inquiry]
           ↓
 1. Enquiry Registration (Walk-in, Phone, Website)
           ↓
 2. Follow-Up & Counseling (Scheduled follow-up dates & staff assignments)
           ↓
 3. Conversion to Admission Application Draft (Auto-populates student & guardian bio)
           ↓
 4. Document Upload (Birth Certificate, Photo, Previous Report Card, TC, Address/ID proof)
           ↓
 5. Formal Application Submission (Transition to SUBMITTED state)
           ↓
 6. Document Verification (Staff verifies authenticity; marks PENDING, VERIFIED, or REJECTED)
           ↓
 7. Committee Review Desk (Principal / Admin review; may Request Correction or Reject)
           ↓
 8. Admission Approval & Confirmation (Atomic Database Transaction)
           ↓
 9. Student Record Generation (Unique Admission No: ADM-2025-XXXX, ACTIVE status in school register)
```

---

## 2. Status Transitions & Business Rules

| Status | Permitted Previous Statuses | Triggered Action |
|---|---|---|
| `DRAFT` | None (Initial) or `CONVERTED` Enquiry | Initial draft created |
| `SUBMITTED` | `DRAFT`, `CORRECTION_REQUIRED` | Application formally submitted by applicant/counselor |
| `UNDER_REVIEW` | `SUBMITTED` | Review committee starts auditing documents |
| `DOCUMENTS_PENDING` | `SUBMITTED`, `UNDER_REVIEW` | Required documents missing |
| `CORRECTION_REQUIRED` | `SUBMITTED`, `UNDER_REVIEW` | Staff requests edits with mandatory rationale |
| `APPROVED` / `ADMISSION_CONFIRMED` | `SUBMITTED`, `UNDER_REVIEW` | Principal approves in atomic transaction with verified docs |
| `REJECTED` | `SUBMITTED`, `UNDER_REVIEW`, `DRAFT` | Rejection with mandatory recorded reason |

### Key Business Constraints
1. **Document Verification Requirement**: An application cannot be approved unless at least one required document (e.g., Birth Certificate) is in `VERIFIED` status.
2. **Atomic Rollback Guarantee**: If student record creation or admission number generation fails, the entire approval transaction rolls back immediately.
3. **Duplicate Prevention**: Once an application is in `ADMISSION_CONFIRMED` state, duplicate approval attempts are rejected with `HTTP 400 Bad Request`.
4. **Audit History Log**: Every status change is saved to `admission_status_history` along with the timestamp, actor, and remarks.

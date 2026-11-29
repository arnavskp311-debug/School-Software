# SMART SCHOOL ERP — Admission API Reference

---

## 1. Endpoints Summary

Base Path: `/api/admissions`

| Method | Endpoint | Permission Required | Description |
|---|---|---|---|
| `GET` | `/dashboard/summary` | `admissions.view` | Admission funnel counts & recent logs |
| `GET` | `/enquiries` | `admissions.view` | Filterable enquiry list |
| `POST` | `/enquiries` | `admissions.create` | Register new enquiry |
| `GET` | `/enquiries/{id}` | `admissions.view` | Retrieve enquiry details |
| `PUT` | `/enquiries/{id}` | `admissions.update` | Update enquiry or follow-up |
| `POST` | `/enquiries/{id}/convert` | `admissions.create` | Convert enquiry to application draft |
| `GET` | `/applications` | `admissions.view` | Filterable applications list |
| `POST` | `/applications` | `admissions.create` | Create direct application draft |
| `GET` | `/applications/{id}` | `admissions.view` | Retrieve full application details |
| `PUT` | `/applications/{id}` | `admissions.update` | Update draft application |
| `POST` | `/applications/{id}/submit` | `admissions.submit` | Formally submit application |
| `POST` | `/applications/{id}/documents` | `admissions.create` | Upload verification document |
| `GET` | `/applications/{id}/documents` | `admissions.view` | List documents for application |
| `GET` | `/documents/{id}/download` | `admissions.download_documents` | Secure document download stream |
| `POST` | `/documents/{id}/verify` | `admissions.verify_documents` | Verify document authenticity |
| `POST` | `/documents/{id}/reject` | `admissions.verify_documents` | Reject document with reason |
| `POST` | `/applications/{id}/approve` | `admissions.approve` | Approve admission & create Student record |
| `POST` | `/applications/{id}/reject` | `admissions.reject` | Reject application with reason |
| `POST` | `/applications/{id}/request-correction` | `admissions.review` | Request applicant corrections |

---

## 2. Document Upload Security Controls

1. **Storage Location**: Stored on disk in dedicated `uploads/admissions/` directory outside public web server roots.
2. **File Name Sanitization**: Server filenames are generated using `uuid.uuid4().hex + ext`, completely defeating path traversal (`../`) attacks.
3. **MIME & Extension Whitelisting**: Strictly accepts `.pdf`, `.jpg`, `.jpeg`, `.png` and matching content-types (`application/pdf`, `image/jpeg`, `image/png`).
4. **Size Cap**: 5 MB hard limit per file enforced before disk writes.
5. **No Script Execution**: Upload directory has zero execution privileges.

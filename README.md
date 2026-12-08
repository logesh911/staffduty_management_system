# Invigilate — Staff Invigilation Duty Management System

A full-stack replacement for the uploaded ASP.NET/SQL Server implementation, rebuilt with **React + Vite**, **Node.js + Express**, and **MySQL 8**.

## 1. Included functionality

### Administrator
- Secure administrator sign-in (seeded account).
- Review staff registrations and approve, reject, disable, or re-enable staff.
- Staff directory with search and department / account status.
- Create examination duty allocations manually.
- Upload an Excel timetable, validate the workbook, review a preview, then import valid rows.
- View all duty allocations and cancel an allocation.
- Review staff requests for admin-managed reallocation and approve with a replacement staff member or reject with an optional note.
- Dashboard summary for staff, allocations, and pending requests.

### Staff
- Request an account using name, email, department and optional employee code.
- Sign in after administrator approval.
- View assigned invigilation duties and acknowledge a duty.
- Request admin-managed duty reallocation with a reason.
- Find colleagues with a matching exam date and time, then send a swap request to one or multiple colleagues (select all matching staff to broadcast).
- Review incoming requests and accept or decline.
- When a request is accepted, both staff allocations are swapped in a database transaction; competing requests for the same duty are cancelled.
- Maintain a weekly teaching timetable (day, period, subject), with add, edit and delete.
- Change account password.
- In-app notifications; optional SMTP email notifications.

### Safeguards
- Passwords stored as bcrypt hashes.
- JWT authentication and role-based API authorization.
- Parameterized SQL queries.
- Excel import preview and required-column validation.
- Approved staff required for allocations.
- A staff member cannot be assigned another allocation in the same date/time slot by the manual allocation endpoint.
- Swap acceptance locks and verifies both allocation records before changing staff IDs.

## 2. Requirements
- Node.js 20 or later
- MySQL 8
- npm

## 3. Database setup
1. Open MySQL Workbench or the MySQL command line.
2. Run `database/schema.sql`. It creates the `invigilation_db` database and all tables.
3. The application uses MySQL environment variables; it does not use the SQL Server connection from the original ZIP.

## 4. Backend setup
```bash
cd backend
cp .env.example .env
```
Edit `.env` with your local MySQL username/password and a long random `JWT_SECRET`.

Then:
```bash
npm install
npm run seed:admin
npm run dev
```
API runs at `http://localhost:5000`; health check: `http://localhost:5000/api/health`.

Seeded administrator:
- Email: `admin@college.edu`
- Password: `Admin@123`

Change the administrator password after first login. The seed script can be run again safely.

## 5. Frontend setup
In a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

If your API is hosted elsewhere, set `VITE_API_URL` in `frontend/.env` to the API base URL ending in `/api`.

## 6. Staff account approval
1. Staff member submits the registration form.
2. Admin opens **Staff management** and approves the registration.
3. For a newly approved staff account with no password yet, the initial password is `Welcome@123`.
4. Staff signs in and changes the initial password from **Account settings**.

For a real deployment, replace this shared initial-password approach with a one-time email activation/reset link.

## 7. Timetable access policy
- Admins can create, edit, import, review and publish academic timetables.
- Approved staff can view only their own published weekly teaching timetable.
- There is no student login or public timetable endpoint in this version. Student-facing access can be added later as a separate approved feature if required.

## 8. Excel import template
The first worksheet must contain the following exact column names (case-sensitive in the current template parser):

`session, semester, subjectCode, subjectName, departmentName, branchName, year, examDate, staffId, className`

Optional columns:

`startTime, endTime, hall`

See `database/sample-timetable.csv` for sample data. Open it in Excel and save as `.xlsx` before uploading. `examDate` should be `YYYY-MM-DD` or a valid Excel date. `staffId` must be the ID of an approved staff member. Invalid rows are reported in the preview and are not included in the import request.

## 9. Main API routes

| Area | Route | Purpose |
|---|---|---|
| Auth | `POST /api/auth/register` | Staff registration |
| Auth | `POST /api/auth/login` | Login and JWT |
| Auth | `POST /api/auth/change-password` | Change password |
| Admin | `GET /api/admin/overview` | Dashboard metrics |
| Admin | `GET /api/admin/staff` | Staff directory |
| Admin | `PATCH /api/admin/staff/:id/status` | Approve/reject/disable |
| Admin | `GET /api/admin/allocations` | All allocations |
| Admin | `POST /api/admin/allocations` | Manual allocation |
| Admin | `POST /api/admin/allocations/import-preview` | Validate Excel |
| Admin | `POST /api/admin/allocations/bulk` | Import validated rows |
| Admin | `GET /api/admin/reallocation-requests` | Admin requests |
| Staff | `GET /api/staff/allocations` | My duties |
| Staff | `POST /api/staff/allocations/:id/reallocation-request` | Ask admin |
| Staff | `GET /api/staff/colleagues/:allocationId` | Matching colleagues |
| Staff | `POST /api/staff/swap-requests` | Send one/many swap requests |
| Staff | `GET /api/staff/swap-requests/inbox` | Incoming requests |
| Staff | `PATCH /api/staff/swap-requests/:id/respond` | Accept/reject swap |
| Staff | `/api/staff/timetable` | Manage weekly staff timetable |

All admin and staff routes require `Authorization: Bearer <token>` and the appropriate role.

## 10. Optional email configuration
In `backend/.env`, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`. If these values are blank, in-app notifications still work. Use an app password or provider token; never commit SMTP credentials.

## 11. Recommended next improvements
These are suggested extensions, not included as completed features:
- Export allocations and staff duty counts to Excel/PDF.
- Duty load balancing (equalize number of duties per staff).
- Advanced conflict detection using overlapping time ranges and staff availability.
- Audit log for every admin edit, approval, cancellation and swap.
- Real password reset using time-limited email links.
- Bulk staff onboarding and staff profile editing.
- Calendar view, reminders, and push notifications.
- Configurable exam sessions, halls, and departments.
- Automated tests, Docker Compose, CI/CD and production deployment.
- Admin reports: duties by department, date, staff member and session.

## 12. Production checklist
- Replace all default passwords and JWT secrets.
- Configure HTTPS and restrict CORS to your deployed frontend.
- Configure SMTP securely and rotate any credentials that were previously committed in the old source project.
- Add database backups, audit logging, rate limits, monitoring and automated tests.
- Do not use the seeded credentials in a public deployment.


## Student portal setup (added)

The project now has three roles: admin, faculty and student. Students sign in from the Student option on the login screen. Student accounts are created by an admin either manually (Student accounts) or through Excel import. Student import columns are `registerNumber,name,email,password,departmentId,courseId,classId,academicYear`; see `database/student-import-template.csv`. Passwords must be at least 8 characters.

### Database scripts

Execute these scripts in MySQL Workbench in this order, using the same `invigilation_db` database:
1. `database/schema.sql`
2. `database/academic_extension.sql` (includes academic timetable and student portal tables)

Do not create a separate database for the student portal.

### Student privacy

Student APIs return only the published academic timetable for the student's assigned class and published examination schedule for that same class and academic year. The student exam API reads from `exam_schedules` and never joins or returns `allocations`, staff invigilation assignments, staff swap requests or reallocation requests.

### Admin exam publishing

Use Admin → Exam schedules to create an exam schedule for a class. Save it, then publish it. Only published schedules appear in that class's student portal.

## Latest additions: faculty availability, assessments and student self-registration

This version adds the following workflows:

### Student self-registration
- On the sign-in screen, choose **Student** and then **Create student account**.
- Students submit register number, name, college email, password, department, course, academic year and class/section.
- The API validates that the selected department, course, class and academic year belong together.
- New self-registered accounts are created with `pending` status. Admin approves them from **Student accounts** before they can sign in.
- Admin-created and Excel-imported student accounts are active immediately; admin can still disable them.

### Faculty availability
- Faculty open **Faculty status** and select Available, Unavailable or On leave, optionally adding a short note.
- Students see availability only for faculty assigned to their own published class timetable.
- Availability does not expose invigilation assignments or duty swaps.

### Faculty-created assessments
- Faculty open **My subject tests**.
- They can create Internal Test, Internal Examination or Semester Examination entries for a class/subject assigned to them in the academic timetable.
- New assessments are drafts until the faculty member publishes them.
- Students see only published assessments for their own class in **Tests & exams**.

### Database update
Execute `database/schema.sql` first, then execute the updated `database/academic_extension.sql` in MySQL Workbench. The academic extension creates `staff_availability` and `student_tests` and updates student status to support pending approval. Existing student records are retained.

### API additions
- `GET /api/auth/student-registration-options`
- `POST /api/auth/student-register`
- `GET /api/staff/availability/me`
- `PUT /api/staff/availability/me`
- `GET /api/staff/tests`
- `POST /api/staff/tests`
- `PATCH /api/staff/tests/:id/publish`
- `GET /api/student/faculty-availability`
- `GET /api/student/tests`

Student APIs remain class-scoped and do not return invigilation allocations, staff swap requests or staff reallocation requests.

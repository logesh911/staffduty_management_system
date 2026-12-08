USE invigilation_db;

CREATE TABLE IF NOT EXISTS departments (
 id INT AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(120) NOT NULL UNIQUE,
 code VARCHAR(20) NULL UNIQUE,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS courses (
 id INT AUTO_INCREMENT PRIMARY KEY,
 department_id INT NOT NULL,
 name VARCHAR(120) NOT NULL,
 code VARCHAR(30) NULL,
 duration_years TINYINT NOT NULL DEFAULT 2,
 UNIQUE KEY uq_course_department_name(department_id,name),
 FOREIGN KEY (department_id) REFERENCES departments(id)
);
CREATE TABLE IF NOT EXISTS academic_classes (
 id INT AUTO_INCREMENT PRIMARY KEY,
 course_id INT NOT NULL,
 academic_year VARCHAR(20) NOT NULL,
 year_of_study TINYINT NOT NULL,
 section VARCHAR(20) NOT NULL DEFAULT 'A',
 semester TINYINT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE,
 UNIQUE KEY uq_academic_class(course_id,academic_year,year_of_study,section),
 FOREIGN KEY (course_id) REFERENCES courses(id)
);
CREATE TABLE IF NOT EXISTS subjects (
 id INT AUTO_INCREMENT PRIMARY KEY,
 course_id INT NOT NULL,
 code VARCHAR(30) NOT NULL,
 name VARCHAR(180) NOT NULL,
 semester TINYINT NULL,
 subject_type ENUM('theory','lab','elective') NOT NULL DEFAULT 'theory',
 UNIQUE KEY uq_subject_course_code(course_id,code),
 FOREIGN KEY (course_id) REFERENCES courses(id)
);
CREATE TABLE IF NOT EXISTS classrooms (
 id INT AUTO_INCREMENT PRIMARY KEY,
 room_code VARCHAR(40) NOT NULL UNIQUE,
 room_type ENUM('classroom','laboratory','auditorium','other') NOT NULL DEFAULT 'classroom',
 capacity INT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS academic_periods (
 id INT AUTO_INCREMENT PRIMARY KEY,
 period_number TINYINT NOT NULL UNIQUE,
 label VARCHAR(40) NOT NULL,
 start_time TIME NOT NULL,
 end_time TIME NOT NULL,
 is_break BOOLEAN NOT NULL DEFAULT FALSE,
 CHECK (end_time > start_time)
);
CREATE TABLE IF NOT EXISTS academic_timetable (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 class_id INT NOT NULL,
 subject_id INT NOT NULL,
 faculty_id INT NOT NULL,
 room_id INT NULL,
 weekday ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NOT NULL,
 period_id INT NOT NULL,
 academic_year VARCHAR(20) NOT NULL,
 status ENUM('draft','published') NOT NULL DEFAULT 'draft',
 created_by INT NOT NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_class_slot(class_id,weekday,period_id,academic_year),
 INDEX idx_faculty_slot(faculty_id,weekday,period_id,academic_year),
 INDEX idx_room_slot(room_id,weekday,period_id,academic_year),
 FOREIGN KEY (class_id) REFERENCES academic_classes(id),
 FOREIGN KEY (subject_id) REFERENCES subjects(id),
 FOREIGN KEY (faculty_id) REFERENCES staff(id),
 FOREIGN KEY (room_id) REFERENCES classrooms(id),
 FOREIGN KEY (period_id) REFERENCES academic_periods(id),
 FOREIGN KEY (created_by) REFERENCES staff(id)
);
CREATE TABLE IF NOT EXISTS timetable_versions (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(160) NOT NULL,
 academic_year VARCHAR(20) NOT NULL,
 status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
 published_by INT NULL,
 published_at TIMESTAMP NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (published_by) REFERENCES staff(id)
);
CREATE TABLE IF NOT EXISTS substitution_requests (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 timetable_id BIGINT NOT NULL,
 requested_by INT NOT NULL,
 substitute_faculty_id INT NULL,
 reason VARCHAR(500) NOT NULL,
 status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
 admin_note VARCHAR(500) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 resolved_at TIMESTAMP NULL,
 FOREIGN KEY (timetable_id) REFERENCES academic_timetable(id),
 FOREIGN KEY (requested_by) REFERENCES staff(id),
 FOREIGN KEY (substitute_faculty_id) REFERENCES staff(id)
);

-- Optional starter periods. Change these to match your college timings.
INSERT IGNORE INTO academic_periods(period_number,label,start_time,end_time,is_break) VALUES
(1,'Period 1','09:00:00','09:50:00',0),
(2,'Period 2','09:50:00','10:40:00',0),
(3,'Period 3','10:55:00','11:45:00',0),
(4,'Period 4','11:45:00','12:35:00',0),
(5,'Period 5','13:30:00','14:20:00',0),
(6,'Period 6','14:20:00','15:10:00',0),
(7,'Period 7','15:10:00','16:00:00',0);


-- Student portal: student credentials, class-wise examination schedule and announcements.


CREATE TABLE IF NOT EXISTS students (
 id INT AUTO_INCREMENT PRIMARY KEY,
 register_number VARCHAR(40) NOT NULL UNIQUE,
 name VARCHAR(120) NOT NULL,
 email VARCHAR(190) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 department_id INT NOT NULL,
 course_id INT NOT NULL,
 class_id INT NOT NULL,
 academic_year VARCHAR(20) NOT NULL,
 status ENUM('active','disabled') NOT NULL DEFAULT 'active',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY (department_id) REFERENCES departments(id),
 FOREIGN KEY (course_id) REFERENCES courses(id),
 FOREIGN KEY (class_id) REFERENCES academic_classes(id),
 INDEX idx_student_class (class_id, academic_year)
);

-- Student-facing exam schedule deliberately contains no invigilator/staff columns.
CREATE TABLE IF NOT EXISTS exam_schedules (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 class_id INT NOT NULL,
 academic_year VARCHAR(20) NOT NULL,
 exam_name VARCHAR(160) NOT NULL,
 subject_id INT NOT NULL,
 exam_date DATE NOT NULL,
 session ENUM('FN','AN','FULL_DAY') NOT NULL DEFAULT 'FN',
 start_time TIME NULL,
 end_time TIME NULL,
 venue VARCHAR(120) NULL,
 instructions VARCHAR(1000) NULL,
 status ENUM('draft','published') NOT NULL DEFAULT 'draft',
 created_by INT NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (class_id) REFERENCES academic_classes(id),
 FOREIGN KEY (subject_id) REFERENCES subjects(id),
 FOREIGN KEY (created_by) REFERENCES staff(id),
 INDEX idx_exam_class_date (class_id, exam_date, status)
);

CREATE TABLE IF NOT EXISTS student_announcements (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(180) NOT NULL,
 body TEXT NOT NULL,
 audience_class_id INT NULL,
 published BOOLEAN NOT NULL DEFAULT TRUE,
 created_by INT NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (audience_class_id) REFERENCES academic_classes(id),
 FOREIGN KEY (created_by) REFERENCES staff(id)
);


-- Staff availability visible to students only for their regular class faculty.
CREATE TABLE IF NOT EXISTS staff_availability (
 staff_id INT PRIMARY KEY,
 availability ENUM('available','unavailable','on_leave') NOT NULL DEFAULT 'available',
 note VARCHAR(255) NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);

-- Class assessments created by faculty for subjects they teach.
CREATE TABLE IF NOT EXISTS student_tests (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 class_id INT NOT NULL,
 subject_id INT NOT NULL,
 faculty_id INT NOT NULL,
 test_type ENUM('internal_test','internal_exam','semester_exam') NOT NULL,
 title VARCHAR(180) NOT NULL,
 test_date DATE NOT NULL,
 start_time TIME NULL,
 end_time TIME NULL,
 max_marks DECIMAL(7,2) NULL,
 venue VARCHAR(120) NULL,
 instructions VARCHAR(1000) NULL,
 status ENUM('draft','published') NOT NULL DEFAULT 'draft',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY (class_id) REFERENCES academic_classes(id),
 FOREIGN KEY (subject_id) REFERENCES subjects(id),
 FOREIGN KEY (faculty_id) REFERENCES staff(id),
 INDEX idx_student_test_class_date(class_id,test_date,status),
 INDEX idx_student_test_faculty(faculty_id)
);

-- Self-registration requires administrator approval before student login.
ALTER TABLE students MODIFY status ENUM('pending','active','disabled') NOT NULL DEFAULT 'pending';

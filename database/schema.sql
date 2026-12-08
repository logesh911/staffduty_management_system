CREATE DATABASE IF NOT EXISTS invigilation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE invigilation_db;

CREATE TABLE IF NOT EXISTS staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  department VARCHAR(120) NOT NULL,
  employee_code VARCHAR(50) UNIQUE,
  password_hash VARCHAR(255) NULL,
  role ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  approval_status ENUM('pending','approved','rejected','disabled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS allocations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  session VARCHAR(60) NOT NULL,
  semester TINYINT NOT NULL,
  subject_code VARCHAR(50) NOT NULL,
  subject_name VARCHAR(180) NOT NULL,
  department_name VARCHAR(120) NOT NULL,
  branch_name VARCHAR(120) NOT NULL,
  year TINYINT NOT NULL,
  exam_date DATE NOT NULL,
  class_name VARCHAR(100) NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  hall VARCHAR(80) NULL,
  status ENUM('pending','accepted','reassigned','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_alloc_staff FOREIGN KEY (staff_id) REFERENCES staff(id),
  INDEX idx_alloc_date (exam_date),
  INDEX idx_alloc_staff_date (staff_id, exam_date)
);

CREATE TABLE IF NOT EXISTS swap_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  allocation_id INT NOT NULL,
  requester_staff_id INT NOT NULL,
  target_staff_id INT NOT NULL,
  target_allocation_id INT NULL,
  message VARCHAR(500) NULL,
  status ENUM('pending','accepted','rejected','cancelled','expired') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP NULL,
  CONSTRAINT fk_swap_alloc FOREIGN KEY (allocation_id) REFERENCES allocations(id),
  CONSTRAINT fk_swap_requester FOREIGN KEY (requester_staff_id) REFERENCES staff(id),
  CONSTRAINT fk_swap_target FOREIGN KEY (target_staff_id) REFERENCES staff(id),
  CONSTRAINT fk_swap_target_alloc FOREIGN KEY (target_allocation_id) REFERENCES allocations(id),
  INDEX idx_swap_target_status (target_staff_id, status)
);

CREATE TABLE IF NOT EXISTS admin_reallocation_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  allocation_id INT NOT NULL,
  staff_id INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_note VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL,
  FOREIGN KEY (allocation_id) REFERENCES allocations(id),
  FOREIGN KEY (staff_id) REFERENCES staff(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  body VARCHAR(500) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (staff_id) REFERENCES staff(id),
  INDEX idx_notifications_staff (staff_id, is_read)
);

CREATE TABLE IF NOT EXISTS staff_timetable (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  subject_name VARCHAR(180) NOT NULL,
  day VARCHAR(20) NOT NULL,
  period TINYINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_staff_day_period (staff_id, day, period),
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);


-- Academic timetable extension (daily class scheduling)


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

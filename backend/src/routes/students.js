import {Router} from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import XLSX from 'xlsx';
import {pool} from '../db.js';
import {allow} from '../middleware/auth.js';
const r=Router();
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024}});
r.get('/',allow('admin'),async(req,res)=>{
 const [rows]=await pool.query(`SELECT s.id,s.register_number,s.name,s.email,s.academic_year,s.status,d.name department_name,co.name course_name,c.year_of_study,c.section FROM students s JOIN departments d ON d.id=s.department_id JOIN courses co ON co.id=s.course_id JOIN academic_classes c ON c.id=s.class_id ORDER BY s.name`);res.json(rows);
});
r.post('/',allow('admin'),async(req,res,next)=>{try{
 const {registerNumber,name,email,password,departmentId,courseId,classId,academicYear}=req.body;
 if(!registerNumber||!name||!email||!password||String(password).length<8||!departmentId||!courseId||!classId||!academicYear)return res.status(400).json({message:'All fields are required. Password must contain at least 8 characters.'});
 const hash=await bcrypt.hash(password,12);
 const [out]=await pool.execute("INSERT INTO students(register_number,name,email,password_hash,department_id,course_id,class_id,academic_year,status) VALUES(?,?,?,?,?,?,?,?, 'active')",[registerNumber.trim(),name.trim(),email.toLowerCase().trim(),hash,departmentId,courseId,classId,academicYear]);res.status(201).json({id:out.insertId,message:'Student account created'});
 }catch(e){next(e)}});
r.post('/import',allow('admin'),upload.single('file'),async(req,res,next)=>{try{
 if(!req.file)return res.status(400).json({message:'Choose an Excel file'});
 const wb=XLSX.read(req.file.buffer,{type:'buffer'});const sheet=wb.Sheets[wb.SheetNames[0]];const rows=XLSX.utils.sheet_to_json(sheet,{defval:''});
 const required=['registerNumber','name','email','password','departmentId','courseId','classId','academicYear'];if(!rows.length)return res.status(400).json({message:'Excel file is empty'});const missing=required.filter(k=>!(k in rows[0]));if(missing.length)return res.status(400).json({message:`Missing columns: ${missing.join(', ')}`});
 const conn=await pool.getConnection();let created=0;const errors=[];try{await conn.beginTransaction();for(let i=0;i<rows.length;i++){const x=rows[i];try{if(!x.registerNumber||!x.name||!x.email||!x.password||String(x.password).length<8||!x.departmentId||!x.courseId||!x.classId||!x.academicYear)throw new Error('Missing required value or password shorter than 8 characters');const hash=await bcrypt.hash(String(x.password),12);await conn.execute("INSERT INTO students(register_number,name,email,password_hash,department_id,course_id,class_id,academic_year,status) VALUES(?,?,?,?,?,?,?,?, 'active')",[String(x.registerNumber).trim(),String(x.name).trim(),String(x.email).toLowerCase().trim(),hash,Number(x.departmentId),Number(x.courseId),Number(x.classId),String(x.academicYear)]);created++;}catch(e){errors.push({row:i+2,message:e.code==='ER_DUP_ENTRY'?'Register number or email already exists':e.message});}}if(created)await conn.commit();else await conn.rollback();}catch(e){await conn.rollback();throw e}finally{conn.release()}res.json({created,errors,message:`Created ${created} student account(s)`});
 }catch(e){next(e)}});
r.patch('/:id/status',allow('admin'),async(req,res)=>{const status=req.body.status;if(!['active','disabled'].includes(status))return res.status(400).json({message:'Invalid status'});await pool.execute('UPDATE students SET status=? WHERE id=?',[status,req.params.id]);res.json({message:'Student status updated'});});
// Exam schedule administration. Invigilation allocations are intentionally not joined or returned.
r.get('/exams',allow('admin'),async(req,res)=>{const [rows]=await pool.query(`SELECT e.*,c.year_of_study,c.section,co.name course_name,s.code subject_code,s.name subject_name FROM exam_schedules e JOIN academic_classes c ON c.id=e.class_id JOIN courses co ON co.id=c.course_id JOIN subjects s ON s.id=e.subject_id ORDER BY e.exam_date`);res.json(rows)});
r.post('/exams',allow('admin'),async(req,res,next)=>{try{const d=req.body;if(!d.classId||!d.academicYear||!d.examName||!d.subjectId||!d.examDate)return res.status(400).json({message:'Class, academic year, exam name, subject and date are required'});const [out]=await pool.execute('INSERT INTO exam_schedules(class_id,academic_year,exam_name,subject_id,exam_date,session,start_time,end_time,venue,instructions,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',[d.classId,d.academicYear,d.examName,d.subjectId,d.examDate,d.session||'FN',d.startTime||null,d.endTime||null,d.venue||null,d.instructions||null,d.status==='published'?'published':'draft',req.user.id]);res.status(201).json({id:out.insertId,message:'Exam schedule saved'});}catch(e){next(e)}});
r.patch('/exams/:id/publish',allow('admin'),async(req,res)=>{await pool.execute("UPDATE exam_schedules SET status='published' WHERE id=?",[req.params.id]);res.json({message:'Exam schedule published'});});
r.post('/announcements',allow('admin'),async(req,res,next)=>{try{const {title,body,classId}=req.body;if(!title||!body)return res.status(400).json({message:'Title and message are required'});await pool.execute('INSERT INTO student_announcements(title,body,audience_class_id,created_by) VALUES(?,?,?,?)',[title,body,classId||null,req.user.id]);res.status(201).json({message:'Announcement published'});}catch(e){next(e)}});
export default r;

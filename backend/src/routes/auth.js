import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {z} from 'zod';
import {pool} from '../db.js';
import {authenticate} from '../middleware/auth.js';
import {notify} from '../utils.js';
const r=Router();
const loginSchema=z.object({email:z.string().email(),password:z.string().min(1)});

r.post('/register', async (req, res, next) => {
  try {
    const data = z.object({
      name: z.string().min(2).max(120),
      email: z.string().email(),
      department: z.string().min(2).max(120),
      employeeCode: z.string().max(50).optional(),
      password: z.string().min(8),
      confirmPassword: z.string().min(8)
    }).parse(req.body);

    if (data.password !== data.confirmPassword) {
      return res.status(400).json({
        message: 'Passwords do not match'
      });
    }

    const email = data.email.trim().toLowerCase();
    const employeeCode = data.employeeCode?.trim() || null;

    const passwordHash = await bcrypt.hash(data.password, 12);

    await pool.execute(
      `INSERT INTO staff
       (name, email, department, employee_code,
        password_hash, role, approval_status)
       VALUES (?, ?, ?, ?, ?, 'staff', 'pending')`,
      [
        data.name.trim(),
        email,
        data.department.trim(),
        employeeCode,
        passwordHash
      ]
    );

    const [admins] = await pool.query(
      "SELECT id FROM staff WHERE role='admin' AND approval_status='approved'"
    );

    for (const admin of admins) {
      await notify(
        admin.id,
        'New staff registration',
        `${data.name} (${email}) requested staff access.`
      );
    }

    res.status(201).json({
      message: 'Registration successful. Wait for admin approval.'
    });

  } catch (e) {
    next(e);
  }
});

r.post('/login',async(req,res,next)=>{
 try{
  const {email,password}=loginSchema.parse(req.body);
  const [rows]=await pool.execute('SELECT * FROM staff WHERE email=?',[email.toLowerCase()]);
  const user=rows[0];
  if(!user || !user.password_hash || !(await bcrypt.compare(password,user.password_hash))) return res.status(401).json({message:'Invalid email or password'});
  if(user.approval_status!=='approved') return res.status(403).json({message:`Account is ${user.approval_status}. Contact the administrator.`});
  const token=jwt.sign({id:user.id,email:user.email,role:user.role,name:user.name},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'8h'});
  res.json({token,user:{id:user.id,name:user.name,email:user.email,department:user.department,role:user.role}});
 }catch(e){next(e)}
});


// Public, read-only registration choices. No student records are exposed.
r.get('/student-registration-options',async(req,res,next)=>{try{
 const [[departments],[courses],[classes]]=await Promise.all([
  pool.query('SELECT id,name,code FROM departments ORDER BY name'),
  pool.query('SELECT id,department_id,name,code FROM courses ORDER BY name'),
  pool.query('SELECT c.id,c.course_id,c.academic_year,c.year_of_study,c.section,co.department_id,co.name course_name FROM academic_classes c JOIN courses co ON co.id=c.course_id WHERE c.active=1 ORDER BY co.name,c.year_of_study,c.section')
 ]);res.json({departments,courses,classes});
 }catch(e){next(e)}});
r.post('/student-register',async(req,res,next)=>{try{
 const data=z.object({registerNumber:z.string().min(2).max(40),name:z.string().min(2).max(120),email:z.string().email(),password:z.string().min(8),departmentId:z.coerce.number().int().positive(),courseId:z.coerce.number().int().positive(),classId:z.coerce.number().int().positive(),academicYear:z.string().min(4).max(20)}).parse(req.body);
 const [valid]=await pool.execute(`SELECT c.id FROM academic_classes c JOIN courses co ON co.id=c.course_id WHERE c.id=? AND c.course_id=? AND co.department_id=? AND c.academic_year=? AND c.active=1`,[data.classId,data.courseId,data.departmentId,data.academicYear]);
 if(!valid.length)return res.status(400).json({message:'Selected department, course, class and academic year do not match'});
 const hash=await bcrypt.hash(data.password,12);
 await pool.execute(`INSERT INTO students(register_number,name,email,password_hash,department_id,course_id,class_id,academic_year,status) VALUES(?,?,?,?,?,?,?,?, 'pending')`,[data.registerNumber.trim(),data.name.trim(),data.email.toLowerCase().trim(),hash,data.departmentId,data.courseId,data.classId,data.academicYear]);
 const [admins]=await pool.query("SELECT id FROM staff WHERE role='admin' AND approval_status='approved'");
 for(const admin of admins) await notify(admin.id,'New student registration',`${data.name} (${data.registerNumber}) requested student portal access.`);
 res.status(201).json({message:'Registration submitted. Your account will be available after administrator approval.'});
 }catch(e){next(e)}});

r.post('/student-login',async(req,res,next)=>{
 try{
  const {email,password}=loginSchema.parse(req.body);
  const [rows]=await pool.execute('SELECT * FROM students WHERE email=? AND status=\'active\'',[email.toLowerCase()]);
  const student=rows[0];
  if(!student || !(await bcrypt.compare(password,student.password_hash))) return res.status(401).json({message:'Invalid student email or password'});
  const token=jwt.sign({id:student.id,email:student.email,role:'student',name:student.name},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'8h'});
  res.json({token,user:{id:student.id,name:student.name,email:student.email,role:'student',registerNumber:student.register_number}});
 }catch(e){next(e)}
});

r.get('/me',authenticate,async(req,res)=>{
 const [rows]=await pool.execute('SELECT id,name,email,department,role,approval_status FROM staff WHERE id=?',[req.user.id]);
 res.json(rows[0]||null);
});
r.post('/change-password',authenticate,async(req,res,next)=>{
 try{
  const data=z.object({currentPassword:z.string(),newPassword:z.string().min(8)}).parse(req.body);
  const table=req.user.role==='student'?'students':'staff';
  const [rows]=await pool.execute(`SELECT password_hash FROM ${table} WHERE id=?`,[req.user.id]);
  if(!rows[0]||!(await bcrypt.compare(data.currentPassword,rows[0].password_hash||''))) return res.status(400).json({message:'Current password is incorrect'});
  const hash=await bcrypt.hash(data.newPassword,12);
  await pool.execute(`UPDATE ${table} SET password_hash=? WHERE id=?`,[hash,req.user.id]);
  res.json({message:'Password updated'});
 }catch(e){next(e)}
});
export default r;

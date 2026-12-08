import {Router} from 'express';
import {pool} from '../db.js';
import {allow} from '../middleware/auth.js';
import {notify} from '../utils.js';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import XLSX from 'xlsx';
const r=Router(); const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024}});
r.get('/notifications',allow('admin'),async(req,res)=>{const [rows]=await pool.execute('SELECT * FROM notifications WHERE staff_id=? ORDER BY created_at DESC LIMIT 50',[req.user.id]);res.json(rows)});
r.patch('/notifications/read-all',allow('admin'),async(req,res)=>{await pool.execute('UPDATE notifications SET is_read=1 WHERE staff_id=?',[req.user.id]);res.json({message:'Notifications marked as read'})});
r.get('/overview',allow('admin'),async(req,res)=>{
 const [[s]]=await pool.query("SELECT COUNT(*) total, SUM(approval_status='pending') pending, SUM(approval_status='approved') approved FROM staff WHERE role='staff'");
 const [[a]]=await pool.query("SELECT COUNT(*) total, SUM(status='pending') pending, SUM(status='accepted') accepted FROM allocations");
 const [[q]]=await pool.query("SELECT COUNT(*) pending FROM swap_requests WHERE status='pending'");
 const [[rr]]=await pool.query("SELECT COUNT(*) pending FROM admin_reallocation_requests WHERE status='pending'");
 res.json({staff:s,allocations:a,swapRequests:q.pending,reallocationRequests:rr.pending});
});
r.get('/staff',allow('admin'),async(req,res)=>{
 const [rows]=await pool.query("SELECT id,name,email,department,employee_code,role,approval_status,created_at FROM staff ORDER BY created_at DESC");res.json(rows);
});
r.patch('/staff/:id/status',allow('admin'),async(req,res,next)=>{
 try{
  const {status}=req.body;if(!['approved','rejected','disabled'].includes(status))return res.status(400).json({message:'Invalid status'});
  const [rows]=await pool.execute('SELECT id FROM staff WHERE id=? AND role=?',[req.params.id,'staff']);
  if(!rows.length)return res.status(404).json({message:'Staff not found'});
  if(status==='approved'){
  await pool.execute(   
    `UPDATE staff
     SET approval_status = 'approved'
     WHERE id = ? AND role = 'staff'`,
    [req.params.id]
  );

  await notify(
    req.params.id,
    'Account approved',
    'Your staff account has been approved. You can now log in using your registered email and password.'
  );

} else {

  await pool.execute(
    'UPDATE staff SET approval_status = ? WHERE id = ?',
    [status, req.params.id]
  );

  }
 
 }
 catch(e){next(e)}
});
r.patch('/staff/:id',allow('admin'),async(req,res,next)=>{
 try{const {name,department,employeeCode}=req.body;await pool.execute('UPDATE staff SET name=?,department=?,employee_code=? WHERE id=?',[name,department,employeeCode||null,req.params.id]);res.json({message:'Staff updated'})}catch(e){next(e)}
});
r.delete('/staff/:id',allow('admin'),async(req,res,next)=>{
 try{await pool.execute("UPDATE staff SET approval_status='disabled' WHERE id=? AND role='staff'",[req.params.id]);res.json({message:'Staff disabled'})}catch(e){next(e)}
});

r.post('/staff', allow('admin'), async (req, res, next) => {
  try {
    const {
      name,
      email,
      department,
      employeeCode,
      password
    } = req.body;

    if (!name || !email || !department || !password) {
      return res.status(400).json({
        message: 'Name, email, department and password are required'
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      `INSERT INTO staff
       (name, email, department, employee_code,
        password_hash, role, approval_status)
       VALUES (?, ?, ?, ?, ?, 'staff', 'approved')`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        department.trim(),
        employeeCode?.trim() || null,
        passwordHash
      ]
    );

    res.status(201).json({
      message: 'Staff account created successfully',
      staffId: result.insertId
    });

  } catch (e) {
    next(e);
  }
});
r.get('/allocations',allow('admin'),async(req,res)=>{
 const [rows]=await pool.query(`SELECT a.*,s.name staff_name,s.email staff_email,s.department staff_department
 FROM allocations a JOIN staff s ON s.id=a.staff_id ORDER BY a.exam_date DESC,a.start_time`);res.json(rows);
});
r.post('/allocations',allow('admin'),async(req,res,next)=>{
 try{
  const d=req.body;
  const required=['staffId','session','semester','subjectCode','subjectName','departmentName','branchName','year','examDate','className'];
  for(const k of required)if(d[k]===undefined||d[k]==='')return res.status(400).json({message:`${k} is required`});
  const [staff]=await pool.execute("SELECT id FROM staff WHERE id=? AND role='staff' AND approval_status='approved'",[d.staffId]);
  if(!staff.length)return res.status(400).json({message:'Staff ID is not an approved staff member'});
  const [conflict]=await pool.execute(`SELECT id FROM allocations WHERE staff_id=? AND exam_date=? AND status<>'cancelled'
   AND ((start_time IS NULL AND ? IS NULL) OR (start_time <=> ?))
   LIMIT 1`,[d.staffId,d.examDate,d.startTime||null,d.startTime||null]);
  if(conflict.length)return res.status(409).json({message:'This staff member already has an allocation in this date/time slot'});
  const [result]=await pool.execute(`INSERT INTO allocations(staff_id,session,semester,subject_code,subject_name,department_name,branch_name,year,exam_date,class_name,start_time,end_time,hall)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,[d.staffId,d.session,d.semester,d.subjectCode,d.subjectName,d.departmentName,d.branchName,d.year,d.examDate,d.className,d.startTime||null,d.endTime||null,d.hall||null]);
  await notify(d.staffId,'New invigilation duty',`${d.subjectCode} - ${d.subjectName} on ${d.examDate}`);
  res.status(201).json({id:result.insertId,message:'Duty allocated'});
 }catch(e){next(e)}
});
r.post('/allocations/bulk',allow('admin'),async(req,res,next)=>{
 const conn=await pool.getConnection();
 try{
  const rows=req.body.rows;if(!Array.isArray(rows)||!rows.length)return res.status(400).json({message:'No rows supplied'});
  await conn.beginTransaction();let inserted=0,errors=[];
  for(let i=0;i<rows.length;i++){
   const d=rows[i];
   const [s]=await conn.execute("SELECT id FROM staff WHERE id=? AND role='staff' AND approval_status='approved'",[d.staffId]);
   if(!s.length){errors.push({row:i+2,message:`Staff ID ${d.staffId} is not approved`});continue;}
   await conn.execute(`INSERT INTO allocations(staff_id,session,semester,subject_code,subject_name,department_name,branch_name,year,exam_date,class_name,start_time,end_time,hall)
   VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,[d.staffId,d.session,d.semester,d.subjectCode,d.subjectName,d.departmentName,d.branchName,d.year,d.examDate,d.className,d.startTime||null,d.endTime||null,d.hall||null]);
   await notify(d.staffId,'New invigilation duty',`${d.subjectCode} on ${d.examDate}`,conn);inserted++;
  }
  if(errors.length && inserted===0){await conn.rollback();return res.status(400).json({message:'No rows imported',errors})}
  await conn.commit();res.json({inserted,errors,message:`Imported ${inserted} rows`});
 }catch(e){await conn.rollback();next(e)}finally{conn.release()}
});
r.post('/allocations/import-preview',allow('admin'),upload.single('file'),(req,res)=>{
 try{
  if(!req.file)return res.status(400).json({message:'Choose an Excel file'});
  const wb=XLSX.read(req.file.buffer,{type:'buffer',cellDates:true});
  const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
  const required=['session','semester','subjectCode','subjectName','departmentName','branchName','year','examDate','staffId','className'];
  if(!rows.length)return res.status(400).json({message:'Worksheet is empty'});
  const headers=Object.keys(rows[0]);const missing=required.filter(h=>!headers.includes(h));
  if(missing.length)return res.status(400).json({message:'Missing required columns',missing});
  const parsed=rows.map((x,i)=>{let date=x.examDate;if(date instanceof Date)date=date.toISOString().slice(0,10);else if(typeof date==='number')date=XLSX.SSF.format('yyyy-mm-dd',date);else if(date)date=String(date).slice(0,10);
   return {row:i+2,staffId:Number(x.staffId),session:String(x.session).trim(),semester:Number(x.semester),subjectCode:String(x.subjectCode).trim(),subjectName:String(x.subjectName).trim(),departmentName:String(x.departmentName).trim(),branchName:String(x.branchName).trim(),year:Number(x.year),examDate:date,className:String(x.className).trim(),startTime:x.startTime||null,endTime:x.endTime||null,hall:x.hall||null};
  });
  const errors=[];parsed.forEach((d,i)=>{required.forEach(k=>{if(d[k]===undefined||d[k]===null||d[k]==='')errors.push({row:i+2,message:`${k} is required`})});if(!Number.isInteger(d.staffId)||d.staffId<1)errors.push({row:i+2,message:'Invalid staffId'});if(!/^\d{4}-\d{2}-\d{2}$/.test(d.examDate||''))errors.push({row:i+2,message:'examDate must be YYYY-MM-DD'})});
  const validRows=parsed.filter((row,i)=>!errors.some(err=>err.row===i+2));res.json({rows:validRows,errors,validCount:validRows.length,totalCount:parsed.length,message:'Preview generated'});
 }catch(e){res.status(400).json({message:'Unable to read Excel file'})}
});

r.put('/allocations/:id',allow('admin'),async(req,res,next)=>{
 try{
  const d=req.body;
  await pool.execute(`UPDATE allocations SET staff_id=?,session=?,semester=?,subject_code=?,subject_name=?,department_name=?,branch_name=?,year=?,exam_date=?,class_name=?,start_time=?,end_time=?,hall=? WHERE id=?`,
  [d.staffId,d.session,d.semester,d.subjectCode,d.subjectName,d.departmentName,d.branchName,d.year,d.examDate,d.className,d.startTime||null,d.endTime||null,d.hall||null,req.params.id]);
  res.json({message:'Allocation updated'});
 }catch(e){next(e)}
});
r.delete('/allocations/:id',allow('admin'),async(req,res,next)=>{
 try{await pool.execute("UPDATE allocations SET status='cancelled' WHERE id=?",[req.params.id]);res.json({message:'Allocation cancelled'})}catch(e){next(e)}
});
r.get('/reallocation-requests',allow('admin'),async(req,res)=>{
 const [rows]=await pool.query(`SELECT q.*,s.name staff_name,s.email staff_email,a.subject_code,a.subject_name,a.exam_date,a.hall FROM admin_reallocation_requests q JOIN staff s ON s.id=q.staff_id JOIN allocations a ON a.id=q.allocation_id ORDER BY q.created_at DESC`);res.json(rows);
});
r.patch('/reallocation-requests/:id',allow('admin'),async(req,res,next)=>{
 const conn=await pool.getConnection();
 try{
  const {status,adminNote,newStaffId}=req.body;if(!['approved','rejected'].includes(status))return res.status(400).json({message:'Invalid status'});
  await conn.beginTransaction();
  const [q]=await conn.execute("SELECT * FROM admin_reallocation_requests WHERE id=? AND status='pending' FOR UPDATE",[req.params.id]);
  if(!q.length){await conn.rollback();return res.status(404).json({message:'Request not found or already resolved'})}
  if(status==='approved'){
   if(!newStaffId){await conn.rollback();return res.status(400).json({message:'Select replacement staff'})}
   const [s]=await conn.execute("SELECT id FROM staff WHERE id=? AND approval_status='approved'",[newStaffId]);
   if(!s.length){await conn.rollback();return res.status(400).json({message:'Replacement staff is not active'})}
   await conn.execute("UPDATE allocations SET staff_id=?,status='reassigned' WHERE id=?",[newStaffId,q[0].allocation_id]);
   await notify(newStaffId,'Duty assigned by admin','A duty has been reassigned to you',conn);
  }
  await conn.execute('UPDATE admin_reallocation_requests SET status=?,admin_note=?,resolved_at=NOW() WHERE id=?',[status,adminNote||null,req.params.id]);
  await notify(q[0].staff_id,'Reallocation request '+status,adminNote||'Your request has been reviewed',conn);
  await conn.commit();res.json({message:'Request updated'});
 }catch(e){await conn.rollback();next(e)}finally{conn.release()}
});
export default r;

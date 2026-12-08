import {Router} from 'express';
import {pool} from '../db.js';
import {allow} from '../middleware/auth.js';
import {notify} from '../utils.js';
const r=Router();


// Faculty availability: staff can update only their own status.
r.get('/availability/me',allow('staff'),async(req,res)=>{const [rows]=await pool.execute('SELECT availability,note,updated_at FROM staff_availability WHERE staff_id=?',[req.user.id]);res.json(rows[0]||{availability:'available',note:null});});
r.put('/availability/me',allow('staff'),async(req,res)=>{const {availability,note}=req.body;if(!['available','unavailable','on_leave'].includes(availability))return res.status(400).json({message:'Choose a valid availability status'});await pool.execute(`INSERT INTO staff_availability(staff_id,availability,note) VALUES(?,?,?) ON DUPLICATE KEY UPDATE availability=VALUES(availability),note=VALUES(note)`,[req.user.id,availability,(note||'').slice(0,255)||null]);res.json({message:'Availability updated'});});

// Faculty can create assessments only for subjects/classes assigned to them in the academic timetable.
r.get('/tests',allow('staff'),async(req,res)=>{const [rows]=await pool.execute(`SELECT t.*,s.code subject_code,s.name subject_name,c.year_of_study,c.section,co.name course_name FROM student_tests t JOIN subjects s ON s.id=t.subject_id JOIN academic_classes c ON c.id=t.class_id JOIN courses co ON co.id=c.course_id WHERE t.faculty_id=? ORDER BY t.test_date DESC`,[req.user.id]);res.json(rows);});
r.post('/tests',allow('staff'),async(req,res,next)=>{try{const d=req.body;if(!d.classId||!d.subjectId||!d.testType||!d.title?.trim()||!d.testDate)return res.status(400).json({message:'Class, subject, test type, title and date are required'});if(!['internal_test','internal_exam','semester_exam'].includes(d.testType))return res.status(400).json({message:'Invalid assessment type'});const [assigned]=await pool.execute(`SELECT id FROM academic_timetable WHERE class_id=? AND subject_id=? AND faculty_id=? LIMIT 1`,[d.classId,d.subjectId,req.user.id]);if(!assigned.length)return res.status(403).json({message:'You can create tests only for your assigned subjects and classes'});if(d.startTime&&d.endTime&&d.endTime<=d.startTime)return res.status(400).json({message:'End time must be after start time'});const [out]=await pool.execute(`INSERT INTO student_tests(class_id,subject_id,faculty_id,test_type,title,test_date,start_time,end_time,max_marks,venue,instructions,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,[d.classId,d.subjectId,req.user.id,d.testType,d.title.trim(),d.testDate,d.startTime||null,d.endTime||null,d.maxMarks||null,d.venue||null,d.instructions||null,d.status==='published'?'published':'draft']);res.status(201).json({id:out.insertId,message:'Assessment saved'});}catch(e){next(e)}});
r.patch('/tests/:id/publish',allow('staff'),async(req,res)=>{const [out]=await pool.execute("UPDATE student_tests SET status='published' WHERE id=? AND faculty_id=?",[req.params.id,req.user.id]);if(!out.affectedRows)return res.status(404).json({message:'Assessment not found'});res.json({message:'Assessment published to the class'});});

r.get('/timetable',allow('staff'),async(req,res)=>{
 const [rows]=await pool.execute('SELECT * FROM staff_timetable WHERE staff_id=? ORDER BY FIELD(day,\'Monday\',\'Tuesday\',\'Wednesday\',\'Thursday\',\'Friday\',\'Saturday\'),period',[req.user.id]);res.json(rows);
});
r.post('/timetable',allow('staff'),async(req,res,next)=>{
 try{const {subjectName,day,period}=req.body;await pool.execute('INSERT INTO staff_timetable(staff_id,subject_name,day,period) VALUES(?,?,?,?)',[req.user.id,subjectName,day,period]);res.status(201).json({message:'Timetable entry added'})}catch(e){next(e)}
});
r.put('/timetable/:id',allow('staff'),async(req,res,next)=>{
 try{const {subjectName,day,period}=req.body;const [x]=await pool.execute('UPDATE staff_timetable SET subject_name=?,day=?,period=? WHERE id=? AND staff_id=?',[subjectName,day,period,req.params.id,req.user.id]);if(!x.affectedRows)return res.status(404).json({message:'Entry not found'});res.json({message:'Timetable entry updated'})}catch(e){next(e)}
});
r.delete('/timetable/:id',allow('staff'),async(req,res,next)=>{
 try{const [x]=await pool.execute('DELETE FROM staff_timetable WHERE id=? AND staff_id=?',[req.params.id,req.user.id]);if(!x.affectedRows)return res.status(404).json({message:'Entry not found'});res.json({message:'Timetable entry deleted'})}catch(e){next(e)}
});
r.get('/allocations',allow('staff'),async(req,res)=>{
 const [rows]=await pool.execute('SELECT * FROM allocations WHERE staff_id=? ORDER BY exam_date,start_time',[req.user.id]);res.json(rows);
});
r.patch('/allocations/:id/accept',allow('staff'),async(req,res)=>{
 const [x]=await pool.execute("UPDATE allocations SET status='accepted' WHERE id=? AND staff_id=? AND status='pending'",[req.params.id,req.user.id]);
 if(!x.affectedRows)return res.status(404).json({message:'Pending duty not found'});
 res.json({message:'Duty acknowledged'});
});
r.post('/allocations/:id/reallocation-request',allow('staff'),async(req,res,next)=>{
 try{
  const {reason}=req.body;if(!reason?.trim())return res.status(400).json({message:'Please provide a reason'});
  const [a]=await pool.execute('SELECT id FROM allocations WHERE id=? AND staff_id=?',[req.params.id,req.user.id]);
  if(!a.length)return res.status(404).json({message:'Duty not found'});
  const [q]=await pool.execute("INSERT INTO admin_reallocation_requests(allocation_id,staff_id,reason) VALUES(?,?,?)",[req.params.id,req.user.id,reason.trim()]);
  const [admins]=await pool.query("SELECT id FROM staff WHERE role='admin' AND approval_status='approved'");
  for(const ad of admins)await notify(ad.id,'Duty reallocation request',`Staff ${req.user.name} submitted a reallocation request #${q.insertId}`);
  res.status(201).json({message:'Request sent to administrator'});
 }catch(e){next(e)}
});
r.get('/colleagues/:allocationId',allow('staff'),async(req,res,next)=>{
 try{
  const [a]=await pool.execute('SELECT * FROM allocations WHERE id=? AND staff_id=?',[req.params.allocationId,req.user.id]);
  if(!a.length)return res.status(404).json({message:'Duty not found'});
  const duty=a[0];
  const [rows]=await pool.execute(`SELECT s.id,s.name,s.department,a.id allocationId,a.subject_code subjectCode,a.subject_name subjectName,a.exam_date examDate,a.start_time startTime,a.end_time endTime,a.hall
   FROM staff s LEFT JOIN allocations a ON a.staff_id=s.id AND a.exam_date=? AND COALESCE(a.start_time,'00:00:00')=COALESCE(?,'00:00:00') AND COALESCE(a.end_time,'23:59:59')=COALESCE(?,'23:59:59') AND a.status<>'cancelled'
   WHERE s.role='staff' AND s.approval_status='approved' AND s.id<>? ORDER BY s.name`,[duty.exam_date,duty.start_time,duty.end_time,req.user.id]);
  res.json(rows);
 }catch(e){next(e)}
});
r.post('/swap-requests',allow('staff'),async(req,res,next)=>{
 try{
  const {allocationId,targetStaffIds,message}=req.body;
  if(!Array.isArray(targetStaffIds)||!targetStaffIds.length)return res.status(400).json({message:'Select at least one colleague'});
  const [a]=await pool.execute("SELECT * FROM allocations WHERE id=? AND staff_id=? AND status<>'cancelled'",[allocationId,req.user.id]);
  if(!a.length)return res.status(404).json({message:'Your duty was not found'});
  const conn=await pool.getConnection();
  try{
   await conn.beginTransaction();
   let sent=0;
   for(const targetId of [...new Set(targetStaffIds.map(Number))]){
    if(targetId===Number(req.user.id))continue;
    const [other]=await conn.execute(`SELECT id FROM allocations WHERE staff_id=? AND exam_date=? AND COALESCE(start_time,'00:00:00')=COALESCE(?,'00:00:00') AND COALESCE(end_time,'23:59:59')=COALESCE(?,'23:59:59') AND status<>'cancelled' LIMIT 1`,[targetId,a[0].exam_date,a[0].start_time,a[0].end_time]);
    if(!other.length)continue;
    const [existing]=await conn.execute("SELECT id FROM swap_requests WHERE allocation_id=? AND target_staff_id=? AND status='pending'",[allocationId,targetId]);
    if(existing.length)continue;
    await conn.execute('INSERT INTO swap_requests(allocation_id,requester_staff_id,target_staff_id,target_allocation_id,message) VALUES(?,?,?,?,?)',[allocationId,req.user.id,targetId,other[0].id,message||null]);
    await notify(targetId,'Duty swap request',`${req.user.name} wants to swap an invigilation duty`,conn);sent++;
   }
   if(!sent){await conn.rollback();return res.status(400).json({message:'No selected colleague has a matching duty in the same time slot, or requests already exist'})}
   await conn.commit();res.status(201).json({message:`Sent ${sent} swap request(s)`});
  }catch(e){await conn.rollback();throw e}finally{conn.release()}
 }catch(e){next(e)}
});
r.get('/swap-requests/inbox',allow('staff'),async(req,res)=>{
 const [rows]=await pool.execute(`SELECT q.*,s.name requester_name,s.email requester_email,a.subject_code requester_subject,a.subject_name requester_subject_name,a.exam_date,a.hall requester_hall,ta.subject_code target_subject,ta.subject_name target_subject_name,ta.hall target_hall
 FROM swap_requests q JOIN staff s ON s.id=q.requester_staff_id JOIN allocations a ON a.id=q.allocation_id LEFT JOIN allocations ta ON ta.id=q.target_allocation_id
 WHERE q.target_staff_id=? ORDER BY q.created_at DESC`,[req.user.id]);res.json(rows);
});
r.patch('/swap-requests/:id/respond',allow('staff'),async(req,res,next)=>{
 const conn=await pool.getConnection();
 try{
  const {decision}=req.body;if(!['accepted','rejected'].includes(decision))return res.status(400).json({message:'Invalid decision'});
  await conn.beginTransaction();
  const [rows]=await conn.execute("SELECT * FROM swap_requests WHERE id=? AND target_staff_id=? AND status='pending' FOR UPDATE",[req.params.id,req.user.id]);
  if(!rows.length){await conn.rollback();return res.status(404).json({message:'Request is no longer pending'})}
  const q=rows[0];
  if(decision==='accepted'){
   const [a]=await conn.execute("SELECT id,staff_id,status FROM allocations WHERE id=? FOR UPDATE",[q.allocation_id]);
   const [b]=await conn.execute("SELECT id,staff_id,status FROM allocations WHERE id=? FOR UPDATE",[q.target_allocation_id]);
   if(!a.length||!b.length||Number(a[0].staff_id)!==Number(q.requester_staff_id)||Number(b[0].staff_id)!==Number(req.user.id)){
    await conn.rollback();return res.status(409).json({message:'One of these duties has changed. The swap cannot be completed.'});
   }
   await conn.execute('UPDATE allocations SET staff_id=?,status=\'pending\' WHERE id=?',[req.user.id,q.allocation_id]);
   await conn.execute('UPDATE allocations SET staff_id=?,status=\'pending\' WHERE id=?',[q.requester_staff_id,q.target_allocation_id]);
   await conn.execute("UPDATE swap_requests SET status='cancelled',responded_at=NOW() WHERE allocation_id=? AND status='pending' AND id<>?",[q.allocation_id,q.id]);
   await notify(q.requester_staff_id,'Duty swap accepted','Your colleague accepted. Both duties have been swapped.',conn);
   await notify(req.user.id,'Duty swap completed','The two invigilation duties have been swapped.',conn);
  }
  await conn.execute('UPDATE swap_requests SET status=?,responded_at=NOW() WHERE id=?',[decision,q.id]);
  await conn.commit();res.json({message:decision==='accepted'?'Duties swapped successfully':'Request rejected'});
 }catch(e){await conn.rollback();next(e)}finally{conn.release()}
});
r.get('/notifications',allow('staff','admin'),async(req,res)=>{
 const [rows]=await pool.execute('SELECT * FROM notifications WHERE staff_id=? ORDER BY created_at DESC LIMIT 50',[req.user.id]);res.json(rows);
});
r.patch('/notifications/read-all',allow('staff','admin'),async(req,res)=>{
 await pool.execute('UPDATE notifications SET is_read=1 WHERE staff_id=?',[req.user.id]);res.json({message:'Notifications marked as read'});
});
export default r;

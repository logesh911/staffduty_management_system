
import React,{useEffect,useMemo,useState}from'react';import{BrowserRouter,useNavigate,useLocation}from'react-router-dom';
import{ShieldCheck,Users,CalendarDays,Upload,ArrowLeftRight,Inbox,LayoutDashboard,LogOut,Plus,Search,Bell,Check, X, Clock3,Building2,BookOpen,Menu,RefreshCw,FileSpreadsheet,Settings,ChevronRight,LockKeyhole,UserRound,Send,ClipboardList,GraduationCap,BookMarked, Megaphone,CalendarCheck}from'lucide-react';
import api from'./api';
const cx=(...a)=>a.filter(Boolean).join(' ');
function App(){return <BrowserRouter><Shell/></BrowserRouter>}
function Shell(){
 const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('user'))}catch{return null}});
 const [page,setPage]=useState('overview');const [mobile,setMobile]=useState(false);const [notifOpen,setNotifOpen]=useState(false);const [notifications,setNotifications]=useState([]);const nav=useNavigate();const loc=useLocation();
 useEffect(()=>{if(!user){setPage('login');return}setPage(user.role==='admin'?'overview':user.role==='student'?'studentHome':'duties')},[user,loc.pathname]);
 const logout=()=>{localStorage.clear();setUser(null);nav('/login')};
 if(!user)return <Auth onLogin={u=>{setUser(u);nav('/')}}/>;
 const admin=user.role==='admin';const student=user.role==='student';
 const menu=student?[['studentHome','My dashboard',LayoutDashboard],['studentToday','Today’s timetable',CalendarDays],['studentWeek','Weekly timetable',BookOpen],['studentExams','Exam timetable',ClipboardList],['studentNews','Announcements',Megaphone],['studentTests','Tests & exams',ClipboardList],['studentFaculty','Faculty availability',Users],['password','Account settings',Settings]]:admin?[['overview','Overview',LayoutDashboard],['staff','Staff management',Users],['students','Student accounts',GraduationCap],['academic','Academic timetable',BookOpen],['exams','Exam schedules',ClipboardList],['duties','Duty allocations',CalendarDays],['import','Exam Excel import',FileSpreadsheet],['requests','Reallocation requests',Inbox]]:[['duties','My duties',CalendarDays],['schedule','My class timetable',BookOpen],['assessments','My subject tests',ClipboardList],['availability','Duty availability',BookOpen],['facultyStatus','Faculty status',Users],['swap','Find a swap',ArrowLeftRight],['inbox','Swap inbox',Inbox],['password','Account settings',Settings]];
 return <div className="app-shell"><aside className={cx('sidebar',mobile&&'mobile-open')}><div className="brand"><div className="brand-icon"><ShieldCheck size={22}/></div><div><b>Invigilate</b><small>Duty management</small></div></div><div className="workspace"><span className="workspace-dot"/><span>COLLEGE WORKSPACE</span></div><nav>{menu.map(([id,label,Icon])=><button key={id} className={cx('nav-item',page===id&&'active')} onClick={()=>{setPage(id);setMobile(false)}}><Icon size={18}/><span>{label}</span>{page===id&&<ChevronRight size={15} className="nav-arrow"/>}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><LockKeyhole size={17}/></div><b>Secure workspace</b><p>Only authorized staff can access duty records.</p></div><button className="profile-row" onClick={logout}><div className="avatar">{user.name?.[0]?.toUpperCase()||'U'}</div><div className="profile-text"><b>{user.name}</b><small>{admin?'Administrator':student?'Student':user.department||'Staff member'}</small></div><LogOut size={17}/></button></div></aside><main className="main"><header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMobile(!mobile)}><Menu/></button><div className="crumb">Workspace <ChevronRight size={14}/><b>{menu.find(x=>x[0]===page)?.[1]||'Dashboard'}</b></div><div className="top-actions"><span className="today">{new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span>{!student&&<div className="notification-wrap"><button className="icon-btn" title="Notifications" onClick={async()=>{const next=!notifOpen;setNotifOpen(next);if(next){try{const r=await api.get(`/${admin?'admin':'staff'}/notifications`);setNotifications(r.data)}catch{}}}}><Bell size={17}/>{notifications.some(n=>!n.is_read)&&<i className="notification-dot"/>}</button>{notifOpen&&<div className="notification-pop"><div className="panel-head"><h3>Notifications</h3><button className="text-btn" onClick={async()=>{await api.patch(`/${admin?'admin':'staff'}/notifications/read-all`);setNotifications(x=>x.map(n=>({...n,is_read:1})))}}>Mark all read</button></div>{notifications.length?notifications.slice(0,8).map(n=><div className={'notification-item '+(!n.is_read?'unread':'')} key={n.id}><b>{n.title}</b><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString()}</small></div>):<div className="notification-empty">You're all caught up.</div>}</div>}</div>}<div className="top-avatar">{user.name?.[0]?.toUpperCase()}</div></div></header><section className="content">{page==='studentHome'&&student?<StudentDashboard setPage={setPage}/>:page==='studentToday'&&student?<StudentTimetable mode="today"/>:page==='studentWeek'&&student?<StudentTimetable mode="week"/>:page==='studentExams'&&student?<StudentExams/>:page==='studentNews'&&student?<StudentAnnouncements/>:page==='studentTests'&&student?<StudentTests/>:page==='studentFaculty'&&student?<StudentFacultyAvailability/>:page==='assessments'&&!admin?<StaffAssessments/>:page==='students'&&admin?<StudentAccounts/>:page==='exams'&&admin?<ExamScheduleAdmin/>:page==='overview'&&admin?<AdminOverview setPage={setPage}/>:page==='staff'&&admin?<StaffManagement/>:page==='academic'&&admin?<AcademicManagement/>:page==='schedule'&&!admin?<FacultyTimetable/>:page==='duties'&&admin?<AdminDuties/>:page==='import'&&admin?<ExcelImport/>:page==='requests'&&admin?<AdminRequests/>:page==='duties'?<StaffDuties/>:page==='availability'?<StaffAvailability/>:page==='facultyStatus'?<StaffAvailabilityStatus/>:page==='swap'?<SwapFinder/>:page==='inbox'?<SwapInbox/>:page==='password'?<Password/>:<AdminOverview setPage={setPage}/>}</section></main></div>
}
function Auth({onLogin}){const[mode,setMode]=useState('login'),[studentLogin,setStudentLogin]=useState(false),[studentRegister,setStudentRegister]=useState(false),[options,setOptions]=useState({departments:[],courses:[],classes:[]}),[form,setForm]=useState({email:'',password:'',name:'',department:'',employeeCode:'',registerNumber:'',departmentId:'',courseId:'',classId:'',academicYear:''}),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');const change=e=>setForm({...form,[e.target.name]:e.target.value});useEffect(()=>{if(studentRegister)api.get('/auth/student-registration-options').then(r=>setOptions(r.data)).catch(e=>setMsg(e.response?.data?.message||'Unable to load registration options'))},[studentRegister]);
const courses=options.courses.filter(x=>!form.departmentId||String(x.department_id)===String(form.departmentId));
const classes=options.classes.filter(x=>(!form.courseId||String(x.course_id)===String(form.courseId))&&(!form.academicYear||x.academic_year===form.academicYear));
async function submit(e){e.preventDefault();setBusy(true);setMsg('');
    try{if(studentRegister){const r=await api.post('/auth/student-register',form);
        setMsg(r.data.message);setStudentRegister(false);setStudentLogin(true);setMode('login')}else if(mode==='register'){const r=await api.post('/auth/register',form);setMsg(r.data.message);setMode('login')}else{const r=await api.post(studentLogin?'/auth/student-login':'/auth/login',{email:form.email,password:form.password});localStorage.setItem('token',r.data.token);localStorage.setItem('user',JSON.stringify(r.data.user));onLogin(r.data.user)}}catch(e){setMsg(e.response?.data?.message||'Unable to connect to the server')}finally{setBusy(false)}}return <div className="auth-wrap"><div className="auth-art"><div className="brand brand-light"><div className="brand-icon"><ShieldCheck/></div><div><b>Invigilate</b><small>Duty management</small></div></div><div className="art-copy"><span className="eyebrow">SMART CAMPUS OPERATIONS</span><h1>Every duty.<br/><em>In the right hands.</em></h1><p>A simpler way to coordinate examination duties, manage schedules and handle staff swaps.</p><div className="art-stats"><div><b>01</b><span>Plan duties</span></div><div><b>02</b><span>Coordinate staff</span></div><div><b>03</b><span>Swap with ease</span></div></div></div><div className="art-footer">COLLEGE TIMETABLE & ASSESSMENT SYSTEM <span>•</span> SECURE PORTAL</div></div><div className="auth-panel"><div className="auth-card"><div className="mobile-brand"><ShieldCheck/> COLLEGE PORTAL</div><span className="eyebrow muted">{studentRegister?'STUDENT REGISTRATION':mode==='login'?'WELCOME BACK':'GET STARTED'}</span><h2>{studentRegister?'Create student account':mode==='login'?(studentLogin?'Student sign in':'Sign in to your account'):'Staff registration'}</h2><p className="sub">{studentRegister?'Submit your academic details. Your account requires administrator approval.':mode==='login'?(studentLogin?'Sign in to view your class timetable, tests and examinations.':'Enter your credentials to access your workspace.'):'Submit your details. An administrator must approve your account.'}</p>{mode==='login'&&!studentRegister&&<div className="auth-switch"><button type="button" onClick={()=>{setStudentLogin(false);setMsg('')}}>Admin / Faculty</button> · <button type="button" onClick={()=>{setStudentLogin(true);setMsg('')}}>Student</button></div>}<form onSubmit={submit}>{studentRegister?<><Field label="Register number"><input required value={form.registerNumber} onChange={e=>setForm({...form,registerNumber:e.target.value})}/></Field><Field label="Full name"><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="College email"><input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></Field><Field label="Password (minimum 8 characters)"><input type="password" minLength="8" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></Field><Field label="Department"><select required value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value,courseId:'',classId:'',academicYear:''})}><option value="">Select department</option>{options.departments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Course"><select required value={form.courseId} onChange={e=>setForm({...form,courseId:e.target.value,classId:'',academicYear:''})}><option value="">Select course</option>{courses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Academic year"><select required value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value,classId:''})}><option value="">Select academic year</option>{[...new Set(classes.map(x=>x.academic_year))].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Class / section"><select required value={form.classId} onChange={e=>setForm({...form,classId:e.target.value})}><option value="">Select class</option>{classes.map(x=><option key={x.id} value={x.id}>{x.course_name} · Year {x.year_of_study} · {x.section}</option>)}</select></Field></>:<>{mode==='register'&&<><Field label="Full name"><input name="name" value={form.name} onChange={change} required placeholder="Your full name"/></Field><Field label="Department"><input name="department" value={form.department} onChange={change} required placeholder="e.g. Computer Science"/></Field><Field label="Employee code (optional)"><input name="employeeCode" value={form.employeeCode} onChange={change} placeholder="Staff ID"/></Field>
        <Field label="Password (minimum 8 characters)">
  <input
    name="password"
    type="password"
    value={form.password}
    onChange={change}
    minLength={8}
    required
    placeholder="Create your password"
  />
</Field>

<Field label="Confirm password">
  <input
    name="confirmPassword"
    type="password"
    value={form.confirmPassword}
    onChange={change}
    minLength={8}
    required
    placeholder="Confirm your password"
  />
</Field>
        
        </>}</>} {!studentRegister&&<><Field label="Email address"><input name="email" type="email" value={form.email} onChange={change} required placeholder="you@college.edu"/></Field>{mode==='login'&&<Field label="Password"><input name="password" type="password" value={form.password} onChange={change} required placeholder="Enter your password"/></Field>}</>}{msg&&<div className="notice">{msg}</div>}<button className="btn primary full" disabled={busy}>{busy?'Please wait…':studentRegister?'Submit registration':mode==='login'?'Sign in':'Submit registration'}<ChevronRight size={17}/></button></form><p className="auth-switch">{studentRegister?'Already have an account?':mode==='login'?(studentLogin?"New student?":"Don't have an account?"):'Already registered?'} <button onClick={()=>{if(studentRegister){setStudentRegister(false);setStudentLogin(true);setMode('login')}else if(studentLogin){setStudentRegister(true);setMsg('')}else{setMode(mode==='login'?'register':'login');
        setForm(f => ({
  ...f,
  email: '',
  password: '',
  confirmPassword: ''
}));
        setMsg('')}}}>{studentRegister?'Student sign in':mode==='login'?(studentLogin?'Create student account':'Request staff access'):'Sign in'}</button></p><div className="auth-foot">Student accounts require administrator approval before first login.</div></div></div></div>}



function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function PageHead({eyebrow,title,desc,action}){return <div className="page-head"><div><span className="eyebrow muted">{eyebrow}</span><h1>{title}</h1><p>{desc}</p></div>{action}</div>}
function Stat({label,value,detail,Icon,tone='blue'}){return <div className="stat-card"><div className={'stat-icon '+tone}><Icon size={20}/></div><div className="stat-copy"><span>{label}</span><b>{value??'—'}</b><small>{detail}</small></div></div>}
function Pill({value}){let v=(value||'pending').toLowerCase();return <span className={'pill '+(v==='approved'||v==='accepted'?'green':v==='rejected'||v==='disabled'||v==='cancelled'?'red':v==='reassigned'?'purple':'amber')}><i/>{v}</span>}
function Empty({title,desc}){return <div className="empty"><div className="empty-icon"><ClipboardList/></div><b>{title}</b><p>{desc}</p></div>}
function AdminOverview({setPage}){const[data,setData]=useState(null);useEffect(()=>{api.get('/admin/overview').then(r=>setData(r.data)).catch(()=>{})},[]);return <><PageHead eyebrow="ADMINISTRATION / OVERVIEW" title="Good day, Admin" desc="Here's what's happening across your invigilation workspace." action={<button className="btn secondary" onClick={()=>setPage('import')}><Upload size={16}/> Import timetable</button>}/><div className="stats-grid"><Stat label="Total staff" value={data?.staff?.total||0} detail={`${data?.staff?.approved||0} approved`} Icon={Users}/><Stat label="Pending approvals" value={data?.staff?.pending||0} detail="Awaiting review" Icon={Clock3} tone="amber"/><Stat label="Duty allocations" value={data?.allocations?.total||0} detail={`${data?.allocations?.accepted||0} acknowledged`} Icon={CalendarDays} tone="purple"/><Stat label="Open requests" value={(data?.swapRequests||0)+(data?.reallocationRequests||0)} detail="Needs your attention" Icon={Inbox} tone="green"/></div><div className="section-grid"><div className="panel"><div className="panel-head"><div><h3>Quick actions</h3><p>Common administration tasks</p></div></div><div className="quick-list"><Quick icon={Users} title="Review staff access" desc="Approve or manage staff accounts" onClick={()=>setPage('staff')}/><Quick icon={CalendarDays} title="Manage allocations" desc="Create and review exam duties" onClick={()=>setPage('duties')}/><Quick icon={FileSpreadsheet} title="Upload Excel timetable" desc="Import multiple duties at once" onClick={()=>setPage('import')}/><Quick icon={Inbox} title="Review reallocation requests" desc="Respond to staff requests" onClick={()=>setPage('requests')}/></div></div><div className="panel info-panel"><div className="info-illustration"><ShieldCheck size={30}/></div><span className="eyebrow muted">WORKSPACE TIP</span><h3>Keep every duty in sync.</h3><p>Upload a verified timetable, review pending staff requests and let the system keep swap records consistent.</p><button className="text-btn" onClick={()=>setPage('duties')}>View duty allocations <ChevronRight size={15}/></button></div></div></>}
function Quick({icon:Icon,title,desc,onClick}){return <button className="quick-row" onClick={onClick}><div className="quick-icon"><Icon size={19}/></div><div><b>{title}</b><small>{desc}</small></div><ChevronRight size={17}/></button>}



function StaffManagement() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [msg, setMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: '',
    employeeCode: '',
    password: ''
  });

  const load = () =>
    api.get('/admin/staff')
      .then(r => setRows(r.data))
      .catch(e => setMsg(
        e.response?.data?.message || 'Unable to load staff'
      ));

  useEffect(() => {
    load();
  }, []);

  async function createStaff(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');

    try {
      const r = await api.post('/admin/staff', form);

      setMsg(
        `Staff created successfully. Staff ID: ${r.data.staffId}`
      );

      setForm({
        name: '',
        email: '',
        department: '',
        employeeCode: '',
        password: ''
      });

      setShowAdd(false);
      load();

    } catch (e) {
      setMsg(
        e.response?.data?.message || 'Unable to create staff'
      );
    } finally {
      setBusy(false);
    }
  }

  async function status(id, statusValue) {
    setBusy(true);

    try {
      await api.patch(
        `/admin/staff/${id}/status`,
        { status: statusValue }
      );
      await load();
    } catch (e) {
      alert(e.response?.data?.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  const filtered = rows.filter(x =>
    `${x.name} ${x.email} ${x.department} ${x.approval_status}`
      .toLowerCase()
      .includes(q.toLowerCase())
  );

  return (
    <>
      <PageHead
        eyebrow="PEOPLE / STAFF DIRECTORY"
        title="Staff management"
        desc="Create staff accounts, review registrations and manage teaching staff."
        action={
          <button
            className="btn primary"
            onClick={() => {
              setShowAdd(!showAdd);
              setMsg('');
            }}
          >
            <Plus size={17} />
            Add Staff
          </button>
        }
      />

      {showAdd && (
        <div className="panel form-panel">
          <div className="panel-head">
            <div>
              <h3>Create staff account</h3>
              <p>Admin-created staff accounts are approved immediately.</p>
            </div>

            <button
              className="icon-btn"
              onClick={() => setShowAdd(false)}
            >
              <X />
            </button>
          </div>

          <form className="form-grid" onSubmit={createStaff}>
            <Field label="Full name">
              <input
                required
                value={form.name}
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            </Field>

            <Field label="Email address">
              <input
                required
                type="email"
                value={form.email}
                onChange={e =>
                  setForm({ ...form, email: e.target.value })
                }
              />
            </Field>

            <Field label="Department">
              <input
                required
                value={form.department}
                onChange={e =>
                  setForm({ ...form, department: e.target.value })
                }
              />
            </Field>

            <Field label="Employee code">
              <input
                value={form.employeeCode}
                onChange={e =>
                  setForm({ ...form, employeeCode: e.target.value })
                }
              />
            </Field>

            <Field label="Temporary password (minimum 8 characters)">
              <input
                required
                type="password"
                minLength={8}
                value={form.password}
                onChange={e =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </Field>

            <div className="form-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </button>

              <button
                className="btn primary"
                disabled={busy}
              >
                {busy ? 'Creating...' : 'Create Staff'}
              </button>
            </div>
          </form>
        </div>
      )}

      {msg && <div className="notice">{msg}</div>}

      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            placeholder="Search name, email or department..."
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </div>

        <span className="result-count">
          {filtered.length} staff members
        </span>
      </div>

      <div className="panel table-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>STAFF MEMBER</th>
                <th>DEPARTMENT</th>
                <th>EMPLOYEE CODE</th>
                <th>STATUS</th>
                <th>JOINED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(s => (
                <tr key={s.id}>
                  <td>
                    <div className="person">
                      <div className="avatar">
                        {s.name?.[0]}
                      </div>
                      <div>
                        <b>{s.name}</b>
                        <small>{s.email}</small>
                      </div>
                    </div>
                  </td>

                  <td>{s.department}</td>
                  <td>{s.employee_code || '—'}</td>
                  <td><Pill value={s.approval_status} /></td>
                  <td>
                    {new Date(s.created_at).toLocaleDateString()}
                  </td>

                  <td>
                    <div className="actions">
                      {s.approval_status === 'pending' ? (
                        <>
                          <button
                            className="btn tiny success"
                            disabled={busy}
                            onClick={() => status(s.id, 'approved')}
                          >
                            <Check size={14} /> Approve
                          </button>

                          <button
                            className="btn tiny danger"
                            disabled={busy}
                            onClick={() => status(s.id, 'rejected')}
                          >
                            <X size={14} /> Reject
                          </button>
                        </>
                      ) : s.approval_status === 'approved' ? (
                        <button
                          className="btn tiny danger"
                          disabled={busy}
                          onClick={() => status(s.id, 'disabled')}
                        >
                          Disable
                        </button>
                      ) : (
                        <button
                          className="btn tiny secondary"
                          disabled={busy}
                          onClick={() => status(s.id, 'approved')}
                        >
                          Re-enable
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filtered.length && (
            <Empty
              title="No staff found"
              desc="Create staff accounts or wait for new registrations."
            />
          )}
        </div>
      </div>
    </>
  );
}
const blank={staffId:'',session:'Nov 2026',semester:'',subjectCode:'',subjectName:'',departmentName:'',branchName:'',year:'',examDate:'',className:'',startTime:'',endTime:'',hall:''};
function AdminDuties(){const[rows,setRows]=useState([]),[staff,setStaff]=useState([]),[form,setForm]=useState(blank),[show,setShow]=useState(false),[q,setQ]=useState('');const load=()=>api.get('/admin/allocations').then(r=>setRows(r.data)).catch(()=>{});useEffect(()=>{load();api.get('/admin/staff').then(r=>setStaff(r.data.filter(s=>s.approval_status==='approved'&&s.role==='staff')))},[]);async function submit(e){e.preventDefault();try{await api.post('/admin/allocations',{...form,staffId:Number(form.staffId),semester:Number(form.semester),year:Number(form.year)});setShow(false);setForm(blank);load()}catch(e){alert(e.response?.data?.message||'Could not allocate duty')}}const filtered=rows.filter(a=>(a.staff_name+a.subject_name+a.subject_code+a.class_name).toLowerCase().includes(q.toLowerCase()));return <><PageHead eyebrow="EXAM OPERATIONS / DUTIES" title="Duty allocations" desc="Create, review and track examination invigilation assignments." action={<button className="btn primary" onClick={()=>setShow(!show)}><Plus size={17}/> New allocation</button>}/>{show&&<div className="panel form-panel"><div className="panel-head"><div><h3>Create duty allocation</h3><p>Assign an examination session to an approved staff member.</p></div><button className="icon-btn" onClick={()=>setShow(false)}><X/></button></div><form className="form-grid" onSubmit={submit}><Field label="Assign staff"><select required value={form.staffId} onChange={e=>setForm({...form,staffId:e.target.value})}><option value="">Select approved staff</option>{staff.map(s=><option value={s.id} key={s.id}>{s.name} · {s.department} (#{s.id})</option>)}</select></Field>{[['session','Session'],['semester','Semester'],['subjectCode','Subject code'],['subjectName','Subject name'],['departmentName','Department'],['branchName','Branch'],['year','Year'],['examDate','Exam date'],['className','Class / section'],['startTime','Start time'],['endTime','End time'],['hall','Exam hall']].map(([k,l])=><Field key={k} label={l}><input required={!['startTime','endTime','hall'].includes(k)} type={k==='examDate'?'date':k.includes('Time')?'time':'text'} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={l}/></Field>)}<div className="form-actions"><button type="button" className="btn secondary" onClick={()=>setShow(false)}>Cancel</button><button className="btn primary">Save allocation</button></div></form></div>}<div className="toolbar"><div className="search"><Search size={17}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search staff, subject or class…"/></div><span className="result-count">{filtered.length} allocations</span></div><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>STAFF</th><th>EXAM / SUBJECT</th><th>DATE & TIME</th><th>CLASS</th><th>HALL</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{filtered.map(a=><tr key={a.id}><td><b>{a.staff_name}</b><small className="cell-sub">{a.staff_department}</small></td><td><b>{a.subject_code}</b><small className="cell-sub">{a.subject_name}</small></td><td>{new Date(a.exam_date).toLocaleDateString('en-IN')}<small className="cell-sub">{a.start_time||'Time not set'}{a.end_time?' – '+a.end_time:''}</small></td><td>{a.class_name}</td><td>{a.hall||'—'}</td><td><Pill value={a.status}/></td><td><button className="btn tiny danger" onClick={async()=>{if(confirm('Cancel this allocation?')){try{await api.delete(`/admin/allocations/${a.id}`);load()}catch(e){alert(e.response?.data?.message||'Cancel failed')}}}}>Cancel</button></td></tr>)}</tbody></table>{!filtered.length&&<Empty title="No allocations yet" desc="Create an allocation or import an Excel timetable to get started."/ >}</div></div></>}
function ExcelImport(){const[preview,setPreview]=useState(null),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[result,setResult]=useState('');async function parse(){if(!file)return;setBusy(true);setResult('');const fd=new FormData();fd.append('file',file);try{const r=await api.post('/admin/allocations/import-preview',fd);setPreview(r.data)}catch(e){setResult(e.response?.data?.message||'Could not read workbook')}finally{setBusy(false)}}async function save(){if(!preview?.rows?.length)return;setBusy(true);try{const r=await api.post('/admin/allocations/bulk',{rows:preview.rows});setResult(`${r.data.message}${r.data.errors?.length?'. '+r.data.errors.length+' rows skipped':''}`);setPreview(null);setFile(null)}catch(e){setResult(e.response?.data?.message||'Import failed')}finally{setBusy(false)}}return <><PageHead eyebrow="EXAM OPERATIONS / BULK IMPORT" title="Excel timetable import" desc="Upload the examination timetable, validate every row and publish duties to staff."/><div className="import-layout"><div className="panel upload-panel"><div className="upload-symbol"><FileSpreadsheet size={27}/></div><h3>Upload examination timetable</h3><p>Choose an .xlsx or .xls workbook. The first worksheet will be used.</p><label className="file-drop"><Upload size={21}/><b>{file?file.name:'Choose Excel file'}</b><span>{file?`${(file.size/1024).toFixed(1)} KB`:'Drag and drop is not enabled · Browse files'}</span><input type="file" accept=".xlsx,.xls" onChange={e=>{setFile(e.target.files[0]);setPreview(null)}}/></label><button className="btn primary full" disabled={!file||busy} onClick={parse}>{busy?'Processing…':'Validate spreadsheet'} <ChevronRight size={16}/></button>{result&&<div className="notice">{result}</div>}</div><div className="panel guide-panel"><span className="eyebrow muted">TEMPLATE GUIDE</span><h3>Required Excel columns</h3><p>Use these exact header names in your first worksheet.</p><div className="header-chips">{['session','semester','subjectCode','subjectName','departmentName','branchName','year','examDate','staffId','className'].map(x=><code key={x}>{x}</code>)}</div><div className="guide-note"><b>Optional columns</b><p>startTime, endTime, hall</p></div><button className="text-btn" onClick={()=>{const a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent('session,semester,subjectCode,subjectName,departmentName,branchName,year,examDate,staffId,className,startTime,endTime,hall\nNov 2026,1,CS101,Computer Science,Computer Science,CSE,1,2026-12-10,2,II CSE,09:30,12:30,Hall A');a.download='invigilation-template.csv';a.click()}}>Download sample CSV <ChevronRight size={15}/></button></div></div>{preview&&<div className="panel preview-panel"><div className="panel-head"><div><h3>Import preview</h3><p>Review the rows before creating allocations.</p></div><div className="preview-count"><b>{preview.rows.length}</b><small>Rows detected</small></div></div><div className="notice success-notice">{preview.validCount} rows passed basic validation · {preview.errors.length} validation issues</div>{preview.errors.length>0&&<ul className="error-list">{preview.errors.slice(0,12).map((e,i)=><li key={i}>Row {e.row}: {e.message}</li>)}</ul>}<div className="table-scroll"><table><thead><tr><th>STAFF ID</th><th>SUBJECT</th><th>EXAM DATE</th><th>CLASS</th><th>SESSION</th></tr></thead><tbody>{preview.rows.slice(0,20).map((r,i)=><tr key={i}><td>{r.staffId}</td><td>{r.subjectCode} · {r.subjectName}</td><td>{r.examDate}</td><td>{r.className}</td><td>{r.session}</td></tr>)}</tbody></table></div><div className="form-actions"><button className="btn secondary" onClick={()=>setPreview(null)}>Discard preview</button><button className="btn primary" disabled={busy||!preview.rows.length} onClick={save}>{busy?"Importing…":"Import valid rows"}</button></div></div>}</>}


function AdminRequests(){const[rows,setRows]=useState([]),[staff,setStaff]=useState([]),[note,setNote]=useState({});const load=()=>api.get('/admin/reallocation-requests').then(r=>setRows(r.data)).catch(()=>{});useEffect(()=>{load();api.get('/admin/staff').then(r=>setStaff(r.data.filter(s=>s.approval_status==='approved'&&s.role==='staff')))},[]);async function resolve(id,status){try{await api.patch(`/admin/reallocation-requests/${id}`,{status,adminNote:note[id]||'',newStaffId:note['staff'+id]||null});load()}catch(e){alert(e.response?.data?.message||'Unable to resolve request')}}return <><PageHead eyebrow="STAFF SUPPORT / REQUESTS" title="Reallocation requests" desc="Review staff requests to be reassigned from an examination duty."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>REQUESTED BY</th><th>EXAM DUTY</th><th>REASON</th><th>STATUS</th><th>ADMIN RESPONSE</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><b>{r.staff_name}</b><small className="cell-sub">{r.staff_email}</small></td><td><b>{r.subject_code} · {r.subject_name}</b><small className="cell-sub">{r.exam_date} · {r.hall||'Hall not set'}</small></td><td>{r.reason}</td><td><Pill value={r.status}/></td><td>{r.status==='pending'?<div className="resolve-box"><select value={note['staff'+r.id]||''} onChange={e=>setNote({...note,['staff'+r.id]:e.target.value})}><option value="">Choose replacement (for approval)</option>{staff.filter(s=>s.id!==r.staff_id).map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select><input placeholder="Admin note (optional)" value={note[r.id]||''} onChange={e=>setNote({...note,[r.id]:e.target.value})}/><div className="actions"><button className="btn tiny success" disabled={!note['staff'+r.id]} onClick={()=>resolve(r.id,'approved')}>Approve & reassign</button><button className="btn tiny danger" onClick={()=>resolve(r.id,'rejected')}>Reject</button></div></div>:r.admin_note||'—'}</td></tr>)}</tbody></table>{!rows.length&&<Empty title="All caught up" desc="Staff reallocation requests will appear here."/ >}</div></div></>}

function StaffAvailability(){const[rows,setRows]=useState([]),[day,setDay]=useState('Monday'),[period,setPeriod]=useState('1'),[subjectName,setSubjectName]=useState(''),[edit,setEdit]=useState(null);const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];const periods=[1,2,3,4,5,6,7];const load=()=>api.get('/staff/timetable').then(r=>setRows(r.data)).catch(()=>{});useEffect(() => { load(); }, []);async function save(e){e.preventDefault();try{const body={day,period:Number(period),subjectName};if(edit)await api.put(`/staff/timetable/${edit}`,body);else await api.post('/staff/timetable',body);setEdit(null);setSubjectName('');setDay('Monday');setPeriod('1');load()}catch(e){alert(e.response?.data?.message||'Could not save. Check whether this period already exists.')}}async function remove(id){if(!confirm('Delete this timetable entry?'))return;try{await api.delete(`/staff/timetable/${id}`);load()}catch(e){alert(e.response?.data?.message||'Delete failed')}}return <><PageHead eyebrow="MY WORKSPACE / TEACHING SCHEDULE" title="My availability" desc="Maintain your weekly teaching timetable so duty planning can take your schedule into account."/><div className="panel form-panel"><div className="panel-head"><div><h3>{edit?'Edit timetable entry':'Add timetable entry'}</h3><p>One subject can be recorded for each day and period.</p></div></div><form className="form-grid" onSubmit={save}><Field label="Day"><select value={day} onChange={e=>setDay(e.target.value)}>{days.map(d=><option key={d}>{d}</option>)}</select></Field><Field label="Period"><select value={period} onChange={e=>setPeriod(e.target.value)}>{periods.map(n=><option key={n}>{n}</option>)}</select></Field><Field label="Subject name"><input value={subjectName} onChange={e=>setSubjectName(e.target.value)} required placeholder="Enter subject name"/></Field><div className="form-actions"><button type="button" className="btn secondary" onClick={()=>{setEdit(null);setSubjectName('')}}>Clear</button><button className="btn primary">{edit?'Update entry':'Add entry'}</button></div></form></div><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>DAY</th><th>PERIOD</th><th>SUBJECT</th><th>ACTION</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{x.day}</td><td>{x.period}</td><td>{x.subject_name}</td><td><div className="actions"><button className="btn tiny secondary" onClick={()=>{setEdit(x.id);setDay(x.day);setPeriod(String(x.period));setSubjectName(x.subject_name)}}>Edit</button><button className="btn tiny danger" onClick={()=>remove(x.id)}>Delete</button></div></td></tr>)}</tbody></table>{!rows.length&&<Empty title="No timetable entries" desc="Add your weekly teaching schedule here."/ >}</div></div></>}

function StaffDuties(){const[rows,setRows]=useState([]),[modal,setModal]=useState(null),[reason,setReason]=useState(''),[busy,setBusy]=useState(false);const load=()=>api.get('/staff/allocations').then(r=>setRows(r.data)).catch(()=>{});useEffect(() => { load(); }, []);async function accept(id){try{await api.patch(`/staff/allocations/${id}/accept`);load()}catch(e){alert(e.response?.data?.message||'Unable to acknowledge duty')}}async function request(){if(!reason.trim())return;setBusy(true);try{await api.post(`/staff/allocations/${modal.id}/reallocation-request`,{reason});setModal(null);setReason('');alert('Request sent to administrator')}catch(e){alert(e.response?.data?.message||'Request failed')}finally{setBusy(false)}}const upcoming=rows.filter(a=>new Date(a.exam_date)>=new Date(new Date().toDateString()));return <><PageHead eyebrow="MY WORKSPACE / DUTY SCHEDULE" title="My invigilation duties" desc="Review your assigned examination sessions and manage any changes."/><div className="stats-grid three"><Stat label="Total duties" value={rows.length} detail="All assigned sessions" Icon={CalendarDays}/><Stat label="Upcoming" value={upcoming.length} detail="Scheduled from today" Icon={Clock3} tone="amber"/><Stat label="Acknowledged" value={rows.filter(x=>x.status==='accepted').length} detail="Confirmed duties" Icon={Check} tone="green"/></div><div className="duty-list">{rows.map(a=><div className="duty-card" key={a.id}><div className="date-block"><b>{new Date(a.exam_date).toLocaleDateString('en-IN',{day:'2-digit'})}</b><span>{new Date(a.exam_date).toLocaleDateString('en-IN',{month:'short',year:'numeric'})}</span></div><div className="duty-main"><div className="duty-top"><span className="eyebrow muted">{a.session} · SEMESTER {a.semester}</span><Pill value={a.status}/></div><h3>{a.subject_name}</h3><p>{a.subject_code} <span>•</span> {a.department_name} · {a.branch_name}</p><div className="duty-meta"><span><BookOpen size={14}/>{a.class_name}</span><span><Building2 size={14}/>{a.hall||'Hall to be announced'}</span><span><Clock3 size={14}/>{a.start_time||'Time TBA'}{a.end_time?' – '+a.end_time:''}</span></div></div><div className="duty-actions">{a.status==='pending'&&<button className="btn tiny success" onClick={()=>accept(a.id)}><Check size={14}/> Acknowledge</button>}<button className="btn tiny secondary" onClick={()=>setModal(a)}>Request change</button></div></div>)}{!rows.length&&<div className="panel"><Empty title="No duties assigned" desc="Your administrator will publish your invigilation schedule here."/></div>}</div>{modal&&<Modal title="Request duty reallocation" close={()=>setModal(null)}><p className="modal-desc">Tell the administrator why you need this duty reassigned: <b>{modal.subject_code}</b> on {modal.exam_date}.</p><Field label="Reason for request"><textarea rows="4" value={reason} onChange={e=>setReason(e.target.value)} placeholder="Explain your reason…"/></Field><div className="form-actions"><button className="btn secondary" onClick={()=>setModal(null)}>Cancel</button><button className="btn primary" disabled={busy||!reason.trim()} onClick={request}>{busy?'Sending…':'Send request'}</button></div></Modal>}</>}
function SwapFinder(){const[rows,setRows]=useState([]),[duty,setDuty]=useState(''),[targets,setTargets]=useState([]),[message,setMessage]=useState(''),[myDuties,setMyDuties]=useState([]),[busy,setBusy]=useState(false),[all,setAll]=useState(false);useEffect(()=>{api.get('/staff/allocations').then(r=>setMyDuties(r.data))},[]);async function load(id){setDuty(id);setTargets([]);try{const r=await api.get(`/staff/colleagues/${id}`);setRows(r.data)}catch(e){alert(e.response?.data?.message||'Could not find matching staff')}}function toggle(id){setTargets(x=>x.includes(id)?x.filter(v=>v!==id):[...x,id])}async function send(){setBusy(true);try{const r=await api.post('/staff/swap-requests',{allocationId:Number(duty),targetStaffIds:targets,message});alert(r.data.message);setTargets([]);setMessage('')}catch(e){alert(e.response?.data?.message||'Could not send requests')}finally{setBusy(false)}}const selected=myDuties.find(a=>String(a.id)===duty);return <><PageHead eyebrow="DUTY CHANGES / STAFF SWAP" title="Find a duty swap" desc="Send a swap request to one colleague or multiple colleagues. The swap is completed only after a recipient accepts."/><div className="swap-layout"><div className="panel swap-form"><span className="eyebrow muted">STEP 01</span><h3>Select your duty</h3><p>Choose the invigilation duty you want to swap.</p><Field label="Your assigned duty"><select value={duty} onChange={e=>load(e.target.value)}><option value="">Choose a duty…</option>{myDuties.map(a=><option value={a.id} key={a.id}>{a.subject_code} · {a.subject_name} — {a.exam_date} ({a.start_time||'time TBA'})</option>)}</select></Field>{selected&&<div className="selected-duty"><b>{selected.subject_name}</b><span>{selected.exam_date} · {selected.hall||'Hall TBA'}</span></div>}<span className="eyebrow muted step-two">STEP 02</span><h3>Choose colleagues</h3><p>Only staff with a matching date and time slot can be requested.</p>{duty&&<><div className="select-all"><label><input type="checkbox" checked={rows.length>0&&targets.length===rows.length} onChange={e=>setTargets(e.target.checked?rows.map(x=>x.id):[])}/> Select all available staff</label><span>{targets.length} selected</span></div><div className="colleague-list">{rows.filter(s=>s.allocationId).map(s=><label className="colleague" key={s.id}><input type="checkbox" checked={targets.includes(s.id)} onChange={()=>toggle(s.id)}/><div className="avatar">{s.name[0]}</div><div><b>{s.name}</b><small>{s.department}</small></div><span className="match-tag">{s.allocationId?'Matching duty':'No matching duty'}</span></label>)}</div>{!rows.some(s=>s.allocationId)&&<Empty title="No matching colleagues" desc="No approved colleague has a duty in the same time slot."/ >}</>}<Field label="Message (optional)"><textarea rows="3" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Add a short note to your colleague…"/></Field><button className="btn primary full" disabled={!duty||!targets.length||busy} onClick={send}><Send size={16}/>{busy?'Sending requests…':`Send to ${targets.length||'selected'} colleague(s)`}</button></div><div className="panel swap-side"><div className="swap-side-icon"><ArrowLeftRight size={25}/></div><h3>How staff swapping works</h3><ol className="steps"><li><b>Select your duty</b><span>Choose the allocation you want to exchange.</span></li><li><b>Choose one or more colleagues</b><span>Requests go only to colleagues with a matching duty time.</span></li><li><b>Wait for acceptance</b><span>The first valid acceptance completes the swap. Other requests are cancelled.</span></li></ol><div className="notice">Both staff members' allocations are updated together after acceptance.</div></div></div></>}


function SwapInbox(){const[rows,setRows]=useState([]);const load=()=>api.get('/staff/swap-requests/inbox').then(r=>setRows(r.data)).catch(()=>{});useEffect(() => { load(); }, []);async function respond(id,decision){try{const r=await api.patch(`/staff/swap-requests/${id}/respond`,{decision});alert(r.data.message);load()}catch(e){alert(e.response?.data?.message||'Unable to respond')}}return <><PageHead eyebrow="DUTY CHANGES / INCOMING" title="Swap requests" desc="Review requests from colleagues and accept or decline a duty exchange."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>REQUESTED BY</th><th>THEIR DUTY</th><th>YOUR MATCHING DUTY</th><th>MESSAGE</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><b>{r.requester_name}</b><small className="cell-sub">{r.requester_email}</small></td><td><b>{r.requester_subject}</b><small className="cell-sub">{r.exam_date} · {r.requester_hall||'Hall TBA'}</small></td><td><b>{r.target_subject||'Duty'}</b><small className="cell-sub">{r.target_hall||'Hall TBA'}</small></td><td>{r.message||'—'}</td><td><Pill value={r.status}/></td><td>{r.status==='pending'?<div className="actions"><button className="btn tiny success" onClick={()=>respond(r.id,'accepted')}><Check size={13}/> Accept swap</button><button className="btn tiny danger" onClick={()=>respond(r.id,'rejected')}>Decline</button></div>:'—'}</td></tr>)}</tbody></table>{!rows.length&&<Empty title="No incoming requests" desc="When a colleague sends you a duty swap request, it will appear here."/ >}</div></div></>}
function AcademicManagement(){
 const [catalog,setCatalog]=useState({departments:[],courses:[],classes:[],subjects:[],staff:[],rooms:[],periods:[]});
 const [rows,setRows]=useState([]),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
 const [form,setForm]=useState({classId:'',subjectId:'',facultyId:'',confirmPassword:'',roomId:'',weekday:'Monday',periodId:'',academicYear:new Date().getFullYear()+'-'+(new Date().getFullYear()+1)});
 const [master,setMaster]=useState({kind:'department',name:'',code:'',departmentId:'',courseId:'',academicYear:new Date().getFullYear()+'-'+(new Date().getFullYear()+1),yearOfStudy:1,section:'A',semester:1,roomCode:'',periodNumber:1,label:'Period 1',startTime:'09:00',endTime:'09:50'});
 async function load(){try{const [c,t]=await Promise.all([api.get('/academic/catalog'),api.get('/academic/timetable')]);setCatalog(c.data);setRows(t.data);if(!form.classId&&c.data.classes[0])setForm(x=>({...x,classId:String(c.data.classes[0].id)}));if(!form.subjectId&&c.data.subjects[0])setForm(x=>({...x,subjectId:String(c.data.subjects[0].id)}));if(!form.facultyId&&c.data.staff[0])setForm(x=>({...x,facultyId:String(c.data.staff[0].id)}));if(!form.periodId&&c.data.periods[0])setForm(x=>({...x,periodId:String(c.data.periods[0].id)}));}catch(e){setMsg(e.response?.data?.message||'Could not load academic setup. Run database/schema.sql first.')}}
 useEffect(()=>{load()},[]);
 async function addEntry(e){e.preventDefault();setBusy(true);setMsg('');try{await api.post('/academic/timetable',form);setMsg('Timetable entry saved as draft.');await load()}catch(e){setMsg(e.response?.data?.message||'Unable to save timetable entry')}finally{setBusy(false)}}
 async function addMaster(e){e.preventDefault();setBusy(true);setMsg('');try{const body={...master};if(master.kind==='department')body.name=master.name;await api.post('/academic/catalog/'+master.kind,body);setMsg('Academic setup saved.');await load()}catch(e){setMsg(e.response?.data?.message||'Unable to save setup')}finally{setBusy(false)}}
 async function importExcel(e){const file=e.target.files?.[0];if(!file)return;const data=new FormData();data.append('file',file);setBusy(true);try{const r=await api.post('/academic/timetable/import',data,{headers:{'Content-Type':'multipart/form-data'}});setMsg(`${r.data.message}. ${r.data.errors?.length||0} row(s) skipped.`);await load()}catch(e){setMsg(e.response?.data?.message||'Excel import failed')}finally{setBusy(false);e.target.value=''}}
 async function publish(){if(!confirm('Publish all timetable entries for '+form.academicYear+'? Students and faculty will be able to view them.'))return;try{const r=await api.patch('/academic/timetable/publish',{academicYear:form.academicYear});setMsg(r.data.message);await load()}catch(e){setMsg(e.response?.data?.message||'Publish failed')}}
 async function remove(id){if(!confirm('Delete this timetable entry?'))return;try{await api.delete('/academic/timetable/'+id);await load()}catch(e){setMsg(e.response?.data?.message||'Delete failed')}}
 const set=(k,v)=>setForm(x=>({...x,[k]:v}));
 return <><PageHead eyebrow="ACADEMIC MANAGEMENT" title="Academic timetable" desc="Create weekly class schedules manually or import them from Excel, then publish them to authorized faculty."/><div className="section-grid"><div className="panel"><div className="panel-head"><div><h3>Create timetable entry</h3><p>Assign one class, subject, faculty member and room to a period.</p></div></div><form onSubmit={addEntry}><div className="form-grid"><Field label="Class / section"><select required value={form.classId} onChange={e=>set('classId',e.target.value)}><option value="">Select class</option>{catalog.classes.map(x=><option key={x.id} value={x.id}>{x.department_name} · {x.course_name} · Year {x.year_of_study} {x.section} ({x.academic_year})</option>)}</select></Field><Field label="Subject"><select required value={form.subjectId} onChange={e=>set('subjectId',e.target.value)}><option value="">Select subject</option>{catalog.subjects.map(x=><option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select></Field><Field label="Faculty"><select required value={form.facultyId} onChange={e=>set('facultyId',e.target.value)}><option value="">Select faculty</option>{catalog.staff.map(x=><option key={x.id} value={x.id}>{x.name} · {x.department}</option>)}</select></Field><Field label="Classroom / lab"><select value={form.roomId} onChange={e=>set('roomId',e.target.value)}><option value="">Not assigned</option>{catalog.rooms.map(x=><option key={x.id} value={x.id}>{x.room_code} ({x.room_type})</option>)}</select></Field><Field label="Weekday"><select value={form.weekday} onChange={e=>set('weekday',e.target.value)}>{['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Period"><select required value={form.periodId} onChange={e=>set('periodId',e.target.value)}><option value="">Select period</option>{catalog.periods.map(x=><option key={x.id} value={x.id}>{x.label} · {String(x.start_time).slice(0,5)}–{String(x.end_time).slice(0,5)}</option>)}</select></Field><Field label="Academic year"><input required value={form.academicYear} onChange={e=>set('academicYear',e.target.value)} placeholder="2026-2027"/></Field></div>{msg&&<div className="notice">{msg}</div>}<button className="btn primary" disabled={busy||!catalog.classes.length||!catalog.subjects.length||!catalog.staff.length||!catalog.periods.length}>{busy?'Saving…':'Add timetable entry'}</button></form></div><div className="panel"><div className="panel-head"><div><h3>Import and publish</h3><p>Excel upload and timetable publishing.</p></div><FileSpreadsheet/></div><p className="sub">Excel columns: classId, subjectId, facultyId, roomId, weekday, periodId, academicYear. Use numeric IDs from the setup tables.</p><label className="btn secondary full"><Upload size={16}/> Upload academic Excel<input type="file" accept=".xlsx,.xls" onChange={importExcel} hidden/></label><button className="btn primary full" style={{marginTop:12}} onClick={publish}>Publish {form.academicYear} timetable</button><div className="notice" style={{marginTop:14}}>Publishing makes the schedule visible to the assigned faculty members. Conflict checks run during manual and Excel entry.</div></div></div>
 <div className="panel" style={{marginTop:20}}><div className="panel-head"><div><h3>Academic setup</h3><p>Create the master records used by timetable entries.</p></div></div><form onSubmit={addMaster}><div className="form-grid"><Field label="Record type"><select value={master.kind} onChange={e=>setMaster(x=>({...x,kind:e.target.value}))}><option value="department">Department</option><option value="course">Course</option><option value="class">Class / section</option><option value="subject">Subject</option><option value="room">Classroom / lab</option><option value="period">Period</option></select></Field>{master.kind==='department'&&<><Field label="Department name"><input required value={master.name} onChange={e=>setMaster(x=>({...x,name:e.target.value}))}/></Field><Field label="Department code"><input value={master.code} onChange={e=>setMaster(x=>({...x,code:e.target.value}))}/></Field></>}{master.kind==='course'&&<><Field label="Department"><select value={master.departmentId} onChange={e=>setMaster(x=>({...x,departmentId:e.target.value}))}><option value="">Select</option>{catalog.departments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Course name"><input required value={master.name} onChange={e=>setMaster(x=>({...x,name:e.target.value}))} placeholder="MCA"/></Field><Field label="Course code"><input value={master.code} onChange={e=>setMaster(x=>({...x,code:e.target.value}))}/></Field></>}{master.kind==='class'&&<><Field label="Course"><select value={master.courseId} onChange={e=>setMaster(x=>({...x,courseId:e.target.value}))}><option value="">Select</option>{catalog.courses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Academic year"><input value={master.academicYear} onChange={e=>setMaster(x=>({...x,academicYear:e.target.value}))}/></Field><Field label="Year of study"><input type="number" min="1" max="6" value={master.yearOfStudy} onChange={e=>setMaster(x=>({...x,yearOfStudy:Number(e.target.value)}))}/></Field><Field label="Section"><input value={master.section} onChange={e=>setMaster(x=>({...x,section:e.target.value}))}/></Field></>}{master.kind==='subject'&&<><Field label="Course"><select value={master.courseId} onChange={e=>setMaster(x=>({...x,courseId:e.target.value}))}><option value="">Select</option>{catalog.courses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Subject code"><input value={master.code} onChange={e=>setMaster(x=>({...x,code:e.target.value}))}/></Field><Field label="Subject name"><input value={master.name} onChange={e=>setMaster(x=>({...x,name:e.target.value}))}/></Field></>}{master.kind==='room'&&<><Field label="Room code"><input value={master.roomCode} onChange={e=>setMaster(x=>({...x,roomCode:e.target.value}))}/></Field><Field label="Room type"><select value={master.roomType||'classroom'} onChange={e=>setMaster(x=>({...x,roomType:e.target.value}))}><option value="classroom">Classroom</option><option value="laboratory">Laboratory</option><option value="auditorium">Auditorium</option></select></Field></>}{master.kind==='period'&&<><Field label="Period number"><input type="number" min="1" max="15" value={master.periodNumber} onChange={e=>setMaster(x=>({...x,periodNumber:Number(e.target.value)}))}/></Field><Field label="Label"><input value={master.label} onChange={e=>setMaster(x=>({...x,label:e.target.value}))}/></Field><Field label="Start time"><input type="time" value={master.startTime} onChange={e=>setMaster(x=>({...x,startTime:e.target.value}))}/></Field><Field label="End time"><input type="time" value={master.endTime} onChange={e=>setMaster(x=>({...x,endTime:e.target.value}))}/></Field></>}</div><button className="btn secondary" style={{marginTop:12}} disabled={busy}>Save setup record</button></form></div>
 <div className="panel table-panel" style={{marginTop:20}}><div className="panel-head"><div><h3>Timetable entries</h3><p>{rows.length} scheduled period(s) across all classes.</p></div></div><div className="table-scroll"><table><thead><tr><th>DAY / PERIOD</th><th>CLASS</th><th>SUBJECT</th><th>FACULTY</th><th>ROOM</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td><b>{x.weekday}</b><small className="cell-sub">{x.period_label} · {String(x.start_time).slice(0,5)}</small></td><td>{x.course_name} · Y{x.year_of_study}{x.section}</td><td><b>{x.subject_code}</b><small className="cell-sub">{x.subject_name}</small></td><td>{x.faculty_name}</td><td>{x.room_code||'—'}</td><td><Pill value={x.status}/></td><td><button className="btn tiny danger" onClick={()=>remove(x.id)}>Delete</button></td></tr>)}</tbody></table>{!rows.length&&<Empty title="No academic timetable entries" desc="Create your academic setup, then add a timetable manually or upload Excel."/>}</div></div></>}
function FacultyTimetable(){const [rows,setRows]=useState([]);const [error,setError]=useState('');useEffect(()=>{api.get('/academic/faculty/my-timetable').then(r=>setRows(r.data)).catch(e=>setError(e.response?.data?.message||'Unable to load timetable'))},[]);return <><PageHead eyebrow="FACULTY / ACADEMIC SCHEDULE" title="My class timetable" desc="Your published teaching schedule for the week."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>DAY</th><th>PERIOD</th><th>CLASS</th><th>SUBJECT</th><th>ROOM</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td><b>{x.weekday}</b></td><td>{x.period_label}<small className="cell-sub">{String(x.start_time).slice(0,5)}–{String(x.end_time).slice(0,5)}</small></td><td>{x.course_name} · Year {x.year_of_study} {x.section}</td><td><b>{x.subject_name}</b><small className="cell-sub">{x.subject_code}</small></td><td>{x.room_code||'—'}</td></tr>)}</tbody></table>{error&&<div className="notice">{error}</div>}{!rows.length&&!error&&<Empty title="No published classes" desc="Your admin has not published your academic timetable yet."/>}</div></div></>}
function StudentDashboard({setPage}){const [profile,setProfile]=useState(null),[rows,setRows]=useState([]),[exams,setExams]=useState([]);useEffect(()=>{api.get('/student/me').then(r=>setProfile(r.data)).catch(()=>{});api.get('/student/timetable').then(r=>setRows(r.data)).catch(()=>{});api.get('/student/exams').then(r=>setExams(r.data)).catch(()=>{})},[]);const today=new Date().toLocaleDateString('en-US',{weekday:'long'});const todays=rows.filter(x=>x.weekday===today);return <><PageHead eyebrow="STUDENT PORTAL / OVERVIEW" title={`Welcome, ${profile?.name||'Student'}`} desc={`${profile?.course_name||''} · Year ${profile?.year_of_study||''} ${profile?.section||''} · ${profile?.register_number||''}`}/><div className="stats-grid"><Stat label="Today's periods" value={todays.length} detail="Published class schedule" Icon={CalendarDays}/><Stat label="Upcoming exams" value={exams.filter(x=>new Date(x.exam_date+'T00:00:00')>=new Date(new Date().toDateString())).length} detail="Your class only" Icon={ClipboardList} tone="purple"/><Stat label="Weekly periods" value={rows.length} detail="Published timetable" Icon={BookOpen} tone="green"/></div><div className="section-grid"><div className="panel table-panel"><div className="panel-head"><div><h3>Today's classes</h3><p>{today}</p></div><button className="text-btn" onClick={()=>setPage('studentToday')}>View all <ChevronRight size={15}/></button></div>{todays.length?todays.map(x=><div className="quick-item" key={x.id}><div className="quick-icon"><BookOpen size={18}/></div><div className="quick-copy"><b>{x.period_label} · {x.subject_name}</b><small>{String(x.start_time).slice(0,5)}–{String(x.end_time).slice(0,5)} · {x.faculty_name} · {x.room_code||'Room not assigned'}</small></div></div>):<Empty title="No classes scheduled today" desc="There are no published periods for your class today."/>}</div><div className="panel"><div className="panel-head"><div><h3>Upcoming examinations</h3><p>Published examinations for your class</p></div></div>{exams.slice(0,4).map(x=><div className="quick-item" key={x.id}><div className="quick-icon"><CalendarCheck size={18}/></div><div className="quick-copy"><b>{x.subject_name}</b><small>{new Date(x.exam_date).toLocaleDateString()} · {x.session} · {x.venue||'Venue pending'}</small></div></div>)}{!exams.length&&<Empty title="No exams published" desc="Your examination schedule will appear here."/>}</div></div></>}
function StudentTimetable({mode}){const [rows,setRows]=useState([]);const [day,setDay]=useState(new Date().toLocaleDateString('en-US',{weekday:'long'}));useEffect(()=>{api.get('/student/timetable').then(r=>setRows(r.data)).catch(()=>{})},[]);const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];const visible=mode==='today'?rows.filter(x=>x.weekday===day):rows;return <><PageHead eyebrow="STUDENT / ACADEMIC TIMETABLE" title={mode==='today'?"Today's timetable":"Weekly timetable"} desc="Your published class periods, faculty and classrooms."/><div className="panel"><div className="panel-head"><div><h3>{mode==='today'?day:'Class schedule'}</h3><p>Faculty details shown here apply only to regular teaching periods.</p></div>{mode==='today'&&<select value={day} onChange={e=>setDay(e.target.value)}>{days.map(d=><option key={d}>{d}</option>)}</select>}</div><div className="table-scroll"><table><thead><tr><th>DAY</th><th>PERIOD</th><th>SUBJECT</th><th>FACULTY</th><th>ROOM</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td>{x.weekday}</td><td>{x.period_label}<small className="cell-sub">{String(x.start_time).slice(0,5)}–{String(x.end_time).slice(0,5)}</small></td><td><b>{x.subject_name}</b><small className="cell-sub">{x.subject_code}</small></td><td>{x.faculty_name}</td><td>{x.room_code||'—'}</td></tr>)}</tbody></table>{!visible.length&&<Empty title="No published periods" desc="Your class timetable has not been published for this selection."/>}</div></div></>}
function StudentExams(){const [rows,setRows]=useState([]);useEffect(()=>{api.get('/student/exams').then(r=>setRows(r.data)).catch(()=>{})},[]);return <><PageHead eyebrow="STUDENT / EXAMINATIONS" title="Exam timetable" desc="Only examination schedules published for your class are displayed."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>DATE</th><th>EXAMINATION</th><th>SUBJECT</th><th>SESSION / TIME</th><th>VENUE</th><th>INSTRUCTIONS</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{new Date(x.exam_date).toLocaleDateString()}</td><td>{x.exam_name}</td><td><b>{x.subject_name}</b><small className="cell-sub">{x.subject_code}</small></td><td>{x.session}<small className="cell-sub">{x.start_time?String(x.start_time).slice(0,5)+'–'+String(x.end_time).slice(0,5):''}</small></td><td>{x.venue||'To be announced'}</td><td>{x.instructions||'—'}</td></tr>)}</tbody></table>{!rows.length&&<Empty title="No exam timetable published" desc="Your class examination schedule will appear here after the admin publishes it."/>}</div></div></>}
function StudentAnnouncements(){const [rows,setRows]=useState([]);useEffect(()=>{api.get('/student/announcements').then(r=>setRows(r.data)).catch(()=>{})},[]);return <><PageHead eyebrow="STUDENT / UPDATES" title="Announcements" desc="College notices and updates for your class."/>{rows.length?rows.map(x=><div className="panel" style={{marginBottom:14}} key={x.id}><h3>{x.title}</h3><p>{x.body}</p><small>{new Date(x.created_at).toLocaleString()}</small></div>):<div className="panel"><Empty title="No announcements" desc="New notices will appear here."/></div>}</>}
function StudentFacultyAvailability(){const[rows,setRows]=useState([]),[err,setErr]=useState('');useEffect(()=>{api.get('/student/faculty-availability').then(r=>setRows(r.data)).catch(e=>setErr(e.response?.data?.message||'Unable to load faculty availability'))},[]);const label={available:'Available',unavailable:'Unavailable',on_leave:'On leave'};return <><PageHead eyebrow="STUDENT PORTAL / FACULTY" title="Faculty availability" desc="Availability of faculty members assigned to your published class timetable."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>FACULTY</th><th>DEPARTMENT</th><th>STATUS</th><th>NOTE</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td><b>{x.name}</b></td><td>{x.department}</td><td><Pill value={label[x.availability]||'Available'}/></td><td>{x.note||'—'}</td></tr>)}</tbody></table>{err&&<div className="notice">{err}</div>}{!rows.length&&!err&&<Empty title="No faculty listed" desc="Faculty availability will appear when your class timetable is published."/>}</div></div></>}
function StudentTests(){const[rows,setRows]=useState([]),[err,setErr]=useState('');useEffect(()=>{api.get('/student/tests').then(r=>setRows(r.data)).catch(e=>setErr(e.response?.data?.message||'Unable to load assessments'))},[]);const names={internal_test:'Internal test',internal_exam:'Internal examination',semester_exam:'Semester examination'};return <><PageHead eyebrow="STUDENT PORTAL / ASSESSMENTS" title="Tests & examinations" desc="Internal tests, internal examinations and semester assessments for your class."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>DATE</th><th>TYPE</th><th>SUBJECT</th><th>TIME</th><th>MARKS</th><th>VENUE</th><th>FACULTY</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{new Date(x.test_date).toLocaleDateString()}</td><td>{names[x.test_type]||x.test_type}<small className="cell-sub">{x.title}</small></td><td><b>{x.subject_name}</b><small className="cell-sub">{x.subject_code}</small></td><td>{x.start_time?String(x.start_time).slice(0,5):'TBA'}{x.end_time?' – '+String(x.end_time).slice(0,5):''}</td><td>{x.max_marks??'—'}</td><td>{x.venue||'TBA'}</td><td>{x.faculty_name}</td></tr>)}</tbody></table>{err&&<div className="notice">{err}</div>}{!rows.length&&!err&&<Empty title="No assessments published" desc="Your faculty members have not published any tests for your class yet."/>}</div></div></>}
function StaffAssessments(){const[rows,setRows]=useState([]),[opts,setOpts]=useState([]),[f,setF]=useState({classId:'',subjectId:'',testType:'internal_test',title:'',testDate:'',startTime:'',endTime:'',maxMarks:'',venue:'',instructions:''}),[msg,setMsg]=useState('');const load=()=>api.get('/staff/tests').then(r=>setRows(r.data));useEffect(()=>{load();api.get('/academic/faculty/my-timetable').then(r=>{const m=new Map();r.data.forEach(x=>m.set(`${x.class_id}-${x.subject_id}`,{classId:x.class_id,subjectId:x.subject_id,label:`${x.course_name} · Year ${x.year_of_study} ${x.section} — ${x.subject_code} ${x.subject_name}`}));setOpts([...m.values()])}).catch(()=>{})},[]);async function save(e){e.preventDefault();try{await api.post('/staff/tests',f);setMsg('Assessment saved as draft. Publish it when ready.');setF({...f,title:'',testDate:'',startTime:'',endTime:'',maxMarks:'',venue:'',instructions:''});load()}catch(e){setMsg(e.response?.data?.message||'Unable to save assessment')}}return <><PageHead eyebrow="FACULTY / ASSESSMENTS" title="Create tests for your subjects" desc="You can create assessments only for classes and subjects assigned to you."/><div className="panel"><h3>New assessment</h3><form onSubmit={save}><div className="form-grid"><Field label="Assigned class and subject"><select required value={`${f.classId}-${f.subjectId}`} onChange={e=>{const x=opts.find(o=>`${o.classId}-${o.subjectId}`===e.target.value);setF({...f,classId:x?.classId||'',subjectId:x?.subjectId||''})}}><option value="">Select your assigned subject</option>{opts.map(x=><option key={`${x.classId}-${x.subjectId}`} value={`${x.classId}-${x.subjectId}`}>{x.label}</option>)}</select></Field><Field label="Assessment type"><select value={f.testType} onChange={e=>setF({...f,testType:e.target.value})}><option value="internal_test">Internal test</option><option value="internal_exam">Internal examination</option><option value="semester_exam">Semester examination</option></select></Field><Field label="Title"><input required value={f.title} onChange={e=>setF({...f,title:e.target.value})} placeholder="e.g. Internal Test 1"/></Field><Field label="Date"><input required type="date" value={f.testDate} onChange={e=>setF({...f,testDate:e.target.value})}/></Field><Field label="Start time"><input type="time" value={f.startTime} onChange={e=>setF({...f,startTime:e.target.value})}/></Field><Field label="End time"><input type="time" value={f.endTime} onChange={e=>setF({...f,endTime:e.target.value})}/></Field><Field label="Maximum marks"><input type="number" min="0" step="0.5" value={f.maxMarks} onChange={e=>setF({...f,maxMarks:e.target.value})}/></Field><Field label="Venue"><input value={f.venue} onChange={e=>setF({...f,venue:e.target.value})}/></Field><Field label="Instructions"><input value={f.instructions} onChange={e=>setF({...f,instructions:e.target.value})}/></Field></div>{msg&&<div className="notice">{msg}</div>}<button className="btn primary" style={{marginTop:12}} disabled={!opts.length}>Save assessment</button></form></div><div className="panel table-panel" style={{marginTop:20}}><div className="panel-head"><h3>Your assessments</h3></div><div className="table-scroll"><table><thead><tr><th>DATE</th><th>CLASS</th><th>SUBJECT</th><th>TYPE</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{new Date(x.test_date).toLocaleDateString()}</td><td>{x.course_name} · Y{x.year_of_study}{x.section}</td><td>{x.subject_name}</td><td>{x.test_type.replaceAll('_',' ')}</td><td>{x.status}</td><td>{x.status==='draft'&&<button className="btn tiny primary" onClick={async()=>{await api.patch(`/staff/tests/${x.id}/publish`);load()}}>Publish</button>}</td></tr>)}</tbody></table>{!rows.length&&<Empty title="No assessments created" desc="Create an assessment for one of your assigned subjects."/>}</div></div></>}



function StaffAvailabilityStatus() {
  const [f, setF] = useState({
    availability: 'available',
    note: ''
  });

  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/staff/availability/me')
      .then(r => setF(r.data))
      .catch(e => {
        setMsg(
          e.response?.data?.message ||
          'Unable to load availability'
        );
      });
  }, []);

  async function save(e) {
    e.preventDefault();

    setBusy(true);
    setMsg('');

    try {
      await api.put('/staff/availability/me', f);

      setMsg('Your availability has been updated.');

    } catch (e) {
      setMsg(
        e.response?.data?.message ||
        'Unable to update availability'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="FACULTY / PROFILE"
        title="My availability status"
        desc="Keep students informed about your availability for regular classes."
      />

      <div className="panel password-panel">
        <form onSubmit={save}>

          <Field label="Availability">
            <select
              value={f.availability}
              onChange={e =>
                setF({
                  ...f,
                  availability: e.target.value
                })
              }
            >
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
              <option value="on_leave">On leave</option>
            </select>
          </Field>

          <Field label="Optional note">
            <textarea
              rows="3"
              maxLength="255"
              value={f.note || ''}
              onChange={e =>
                setF({
                  ...f,
                  note: e.target.value
                })
              }
              placeholder="Add a short note for students"
            />
          </Field>

          {msg && (
            <div className="notice">
              {msg}
            </div>
          )}

          <button
            type="submit"
            className="btn primary"
            disabled={busy}
          >
            {busy ? 'Updating...' : 'Update availability'}
          </button>

        </form>
      </div>
    </>
  );
}

    
function StudentAccounts(){const [rows,setRows]=useState([]),[catalog,setCatalog]=useState({departments:[],courses:[],classes:[]}),[form,setForm]=useState({registerNumber:'',name:'',email:'',password:'',departmentId:'',courseId:'',classId:'',academicYear:'2026-2027'}),[msg,setMsg]=useState('');const load=()=>api.get('/admin/students').then(r=>setRows(r.data));useEffect(()=>{load();api.get('/academic/catalog').then(r=>setCatalog(r.data)).catch(()=>{})},[]);async function create(e){e.preventDefault();try{await api.post('/admin/students',form);setMsg('Student account created.');setForm({...form,registerNumber:'',name:'',email:'',password:''});load()}catch(e){setMsg(e.response?.data?.message||'Unable to create student')}}async function importFile(e){const f=e.target.files[0];if(!f)return;const data=new FormData();data.append('file',f);try{const r=await api.post('/admin/students/import',data);setMsg(`${r.data.message}. ${r.data.errors?.length||0} row errors.`);load()}catch(e){setMsg(e.response?.data?.message||'Import failed')}e.target.value=''}return <><PageHead eyebrow="ADMIN / STUDENT ACCESS" title="Student accounts" desc="Create student accounts manually or import a batch using Excel."/><div className="section-grid"><div className="panel"><div className="panel-head"><div><h3>Create student account</h3><p>Give students access to their own class schedules.</p></div></div><form onSubmit={create}><div className="form-grid"><Field label="Register number"><input required value={form.registerNumber} onChange={e=>setForm({...form,registerNumber:e.target.value})}/></Field><Field label="Student name"><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="Email"><input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></Field><Field label="Temporary password (min 8)"><input type="password" minLength="8" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></Field><Field label="Department"><select required value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})}><option value="">Select</option>{catalog.departments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Course"><select required value={form.courseId} onChange={e=>setForm({...form,courseId:e.target.value})}><option value="">Select</option>{catalog.courses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Class / section"><select required value={form.classId} onChange={e=>setForm({...form,classId:e.target.value})}><option value="">Select</option>{catalog.classes.map(x=><option key={x.id} value={x.id}>{x.course_name} · Year {x.year_of_study} {x.section} · {x.academic_year}</option>)}</select></Field><Field label="Academic year"><input required value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}/></Field></div><button className="btn primary" style={{marginTop:12}}>Create account</button></form>{msg&&<div className="notice" style={{marginTop:12}}>{msg}</div>}</div><div className="panel"><div className="panel-head"><div><h3>Bulk Excel import</h3><p>Upload a .xlsx or .xls file.</p></div><FileSpreadsheet/></div><p className="sub">Required columns: registerNumber, name, email, password, departmentId, courseId, classId, academicYear. Passwords must be at least 8 characters. Use IDs from Academic setup.</p><label className="btn secondary full"><Upload size={16}/> Import students<input type="file" accept=".xlsx,.xls" hidden onChange={importFile}/></label><p className="sub" style={{marginTop:12}}>Student records are linked to a course, class and academic year. Only active accounts can sign in.</p></div></div><div className="panel table-panel" style={{marginTop:20}}><div className="panel-head"><div><h3>Registered students</h3><p>{rows.length} student account(s)</p></div></div><div className="table-scroll"><table><thead><tr><th>REGISTER NO.</th><th>NAME</th><th>EMAIL</th><th>CLASS</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{x.register_number}</td><td>{x.name}</td><td>{x.email}</td><td>{x.course_name} · Y{x.year_of_study}{x.section}</td><td>{x.status}</td><td>{x.status==='pending'?<><button className="btn tiny primary" onClick={async()=>{await api.patch(`/admin/students/${x.id}/status`,{status:'active'});load()}}>Approve</button> <button className="btn tiny secondary" onClick={async()=>{await api.patch(`/admin/students/${x.id}/status`,{status:'disabled'});load()}}>Reject</button></>:<button className="btn tiny secondary" onClick={async()=>{await api.patch(`/admin/students/${x.id}/status`,{status:x.status==='active'?'disabled':'active'});load()}}>{x.status==='active'?'Disable':'Enable'}</button>}</td></tr>)}</tbody></table></div></div></>}
function ExamScheduleAdmin(){const [catalog,setCatalog]=useState({classes:[],subjects:[]}),[rows,setRows]=useState([]),[f,setF]=useState({classId:'',academicYear:'2026-2027',examName:'Semester Examination',subjectId:'',examDate:'',session:'FN',startTime:'09:00',endTime:'12:00',venue:'',instructions:''}),[msg,setMsg]=useState('');const load=()=>api.get('/admin/students/exams').then(r=>setRows(r.data));useEffect(()=>{api.get('/academic/catalog').then(r=>setCatalog(r.data)).catch(()=>{});load()},[]);async function save(e){e.preventDefault();try{await api.post('/admin/students/exams',f);setMsg('Exam schedule saved as draft. Publish it when ready.');load()}catch(e){setMsg(e.response?.data?.message||'Unable to save')}}return <><PageHead eyebrow="ADMIN / EXAMINATIONS" title="Student exam schedules" desc="Publish class-wise examination information. Invigilation allocations remain private."/><div className="panel"><h3>Add examination</h3><form onSubmit={save}><div className="form-grid"><Field label="Class"><select required value={f.classId} onChange={e=>setF({...f,classId:e.target.value})}><option value="">Select class</option>{catalog.classes.map(x=><option key={x.id} value={x.id}>{x.course_name} · Year {x.year_of_study} {x.section}</option>)}</select></Field><Field label="Academic year"><input required value={f.academicYear} onChange={e=>setF({...f,academicYear:e.target.value})}/></Field><Field label="Exam name"><input required value={f.examName} onChange={e=>setF({...f,examName:e.target.value})}/></Field><Field label="Subject"><select required value={f.subjectId} onChange={e=>setF({...f,subjectId:e.target.value})}><option value="">Select subject</option>{catalog.subjects.map(x=><option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select></Field><Field label="Exam date"><input type="date" required value={f.examDate} onChange={e=>setF({...f,examDate:e.target.value})}/></Field><Field label="Session"><select value={f.session} onChange={e=>setF({...f,session:e.target.value})}><option value="FN">FN</option><option value="AN">AN</option><option value="FULL_DAY">Full day</option></select></Field><Field label="Start time"><input type="time" value={f.startTime} onChange={e=>setF({...f,startTime:e.target.value})}/></Field><Field label="End time"><input type="time" value={f.endTime} onChange={e=>setF({...f,endTime:e.target.value})}/></Field><Field label="Venue"><input value={f.venue} onChange={e=>setF({...f,venue:e.target.value})}/></Field><Field label="Instructions"><input value={f.instructions} onChange={e=>setF({...f,instructions:e.target.value})}/></Field></div>{msg&&<div className="notice">{msg}</div>}<button className="btn primary" style={{marginTop:12}}>Save exam schedule</button></form></div><div className="panel table-panel" style={{marginTop:20}}><div className="panel-head"><h3>Exam schedules</h3></div><div className="table-scroll"><table><thead><tr><th>DATE</th><th>CLASS</th><th>SUBJECT</th><th>SESSION</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{new Date(x.exam_date).toLocaleDateString()}</td><td>{x.course_name} · Y{x.year_of_study}{x.section}</td><td>{x.subject_name}</td><td>{x.session}</td><td>{x.status}</td><td>{x.status==='draft'&&<button className="btn tiny primary" onClick={async()=>{await api.patch(`/admin/students/exams/${x.id}/publish`);load()}}>Publish</button>}</td></tr>)}</tbody></table>{!rows.length&&<Empty title="No exam schedules" desc="Add an examination schedule above."/>}</div></div></>}
function Password(){const[current,setCurrent]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false);async function submit(e){e.preventDefault();if(next!==confirm)return alert('New passwords do not match');setBusy(true);try{await api.post('/auth/change-password',{currentPassword:current,newPassword:next});setCurrent('');setNext('');setConfirm('');alert('Password changed successfully')}catch(e){alert(e.response?.data?.message||'Unable to change password')}finally{setBusy(false)}}return <><PageHead eyebrow="ACCOUNT / SECURITY" title="Account settings" desc="Keep your account secure by updating your password regularly."/><div className="panel password-panel"><div className="security-icon"><LockKeyhole/></div><h3>Change password</h3><p>Use at least 8 characters. Do not share your password with anyone.</p><form onSubmit={submit}><Field label="Current password"><input type="password" value={current} onChange={e=>setCurrent(e.target.value)} required/></Field><Field label="New password"><input type="password" minLength="8" value={next} onChange={e=>setNext(e.target.value)} required/></Field><Field label="Confirm new password"><input type="password" minLength="8" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></Field><button className="btn primary" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></div></>}
function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal"><div className="panel-head"><h3>{title}</h3><button className="icon-btn" onClick={close}><X/></button></div>{children}</div></div>}
export default App;

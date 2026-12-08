import { pool } from './db.js';
import { sendNoticeEmail } from './mailer.js';
export async function notify(staffId,title,body,conn=pool){
 await conn.execute('INSERT INTO notifications (staff_id,title,body) VALUES (?,?,?)',[staffId,title,body]);
 const [rows]=await conn.execute('SELECT email FROM staff WHERE id=?',[staffId]);
 if(rows[0]?.email) void sendNoticeEmail(rows[0].email,title,body);
}
export const publicStaff = ({password_hash,...staff}) => staff;

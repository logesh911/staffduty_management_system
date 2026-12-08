import nodemailer from 'nodemailer';
let transporter=null;
if(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS){
 transporter=nodemailer.createTransport({
  host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),
  secure:Number(process.env.SMTP_PORT||587)===465,
  auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}
 });
}
export async function sendNoticeEmail(to,subject,body){
 if(!transporter||!to)return;
 try{await transporter.sendMail({from:process.env.MAIL_FROM||process.env.SMTP_USER,to,subject,
  text:body,html:`<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#25324a"><h2 style="color:#5368e8">Invigilate</h2><p>${String(body).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/\n/g,'<br>')}</p><hr><small>Invigilation Duty Management System</small></div>`})}
 catch(e){console.error('Email notification failed:',e.message)}
}

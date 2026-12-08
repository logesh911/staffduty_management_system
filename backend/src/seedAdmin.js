import dotenv from 'dotenv';dotenv.config();
import bcrypt from 'bcryptjs';import {pool} from './db.js';
const hash=await bcrypt.hash('Admin@123',12);
await pool.execute(`INSERT INTO staff(name,email,department,password_hash,role,approval_status)
VALUES('System Administrator','admin@college.edu','Administration',?,'admin','approved')
ON DUPLICATE KEY UPDATE role='admin',approval_status='approved'`,[hash]);
console.log('Admin ready: admin@college.edu / Admin@123');await pool.end();

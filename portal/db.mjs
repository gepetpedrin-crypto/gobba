import mysql from 'mysql2/promise';
export const pool = mysql.createPool({host:process.env.DB_HOST || 'mysql', user:process.env.DB_USER, password:process.env.DB_PASSWORD, database:process.env.DB_NAME, connectionLimit:5, queueLimit:20, timezone:'Z'});

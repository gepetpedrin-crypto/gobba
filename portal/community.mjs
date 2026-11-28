// Read only game data; never expose passwords, email, IPs, or room access credentials.
export const sections = {
 profile: {required:{users:['id','username','motto','account_created','online']},sql:'SELECT username,motto,account_created,online FROM users WHERE id=?'},
 friends: {required:{messenger_friendships:['user_one_id','user_two_id'],users:['id','username','online']},sql:'SELECT DISTINCT u.username,u.online FROM messenger_friendships f JOIN users u ON u.id=CASE WHEN f.user_one_id=? THEN f.user_two_id ELSE f.user_one_id END WHERE f.user_one_id=? OR f.user_two_id=? ORDER BY u.username LIMIT 200',repeat:3},
 rooms: {required:{rooms:['owner_id','id','name','description']},sql:'SELECT id,name,description FROM rooms WHERE owner_id=? ORDER BY id DESC LIMIT 200'},
 badges: {required:{users_badges:['user_id','badge_code']},sql:'SELECT DISTINCT badge_code FROM users_badges WHERE user_id=? ORDER BY badge_code LIMIT 200'}
};
export async function communitySection(pool,section,userId){
 if(!Object.hasOwn(sections,section))return null;
 const def=sections[section];
 const [columns]=await pool.query('SELECT TABLE_NAME AS tbl,COLUMN_NAME AS col FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (?)',[Object.keys(def.required)]);
 const available=new Set(columns.map(x=>x.tbl+'.'+x.col));
 if(Object.entries(def.required).some(([table,cols])=>cols.some(col=>!available.has(table+'.'+col))))return {available:false,items:[]};
 const [items]=await pool.execute(def.sql,Array(def.repeat||1).fill(userId));
 return {available:true,items};
}

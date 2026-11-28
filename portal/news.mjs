export const imageKeys=['opening','rooms','fashion'];
export function validateNews(input){
 if(!input||typeof input!=='object')return null;
 const {title,summary,article,image_key,publish}=input;
 if(typeof title!=='string'||typeof summary!=='string'||typeof article!=='string'||!imageKeys.includes(image_key)||typeof publish!=='boolean')return null;
 const result={title:title.trim(),summary:summary.trim(),article:article.trim(),image_key,publish};
 if(!result.title||result.title.length>100||!result.summary||result.summary.length>240||!result.article||result.article.length>2000)return null;
 return result;
}
export async function isStaff(pool,id){
 const [rows]=await pool.execute('SELECT user_id FROM gobba_staff WHERE user_id=?',[id]);
 return rows.length===1;
}
export async function publishedNews(pool){
 const [rows]=await pool.execute('SELECT id,title,summary,article,image_key,published_at FROM gobba_news WHERE published_at<=UTC_TIMESTAMP() ORDER BY published_at DESC,id DESC LIMIT 20');
 return rows;
}

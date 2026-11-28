export function parseSessionCookie(header, name='__Host-gobba') {
    const values=(header || '').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'=')).map(s=>s.slice(name.length+1));
    const unique=[...new Set(values)];
    const token=unique.length===1 && /^[a-f0-9]{64}$/.test(unique[0]) ? unique[0] : null;
    return {token,count:values.length,distinct:unique.length};
}

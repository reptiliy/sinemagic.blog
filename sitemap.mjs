const origin='https://sinemagic.blog';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const xmlEscape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
export async function sitemapXml(){
 const {SUPABASE_URL:url,SUPABASE_SECRET_KEY:key}=process.env;
 if(!url||!key)throw Error('Storage unavailable');
 const entries=new Map([[origin+'/',null],[origin+'/lessons',null]]);
 const limit=500;
 for(let offset=0;;offset+=limit){
 const query=new URLSearchParams({select:'id,updated_at,created_at',published:'eq.true',paid:'eq.false',order:'id.asc',limit:String(limit),offset:String(offset)});
 const response=await fetch(url+'/rest/v1/journal_articles?'+query,{headers:{apikey:key,Authorization:'Bearer '+key},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Storage unavailable');
 const rows=await response.json();if(!Array.isArray(rows))throw Error('Invalid storage response');
 for(const row of rows){
 if(!uuid.test(row.id))continue;
 const date=[row.updated_at,row.created_at].find(value=>typeof value==='string'&&Number.isFinite(Date.parse(value)));
 entries.set(origin+'/articles/'+row.id,date?new Date(date).toISOString():null);
 }
 if(rows.length<limit)break;
 // Fail visibly rather than emit a truncated sitemap over the protocol limit.
 if(entries.size>=50000)throw Error('Sitemap index required');
 }
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+Array.from(entries,([loc,date])=>'  <url><loc>'+xmlEscape(loc)+'</loc>'+(date?'<lastmod>'+date+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n';
}

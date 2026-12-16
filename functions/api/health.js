export async function onRequest({ env }) {
 const required=["patients","medical_records","lab_results","inventory","cash_transactions","audit_log","app_users","user_sessions","medical_actions","lab_tests","finance_transactions"];
 const out={ok:true,service:"home-care-asiyah-api",d1_binding:Boolean(env.DB),schema_ready:false};
 if(env.DB){try{const r=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();const names=(r.results||[]).map(x=>x.name);out.tables_found=names;out.missing_tables=required.filter(x=>!names.includes(x));out.schema_ready=out.missing_tables.length===0;out.database_query_ok=true}catch{out.database_query_ok=false}}
 return Response.json(out,{headers:{"Cache-Control":"no-store"}});
}

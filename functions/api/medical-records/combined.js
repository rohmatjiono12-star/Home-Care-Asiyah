import {json,getSession} from "../../_lib/auth.js";
const n=v=>Math.max(0,Number.parseInt(v,10)||0);
export async function onRequest({request,env,params}){
 if(request.method!=="POST")return json({error:"Metode tidak didukung."},405);
 if(!env.DB)return json({error:"Database belum dikonfigurasi."},503);
 const actor=await getSession(request,env);if(!actor)return json({error:"Sesi tidak valid."},401);
 let p;try{p=await request.json()}catch{return json({success:false,message:"Format pemeriksaan tidak valid."},400)}
 const patientId=String(p.patientId||params.id||"");if(!patientId)return json({success:false,message:"Pasien tidak dipilih."},400);
 const patient=await env.DB.prepare("SELECT id,full_name,medical_record_no,symptom FROM patients WHERE id=?").bind(patientId).first();
 if(!patient)return json({success:false,message:"Data pasien tidak ditemukan."},404);
 const meds=Array.isArray(p.medicines)?p.medicines:[];const lab=p.labData&&typeof p.labData==="object"?p.labData:{};
 const tests=Array.isArray(lab.tests)?lab.tests:[];
 const deductions=new Map();
 for(const m of meds){const id=String(m.id||""),qty=n(m.qty);if(id&&qty)deductions.set(id,(deductions.get(id)||0)+qty)}
 for(const t of tests){const id=String(t.alkesId||"");if(id)deductions.set(id,(deductions.get(id)||0)+1)}
 const stocks=new Map();
 for(const [id,qty] of deductions){const row=await env.DB.prepare("SELECT id,item_name,stock,sale_price FROM inventory WHERE id=?").bind(id).first();if(!row)return json({success:false,message:"Item inventori tidak ditemukan: "+id},404);if(Number(row.stock)<qty)return json({success:false,message:"Stok "+row.item_name+" kurang. Sisa: "+row.stock+", butuh: "+qty},409);stocks.set(id,{row,qty})}
 const actionId=crypto.randomUUID(),now=new Date().toISOString(),date=now.slice(0,10),action=String(p.action||"Menunggu Pemeriksaan").slice(0,100),medJson=JSON.stringify(meds);
 const statements=[
  env.DB.prepare("UPDATE patients SET action=?,dispensed_meds=?,symptom=?,updated_at=? WHERE id=?").bind(action,medJson,tests.length?((String(patient.symptom||"").replace(/\s*\|\s*\[Pemeriksaan Penunjang\].*$/i,"").trim()+" | [Pemeriksaan Penunjang] "+tests.map(t=>String(t.name||"Pemeriksaan")+": "+String(t.result||"-")).join(" | ")).replace(/^ \| /,"")):patient.symptom,now,patientId),
  env.DB.prepare("INSERT INTO medical_actions(id,patient_id,action,dispensed_meds,actor,created_at) VALUES(?,?,?,?,?,?)").bind(actionId,patientId,action,medJson,actor.username,now),
  env.DB.prepare("INSERT INTO audit_log(id,actor,action,entity_type,entity_id) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),actor.username,"examination","patient",patientId)
 ];
 for(const {row,qty} of stocks.values())statements.push(env.DB.prepare("UPDATE inventory SET stock=stock-?,updated_at=? WHERE id=? AND stock>=?").bind(qty,now,row.id,qty));
 for(const t of tests){statements.push(env.DB.prepare("INSERT INTO lab_tests(id,patient_id,medical_action_id,code,test_name,result,price,alkes_id,actor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),patientId,actionId,String(t.code||"").slice(0,80),String(t.name||"Pemeriksaan").slice(0,120),String(t.result||"").slice(0,500),Math.max(0,Number(t.price)||0),t.alkesId||null,actor.username,now))}
 let medicineTotal=0;const medDetails=[];
 for(const m of meds){const row=stocks.get(String(m.id))?.row;if(row){const qty=n(m.qty);medicineTotal+=(Number(row.sale_price)||0)*qty;medDetails.push(row.item_name+" x"+qty)}}
 const labTotal=tests.reduce((sum,t)=>sum+Math.max(0,Number(t.price)||0),0);
 if(medicineTotal>0)statements.push(env.DB.prepare("INSERT OR IGNORE INTO finance_transactions(id,transaction_date,transaction_type,category,note,amount,created_at) VALUES(?,?,?,?,?,?,?)").bind("OBAT-"+actionId,date,"Pemasukan","Obat Pasien","Obat pasien "+patient.full_name+" ("+patient.medical_record_no+"): "+medDetails.join(", "),medicineTotal,now));
 if(labTotal>0)statements.push(env.DB.prepare("INSERT OR IGNORE INTO finance_transactions(id,transaction_date,transaction_type,category,note,amount,created_at) VALUES(?,?,?,?,?,?,?)").bind("LAB-"+actionId,date,"Pemasukan","Pemeriksaan Lab Mini","Pemeriksaan lab pasien "+patient.full_name+" ("+patient.medical_record_no+"): "+tests.map(t=>String(t.name||"")+" ("+String(t.result||"")+")").join(", "),labTotal,now));
 try{await env.DB.batch(statements)}catch{return json({success:false,message:"Pemeriksaan gagal disimpan. Tidak ada perubahan yang diterapkan."},500)}
 return json({success:true,message:"Pemeriksaan dan tindakan berhasil disimpan",finance:{success:true,amount:medicineTotal+labTotal},labSymptom:tests.length?"[Pemeriksaan Penunjang] "+tests.map(t=>String(t.name||"")+": "+String(t.result||"-")).join(" | "):""});
}
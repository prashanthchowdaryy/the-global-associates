/* Demo mode: keeps data in memory until MONGODB_URI is set. Data resets on every restart. */
const bcrypt=require('bcryptjs'),crypto=require('crypto'),{ObjectId}=require('mongodb');
const hit=(d,q)=>Object.entries(q).every(([k,v])=>k==='$or'?v.some(x=>hit(d,x)):k==='$and'?v.every(x=>hit(d,x)):String(d[k])===String(v));
function col(){let a=[];return{createIndex:async()=>{},findOne:async q=>a.find(d=>hit(d,q)),
 find:(q,o)=>({toArray:async()=>a.filter(d=>hit(d,q)).map(d=>{const c={...d};if(o?.projection?.data===0)delete c.data;return c})}),
 updateOne:async(q,u,o)=>{let d=a.find(d=>hit(d,q));if(!d&&o?.upsert)a.push(d={...q});if(d)Object.assign(d,u.$set)},
 insertOne:async d=>a.push({_id:new ObjectId(),...d}),
 deleteOne:async q=>{const i=a.findIndex(d=>hit(d,q));if(i>=0)a.splice(i,1)},deleteMany:async q=>{a=a.filter(d=>!hit(d,q))}}}
const PEOPLE=[['TGA-001','Ravi Menon (sample)','Chief Executive Officer','Leadership',''],['TGA-010','Meera Iyer (sample)','Sub Director','Leadership','TGA-001'],['TGA-101','Archana Kemparaju','Director','Engineering','TGA-010'],['TGA-205','Neha Sharma','HR Manager','People Operations','TGA-010'],['TGA-301','Vikram Singh','Product Manager','Product','TGA-010'],['TGA-302','Jhumki','Lead UI/UX Designer','Design','TGA-101'],['TGA-611','Prashanth C.','Senior Associate','Software','TGA-101'],['TGA-612','Rohit Raj Karmuchi','Senior Engineer','Software','TGA-611'],['TGA-613','Harshavardhan Reddy G','Associate Engineer','Software','TGA-611'],['TGA-614','Sneha Rao','QA Lead','Quality','TGA-611']];
module.exports=async()=>{const users=col(),files=col();
 for(const[_id,name,title,dept,manager]of PEOPLE){const main=_id==='TGA-611';
  await users.insertOne({_id,name,title,dept,manager,role:'emp',email:main?'employee@theglobalassociates.com':_id.toLowerCase()+'@demo.invalid',
   hash:await bcrypt.hash(main?'Employee@12345':crypto.randomBytes(16).toString('hex'),8),...(main?{basic:45000,hra:18000,allow:25000,pf:2400,pt:200,tds:900}:{})})}
 return{users,files}};

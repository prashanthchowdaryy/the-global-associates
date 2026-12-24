const express=require('express'),cookie=require('cookie-parser'),jwt=require('jsonwebtoken'),bcrypt=require('bcryptjs'),Excel=require('exceljs'),{MongoClient,ObjectId,Binary}=require('mongodb');
const {MONGODB_URI,PORT=3000,NODE_ENV}=process.env,DEMO=!MONGODB_URI;
const JWT_SECRET=process.env.JWT_SECRET||(DEMO&&!process.env.VERCEL&&require('crypto').randomBytes(32).toString('hex'));
const ADMIN_EMAIL=process.env.ADMIN_EMAIL||(DEMO&&'admin@theglobalassociates.com'),ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||(DEMO&&'Admin@12345');
if(!JWT_SECRET||!ADMIN_EMAIL||!ADMIN_PASSWORD)throw Error('Set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD');
const COLS=[['id','Employee ID'],['name','Name'],['email','Email'],['password','Password'],['title','Designation'],['dept','Department'],['manager','Manager ID'],['phone','Phone'],['basic','Basic'],['hra','HRA'],['allow','Allowances'],['pf','PF'],['pt','PT'],['tds','TDS']];
const NUM=['basic','hra','allow','pf','pt','tds'];
const clean=v=>String(v??'').replace(/[<>"`]/g,'').trim().slice(0,200);
const app=express();let users,files;
app.set('trust proxy',1);
let ready;app.use((q,s,next)=>(ready||=init()).then(()=>next(),e=>{ready=null;next(e)}));
app.use(express.json({limit:'400kb'}),cookie());
const h=f=>(q,s,n)=>f(q,s,n).catch(n);
const pub=({_id,hash,...u})=>({id:_id,...u});
const auth=admin=>h(async(q,s,next)=>{let id;try{id=jwt.verify(q.cookies.t,JWT_SECRET).id}catch(e){}
 q.user=id&&await users.findOne({_id:id});if(!q.user||(admin&&q.user.role!=='hr'))return s.status(q.user?403:401).json({error:'Please sign in'});next()});
async function save(row){const id=clean(row.id),email=clean(row.email).toLowerCase();
 if(!id||!email||!clean(row.name))throw Error('Employee ID, name and email are required');
 const old=await users.findOne({_id:id});if(old?.role==='hr')throw Error('That ID belongs to the admin');
 const d={email,role:'emp'};for(const[k]of COLS)if(!['id','email','password'].includes(k)&&row[k]!==undefined)d[k]=NUM.includes(k)?Number(row[k])||0:clean(row[k]);
 const pw=String(row.password||'');if(pw){if(pw.length<8)throw Error('Password needs 8 or more characters');d.hash=await bcrypt.hash(pw,10)}else if(!old)throw Error('New employees need a password');
 await users.updateOne({_id:id},{$set:d},{upsert:true})}
const tries=new Map();
app.post('/api/login',h(async(q,s)=>{const k=q.ip,t=tries.get(k)||{n:0,at:Date.now()};if(Date.now()-t.at>9e5){t.n=0;t.at=Date.now()}
 if(t.n>=20)return s.status(429).json({error:'Too many attempts. Try again in 15 minutes'});
 const u=await users.findOne({email:clean(q.body.email).toLowerCase()});
 if(!u||u.role!==(q.body.as==='hr'?'hr':'emp')||!await bcrypt.compare(String(q.body.password),u.hash)){t.n++;tries.set(k,t);return s.status(401).json({error:'Wrong email or password'})}
 s.cookie('t',jwt.sign({id:u._id},JWT_SECRET,{expiresIn:'8h'}),{httpOnly:true,sameSite:'strict',secure:NODE_ENV==='production',maxAge:288e5}).json({role:u.role})}));
app.post('/api/logout',(q,s)=>s.clearCookie('t').json({}));
app.get('/api/me',auth(),h(async(q,s)=>{const all=await users.find({role:'emp'}).toArray();
 s.json({user:pub(q.user),directory:all.map(u=>[u._id,u.name,u.title||'',u.dept||'',u.manager||''])})}));
app.put('/api/me',auth(),h(async(q,s)=>{const d={};for(const k of['phone','address','emergency','blood'])if(q.body[k]!==undefined)d[k]=clean(q.body[k]);
 if(/^data:image\/jpeg;base64,[\w+/=]+$/.test(q.body.photo))d.photo=q.body.photo;await users.updateOne({_id:q.user._id},{$set:d});s.json({})}));
app.get('/api/employees',auth(true),h(async(q,s)=>s.json((await users.find({role:'emp'}).toArray()).map(pub))));
app.post('/api/employees',auth(true),h(async(q,s)=>{await save(q.body);s.json({})}));
app.delete('/api/employees/:id',auth(true),h(async(q,s)=>{await users.deleteOne({_id:q.params.id,role:'emp'});await files.deleteMany({emp:q.params.id});s.json({})}));
const raw=express.raw({type:'application/octet-stream',limit:'8mb'});
app.get('/api/template',auth(true),h(async(q,s)=>{const b=new Excel.Workbook();b.addWorksheet('Employees').addRow(COLS.map(c=>c[1]));s.attachment('employees.xlsx');await b.xlsx.write(s);s.end()}));
app.post('/api/import',auth(true),raw,h(async(q,s)=>{const b=new Excel.Workbook();await b.xlsx.load(q.body);const w=b.worksheets[0],head={};
 w.getRow(1).eachCell((c,i)=>{const col=COLS.find(x=>x[1].toLowerCase()===c.text.trim().toLowerCase());if(col)head[col[0]]=i});
 let done=0;const errors=[];for(let i=2;i<=w.rowCount;i++){const row={};for(const k in head)row[k]=w.getRow(i).getCell(head[k]).text;if(!row.id&&!row.email)continue;
 try{await save(row);done++}catch(e){errors.push(`Row ${i}: ${e.message}`)}}s.json({done,errors})}));
app.post('/api/files',auth(true),raw,h(async(q,s)=>{const kind=q.query.kind==='payslip'?'payslip':'course';
 await files.insertOne({kind,emp:kind==='payslip'?clean(q.query.emp):'',title:clean(q.query.title),name:clean(q.query.name),data:new Binary(q.body)});s.json({})}));
const mine=u=>u.role==='hr'?{}:{$or:[{kind:'course'},{emp:u._id}]};
app.get('/api/files',auth(),h(async(q,s)=>s.json(await files.find(mine(q.user),{projection:{data:0}}).toArray())));
app.get('/api/files/:id',auth(),h(async(q,s)=>{const f=ObjectId.isValid(q.params.id)&&await files.findOne({$and:[{_id:new ObjectId(q.params.id)},mine(q.user)]});
 if(!f)return s.sendStatus(404);s.set('X-Content-Type-Options','nosniff').attachment(f.name).type('application/octet-stream').send(Buffer.from(f.data.buffer))}));
app.delete('/api/files/:id',auth(true),h(async(q,s)=>{await files.deleteOne({_id:new ObjectId(q.params.id)});s.json({})}));
app.use(express.static(__dirname+'/public'));
app.use((e,q,s,n)=>{console.error(e.message);s.status(400).json({error:e.message})});
async function init(){if(DEMO){({users,files}=await require('./demo')());console.log('DEMO MODE: data is not saved')}
 else{const db=(await new MongoClient(MONGODB_URI).connect()).db('tga');users=db.collection('users');files=db.collection('files')}
 await users.createIndex({email:1},{unique:true});
 await users.updateOne({_id:'ADMIN'},{$set:{email:ADMIN_EMAIL.toLowerCase(),name:'HR Team',role:'hr',hash:await bcrypt.hash(ADMIN_PASSWORD,10)}},{upsert:true});
}
module.exports=app;
if(!process.env.VERCEL)app.listen(PORT,()=>console.log('Running on http://localhost:'+PORT));

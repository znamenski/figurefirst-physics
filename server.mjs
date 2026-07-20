import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("./public/", import.meta.url));
const envText = await readFile(new URL("./.env", import.meta.url), "utf8").catch(() => "");
for (const line of envText.split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim();
}

const PORT = Number(process.env.PORT || 4173);
const MODEL = process.env.OPENAI_MODEL || "gpt-5.6";
const VERSION = "0.2.0";
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml" };

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "template", "title", "prompt", "concept", "parameters", "choices", "correctIndex", "solution", "misconception"],
  properties: {
    id: { type: "string" },
    template: { type: "string", enum: ["constant_velocity", "newton_second", "horizontal_launch", "inelastic_collision"] },
    title: { type: "string" }, prompt: { type: "string" }, concept: { type: "string" }, misconception: { type: "string" }, solution: { type: "string" },
    parameters: {
      type: "object", additionalProperties: false,
      required: ["a", "b", "c", "unitA", "unitB", "answerUnit"],
      properties: { a: { type: "number" }, b: { type: "number" }, c: { type: "number" }, unitA: { type: "string" }, unitB: { type: "string" }, answerUnit: { type: "string" } }
    },
    choices: { type: "array", minItems: 4, maxItems: 4, items: { type: "string" } },
    correctIndex: { type: "integer", minimum: 0, maximum: 3 }
  }
};

function demoProblem(topic = "constant_velocity", variant = 0) {
  const items = {
    constant_velocity: { id:"FFP-CV-001", template:"constant_velocity", title:"Average velocity from a motion graph", prompt:"Use Figure 1. What is the average velocity from A to B?", concept:"Slope of a position–time graph", parameters:{a:2,b:8,c:0,unitA:"s",unitB:"m",answerUnit:"m/s"}, choices:["2 m/s","4 m/s","6 m/s","8 m/s"], correctIndex:1, solution:"v̄ = Δx/Δt = (8 m − 0 m)/(2 s − 0 s) = 4 m/s.", misconception:"Treating the final position as the velocity." },
    newton_second: { id:"FFP-N2-001", template:"newton_second", title:"Net force and acceleration", prompt:"Use Figure 1. Friction is negligible. What is the cart’s acceleration?", concept:"Newton’s second law", parameters:{a:10,b:50,c:0,unitA:"kg",unitB:"N",answerUnit:"m/s²"}, choices:["2 m/s²","5 m/s²","10 m/s²","50 m/s²"], correctIndex:1, solution:"a = Fnet/m = 50 N/10 kg = 5 m/s².", misconception:"Reporting force as acceleration or multiplying force by mass." },
    horizontal_launch: { id:"FFP-HL-001", template:"horizontal_launch", title:"Horizontal launch", prompt:"Use Figure 1. Take g = 10 m/s². How far from the table does the ball land?", concept:"Independent horizontal and vertical motion", parameters:{a:20,b:45,c:10,unitA:"m/s",unitB:"m",answerUnit:"m"}, choices:["20 m","40 m","60 m","90 m"], correctIndex:2, solution:"45 m = ½(10 m/s²)t², so t = 3 s. Then x = (20 m/s)(3 s) = 60 m.", misconception:"Using the vertical height as the horizontal range or omitting fall time." },
    inelastic_collision: { id:"FFP-IC-001", template:"inelastic_collision", title:"Perfectly inelastic collision", prompt:"Use Figure 1. The carts stick together. What is their final velocity?", concept:"Conservation of momentum", parameters:{a:2,b:6,c:4,unitA:"kg",unitB:"m/s",answerUnit:"m/s"}, choices:["1 m/s","2 m/s","3 m/s","6 m/s"], correctIndex:1, solution:"vf = (2 kg)(6 m/s)/(2 kg + 4 kg) = 2 m/s.", misconception:"Conserving kinetic energy or ignoring the stationary cart’s mass." }
  };
  const base = structuredClone(items[topic] || items.constant_velocity);
  const n = Number(variant) || 0;
  base.id = `FFP-${String(n + 1).padStart(3, "0")}`;
  const p = base.parameters;
  if (base.template === "constant_velocity") {
    const time=2+(n%3), speed=2+(n%5), initial=n%3, final=initial+time*speed;
    Object.assign(p,{a:time,b:final,c:initial});
    base.choices=makeChoices(speed,p.answerUnit,[speed-1,speed+1,speed*2]);
    base.solution=`v̄ = Δx/Δt = (${final} m − ${initial} m)/(${time} s − 0 s) = ${speed} m/s.`;
  } else if (base.template === "newton_second") {
    const mass=2+2*(n%5), acceleration=2+(n%4), force=mass*acceleration;
    Object.assign(p,{a:mass,b:force,c:0});
    base.choices=makeChoices(acceleration,p.answerUnit,[acceleration-1,acceleration+1,force]);
    base.solution=`a = Fnet/m = ${force} N/${mass} kg = ${acceleration} m/s².`;
  } else if (base.template === "horizontal_launch") {
    const time=1+(n%3), speed=5+5*(n%4), height=5*time*time, range=speed*time;
    Object.assign(p,{a:speed,b:height,c:10});
    base.choices=makeChoices(range,p.answerUnit,[speed,height,range+speed]);
    base.solution=`${height} m = ½(10 m/s²)t², so t = ${time} s. Then x = (${speed} m/s)(${time} s) = ${range} m.`;
  } else {
    const movingMass=2+2*(n%3), restingMass=movingMass, speed=4+2*(n%4), final=speed/2;
    Object.assign(p,{a:movingMass,b:speed,c:restingMass});
    base.choices=makeChoices(final,p.answerUnit,[final-1,final+1,speed]);
    base.solution=`vf = (${movingMass} kg)(${speed} m/s)/(${movingMass} kg + ${restingMass} kg) = ${final} m/s.`;
  }
  const answer=expectedValue(base);
  base.correctIndex=base.choices.findIndex(x=>Number(x.match(/-?\d+(?:\.\d+)?/)[0])===answer);
  return base;
}

function expectedValue(p){const x=p.parameters;if(p.template==="constant_velocity"||p.template==="newton_second")return(x.b-x.c)/x.a;if(p.template==="horizontal_launch")return x.a*Math.sqrt(2*x.b/x.c);return x.a*x.b/(x.a+x.c);}
function makeChoices(answer,unit,candidates){const values=[answer,...candidates].filter(v=>Number.isFinite(v)&&v>=0);let k=1;while(new Set(values).size<4)values.push(answer+(++k));const unique=[...new Set(values)].slice(0,4),shift=Math.abs(Math.round(answer))%4;return[...unique.slice(shift),...unique.slice(0,shift)].map(v=>`${v} ${unit}`);}

function numericChoice(value){
  const match=String(value??"").match(/-?\d+(?:\.\d+)?/);
  return match?Number(match[0]):NaN;
}

function validateProblem(problem){
  const issues=[];
  if(!problem||typeof problem!=="object") return {ok:false,issues:["Problem is not an object."],expected:NaN};
  for(const field of ["id","template","title","prompt","concept","solution","misconception"]){
    if(!String(problem[field]??"").trim()) issues.push(`Missing required field: ${field}.`);
  }
  const supported=["constant_velocity","newton_second","horizontal_launch","inelastic_collision"];
  if(!supported.includes(problem.template)) issues.push(`Unsupported template: ${problem.template}.`);
  const x=problem.parameters;
  if(!x||typeof x!=="object") issues.push("Missing parameters object.");
  else {
    for(const field of ["a","b","c"]){if(!Number.isFinite(x[field])) issues.push(`Parameter ${field} must be finite.`);}
    for(const field of ["unitA","unitB","answerUnit"]){if(!String(x[field]??"").trim()) issues.push(`Missing parameter unit: ${field}.`);}
    if(Number.isFinite(x.a)&&x.a<=0) issues.push("Parameter a must be positive.");
    if(problem.template==="constant_velocity"&&Number.isFinite(x.b)&&Number.isFinite(x.c)&&x.b===x.c) issues.push("Constant-velocity displacement must be nonzero.");
    if(problem.template==="newton_second"&&Number.isFinite(x.c)&&x.c!==0) issues.push("The current Newton's-second-law diagram supports negligible friction only; parameter c must be 0.");
    if(problem.template==="horizontal_launch"&&((Number.isFinite(x.b)&&x.b<=0)||(Number.isFinite(x.c)&&x.c<=0))) issues.push("Horizontal-launch height and g must be positive.");
    if(problem.template==="inelastic_collision"&&Number.isFinite(x.c)&&x.c<=0) issues.push("Stationary-cart mass must be positive.");
  }
  if(!Array.isArray(problem.choices)||problem.choices.length!==4) issues.push("Exactly four choices are required.");
  else {
    if(new Set(problem.choices.map(String)).size!==4) issues.push("All four choices must be distinct.");
    if(!Number.isInteger(problem.correctIndex)||problem.correctIndex<0||problem.correctIndex>3) issues.push("correctIndex must be an integer from 0 to 3.");
  }
  let expected=NaN;
  if(!issues.some(issue=>issue.startsWith("Unsupported template")||issue==="Missing parameters object.")){
    expected=expectedValue(problem);
    if(!Number.isFinite(expected)) issues.push("The deterministic solution is not finite.");
    if(expected<0) issues.push("The current templates require a nonnegative answer.");
  }
  if(Array.isArray(problem.choices)&&problem.choices.length===4&&Number.isFinite(expected)){
    const values=problem.choices.map(numericChoice);
    if(values.some(value=>!Number.isFinite(value))) issues.push("Every choice must contain a numeric value.");
    const matches=values.filter(value=>Math.abs(value-expected)<1e-6).length;
    if(matches!==1) issues.push(`Exactly one choice must equal the deterministic answer (${expected}).`);
    if(Number.isInteger(problem.correctIndex)&&problem.correctIndex>=0&&problem.correctIndex<4){
      const selected=values[problem.correctIndex];
      if(!Number.isFinite(selected)||Math.abs(selected-expected)>=1e-6) issues.push("correctIndex does not select the deterministic answer.");
    }
    const unit=String(problem.parameters?.answerUnit??"");
    if(unit&&problem.choices.some(choice=>!String(choice).includes(unit))) issues.push("Every choice must include the answer unit.");
  }
  if(!/Figure\s+\d+/i.test(String(problem.prompt??""))) issues.push("Prompt must reference a numbered figure.");
  const solution=String(problem.solution??"");
  for(const unit of new Set([problem.parameters?.unitA,problem.parameters?.unitB,problem.parameters?.answerUnit].filter(Boolean))){
    if(!solution.includes(unit)) issues.push(`Worked solution must preserve the unit ${unit}.`);
  }
  return {ok:issues.length===0,issues,expected};
}

function assertProblemReady(problem,label="Problem"){
  const report=validateProblem(problem);
  if(!report.ok) throw new Error(`${label} failed release verification: ${report.issues.join(" ")}`);
  return report;
}

async function generateWithOpenAI(input) {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured. Use Demo mode or add it to .env.");
  const instructions = `You design introductory mechanics assessments. Return one scientifically valid, diagram-led multiple-choice problem using the requested template. Use simple integer arithmetic. Every physical quantity in the solution must retain its unit. The deterministic verifier will recompute the answer. Parameter meanings: constant_velocity a=time, b=position, c=initial position; newton_second a=mass, b=force, c=friction force; horizontal_launch a=horizontal speed, b=height, c=g; inelastic_collision a=moving mass, b=initial speed, c=stationary mass. Make exactly four unique choices and set correctIndex accurately.`;
  const body = { model: MODEL, reasoning: { effort: "low" }, input: [{ role:"system", content:instructions }, { role:"user", content:JSON.stringify(input) }], text:{ format:{ type:"json_schema", name:"physics_problem", strict:true, schema } } };
  const response = await fetch("https://api.openai.com/v1/responses", { method:"POST", headers:{"Content-Type":"application/json", Authorization:`Bearer ${process.env.OPENAI_API_KEY}`}, body:JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || `OpenAI API error ${response.status}`);
  const text = data.output_text || data.output?.flatMap(x => x.content || []).find(x => x.type === "output_text")?.text;
  if (!text) throw new Error("The model returned no structured problem.");
  const problem=JSON.parse(text);
  assertProblemReady(problem,"OpenAI-generated problem");
  return { problem, model: data.model || MODEL, responseId: data.id };
}

async function jsonBody(req) {
  const chunks=[]; for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

const server = http.createServer(async (req,res) => {
  try {
    if (req.method === "GET" && req.url === "/api/status") return sendJson(res,200,{apiConfigured:Boolean(process.env.OPENAI_API_KEY),model:MODEL,version:VERSION});
    if (req.method === "POST" && req.url === "/api/generate") {
      const input=await jsonBody(req);
      const result=input.mode === "api" ? await generateWithOpenAI(input) : {problem:demoProblem(input.topic),model:"deterministic-demo",responseId:null};
      assertProblemReady(result.problem,"Generated problem");
      return sendJson(res,200,result);
    }
    if (req.method === "POST" && req.url === "/api/generate-batch") {
      const input=await jsonBody(req), count=Math.max(1,Math.min(25,Number(input.count)||25));
      const topics=["constant_velocity","newton_second","horizontal_launch","inelastic_collision"], problems=[];
      for(let i=0;i<count;i++){
        const topic=input.topic==="mixed"?topics[i%topics.length]:input.topic;
        const problem=input.mode==="api"?(await generateWithOpenAI({...input,topic,itemNumber:i+1})).problem:demoProblem(topic,i);
        problem.prompt=problem.prompt.replace(/Figure\s+1/i,`Figure ${i+1}`);
        assertProblemReady(problem,`Question ${i+1}`);
        problems.push(problem);
      }
      return sendJson(res,200,{problems,model:input.mode==="api"?MODEL:"deterministic-demo"});
    }
    if (req.method === "POST" && req.url === "/api/export") {
      const input=await jsonBody(req), files=buildExportFiles(input.problems||[],input.figures||[]), zip=makeZip(files);
      res.writeHead(200,{"Content-Type":"application/zip","Content-Disposition":"attachment; filename=FigureFirst_Brightspace_Exam.zip","Content-Length":zip.length});
      return res.end(zip);
    }
    const urlPath = req.url === "/" ? "/index.html" : req.url.split("?")[0];
    const file = normalize(join(ROOT,urlPath));
    if (!file.startsWith(ROOT)) return sendJson(res,403,{error:"Forbidden"});
    const content=await readFile(file); res.writeHead(200,{"Content-Type":MIME[extname(file)]||"application/octet-stream","Cache-Control":"no-store"}); res.end(content);
  } catch (error) { sendJson(res,error.code === "ENOENT" ? 404 : 500,{error:error.message}); }
});
function sendJson(res,status,obj){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8"});res.end(JSON.stringify(obj));}

function csvCell(value){const s=String(value??"");return/[",\r\n]/.test(s)?`"${s.replaceAll('"','""')}"`:s;}
function buildExportFiles(problems,figures){
  if(!Array.isArray(problems)||problems.length===0) throw new Error("At least one verified problem is required for export.");
  problems.forEach((problem,index)=>assertProblemReady(problem,`Question ${index+1}`));
  if(!Array.isArray(figures)||figures.length!==problems.length) throw new Error("Every problem must have one synchronized figure.");
  const rows=[];
  problems.forEach((p,i)=>{rows.push(["NewQuestion","MC"]);rows.push(["QuestionText",`${i+1}. ${p.prompt} [${p.id}]`]);p.choices.forEach((choice,j)=>rows.push(["Option",j===p.correctIndex?100:0,choice]));});
  const csv='\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';
  const style=`<style>@page{size:Letter;margin:.45in}body{font:14px Arial;color:#10243e}h1{font-size:20px}.figures{display:grid;grid-template-columns:1fr 1fr;gap:12px}.figure{break-inside:avoid;border:1px solid #ccd6e2;padding:8px}.figure h2{font-size:12px;margin:0}.figure svg{width:100%;height:190px}.key{break-inside:avoid;border-bottom:1px solid #ccd6e2;padding:8px 0}.key p{margin:4px 0}</style>`;
  const sheet=`<!doctype html><meta charset="utf-8"><title>Student Figure Sheet</title>${style}<h1>FigureFirst Physics — Student Figure Sheet</h1><div class="figures">${problems.map((p,i)=>`<section class="figure"><h2>Figure ${i+1} — ${escapeHtml(p.id)}</h2>${figures[i]||''}</section>`).join('')}</div>`;
  const key=`<!doctype html><meta charset="utf-8"><title>Instructor Key</title>${style}<h1>FigureFirst Physics — Instructor Key</h1>${problems.map((p,i)=>`<section class="key"><b>${i+1}. ${escapeHtml(p.id)} — ${escapeHtml(p.title)}</b><p>Correct answer: ${escapeHtml(p.choices[p.correctIndex])}</p><p>${escapeHtml(p.solution)}</p></section>`).join('')}`;
  const readme=`FIGUREFIRST PHYSICS — BRIGHTSPACE IMPORT\r\n\r\n1. Extract this ZIP.\r\n2. Open Brightspace > Quizzes > Question Library.\r\n3. Select Import > Upload a File.\r\n4. Upload Brightspace_Questions.csv.\r\n5. Review the questions and add them to a quiz.\r\n6. Open and print Student_Figure_Sheet.html separately.\r\n7. Keep Instructor_Key.html private.\r\n\r\nQuestions: ${problems.length}\r\n`;
  return[{name:"Brightspace_Questions.csv",data:Buffer.from(csv)},{name:"Student_Figure_Sheet.html",data:Buffer.from(sheet)},{name:"Instructor_Key.html",data:Buffer.from(key)},{name:"README_IMPORT.txt",data:Buffer.from(readme)}];
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function makeZip(files){const local=[],central=[];let offset=0;for(const file of files){const name=Buffer.from(file.name),data=Buffer.from(file.data),crc=crc32(data),lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(0x800,6);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(data.length,22);lh.writeUInt16LE(name.length,26);local.push(lh,name,data);const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(0x800,8);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(data.length,24);ch.writeUInt16LE(name.length,28);ch.writeUInt32LE(offset,42);central.push(ch,name);offset+=lh.length+name.length+data.length;}const centralSize=central.reduce((n,b)=>n+b.length,0),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);return Buffer.concat([...local,...central,end]);}
const CRC_TABLE=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(buf){let c=0xffffffff;for(const b of buf)c=CRC_TABLE[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  server.listen(PORT,()=>console.log(`FigureFirst Physics running at http://localhost:${PORT}`));
}

export { demoProblem, validateProblem, buildExportFiles, makeZip };

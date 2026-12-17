const history = [
  [1944,"办学发端","陕西省立师范专科学校创立，为今日陕西师范大学的前身。","今日陕师大的历史，从一所培养教师的专科学校起笔。史地系就是当时开设的系科之一。如今历史文化学院沿着这条线索追溯自己的源头。读这一页校史，可以把目光放回师范教育的日常：先让一批学生有机会学习，再让他们有本领站上讲台。"],
  [1954,"西安师范学院","经政务院批准，学校沿革进入西安师范学院时期。","这块校牌有一段来路。1949 年，陕西省立师范专科学校与国立西北大学文学院教育系合并，成立西北大学师范学院。1952 年，学院独立设置。两年后，经政务院批准更名为西安师范学院。理解这段沿革，记住从合并到独立、再到更名的三个阶段，就能把几块相近的校牌分清。"],
  [1960,"陕西师范大学","西安师范学院与陕西师范学院合并，定名为陕西师范大学。","两个名字相近的学院，各有来路。西安师范学院承接学校前身的办学历史，陕西师范学院则成立于 1956 年。到 1960 年，两校合并，今天的校名由此确立。1944 年记的是办学源头，1960 年记的是两校合并与定名，顺着两条线索看，两个年份就都有了位置。"],
  [1978,"教育部直属","学校划归教育部管理，成为教育部直属师范大学。","这一年，校名没有改变，改变的是学校的管理归属。学校沿革在「陕西师范大学」之后添上了一个新的身份，即教育部直属师范大学。从办学源头一直读到这里，能看到学校如何在教师培养这条主线上走过专科学校、师范学院和师范大学的不同阶段。"],
  [2005,"“211工程”","学校入选国家“211工程”重点建设高校。","2005 年的节点对应「211工程」。三年后，学校入选国家「985工程」教师教育优势学科创新平台建设高校。后者的全称点出了「教师教育」这一办学重点。把两件事按年份串起来，便能看到2005 年之后，学校的教师教育特色又如何进入一项专门的建设计划。"],
  [2017,"首批“双一流”","学校入选首批“双一流”建设高校。","2017 年，中国语言文学入选世界一流学科建设名单，2022 年进入第二轮建设。往前翻书，在 1957 年就能找到霍松林先生出版的《文艺学概论》。两处记录相距数十年，读在一起，可以看到一个学科从学者写书、带学生，到持续开展学科建设的时间跨度。"]
];
const motto = "厚德、积学、励志、敦行";
const spirit = "学校将西部红烛精神概括为「扎根西部、甘于奉献、追求卓越、教育报国」。「两代师表」体现了优秀师生之间的传承：教师扎根西部教书育人，学生走上岗位后接续这份责任。2021 年，学校开展西部基础教育服务对接「百校行」，走进基层学校了解当地的教师发展需求。";
const scholars = {
  "霍松林":"霍松林是陕师大的古典文学专家。1957 年，他出版《文艺学概论》，学校将其记为校史上第一部专著。他还指导过此后长期研究《史记》的张新科。从著书到带学生，可以读到陕师大古典文学与文艺学的学术传承。",
  "史念海":"史念海曾任陕师大历史系主任、副校长，是中国现代历史地理学的开拓者之一。他将历史地理研究论文结集为《河山集》。学校后来以这部著作为名创作话剧《河山》，把他的治学经历讲给今天的学生。"
};
const sources = [
  "https://www.snu.edu.cn/xxgk/xxzc.htm",
  "https://www.snu.edu.cn/xxgk/xxjj.htm",
  "https://www.moe.gov.cn/srcsite/A02/zfs_gdxxzc/201503/t20150317_189396.html",
  "https://www.snu.edu.cn/info/1272/26951.htm",
  "https://www.snu.edu.cn/info/1373/31641.htm",
  "https://www.snu.edu.cn/info/1481/37926.htm",
  "https://www.snu.edu.cn/info/1272/40474.htm",
  "https://www.snu.edu.cn/info/1233/35577.htm",
  "https://www.snu.edu.cn/info/1233/75784.htm"
];
const system = `你是陕西师范大学《烛光寻迹》的校史向导。用温润、朴实的中文答复，每次不超过250字，输出纯文本。以下资料是回答史实的依据。区分史实与解读，材料不足时坦诚说明，勿虚构对话、人物经历、引文或来源。答题和明信片由页面交互处理。
校训：${motto}。
${history.map(([year,title,fact,story])=>`${year} 年｜${title}。${fact}${story}`).join("\n")}
${spirit}
${Object.values(scholars).join("\n")}
可核查资料：${sources.join("\n")}`;

// 仅限单实例的辅助限流。公开部署还应启用平台限流。
const counts = new Map();
let minute = -1;
export async function onRequest({request,env}) {
  const json=(status,data)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
  const fail=(status,code)=>json(status,{code});
  if(request.method!=="POST") return fail(405,"POST_ONLY");
  if(request.headers.get("origin")!==new URL(request.url).origin) return fail(403,"ORIGIN");
  if(!/^application\/json(?:;|$)/i.test(request.headers.get("content-type")||"")) return fail(415,"JSON_ONLY");
  if(Number(request.headers.get("content-length"))>24576) return fail(413,"SIZE");
  const key=env.DEEPSEEK_API_KEY?.trim();
  if(!key) return fail(503,"CONFIG");
  let body;
  try {
    const reader=request.body.getReader(), decoder=new TextDecoder();
    let raw="",size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>24576){reader.cancel().catch(()=>{});return fail(413,"SIZE");}
      raw+=decoder.decode(value,{stream:true});
    }
    body=JSON.parse(raw+decoder.decode());
  } catch {return fail(400,"JSON");}
  const {question,year,turns=[]}=body||{};
  const valid=s=>typeof s==="string" && s.trim() && s.length<=500;
  if(!valid(question)||question.length>400||!history.some(h=>h[0]===year)||
    !Array.isArray(turns)||turns.length>8||turns.length%2||
    turns.some((t,i)=>!valid(t?.content)||t.role!==(i%2?"assistant":"user"))) return fail(400,"INPUT");
  const now=Math.floor(Date.now()/60000);
  if(now!==minute){counts.clear();minute=now;}
  const ip=request.headers.get("CF-Connecting-IP")||"unknown";
  const n=counts.get(ip)||0;
  if(n>=15||counts.size>=1000) return fail(429,"LIMIT");
  counts.set(ip,n+1);
  if(!/^[!-~]+$/.test(key)) return fail(503,"KEY_FORMAT");
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),17000);
  let stage="REQUEST";
  try {
    const outgoing=new Request("https://api.deepseek.com/chat/completions",{
      method:"POST",redirect:"manual",signal:controller.signal,
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
      body:JSON.stringify({model:"deepseek-flash",thinking:{type:"disabled"},stream:false,max_tokens:500,
        messages:[{role:"system",content:system+"\n仅回答陕师大校史相关问题。史先生指史念海，霍先生指霍松林。当前年份节点为"+year+"。"},
          ...turns.map(({role,content})=>({role,content})),{role:"user",content:question}]})
    });
    stage="NETWORK";
    const response=await fetch(outgoing);
    if(response.status>=300 && response.status<400) return fail(502,"REDIRECT");
    if(!response.ok) return fail(502,"UPSTREAM_"+response.status);
    stage="READ";
    const raw=await response.text();
    stage="NON_JSON";
    const data=JSON.parse(raw);
    if(data?.error) return fail(502,"UPSTREAM_ERROR");
    stage="OUTPUT";
    const answer=data?.choices?.[0]?.message?.content;
    if(typeof answer!=="string"||!answer.trim()||answer.includes(key)) return fail(502,"EMPTY");
    const chars=Array.from(answer.trim());
    return json(200,{answer:chars.length>250?chars.slice(0,249).join("")+"…":answer.trim()});
  } catch {
    // 不返回异常原文、服务商响应或任何凭证。
    return controller.signal.aborted ? fail(504,"TIMEOUT") : fail(502,stage);
  } finally { clearTimeout(timer); }
};

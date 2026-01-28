--702236a96fafce739db8dc55bc4c381b013c25fee8da55a372eae7254f38
Content-Disposition: form-data; name="worker.js"

export default {
  async fetch(req) {
    if (req.method !== "POST") return new Response("POST only", { status: 405 });
    let body = {}; try { body = await req.json(); } catch {}
    const jobTitle = (body.jobTitle || body.text || "").toString();
    return Response.json(classify(jobTitle));
  }
};

/* utils */
function norm(s){
  return s.normalize("NFKD").replace(/[^\x00-\x7F]/g,"")
    .toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
function has(hay, term){
  const t = term.replace(/\s+/g,"\\s+");
  return new RegExp(`(^|\\s)${t}(?=\\s|$)`).test(hay);
}
function augment(hay){
  const add = [];
  if (has(hay,"svp")) add.push("senior vice president","vice president");
  if (has(hay,"evp")) add.push("executive vice president","vice president");
  if (has(hay,"vp"))  add.push("vice president");
  if (has(hay,"cto")) add.push("chief technology officer");
  if (has(hay,"cio")) add.push("chief information officer");
  if (has(hay,"ciso")) add.push("chief information security officer");
  if (has(hay,"cdo")) add.push("chief data officer");
  if (has(hay,"cdao")) add.push("chief data and analytics officer");
  if (has(hay,"cro")) add.push("chief risk officer");
  if (has(hay,"cfo")) add.push("chief financial officer");
  if (has(hay,"caio")) add.push("chief artificial intelligence officer");
  if (has(hay,"ai")) add.push("artificial intelligence");
  if (has(hay,"ml")) add.push("machine learning");
  if (has(hay,"tech")) add.push("technology");
  if ((has(hay,"head") || has(hay,"global head") || has(hay,"group head")) && has(hay,"data")) {
    add.push("data engineering","data platform","data architect","data architecture","data management","chief data officer","cdo");
  }
  return (hay + " " + add.join(" ")).trim();
}

/* level 1: seniority */
const SENIORITY_LEVELS = [
  {name:"exec",      terms:["chief","c level","c suite","chief information officer","chief technology officer","chief information security officer","chief data officer","chief data and analytics officer","chief risk officer","chief financial officer","chief artificial intelligence officer"]},
  {name:"svp",       terms:["senior vice president","svp","executive vice president","evp"]},
  {name:"vp",        terms:["vice president","vp"]},
  {name:"head",      terms:["head","global head","group head"]},
  {name:"director",  terms:["director","senior director","managing director"]},
  {name:"manager",   terms:["manager","mgr"]},
  {name:"principal", terms:["principal","staff"]},
  {name:"lead",      terms:["lead","team lead","lead engineer","lead architect"]},
  {name:"architect", terms:["architect","architecture"]},
  {name:"engineer",  terms:["engineer","sre","site reliability engineer","developer","devops"]},
  {name:"analyst",   terms:["analyst","researcher","scientist"]},
];
function detectSeniority(hay){
  for (let i=0;i<SENIORITY_LEVELS.length;i++){
    const lvl = SENIORITY_LEVELS[i];
    if (lvl.terms.some(t => has(hay, t))) return {level:i, name:lvl.name};
  }
  return {level:999, name:"other"};
}
function isLeadership(levelIdx){ return levelIdx <= SENIORITY_LEVELS.findIndex(x=>x.name==="director"); }
function isPractitioner(levelIdx){
  const iPrincipal = SENIORITY_LEVELS.findIndex(x=>x.name==="principal");
  return levelIdx >= iPrincipal && levelIdx < 999;
}
function isSubordinate(seniority){
  const subRanks = new Set(["principal","lead","manager","architect","engineer","analyst"]);
  return subRanks.has(seniority.name);
}

/* level 2: domains */
const DOMAINS = [
  { key:"ai_ml", label:"AI/ML",
    keywords:["artificial intelligence","machine learning","ai","ml","data science","mlops","generative ai","genai","llm","rag","ai ml"],
    tech:["tensorflow","pytorch","sagemaker","vertex ai","mlflow","kubeflow","hugging face","databricks"],
    neg:["security","ciso","soc","siem","observability","sre","risk","grc","finance","accounting"],
    group:"leadership" },
  { key:"data_eng", label:"Data Engineering",
    keywords:["data engineering","data engineer","data platform","data integration","dataops","etl","elt","batch processing","stream processing"],
    tech:["kafka","spark","airflow","dbt","snowflake","bigquery","redshift","glue"],
    neg:["security","risk","grc","finance"],
    group:"practitioner" },
  { key:"data_arch", label:"Data Architecture",
    keywords:["enterprise architect","solutions architect","solution architect","data architect","platform architect","architecture"],
    tech:["kafka","flink","airflow","snowflake","kubernetes","vmware"],
    neg:["security","risk","grc","finance"],
    group:"practitioner" },
  { key:"security", label:"Security",
    keywords:["information security","cybersecurity","security","ciso","soc","siem","secops","vulnerability","identity"],
    tech:["microsoft sentinel","sentinel","palo alto","crowdstrike","okta","zscaler","splunk","elastic"],
    neg:["observability","sre","reliability","monitoring","finance"],
    group:"leadership" },
  { key:"observability", label:"Observability",
    keywords:["observability","site reliability","sre","reliability","monitoring","apm","telemetry","logging"],
    tech:["datadog","new relic","dynatrace","grafana","prometheus","elastic","elk","splunk"],
    neg:["security","soc","siem","risk","grc","finance"],
    group:"practitioner" },
  { key:"cio_it", label:"CIO/IT",
    keywords:["chief information officer","chief technology officer","cio","cto","it","information technology","technology","infrastructure","platform engineering","it operations","technology operations","it strategy"],
    tech:["azure","aws","gcp","oracle","vmware","kubernetes"],
    neg:["ai","ml","data science","observability","sre","risk","grc","security","finance"],
    group:"leadership" },
  { key:"risk", label:"Risk",
    keywords:["risk","model risk","operational risk","regulatory","compliance","grc","basel","sox"],
    tech:["actimize","sas risk","oracle grc","metricstream"],
    neg:["ai","ml","observability","sre","data engineering","architect"],
    group:"leadership" },
  { key:"finance_tech", label:"Finance Tech",
    keywords:["chief financial officer","cfo","finance","financial","accounting","controller","treasury","finance technology","financial systems","finance systems","erp finance","finance transformation","finance it"],
    tech:["sap","oracle erp","workday","netsuite","coupa","hyperion"],
    neg:["security","observability","sre","risk","grc","ai","ml","data engineering","architect"],
    group:"leadership" },
  { key:"tech_leadership", label:"Technical Leadership",
    keywords:["engineering","technology","it","platform","infrastructure","program management office","pmo"],
    tech:[],
    neg:["ai","ml","security","observability","sre","risk","grc","finance","accounting","data governance","data platform","architect","architecture"],
    group:"leadership" }
];

/* tags */
const TAGS = {
  "Snowflake":["snowflake"],
  "Kafka":["kafka","apache kafka"],
  "Airflow":["airflow","apache airflow"],
  "Spark":["spark","apache spark"],
  "dbt":["dbt"],
  "BigQuery":["bigquery"],
  "Redshift":["redshift"],
  "Glue":["glue","aws glue"],
  "Splunk":["splunk"],
  "Elastic":["elastic","elasticsearch","elk","elastic stack"],
  "Datadog":["datadog","data dog"],
  "New Relic":["new relic","newrelic"],
  "Dynatrace":["dynatrace","dyna trace"],
  "Grafana":["grafana","grafana labs"],
  "Prometheus":["prometheus"],
  "Microsoft Sentinel":["microsoft sentinel","azure sentinel","ms sentinel"],
  "Palo Alto":["palo alto","palo alto networks","panw"],
  "CrowdStrike":["crowdstrike"],
  "Okta":["okta"],
  "Zscaler":["zscaler"],
  "Azure":["azure","microsoft azure"],
  "AWS":["aws","amazon web services"],
  "GCP":["gcp","google cloud"],
  "Oracle":["oracle","oracle cloud","oracle db"],
  "Kubernetes":["kubernetes","k8s"],
  "VMware":["vmware"],
  "TensorFlow":["tensorflow","tf"],
  "PyTorch":["pytorch","torch"],
  "SageMaker":["sagemaker","amazon sagemaker"],
  "Vertex AI":["vertex ai","vertex"],
  "MLflow":["mlflow","ml flow"],
  "Kubeflow":["kubeflow","kube flow"],
  "Hugging Face":["hugging face","hf"],
  "Databricks":["databricks","dbx"],
  "SAP":["sap"],
  "Workday":["workday"],
  "NetSuite":["netsuite"],
  "Coupa":["coupa"],
  "Hyperion":["hyperion"],
  "Actimize":["actimize"],
  "SAS Risk":["sas risk"],
  "Oracle GRC":["oracle grc"],
  "MetricStream":["metricstream"]
};

/* scoring */
const W = {kw:3, tech:2, neg:-3, leadBias:2, pracBias:2};
function scoreDomain(hay, domain, seniority){
  let s = 0;
  domain.keywords.forEach(k => { if (has(hay, k)) s += W.kw; });
  domain.tech.forEach(k => { if (has(hay, k)) s += W.tech; });
  domain.neg.forEach(k => { if (has(hay, k)) s += W.neg; });

  if (domain.group === "leadership" && isLeadership(seniority.level)) s += W.leadBias;
  if (domain.group === "practitioner" && isPractitioner(seniority.level)) s += W.pracBias;

  if (domain.key === "finance_tech" && isLeadership(seniority.level) &&
      ["finance","financial","finance technology","financial systems","erp finance","accounting"].some(t => has(hay,t))) {
    s += 2;
  }
  if (["splunk"].some(t => has(hay,t)) && ["security","soc","siem","ciso"].some(t => has(hay,t)) && domain.key==="security") {
    s += 1;
  }
  return s;
}
function collectTags(hay){
  const out = [];
  for (const [name, patterns] of Object.entries(TAGS)){
    if (patterns.some(p => has(hay, norm(p)))) out.push(name);
  }
  return out.slice(0, 12);
}
function mapDomainToPersona(domainKey){
  switch(domainKey){
    case "ai_ml": return "Head of AI Persona";
    case "data_eng": return "Lead Data Engineer Persona";
    case "data_arch": return "Enterprise Architect Persona";
    case "security": return "CISO Persona";
    case "observability": return "Director of Observability Persona";
    case "cio_it": return "CIO Persona";
    case "risk": return "Chief Risk Officer Persona";
    case "finance_tech": return "CFO Persona";
    case "tech_leadership": return "Technical Leadership Persona";
    default: return "Other";
  }
}

/* classifier */
const THRESH_DOMAIN = 3;
function classify(jobTitle){
  if (!jobTitle || !jobTitle.trim()) {
    return { persona:"Other", domain:"Unknown", seniority:"other", subordinate:false, domain_tags:[] };
  }

  let hay = norm(jobTitle);
  hay = augment(hay);
  
  // media blacklist: short-circuit reporter-type titles
  if (["reporter","journalist","editor","news","press"].some(t => has(hay,t))) {
    const tags = collectTags(hay);
    return {
      persona:"Other",
      domain:"Unknown",
      seniority:"other",
      subordinate:false,
      domain_tags: tags
    };
  }
  const seniority = detectSeniority(hay);

  const scored = DOMAINS.map(d => ({
    key:d.key, label:d.label, score:scoreDomain(hay,d,seniority)
  })).sort((a,b)=>b.score-a.score);

  if (scored.length>1 && scored[0].score === scored[1].score) {
    const keys = new Set([scored[0].key, scored[1].key]);
    if (keys.has("security") && keys.has("observability")) {
      const preferSec = ["security","soc","siem","ciso"].some(t => has(hay,t));
      const idx = scored.findIndex(s => s.key === (preferSec ? "security" : "observability"));
      if (idx > 0) { const best = scored.splice(idx,1)[0]; scored.unshift(best); }
    }
  }

  const best = scored[0];
  const tags = collectTags(hay);

  if (!best || best.score < THRESH_DOMAIN) {
    return {
      persona:"Other",
      domain:"Unknown",
      seniority: seniority.name,
      subordinate: isSubordinate(seniority),
      domain_tags: tags
    };
  }

  return {
    persona: mapDomainToPersona(best.key),
    domain: best.label,
    seniority: seniority.name,
    subordinate: isSubordinate(seniority),
    domain_tags: tags
  };
}

--702236a96fafce739db8dc55bc4c381b013c25fee8da55a372eae7254f38--

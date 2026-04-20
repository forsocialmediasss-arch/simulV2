import { useState, useEffect, useRef } from "react";
import { MODULES, ROLES, SECTORS, LIVE_STARTERS } from "./data/constants";
import { generateScenarios, sendSimMessage, requestEvaluation, sendLiveMessage } from "./ai/aiClient";
import { NegoLogo }  from "./components/NegoLogo";
import { Spinner }   from "./components/Spinner";
import { Bubble }    from "./components/Bubble";
import { EvalText }  from "./components/EvalText";
import { SctHdr }    from "./components/SctHdr";

const SEL={width:"100%",padding:"7px 9px",borderRadius:7,border:"1px solid #444",background:"#1a1a1a",color:"#f0f0f0",fontSize:12.5,outline:"none",cursor:"pointer",fontFamily:"inherit"};

export default function App(){
  const[view,setView]=useState("welcome");
  const[nameInp,setNameInp]=useState("");
  const[user,setUser]=useState("");
  const[mIdx,setMIdx]=useState(0);
  const[sIdx,setSIdx]=useState(0);
  const[role,setRole]=useState("commercial");
  const[sector,setSector]=useState("tech");
  const[customs,setCustoms]=useState({});
  const[msgs,setMsgs]=useState([]);
  const[liveMsgs,setLiveMsgs]=useState([]);
  const[inp,setInp]=useState("");
  const[liveInp,setLiveInp]=useState("");
  const[loading,setLoading]=useState(false);
  const[liveLoad,setLiveLoad]=useState(false);
  const[active,setActive]=useState(false);
  const[scenarios,setScenarios]=useState([]);
  const[scLoad,setScLoad]=useState(false);
  const[retry,setRetry]=useState(0);
  const[evalOpen,setEvalOpen]=useState(false);
  const[evalTxt,setEvalTxt]=useState("");
  const[evalLoad,setEvalLoad]=useState(false);
  const[tab,setTab]=useState("config");
  const[copied,setCopied]=useState(false);
  const chatEnd=useRef(null),liveEnd=useRef(null),inpRef=useRef(null),liveRef=useRef(null),cache=useRef({}),tok=useRef(0);

  useEffect(()=>{
    try{const p=new URLSearchParams(window.location.search).get("p");if(p){setUser(decodeURIComponent(p));setView("main");return;}}catch(_){}
    try{const s=localStorage.getItem("nb_user");if(s){setUser(s);setView("main");}}catch(_){}
  },[]);

  useEffect(()=>{
    if(view!=="main")return;
    const key=mIdx+"|"+role+"|"+sector;
    if(cache.current[key]){setScenarios(cache.current[key]);setScLoad(false);return;}
    const t=++tok.current;
    setScLoad(true);setScenarios([]);
    const mod=MODULES[mIdx],ro=ROLES.find(r=>r.id===role)||ROLES[0],so=SECTORS.find(s=>s.id===sector)||SECTORS[0];
    generateScenarios(mod,ro,so).then(data=>{
      if(tok.current!==t)return;
      cache.current[key]=data;setScenarios(data);setSIdx(0);setScLoad(false);
    });
  },[mIdx,role,sector,view,retry]);

  useEffect(()=>{chatEnd.current?.scrollIntoView({behavior:"smooth"});},[msgs]);
  useEffect(()=>{liveEnd.current?.scrollIntoView({behavior:"smooth"});},[liveMsgs]);

  function persist(n){try{localStorage.setItem("nb_user",n);}catch(_){}try{const u=new URL(window.location.href);u.searchParams.set("p",encodeURIComponent(n));window.history.replaceState({},"",u.toString());}catch(_){}}
  function go(){const n=nameInp.trim();if(!n)return;setUser(n);persist(n);setView("main");}
  function clr(){setMsgs([]);setActive(false);setEvalOpen(false);setEvalTxt("");setTab("config");}
  function start(){if(!scenarios[sIdx])return;setMsgs([{role:"ai",content:scenarios[sIdx].opening,opening:true}]);setActive(true);setTab("chat");setTimeout(()=>inpRef.current?.focus(),120);}
  function doRetry(){const k=mIdx+"|"+role+"|"+sector;delete cache.current[k];setRetry(c=>c+1);}

  async function sendSim(){
    const t=inp.trim();if(!t||loading||!scenarios[sIdx])return;setInp("");
    const sc=scenarios[sIdx],mod=MODULES[mIdx],ro=ROLES.find(r=>r.id===role)||ROLES[0],so=SECTORS.find(s=>s.id===sector)||SECTORS[0],cu=customs[mIdx]||"";
    const nu={role:"user",content:t},hist=[...msgs,nu];
    setMsgs([...hist,{role:"ai",content:null,loading:true}]);setLoading(true);
    try{const r=await sendSimMessage(mod,sc,ro,so,cu,hist);setMsgs(p=>[...p.slice(0,-1),{role:"ai",content:r}]);}
    catch(e){setMsgs(p=>[...p.slice(0,-1),{role:"ai",content:"⚠️ "+e.message,error:true}]);}
    setLoading(false);
  }

  async function getEval(){
    if(!scenarios[sIdx]||msgs.length<3)return;
    setEvalOpen(true);setEvalTxt("");setEvalLoad(true);
    const sc=scenarios[sIdx],mod=MODULES[mIdx],ro=ROLES.find(r=>r.id===role)||ROLES[0],so=SECTORS.find(s=>s.id===sector)||SECTORS[0],cu=customs[mIdx]||"";
    try{const r=await requestEvaluation(mod,sc,ro,so,cu,msgs);setEvalTxt(r);}
    catch(e){setEvalTxt("⚠️ "+e.message);}
    setEvalLoad(false);
  }

  async function sendLive(){
    const t=liveInp.trim();if(!t||liveLoad)return;setLiveInp("");
    const nm=[...liveMsgs,{role:"user",content:t}];
    setLiveMsgs([...nm,{role:"ai",content:null,loading:true}]);setLiveLoad(true);
    try{const r=await sendLiveMessage(nm);setLiveMsgs(p=>[...p.slice(0,-1),{role:"ai",content:r}]);}
    catch(e){setLiveMsgs(p=>[...p.slice(0,-1),{role:"ai",content:"⚠️ "+e.message,error:true}]);}
    setLiveLoad(false);
  }

  function copyLink(){try{const u=new URL(window.location.href);u.searchParams.set("p",encodeURIComponent(user));navigator.clipboard.writeText(u.toString());setCopied(true);setTimeout(()=>setCopied(false),2000);}catch(_){}}

  const mod=MODULES[mIdx],curSc=scenarios[sIdx],cu=customs[mIdx]||"",isLive=view==="live";

  if(view==="welcome")return(
    <div style={{minHeight:"100vh",background:"linear-gradient(145deg,#061123 0%,#0a1f3d 100%)",display:"flex",alignItems:"center",justifyContent:"center",padding:20,fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"}}>
      <div style={{background:"#fff",borderRadius:16,padding:"40px 44px",maxWidth:400,width:"100%",boxShadow:"0 28px 64px rgba(0,0,0,.45)"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:6}}>
          <NegoLogo size={44}/>
          <div><div style={{fontWeight:900,fontSize:20,color:"#061123",letterSpacing:1,lineHeight:1}}>NEGOBOOSTER</div><div style={{fontSize:10,color:"#00b894",letterSpacing:3,fontWeight:600}}>SIMULATEUR</div></div>
        </div>
        <p style={{color:"#555",fontSize:13,marginBottom:28}}>Simulateur de négociation professionnel</p>
        <label style={{fontSize:13,fontWeight:600,color:"#2C2C2C",display:"block",marginBottom:7}}>Votre prénom</label>
        <input value={nameInp} onChange={e=>setNameInp(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()} placeholder="Entrez votre prénom…" autoFocus style={{width:"100%",padding:"11px 13px",borderRadius:9,border:"1.5px solid "+(nameInp.trim()?"#007BFF":"#ddd"),fontSize:15,outline:"none",boxSizing:"border-box",marginBottom:12,fontFamily:"inherit",color:"#2C2C2C"}}/>
        <button onClick={go} disabled={!nameInp.trim()} style={{width:"100%",padding:"12px",background:nameInp.trim()?"#007BFF":"#c8d3e6",color:"#fff",border:"none",borderRadius:9,fontSize:15,fontWeight:700,cursor:nameInp.trim()?"pointer":"not-allowed"}}>Accéder à mon espace →</button>
        <p style={{color:"#999",fontSize:11,textAlign:"center",marginTop:12}}>Un lien personnel est créé automatiquement</p>
      </div>
    </div>
  );

  return(
    <div style={{display:"flex",flexDirection:"column",height:"100vh",background:"#f5f5f5",fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",overflow:"hidden"}}>
      <header style={{background:"#061123",borderBottom:"1px solid #0d2a42",padding:"0 18px",height:52,display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}><NegoLogo size={32}/><div><div style={{fontWeight:900,fontSize:14,color:"#00ffcc",letterSpacing:1.5,lineHeight:1}}>NEGOBOOSTER</div><div style={{fontSize:8.5,color:"#00c9e0",letterSpacing:2.5,opacity:.8}}>SIMULATEUR</div></div></div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <button onClick={()=>setView(isLive?"main":"live")} style={{padding:"5px 13px",border:"none",borderRadius:7,background:isLive?"#32CD32":"rgba(50,205,50,.18)",color:isLive?"#fff":"#32CD32",cursor:"pointer",fontSize:12,fontWeight:700}}>⚡ LIVE NEGO</button>
          <button onClick={copyLink} style={{padding:"5px 10px",border:"1px solid #1a3a5c",borderRadius:7,background:"transparent",color:copied?"#00ffcc":"#7a9bbf",cursor:"pointer",fontSize:11.5}}>{copied?"✓ Copié":"Mon lien"}</button>
          <div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#007BFF,#00ffcc)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:"#061123",flexShrink:0}}>{(user[0]||"?").toUpperCase()}</div>
        </div>
      </header>
      <div className="mtabs" style={{display:"none",flexShrink:0}}>
        {[["config","Config"],["chat",isLive?"Live":"Sim"]].map(([t,l])=><button key={t} onClick={()=>setTab(t)} style={{flex:1,padding:9,border:"none",background:tab===t?"#007BFF":"#061123",color:"#fff",cursor:"pointer",fontSize:12,fontWeight:tab===t?700:400}}>{l}</button>)}
      </div>
      <div style={{flex:1,display:"flex",overflow:"hidden"}}>
        <aside className={tab==="chat"?"sidebar hide-mobile":"sidebar"} style={{width:290,background:"#2C2C2C",display:"flex",flexDirection:"column",flexShrink:0,overflowY:"auto",borderRight:"1px solid #444"}}>
          <div style={{padding:"10px 16px 8px",background:"#222",borderBottom:"1px solid #444"}}><div style={{fontSize:11,color:"#777"}}>{isLive?"Coach IA Libre":"Module "+mod.id+"/9"}</div></div>
          {isLive?(
            <div style={{display:"flex",flexDirection:"column",flex:1}}>
              <SctHdr label="À propos" accent="#32CD32"/>
              <div style={{padding:"10px 16px 12px",background:"#1a3a1a"}}><p style={{fontSize:12,color:"#aaa",lineHeight:1.65}}>Mode libre. Conseil, simulation de rôle, formulations précises.</p></div>
              <SctHdr label="Démarrages" accent="#32CD32"/>
              <div style={{padding:"10px 16px",background:"#2C2C2C",flex:1}}>{LIVE_STARTERS.map((s,i)=><button key={i} onClick={()=>{setLiveInp(s);liveRef.current?.focus();}} style={{width:"100%",textAlign:"left",padding:"8px 10px",borderRadius:7,border:"1px solid #444",background:"transparent",color:"#aaa",cursor:"pointer",fontSize:11.5,marginBottom:5,lineHeight:1.4,fontFamily:"inherit"}}>{s}</button>)}</div>
              <div style={{padding:"12px 16px 18px",background:"#222"}}><button onClick={()=>{setLiveMsgs([]);setLiveInp("");}} style={{width:"100%",padding:"9px",border:"1px solid #444",borderRadius:8,background:"transparent",color:"#aaa",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>Effacer</button></div>
            </div>
          ):(
            <div style={{display:"flex",flexDirection:"column",flex:1}}>
              <SctHdr label="Technique de négociation" accent="#007BFF"/>
              <div style={{padding:"10px 16px 12px",background:"#1a3a5c"}}>
                <select value={mIdx} onChange={e=>{setMIdx(parseInt(e.target.value,10));clr();}} style={{...SEL,background:"#0d2a47",borderColor:"#1e4a7a"}}>{MODULES.map((m,i)=><option key={i} value={i}>M{m.id} — {m.title}</option>)}</select>
                <div style={{marginTop:9,padding:"9px 11px",background:"#0d2a47",borderRadius:8,border:"1px solid #1e4a7a"}}>
                  <p style={{fontSize:12,color:"#66b3ff",marginBottom:3,fontWeight:600}}>{mod.title}</p>
                  <p style={{fontSize:11,color:"#99ccff",lineHeight:1.55,marginBottom:7}}>{mod.concept}</p>
                  <div style={{borderTop:"1px solid #1e4a7a",paddingTop:7}}><p style={{fontSize:9.5,fontWeight:700,color:"#5599cc",letterSpacing:.8,marginBottom:3}}>TECHNIQUE CLÉ</p><p style={{fontSize:11,color:"#7aaddd",lineHeight:1.5}}>{mod.tip}</p></div>
                </div>
              </div>
              <SctHdr label="Votre profil" accent="#32CD32"/>
              <div style={{padding:"10px 16px 12px",background:"#1a3a1a"}}>
                <label style={{fontSize:10.5,color:"#6abf6a",display:"block",marginBottom:4}}>Métier</label>
                <select value={role} onChange={e=>{setRole(e.target.value);clr();}} style={{...SEL,background:"#0d2a0d",borderColor:"#2d5c2d",marginBottom:9}}>{ROLES.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select>
                <label style={{fontSize:10.5,color:"#6abf6a",display:"block",marginBottom:4}}>Secteur</label>
                <select value={sector} onChange={e=>{setSector(e.target.value);clr();}} style={{...SEL,background:"#0d2a0d",borderColor:"#2d5c2d"}}>{SECTORS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select>
              </div>
              <SctHdr label="Scénarios" accent="#ffffff"/>
              <div style={{padding:"10px 16px 12px",background:"#333"}}>
                {scLoad&&<div>{[0,1,2,3,4].map(i=><div key={i} style={{height:48,borderRadius:8,background:"#444",marginBottom:5,animation:"pulse 1.4s infinite",animationDelay:(i*.1)+"s"}}/>)}<div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,marginTop:6}}><Spinner sz={13} col="#777"/><span style={{fontSize:11,color:"#777"}}>Génération de 10 scénarios…</span></div></div>}
                {!scLoad&&scenarios.map((s,i)=>{const a=sIdx===i;return(<button key={i} onClick={()=>{setSIdx(i);clr();}} style={{width:"100%",textAlign:"left",padding:"9px 10px",borderRadius:8,border:"1px solid "+(a?"#007BFF":"#444"),marginBottom:5,background:a?"#0d2a47":"transparent",cursor:"pointer"}}><div style={{display:"flex",gap:7}}><span style={{fontSize:10,fontWeight:700,color:a?"#66b3ff":"#777",marginTop:2}}>#{i+1}</span><div><div style={{fontSize:12.5,fontWeight:600,color:a?"#cce5ff":"#f0f0f0",marginBottom:2,lineHeight:1.3}}>{s.title}</div><div style={{fontSize:11,color:"#aaa",lineHeight:1.4}}>{s.setup}</div></div></div></button>);})}
                {!scLoad&&scenarios.length===0&&<div style={{textAlign:"center",padding:"14px",background:"#3a3a3a",borderRadius:9,border:"1px solid #444"}}><p style={{fontSize:12,color:"#fca5a5",marginBottom:10}}>Aucun scénario</p><button onClick={doRetry} style={{padding:"7px 18px",background:"#007BFF",color:"#fff",border:"none",borderRadius:7,fontSize:12,cursor:"pointer",fontWeight:600}}>Réessayer</button></div>}
              </div>
              <SctHdr label={"Situation perso — M"+mod.id} accent="#32CD32"/>
              <div style={{padding:"10px 16px 12px",background:"#1a3a1a"}}>
                <p style={{fontSize:11,color:"#aaa",marginBottom:7,lineHeight:1.5}}>Remplace le scénario par votre propre situation</p>
                <textarea value={cu} rows={3} onChange={e=>{setCustoms(p=>({...p,[mIdx]:e.target.value}));clr();}} placeholder="Votre situation réelle…" style={{...SEL,background:"#0d2a0d",borderColor:"#2d5c2d",resize:"vertical",lineHeight:1.5,padding:"8px 9px"}}/>
              </div>
              <SctHdr label="Action" accent="#32CD32"/>
              <div style={{padding:"12px 16px 20px"}}>
                {!active?<button onClick={start} disabled={scLoad||scenarios.length===0} style={{width:"100%",padding:"11px",background:scLoad||scenarios.length===0?"#3a3a3a":"#007BFF",color:scLoad||scenarios.length===0?"#666":"#fff",border:"none",borderRadius:9,fontSize:13.5,fontWeight:700,cursor:scLoad||scenarios.length===0?"not-allowed":"pointer"}}>{scLoad?"Génération…":"Lancer la simulation"}</button>
                :<button onClick={clr} style={{width:"100%",padding:"11px",background:"#3a3a3a",color:"#aaa",border:"1px solid #444",borderRadius:9,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Effacer et recommencer</button>}
              </div>
            </div>
          )}
        </aside>
        <main className={tab==="config"?"chat-area hide-mobile":"chat-area"} style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",background:"#fff"}}>
          <div style={{background:isLive?"#edfaed":"#e8f4ff",borderBottom:"1px solid "+(isLive?"#9de89d":"#99ccff"),padding:"8px 20px",display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:isLive?"#32CD32":"#007BFF"}}/>
            <span style={{fontWeight:700,color:isLive?"#1a7a1a":"#005cbf",fontSize:12.5}}>{isLive?"Coach IA — Contexte libre":"M"+mod.id+" · "+mod.title}</span>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"20px 24px"}}>
            {isLive?(liveMsgs.length===0?(<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",textAlign:"center",padding:30}}><div style={{width:60,height:60,borderRadius:16,background:"#061123",border:"1px solid #00c9e0",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:14}}><NegoLogo size={36}/></div><p style={{fontSize:15,fontWeight:700,color:"#2C2C2C",marginBottom:6}}>Votre coach est prêt</p><p style={{fontSize:13,maxWidth:360,lineHeight:1.65,color:"#555"}}>Décrivez votre situation ou choisissez un démarrage à gauche.</p></div>):liveMsgs.map((m,i)=><Bubble key={i} m={m} user={user}/>)):
            (!active?(<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",textAlign:"center",padding:24}}><div style={{width:56,height:56,borderRadius:14,background:"#061123",border:"1px solid #00c9e0",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:14}}><NegoLogo size={32}/></div><h2 style={{margin:"0 0 6px",color:"#2C2C2C",fontSize:19,fontWeight:700}}>{mod.title}</h2><p style={{maxWidth:400,lineHeight:1.65,fontSize:13,color:"#555",marginBottom:18}}>{mod.concept}</p>{curSc&&<div style={{background:"#f5f5f5",borderRadius:12,padding:"14px 18px",maxWidth:420,border:"1px solid #e0e0e0",textAlign:"left"}}><div style={{fontSize:10.5,fontWeight:700,color:"#007BFF",marginBottom:5}}>SCÉNARIO</div><div style={{fontWeight:700,color:"#2C2C2C",marginBottom:4,fontSize:14}}>{curSc.title}</div><div style={{color:"#555",fontSize:12.5,lineHeight:1.55}}>{curSc.setup}</div></div>}<p style={{color:"#999",fontSize:12,marginTop:14}}>Sélectionnez un scénario et lancez</p></div>):msgs.map((m,i)=><Bubble key={i} m={m} user={user}/>))}
            <div ref={isLive?liveEnd:chatEnd}/>
          </div>
          {(isLive||active)&&(
            <div style={{padding:"12px 20px 16px",background:"#f5f5f5",borderTop:"1px solid #e0e0e0",flexShrink:0}}>
              <div style={{display:"flex",gap:8,marginBottom:isLive?0:9}}>
                <input ref={isLive?liveRef:inpRef} value={isLive?liveInp:inp} onChange={e=>isLive?setLiveInp(e.target.value):setInp(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){isLive?sendLive():sendSim();}}} disabled={isLive?liveLoad:loading} placeholder={isLive?"Votre situation ou question…":"Répondez à votre interlocuteur…"} style={{flex:1,padding:"10px 14px",borderRadius:10,border:"1.5px solid "+((isLive?liveInp:inp)?(isLive?"#32CD32":"#007BFF"):"#ddd"),fontSize:13.5,outline:"none",background:"#fff",fontFamily:"inherit",color:"#2C2C2C"}}/>
                <button onClick={isLive?sendLive:sendSim} disabled={(isLive?liveLoad:loading)||(isLive?!liveInp.trim():!inp.trim())} style={{padding:"10px 20px",background:(isLive?liveLoad:loading)||(isLive?!liveInp.trim():!inp.trim())?"#ccc":isLive?"#32CD32":"#007BFF",color:"#fff",border:"none",borderRadius:10,cursor:"pointer",fontWeight:700,fontSize:13,display:"flex",alignItems:"center",gap:6}}>{(isLive?liveLoad:loading)?<Spinner sz={15} col="#fff"/>:"Envoyer"}</button>
              </div>
              {!isLive&&<div style={{display:"flex",gap:8}}>
                <button onClick={getEval} disabled={msgs.length<3||loading} style={{flex:1,padding:"9px",background:msgs.length>=3&&!loading?"#edfaed":"#f5f5f5",border:"1.5px solid "+(msgs.length>=3&&!loading?"#9de89d":"#e0e0e0"),borderRadius:9,cursor:msgs.length>=3&&!loading?"pointer":"not-allowed",fontSize:12.5,color:msgs.length>=3&&!loading?"#1a7a1a":"#999",fontWeight:600,fontFamily:"inherit"}}>Obtenir mon évaluation</button>
                <button onClick={clr} style={{padding:"9px 15px",background:"#f5f5f5",border:"1px solid #e0e0e0",borderRadius:9,cursor:"pointer",fontSize:12,color:"#555",fontFamily:"inherit"}}>Effacer</button>
              </div>}
            </div>
          )}
        </main>
      </div>
      {evalOpen&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",display:"flex",justifyContent:"flex-end",zIndex:1000}}>
          <div style={{width:"min(520px,100%)",background:"#fff",display:"flex",flexDirection:"column",animation:"slideIn .22s ease",boxShadow:"-8px 0 40px rgba(0,0,0,.2)"}}>
            <div style={{padding:"14px 20px",borderBottom:"1px solid #e0e0e0",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0,background:evalLoad?"#edfaed":"#f5f5f5"}}>
              <div><div style={{fontWeight:800,fontSize:16,color:"#2C2C2C"}}>Évaluation de performance</div><div style={{fontSize:11.5,color:"#555",marginTop:2}}>{mod.title}{curSc?" · "+curSc.title:""}</div></div>
              <button onClick={()=>setEvalOpen(false)} style={{width:32,height:32,borderRadius:"50%",border:"1px solid #e0e0e0",background:"#fff",cursor:"pointer",fontSize:18,color:"#555",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:"20px 24px"}}>
              {evalLoad?<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"60%",gap:14}}><Spinner sz={36} col="#32CD32"/><p style={{color:"#555",fontSize:14,fontWeight:600}}>Analyse en cours…</p></div>:<EvalText txt={evalTxt}/>}
            </div>
            {!evalLoad&&evalTxt&&<div style={{padding:"12px 20px",borderTop:"1px solid #e0e0e0",display:"flex",gap:8,flexShrink:0}}>
              <button onClick={()=>{setEvalOpen(false);clr();}} style={{flex:1,padding:"10px",background:"#007BFF",color:"#fff",border:"none",borderRadius:9,fontSize:13,fontWeight:700,cursor:"pointer"}}>Nouveau scénario</button>
              <button onClick={()=>setEvalOpen(false)} style={{padding:"10px 16px",background:"#f5f5f5",border:"1px solid #e0e0e0",borderRadius:9,fontSize:13,cursor:"pointer",color:"#555"}}>Continuer</button>
            </div>}
          </div>
        </div>
      )}
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}} @keyframes dot{0%,100%{opacity:.2;transform:scale(.85)}50%{opacity:1;transform:scale(1)}} @keyframes pulse{0%,100%{opacity:.35}50%{opacity:.65}} @keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}
        *{box-sizing:border-box;margin:0;padding:0} select option{background:#0d2a0d}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#c0cce0;border-radius:3px}
        .mtabs{display:none!important}.sidebar{display:flex!important}.chat-area{display:flex!important}
        @media(max-width:720px){.mtabs{display:flex!important;background:#061123}.hide-mobile{display:none!important}.sidebar,.chat-area{width:100%!important}}
      `}</style>
    </div>
  );
}
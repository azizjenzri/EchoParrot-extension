const $t="modulepreload",qt=function(e){return"/"+e},pt={},xt=function(t,o,s){let n=Promise.resolve();if(o&&o.length>0){document.getElementsByTagName("link");const i=document.querySelector("meta[property=csp-nonce]"),r=(i==null?void 0:i.nonce)||(i==null?void 0:i.getAttribute("nonce"));n=Promise.allSettled(o.map(m=>{if(m=qt(m),m in pt)return;pt[m]=!0;const l=m.endsWith(".css"),p=l?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${m}"]${p}`))return;const g=document.createElement("link");if(g.rel=l?"stylesheet":$t,l||(g.as="script"),g.crossOrigin="",g.href=m,r&&g.setAttribute("nonce",r),document.head.appendChild(g),l)return new Promise((v,x)=>{g.addEventListener("load",v),g.addEventListener("error",()=>x(new Error(`Unable to preload CSS for ${m}`)))})}))}function w(i){const r=new Event("vite:preloadError",{cancelable:!0});if(r.payload=i,window.dispatchEvent(r),!r.defaultPrevented)throw i}return n.then(i=>{for(const r of i||[])r.status==="rejected"&&w(r.reason);return t().catch(w)})};let nt=0,ie=new Map,$e=null,Ye=[];const zt=["app.echoparrot.com"];let Ke=null,Ve=null,pe=null,He=[];chrome.runtime.sendMessage({action:"contentScriptReady"});const Qe=e=>String(e||"").replace(/[^\d+]/g,""),Bt=()=>{const e=Array.from(ie.entries());chrome.storage.local.set({echoSelectionState:e}).catch(()=>null)},It=async()=>{try{const{echoSelectionState:e}=await chrome.storage.local.get("echoSelectionState");Array.isArray(e)&&e.forEach(([t,o])=>{ie.set(t,o)})}catch{}},Dt=()=>{chrome.storage.local.remove("echoSelectionState").catch(()=>null)},Me=e=>String(e||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),bt=(e,t)=>{const o=Qe((e==null?void 0:e.phone)||"");return!o||o.length<5?null:{id:String((e==null?void 0:e.id)||`${o}-${t}`),name:String((e==null?void 0:e.name)||"Inconnu").trim()||"Inconnu",phone:o,status:["pending","called","failed","skipped"].includes(e==null?void 0:e.status)?e.status:"pending",notes:String((e==null?void 0:e.notes)||""),crm:e==null?void 0:e.crm,sourceUrl:e==null?void 0:e.sourceUrl,updatedAt:e==null?void 0:e.updatedAt}},We=async()=>{const e=await chrome.storage.local.get(["callQueue","callQueueIndex"]),t=Array.isArray(e.callQueue)?e.callQueue.map((s,n)=>bt(s,n)).filter(s=>!!s):[],o=typeof e.callQueueIndex=="number"?Math.max(0,Math.min(e.callQueueIndex,Math.max(t.length-1,0))):0;return{queue:t,index:o}},Ht=e=>{const t=document.getElementById("dialer-number-input"),o=document.getElementById("dialer-number-display");t&&(t.value=Qe(e),o&&(o.textContent=t.value),t.focus())},yt=(e,t)=>{var o;if(e.length===0)return 0;for(let s=1;s<=e.length;s++){const n=(t+s)%e.length;if(((o=e[n])==null?void 0:o.status)==="pending")return n}return Math.min(t,e.length-1)},Ge=async(e,t)=>{await chrome.storage.local.set({callQueue:e,callQueueIndex:Math.max(0,Math.min(t,Math.max(e.length-1,0))),callQueueUpdatedAt:new Date().toISOString()})},Te=async(e=null)=>{const t=document.getElementById("echoparrot-call-queue");if(!t)return;const{queue:o,index:s}=await We(),n=o[s]||null,w=o.filter(c=>c.status==="pending").length,i=o.filter(c=>c.status!=="pending").length,r=o.length?Math.round(i/o.length*100):0,m=c=>c==="pending"?"#facc15":c==="called"?"#86efac":c==="failed"?"#fca5a5":"#d1d5db",l=c=>c==="pending"?"rgba(250,204,21,0.12)":c==="called"?"rgba(134,239,172,0.12)":c==="failed"?"rgba(252,165,165,0.12)":"rgba(209,213,219,0.08)",p=o.slice(s+1).filter(c=>c.status==="pending").slice(0,3),g=document.createElement("div");g.innerHTML=`
        <style>
            @keyframes ep-slide-in-right { from { opacity:0; transform:translateX(28px); } to { opacity:1; transform:translateX(0); } }
            @keyframes ep-slide-in-left  { from { opacity:0; transform:translateX(-28px); } to { opacity:1; transform:translateX(0); } }
            @keyframes ep-fade-in        { from { opacity:0; } to { opacity:1; } }
            #ep-contact-card { animation: ${e==="next"?"ep-slide-in-right":e==="prev"?"ep-slide-in-left":"ep-fade-in"} 0.22s ease; }
            .ep-action-btn { transition: filter 0.15s, transform 0.1s; }
            .ep-action-btn:hover { filter: brightness(1.18); transform: translateY(-1px); }
            .ep-action-btn:active { transform: scale(0.95); }
            .ep-upcoming-item:hover { background: #2e2e2e !important; }
        </style>

        <!-- Header row -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="font-size:13px; color:#f5f5f5;">Call queue</strong>
            <span style="font-size:11px; color:#bdbdbd;">${o.length?`${s+1}/${o.length}`:"0/0"} · <span style="color:#86efac;">${w} pending</span></span>
        </div>

        <!-- Progress bar -->
        ${o.length?`
        <div style="height:4px; background:#333; border-radius:4px; margin-bottom:8px; overflow:hidden;">
            <div style="height:100%; width:${r}%; background:linear-gradient(90deg,#2563eb,#86efac); border-radius:4px; transition:width 0.4s ease;"></div>
        </div>`:""}

        ${n?`
            <!-- Current contact card -->
            <div id="ep-contact-card" style="padding:10px 12px; background:#1e1e1e; border:1px solid #454545; border-left:3px solid ${m(n.status)}; border-radius:8px; margin-bottom:8px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <div style="min-width:0;">
                        <div style="font-size:13px; font-weight:700; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${Me(n.name)}</div>
                        <div style="font-size:12px; color:#c7d2fe; margin-top:2px; font-family:monospace; letter-spacing:0.5px;">${Me(n.phone)}</div>
                    </div>
                    <span style="flex-shrink:0; font-size:10px; font-weight:700; padding:2px 8px; border-radius:20px; background:${l(n.status)}; color:${m(n.status)}; text-transform:uppercase; letter-spacing:0.6px;">${n.status}</span>
                </div>
            </div>

            <!-- Notes -->
            <textarea id="echoparrot-queue-notes" placeholder="Notes…" style="width:100%; min-height:48px; box-sizing:border-box; resize:vertical; padding:7px 9px; background:#2a2a2a; border:1px solid #444; border-radius:6px; color:#e5e7eb; font-size:12px; margin-bottom:8px; outline:none; transition:border-color 0.2s;" onfocus="this.style.borderColor='#2563eb'" onblur="this.style.borderColor='#444'">${Me(n.notes)}</textarea>

            <!-- Action buttons -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:6px;">
                <button id="echoparrot-queue-called" class="ep-action-btn" style="padding:8px 4px; border:none; border-radius:7px; background:#166534; color:#86efac; cursor:pointer; font-size:12px; font-weight:600; display:flex; align-items:center; justify-content:center; gap:5px;">
                    ✓ Called
                </button>
                <button id="echoparrot-queue-failed" class="ep-action-btn" style="padding:8px 4px; border:none; border-radius:7px; background:#7f1d1d; color:#fca5a5; cursor:pointer; font-size:12px; font-weight:600; display:flex; align-items:center; justify-content:center; gap:5px;">
                    ✕ Failed
                </button>
                <button id="echoparrot-queue-skip" class="ep-action-btn" style="padding:8px 4px; border:none; border-radius:7px; background:#3a3a3a; color:#d1d5db; cursor:pointer; font-size:12px; font-weight:600;">
                    ↷ Skip
                </button>
                <button id="echoparrot-queue-next" class="ep-action-btn" style="padding:8px 4px; border:none; border-radius:7px; background:#1d4ed8; color:#bfdbfe; cursor:pointer; font-size:12px; font-weight:600;">
                    → Next
                </button>
            </div>
            <button id="echoparrot-queue-save-notes" class="ep-action-btn" style="width:100%; padding:7px; border:1px solid #444; border-radius:7px; background:#2a2a2a; color:#9ca3af; cursor:pointer; font-size:11px; font-weight:600; box-sizing:border-box;">
                💾 Save notes
            </button>

            <!-- Upcoming contacts -->
            ${p.length?`
            <div style="margin-top:10px; border-top:1px solid #333; padding-top:8px;">
                <div style="font-size:10px; color:#6b7280; margin-bottom:5px; text-transform:uppercase; letter-spacing:0.5px;">Up next</div>
                ${p.map((c,E)=>`
                <div class="ep-upcoming-item ep-draggable" draggable="true" data-queue-phone="${Me(c.phone)}" style="display:flex; align-items:center; gap:8px; padding:5px 6px; border-radius:5px; margin-bottom:3px; background:#1a1a1a; cursor:grab; transition:background 0.15s, opacity 0.15s;">
                    <span style="font-size:12px; color:#4b5563; flex-shrink:0; cursor:grab;">⠿</span>
                    <span style="font-size:10px; color:#6b7280; flex-shrink:0;">${E+2}</span>
                    <span style="font-size:11px; color:#d1d5db; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${Me(c.name)}</span>
                    <span style="font-size:10px; color:#6b7280; font-family:monospace; flex-shrink:0;">${Me(c.phone.slice(-4))}</span>
                </div>`).join("")}
            </div>`:""}
        `:`
            <div style="padding:12px; background:#1a1a1a; border:1px dashed #454545; border-radius:8px; font-size:12px; color:#6b7280; text-align:center;">
                📋 Select contacts and send them to EchoParrot to start a queue.
            </div>
        `}
        ${o.length&&i>0?`<div style="font-size:10px; color:#6b7280; margin-top:6px; text-align:right;">${i}/${o.length} completed</div>`:""}
    `,t.innerHTML="",t.appendChild(g),n&&Ht(n.phone);let v=null;t.querySelectorAll(".ep-draggable").forEach(c=>{c.addEventListener("dragstart",()=>{v=c.dataset.queuePhone||null,c.style.opacity="0.4"}),c.addEventListener("dragend",()=>{c.style.opacity="1"}),c.addEventListener("dragover",E=>{E.preventDefault(),c.style.background="#2e2e2e"}),c.addEventListener("dragleave",()=>{c.style.background="#1a1a1a"}),c.addEventListener("drop",async E=>{E.preventDefault(),c.style.background="#1a1a1a";const f=c.dataset.queuePhone;if(!v||!f||v===f)return;const{queue:d,index:y}=await We(),B=d.findIndex(S=>S.phone===v),M=d.findIndex(S=>S.phone===f);if(B===-1||M===-1)return;const j=[...d],[U]=j.splice(B,1);j.splice(M,0,U),await Ge(j,y),await Te()})})},Oe=async(e,t=!1)=>{const{queue:o,index:s}=await We();if(!o[s])return;const n=document.getElementById("echoparrot-queue-notes"),w=(n==null?void 0:n.value)??o[s].notes??"",i=new Date().toISOString();o[s]={...o[s],...e?{status:e}:{},notes:w,updatedAt:i};const r=t?yt(o,s):s;await Ge(o,r);try{const m=o[s],l=Qe(m.phone),{contacts:p=[]}=await chrome.storage.local.get("contacts"),g=p.findIndex(v=>Qe(v.phone||"")===l);g>=0&&(p[g]={...p[g],notes:w,...e?{lastCallStatus:e,lastCalledAt:i}:{}},await chrome.storage.local.set({contacts:p}))}catch{}await Te(t?"next":null)},qe=()=>{try{const e=new URL(window.location.href).hostname;return Ye.concat(zt).some(o=>e===o||e.endsWith(`.${o}`))}catch{return!1}},wt=async e=>{const{isCountryFormattingEnabled:t,defaultCountry:o}=await chrome.storage.local.get(["isCountryFormattingEnabled","defaultCountry"]);if(!t||!o)return e;try{const{parsePhoneNumberFromString:s}=await xt(async()=>{const{parsePhoneNumberFromString:w}=await import("./assets/index.js");return{parsePhoneNumberFromString:w}},[]),n=s(e,o);return(n==null?void 0:n.formatInternational())||e}catch{return e}},vt=()=>{document.querySelectorAll(".echoparrot-btn-wrapper").forEach(t=>t.remove());const e=document.getElementById("echoparrot-control-buttons");e&&e.remove(),document.querySelectorAll(".echoparrot-disabled-notice").forEach(t=>t.remove()),document.querySelectorAll(".echoparrot-original").forEach(t=>{t.style.display="",t.classList.remove("echoparrot-original")})},Nt=e=>{const t=document.getElementById("echoparrot-queue-toast");t&&t.remove();const o=document.createElement("div");o.id="echoparrot-queue-toast",o.style.cssText=`
        position: fixed;
        bottom: 340px;
        right: 20px;
        background: linear-gradient(135deg, #1e3a5f, #2563eb);
        color: #ffffff;
        padding: 12px 18px;
        border-radius: 10px;
        font-size: 13px;
        font-family: Arial, sans-serif;
        font-weight: 600;
        z-index: 10001;
        box-shadow: 0 4px 16px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        gap: 10px;
        opacity: 1;
        transition: opacity 0.4s ease;
        pointer-events: none;
    `,o.innerHTML=`
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${e} contact${e>1?"s":""} ajouté${e>1?"s":""} à la queue EchoParrot</span>
    `,document.body.appendChild(o),setTimeout(()=>{o.style.opacity="0",setTimeout(()=>o.remove(),400)},3e3)},it=()=>{if(document.querySelector(".echoparrot-disabled-notice"))return;const t=document.createElement("div");t.className="echoparrot-disabled-notice",t.style.cssText=`
        position: fixed;
        bottom: 10px;
        right: 10px;
        background: #ffebee;
        color: #d32f2f;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 12px;
        z-index: 9999;
        border: 1px solid #ef9a9a;
    `,t.textContent="EchoParrot: Fonctionnalités désactivées sur ce site",document.body.appendChild(t),setTimeout(()=>t.remove(),3e3)},Se=()=>{try{const e=window.location.hostname.toLowerCase(),t=window.location.href.toLowerCase();return(e==="127.0.0.1"||e==="localhost"||e==="")&&t.includes("queue-test.html")?"hubspot":e.includes("contacts.google.com")?"google_contacts":e.includes("hubspot.com")?"hubspot":e.includes("zoho.com")?"zoho":e.includes("pipedrive.com")?"pipedrive":e.includes("copper.com")||e.includes("prosperworks.com")?"copper":e.includes("salesforce.com")||e.includes("lightning.force.com")?"salesforce":e.includes("gorgias.com")?"gorgias":e.includes("close.com")?"close":e.includes("freshsales")||e.includes("freshworks")?"freshsales":e.includes("karlia")?"karlia":e.includes("sellsy")?"sellsy":e.includes("odoo.com")||t.includes("/web?#id=")?"odoo":"unknown"}catch{return"unknown"}},ke=(e,t=[])=>{var v;if(!e||!(e instanceof Element))return"";const o=x=>(x||"").trim().replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").substring(0,120),s=x=>{const c=o(x),E=c.toLowerCase();return!!(!c||E.includes("favicon_url")||E.includes("favicon")&&E.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(c)||c.includes("/*")||c.includes("*/")||["drag_indicator","more_vert"].some(f=>E.includes(f)))},n=x=>{if(!x)return"";const c=o(x.textContent||"");if(c&&!s(c))return c;const E=o(x.getAttribute("aria-label")||"");if(E&&!s(E))return E;const f=o(x.getAttribute("title")||"");return f&&!s(f)?f:""},w=x=>!x||/^\+?[\d\s\-()]+$/.test(x),i=x=>["appeler","modifier","supprimer","envoyer","call","edit","delete","send"].some(c=>x.toLowerCase().includes(c)),r=[...t,"[data-contact-name]",'[aria-label][role="heading"]',"h1, h2, h3",'div[aria-label]:not([aria-label*="Appeler"])',".FnSee, .gJBRpb, .XXcuqd span",'div[data-id="name"]','div[data-leadin-id="ContactName"]','div[role="heading"]','span[dir="auto"]'],l=e.closest('div[role="listitem"], .XXcuqd, .b8HxTd, .o9Yc0d, .z0H2Od, .Rj2Vlf')||document;for(const x of r){const c=l.querySelector(x),E=n(c);if(E&&!s(E)&&!w(E)&&!i(E))return E}let p=e.parentElement;for(let x=0;x<5&&p;x++){const c=n(p);if(c&&!s(c)&&!w(c)&&p.children.length<=3)return c;p=p.parentElement}const g=Array.from(((v=e.parentElement)==null?void 0:v.children)||[]);for(const x of g)if(x!==e){const c=n(x);if(c&&!s(c)&&!w(c))return c}return""},Rt=e=>{const t=document.getElementById("echoparrot-power-dialer");if(!t){Ze(!0),setTimeout(()=>{const s=document.getElementById("dialer-number-input");s&&(s.value=e,s.focus())},100);return}const o=t.querySelector("#dialer-number-input");o&&(o.value=e,o.focus(),o.style.transform="scale(1.05)",setTimeout(()=>{o.style.transform="scale(1)"},200))},_t=()=>{pe&&document.removeEventListener("click",pe),pe=e=>{var w,i,r;const t=e.target;if(t.closest("input.echoparrot-checkbox")||t.closest("#echoparrot-control-buttons"))return;const o=t.closest(".echoparrot-btn"),s=t.closest('a[href^="tel:"]'),n=m=>{if(!m)return;const l=m.replace(/[^\d+]/g,"");l.length<5||Rt(l)};if(o){e.preventDefault(),e.stopPropagation();const m=o.getAttribute("data-phone")||((i=(w=o.querySelector(".echoparrot-phone-number"))==null?void 0:w.textContent)==null?void 0:i.trim());n(m)}else s&&(e.preventDefault(),e.stopPropagation(),n((r=s.getAttribute("href"))==null?void 0:r.replace("tel:","")))},document.addEventListener("click",pe,!0)},Ct=e=>{document.querySelectorAll(".echoparrot-btn").forEach(t=>{t.classList.toggle("echoparrot-overlay",e)})},Ze=async e=>{var n,w;const t=document.getElementById("echoparrot-power-dialer");console.log("[EchoParrot][Dialer] togglePowerDialer called",{enable:e,exists:!!t,readyState:document.readyState,url:window.location.href});const o=i=>{var m;let r=i;return r?Array.isArray(r==null?void 0:r.goals)?r=r.goals:Array.isArray(r==null?void 0:r.data)?r=r.data:Array.isArray((m=r==null?void 0:r.goals)==null?void 0:m.data)?r=r.goals.data:!Array.isArray(r)&&r&&typeof r=="object"&&(r=Object.values(r).find(p=>Array.isArray(p))||[]):r=[],(r||[]).map(l=>({id:String((l==null?void 0:l.goal_id)||(l==null?void 0:l.id)||(l==null?void 0:l._id)||(l==null?void 0:l.goalId)||"").trim(),name:(l==null?void 0:l.name)||(l==null?void 0:l.goal_name)||""})).filter(l=>l&&l.id)};if((async()=>{try{const i=await chrome.storage.local.get("goals");let r=o(i.goals);if(console.log("[EchoParrot][Dialer] goals from storage",{count:r.length}),r.length===0)try{console.log("[Content] No goals in storage, requesting background to fetch goals"),await chrome.runtime.sendMessage({action:"fetchGoals"});const m=await chrome.storage.local.get("goals");r=o(m.goals),console.log("[EchoParrot][Dialer] goals after fetchGoals",{count:r.length})}catch(m){console.warn("[Content] fetchGoals request failed",m)}He=r,ct(r)}catch(i){console.warn("[Content] Failed loading dialer objectives",i)}})(),e&&!t){console.log("[EchoParrot][Dialer] creating dialer UI");const i=document.createElement("div");i.id="echoparrot-power-dialer",i.style.cssText=`
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: #2d2d2d;
            padding: 15px;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 9999;
            color: #ffffff;
            font-family: Arial, sans-serif;
            width: 300px;
            transition: opacity 0.3s, transform 0.3s;
        `,i.innerHTML=`
            <div id="dialer-header" style="display: flex; align-items: center; cursor: pointer; padding-bottom: 10px; margin-bottom: 0; border-bottom: 1px solid #444; user-select: none;">
                <img src="${chrome.runtime.getURL("assets/favicon.ico")}"
                     style="width: 24px; height: 24px; margin-right: 10px; filter: brightness(0) invert(1); flex-shrink: 0;">
                <h3 style="margin: 0; font-size: 16px; color: rgb(208, 212, 208); flex: 1;">EchoParrot Dialer</h3>
                <button id="dialer-toggle" title="Réduire / Agrandir" style="
                    background: none; border: none; color: #bdbdbd; cursor: pointer;
                    font-size: 20px; line-height: 1; padding: 0 2px; flex-shrink: 0;
                ">−</button>
            </div>
            <div id="dialer-body" style="margin-top: 15px;">
                <div style="margin-bottom: 10px; position: relative;">
                    <input type="text" id="dialer-number-input"
                           style="width: 90%; padding: 10px; background: #3a3a3a; border: none; border-radius: 6px;
                                  color: white; font-size: 20px; font-family: monospace;"
                           placeholder="Composer un numéro">
                    <div id="dialer-number-display" style="display: none;"></div>
                </div>
                <div id="echoparrot-call-queue" style="
                    margin-bottom: 12px;
                    padding: 10px;
                    background: #303030;
                    border: 1px solid #444;
                    border-radius: 10px;
                "></div>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 15px;">
                    ${[1,2,3,4,5,6,7,8,9,"*",0,"#"].map(f=>`
                        <button class="dialer-btn" data-number="${f}" style="
                            padding: 15px 0;
                            border: none;
                            border-radius: 6px;
                            background: #3a3a3a;
                            color: #ffffff;
                            cursor: pointer;
                            font-size: 18px;
                            transition: all 0.2s;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                        ">
                            ${f}
                        </button>
                    `).join("")}
                </div>
                <div style="display: flex; gap: 10px; align-items: center;">
                    <div style="flex: 1;">
                        <select id="dialer-objective" style="
                            width: 100%;
                            padding: 8px;
                            background: #3a3a3a;
                            color: white;
                            border: 1px solid #555;
                            border-radius: 6px;
                            font-size: 14px;
                        ">
                            <option value="">Objectif</option>
                    ${He.filter(f=>f&&f.id).map(f=>`
                        <option value="${f.id}">${f.name}</option>
                    `).join("")}
                        </select>
                    </div>
<button id="dialer-call" style="
    width: 40px;
    height: 40px;
    padding: 0;
    background: #4CAF50;
    color: white;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20.487 17.14L16.422 13.645C15.672 13.059 14.471 13.32 14.123 14.192C13.92 14.706 13.246 15.13 12.707 15.028C10.266 14.61 9.37596 13.72 8.96096 11.279C8.85796 10.74 9.27996 10.066 9.79496 9.864C10.666 9.516 10.926 8.315 10.341 7.565L6.85996 3.503C6.28096 2.758 5.11296 2.738 4.35096 3.5L2.90696 4.943C2.03996 5.81 1.81296 7.291 2.81096 8.28C5.75796 11.225 12.773 18.24 15.72 21.188C16.709 22.186 18.19 21.959 19.057 21.092L20.499 19.648C21.262 18.885 21.242 17.717 20.487 17.14Z" fill="white"/>
    </svg>
</button>

<button id="dialer-clear" style="
    width: 40px;
    height: 40px;
    padding: 0;
    background: #f44336;
    color: white;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M19 7L18.1327 19.1425C18.0579 20.1891 17.187 21 16.1378 21H7.86224C6.81296 21 5.94208 20.1891 5.86732 19.1425L5 7M10 11V17M14 11V17M15 7V4C15 3.44772 14.5523 3 14 3H10C9.44772 3 9 3.44772 9 4V7M4 7H20" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
</button>
                </div>
            </div>
        `,document.body.appendChild(i),console.log("[EchoParrot][Dialer] dialer appended to body"),Te();const r=i.querySelector("#dialer-body"),m=i.querySelector("#dialer-toggle"),l=i.querySelector("#dialer-header"),p=f=>{r&&(r.style.display=f?"none":"block"),m&&(m.textContent=f?"+":"−"),i.style.width=f?"auto":"300px"};chrome.storage.local.get("dialerCollapsed").then(({dialerCollapsed:f})=>{p(!!f)}).catch(()=>null);const g=f=>{if(!f.target.closest("#dialer-header"))return;const d=r.style.display!=="none";p(d),chrome.storage.local.set({dialerCollapsed:d}).catch(()=>null)};l.addEventListener("click",g);const v=i.querySelector("#dialer-number-input"),x=i.querySelector("#dialer-number-display");v.addEventListener("input",f=>{const d=f.target.value;x&&(x.textContent=d)}),v.addEventListener("paste",f=>{var y;f.preventDefault();const d=((y=f.clipboardData)==null?void 0:y.getData("text/plain"))||"";v.value+=d.replace(/[^\d+]/g,""),x&&(x.textContent=v.value)}),i.querySelectorAll(".dialer-btn").forEach(f=>{f.addEventListener("click",()=>{v.value+=f.getAttribute("data-number"),x&&(x.textContent=v.value),v.focus()})}),(n=i.querySelector("#dialer-clear"))==null||n.addEventListener("click",()=>{v.value="",x&&(x.textContent=""),v.focus()}),i.addEventListener("click",async f=>{const d=f.target;if(d.closest("#echoparrot-queue-called")){await Oe("called",!0);return}if(d.closest("#echoparrot-queue-failed")){await Oe("failed",!0);return}if(d.closest("#echoparrot-queue-skip")){await Oe("skipped",!0);return}if(d.closest("#echoparrot-queue-next")){const{queue:y,index:B}=await We();await Ge(y,yt(y,B)),await Te();return}d.closest("#echoparrot-queue-save-notes")&&await Oe(void 0,!1)});const c=f=>{const d=document.getElementById("echoparrot-call-error");d&&d.remove();const y=document.createElement("div");y.id="echoparrot-call-error",y.style.cssText=`
        position: fixed;
        bottom: 80px;
        right: 20px;
        background: #ffebee;
        color: #d32f2f;
        padding: 12px;
        border-radius: 6px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    `,y.textContent=f,document.body.appendChild(y),setTimeout(()=>{y.style.opacity="0",setTimeout(()=>y.remove(),300)},5e3)},E=f=>{const d=document.getElementById("echoparrot-call-success");d&&d.remove();const y=document.createElement("div");y.id="echoparrot-call-success",y.style.cssText=`
        position: fixed;
        bottom: 80px;
        right: 20px;
        background: #e8f5e9;
        color: #2e7d32;
        padding: 12px;
        border-radius: 6px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    `,y.textContent=f,document.body.appendChild(y),setTimeout(()=>{y.style.opacity="0",setTimeout(()=>y.remove(),300)},5e3)};(w=i.querySelector("#dialer-call"))==null||w.addEventListener("click",async()=>{var B,M;const f=v.value||(x==null?void 0:x.textContent)||"",d=i.querySelector("#dialer-objective"),y=(d==null?void 0:d.value)||"";if(f){const j=f.replace(/[^\d+]/g,"");if(j.length>=5){if(!y){d.style.border="2px solid #ff5252",setTimeout(()=>{d.style.border="1px solid #555"},2e3);return}try{console.log("[Content] Calling startNewCall (start_new_call) with goalId=",y,"number=",j);const U=await chrome.runtime.sendMessage({action:"startCall",number:j,objective:y}),S=((B=He.find(L=>L.id===y))==null?void 0:B.name)||"";if(console.log("[Content] startNewCall result:",U),U.success){const L=((M=U.data)==null?void 0:M.message)||U.message||"Call started successfully";E(L),await chrome.storage.local.set({lastCall:{number:j,objective:y,objectiveName:S,timestamp:new Date().toISOString(),serverResponse:U.data||null}});const O=i.querySelector("#dialer-call");O&&(O.innerHTML=`
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12L10 17L20 7" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `,O.style.background="#43a047",setTimeout(()=>{O.innerHTML=`
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.487 17.14L16.422 13.645C15.672 13.059 14.471 13.32 14.123 14.192C13.92 14.706 13.246 15.13 12.707 15.028C10.266 14.61 9.37596 13.72 8.96096 11.279C8.85796 10.74 9.27996 10.066 9.79496 9.864C10.666 9.516 10.926 8.315 10.341 7.565L6.85996 3.503C6.28096 2.758 5.11296 2.738 4.35096 3.5L2.90696 4.943C2.03996 5.81 1.81296 7.291 2.81096 8.28C5.75796 11.225 12.773 18.24 15.72 21.188C16.709 22.186 18.19 21.959 19.057 21.092L20.499 19.648C21.262 18.885 21.242 17.717 20.487 17.14Z" fill="white"/>
            </svg>
        `,O.style.background="#4CAF50"},2e3))}else c(`Erreur: ${U.error||"Échec de l'appel"}`)}catch(U){console.error("Erreur lors de l'appel:",U),alert("Une erreur s'est produite lors de l'appel")}}else v.style.color="#ff5252",setTimeout(()=>{v.style.color="#ffffff"},1e3)}})}else!e&&t?(console.log("[EchoParrot][Dialer] hiding existing dialer"),t.style.opacity="0",t.style.transform="translateY(10px)",setTimeout(()=>t.remove(),300)):e&&t?await Te():console.log("[EchoParrot][Dialer] no DOM action",{enable:e,exists:!!t})},Ft=e=>ke(e,["[data-contact-name]",'[aria-label][role="heading"]','div[data-id="name"]','div[data-id="email"] + div',".b8HxTd > div:first-child"]),jt=e=>ke(e,['[data-selenium-test="profile-name"]','[data-test-id="crm-record-name"]','a[href*="contacts"] span']),Ut=e=>ke(e,[".zd-name",".recordDetailHeader .textOverflowEl",'span[role="heading"]']),Ot=e=>ke(e,[".personName",".detailView .header-title",'a[data-test="person-name"]']),Kt=e=>ke(e,[".slds-page-header__title","records-lwc-detail-panel h1",'slot[name="primaryField"]']),mt=e=>{const t=l=>(l||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim(),o=l=>{const p=t(l),g=p.toLowerCase();return!!(!p||g.includes("favicon_url")||g.includes("favicon")&&g.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(p)||p.includes("/*")||p.includes("*/"))},s=l=>/^\+?[\d\s\-()]{6,}$/.test(l),n=l=>/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/.test(l),w=e.closest("tbody tr")||e.closest("tr");if(!w)return ke(e,[]);const i=w.closest("table"),r=Array.from(w.querySelectorAll("td"));if(i&&r.length){const g=Array.from(i.querySelectorAll("thead th")).map(v=>t(v.textContent||"").toLowerCase()).findIndex(v=>v==="nom"||v.includes("nom")||v.includes("name"));if(g>=0&&g<r.length){const v=r[g],x=v.querySelector("a"),c=t((x==null?void 0:x.textContent)||(x==null?void 0:x.getAttribute("title"))||v.getAttribute("title")||v.textContent||"");if(c&&!o(c)&&!n(c)&&!s(c)&&c.length<=80)return c}}const m=Array.from(w.querySelectorAll("a"));for(const l of m){const p=t(l.textContent||l.getAttribute("title")||"");if(p&&!o(p)&&!(n(p)||s(p))&&!(p.length>80))return p}for(const l of r){const p=t(l.textContent||l.getAttribute("title")||"");if(!p||o(p)||n(p)||s(p))continue;const g=p.toLowerCase();if(!["répertoires","repertoires","exporter","importer","modifier","supprimer","actions"].some(v=>g.includes(v))&&!(p.length>80))return p}return ke(e,[])},Vt=e=>ke(e,[]),ft=(e,t)=>{switch(t){case"google_contacts":return Ft(e);case"hubspot":return jt(e);case"zoho":return Ut(e);case"pipedrive":return Ot(e);case"salesforce":return Kt(e);case"karlia":return mt(e);case"sellsy":return mt(e);case"copper":case"gorgias":case"close":case"freshsales":case"odoo":default:return Vt(e)}},Yt=async e=>{try{const{defaultCountry:t}=await chrome.storage.local.get(["defaultCountry"]),{parsePhoneNumberFromString:o}=await xt(async()=>{const{parsePhoneNumberFromString:n}=await import("./assets/index.js");return{parsePhoneNumberFromString:n}},[]);if(t){const n=o(e,t);return n?n.isValid():!0}if(e.replace(/[^\d+]/g,"").startsWith("+")){const n=o(e);if(n)return n.isValid()}return!0}catch{return!0}},ht=async(e,t,o)=>{var v,x;if(!await Yt(t))return;const n=t.replace(/[\s\-()]/g,""),w=n.replace(/[+]/g,"\\$&");if(e.querySelector(".echoparrot-btn-wrapper")||document.getElementById(`echoparrot-btn-${n}`)||e.classList.contains("echoparrot-original"))return;e instanceof HTMLElement&&(e.classList.add("echoparrot-original"),e.style.display="none");const i=document.createElement("div");i.className="echoparrot-btn-wrapper",i.id=`echoparrot-btn-${n}`,i.setAttribute("data-phone",n);let r=o.replace(/drag_indicator/i,"").trim();r=r.replace(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}).*$/i,"$1");const m=r.search(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/i);m>0&&(r=r.substring(0,m).trim()),r=r.replace(/(\+\d[\d\s()-]{5,}).*$/,"").trim(),r=r.split(/\b(Aperçu|Preview|Voir|Voir plus)\b/i)[0].trim(),r=r.replace(/\s{2,}/g," ");const l=`echoparrot-checkbox-${n}`,p=await wt(t);i.innerHTML=`
        <input type="checkbox" id="${l}" class="echoparrot-checkbox" 
               data-phone="${n}" data-name="${r.replace(/"/g,"&quot;")}">
        <label for="${l}" class="echoparrot-btn" data-phone="${n}">
            <span class="echoparrot-btn-content">
                <img src="${chrome.runtime.getURL("assets/favicon.ico")}" class="echoparrot-phone-icon" alt="EchoParrot">
                <span class="echoparrot-phone-number" data-phone="${n}">${p}</span>
            </span>
        </label>
    `;const g=i.querySelector('input[type="checkbox"]');g&&((()=>{var y;const E=g,f=(((y=E.dataset)==null?void 0:y.name)||"").trim()||"Inconnu",d=n;if(ie.has(n)){E.checked=!0;const B=ie.get(n),M=B!=null&&B.name&&B.name!=="Inconnu"?B.name:f;ie.set(d,{phone:n,name:M});return}$e===!0?(E.checked=!0,ie.set(d,{phone:n,name:f})):$e===!1&&(E.checked=!1,ie.delete(d))})(),g.addEventListener("change",()=>{var d;const E=(((d=g.dataset)==null?void 0:d.name)||"").trim()||"Inconnu",f=n;if(g.checked){const y=ie.get(n),B=y!=null&&y.name&&y.name!=="Inconnu"?y.name:E;ie.set(f,{phone:n,name:B})}else ie.delete(f),$e=null;Bt()})),(v=e.parentNode)!=null&&v.querySelector(`#echoparrot-btn-${w}`)||(x=e.parentNode)==null||x.insertBefore(i,e)},ze=()=>{if(qe()){console.log("[EchoParrot] Site blacklisté - fonctionnalités désactivées");return}try{const e=Se();if(e==="unknown")return;const t=document.querySelectorAll('a[href^="tel:"]');if(t.length>0){t.forEach(i=>{var m;const r=((m=i.textContent)==null?void 0:m.trim())||"";if(r){const l=r.replace(/^Appeler\s*\(([^)]+)\)$/,"$1").trim(),p=ft(i,e),g=i.parentElement||i;g&&ht(g,l,p)}});return}const o=`
            div[role="cell"]:not(.echoparrot-btn-wrapper),
            td:not(.echoparrot-btn-wrapper),
            [itemprop="telephone"],
            .phone-number,
            span.phone
        `,n=e!=="unknown"?`${o}, ${{google_contacts:'[data-field="phone"], [data-type="phone"]',hubspot:'[data-field="phone"], [data-test-id="phone"]',zoho:'[data-zcqa="phone"]',pipedrive:'[data-test="phone"]',copper:'[data-field="phone"]',salesforce:'lightning-formatted-phone, [data-fieldname="Phone"]',gorgias:'[data-field="phone"]',close:'[data-test="phone-number"]',freshsales:'[data-test="phone"]',karlia:'[data-field="phone"]',sellsy:'[data-field="phone"]',odoo:'[name="phone"], [name="mobile"]'}[e]}`:o;document.querySelectorAll(n).forEach(i=>{const r=i.textContent||"",m=/(\+?\d[\d\s\-()]{7,}\d)/g;(r.match(m)||[]).forEach(p=>{const g=ft(i,e);ht(i,p,g)})}),nt<10&&(nt++,setTimeout(ze,1e3*nt))}catch(e){console.error("Erreur dans enhancePhoneNumbers:",e)}},Qt=()=>{const e=new MutationObserver(t=>{qe()||t.forEach(o=>{o.addedNodes.length>0&&ze()})});return e.observe(document.body,{childList:!0,subtree:!0,attributes:!1,characterData:!1}),e},Wt=()=>{if(qe()||document.getElementById("echoparrot-control-buttons"))return;const t=Se()!=="unknown",o=document.createElement("div");o.id="echoparrot-control-buttons",o.style.cssText=`
        position: fixed;
        top: 50px;
        right: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        z-index: 9999;
    `;const s=document.createElement("button");s.id="echoparrot-select-all",s.style.cssText=`
    padding: 10px 15px;
    background: rgba(55, 127, 199, 0.73);
    color: white;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-size: 14px;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    display: flex;
    align-items: center;
    gap: 8px;
    transition: all 0.3s ease;
`;const n=document.createElement("img");n.src=chrome.runtime.getURL("assets/favicon.ico"),n.alt="EchoParrot Logo",n.style.width="16px",n.style.height="16px",n.style.objectFit="contain";const w=document.createElement("span");w.textContent="Sélectionner tout",s.appendChild(n),s.appendChild(w);const i=`
    #echoparrot-select-all:hover {
        background: rgba(55, 127, 199, 1);
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
    }
    #echoparrot-select-all:hover img {
        transform: scale(1.1);
    }
    #echoparrot-select-all img {
        transition: transform 0.3s ease;
    }
`,r=document.createElement("style");r.textContent=i,document.head.appendChild(r),s.addEventListener("click",async()=>{const S=Se(),L=R=>{const Z=s.querySelector("span");Z?Z.textContent=R:s.textContent=R};if(S==="sellsy"||S==="karlia"){const R=(u,A)=>{if(!u.disabled&&u.checked!==A){try{u.click()}catch{u.checked=A}u.dispatchEvent(new Event("input",{bubbles:!0})),u.dispatchEvent(new Event("change",{bubbles:!0}))}},Z=()=>{const u=Array.from(document.querySelectorAll("table tbody tr")),A=u.map(k=>k.querySelector('input[type="checkbox"]')).filter(k=>!!k).filter(k=>!k.classList.contains("echoparrot-checkbox")&&k.offsetParent!==null);return{rows:u,cbs:A}},{rows:X,cbs:te}=Z();if(X.length>0&&te.length>0){const u=te.some(_=>!_.checked),A=X[0].closest("table"),k=A==null?void 0:A.querySelector('thead input[type="checkbox"]');k&&k.offsetParent!==null&&!k.classList.contains("echoparrot-checkbox")&&R(k,u);const T=Z().cbs;T.some(_=>_.checked!==u)&&T.forEach(_=>R(_,u)),L(u?"Désélectionner tout":"Sélectionner tout");return}}const O=R=>{const Z=document.querySelectorAll(".echoparrot-checkbox");return Z.forEach(X=>{X.checked=R,X.dispatchEvent(new Event("change",{bubbles:!0}))}),Z.length},K=document.querySelectorAll(".echoparrot-checkbox"),ae=Array.from(K).some(R=>!R.checked),ne=R=>{R||ie.clear(),O(R)};if(K.length>0){$e=ae,S==="google_contacts"?ne(ae):(ae||ie.clear(),O(ae)),L(ae?"Désélectionner tout":"Sélectionner tout");return}const le=['table input[type="checkbox"]','.contact-list input[type="checkbox"]','.contacts input[type="checkbox"]','[role="list"] input[type="checkbox"]','input[type="checkbox"]'];let q=[];for(const R of le){const Z=Array.from(document.querySelectorAll(R)).filter(X=>!X.classList.contains("echoparrot-checkbox")&&X.offsetParent!==null);if(Z.length){q=Z;break}}const N=q.some(R=>!R.checked);q.forEach(R=>{R.checked=N,R.dispatchEvent(new Event("change",{bubbles:!0}))}),L(N?"Désélectionner tout":"Sélectionner tout")});const m=document.createElement("button");m.id="echoparrot-send-selected",m.style.cssText=`
          padding: 10px 15px;
          background: rgba(22, 22, 22, 0.8);
          color: white;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          font-size: 14px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.2);
          display: flex;
          align-items: center;
          gap: 8px;
          transition: all 0.3s ease;
      `;const l=document.createElement("img");l.src=chrome.runtime.getURL("assets/favicon.ico"),l.alt="EchoParrot Logo",l.style.width="16px",l.style.height="16px",l.style.objectFit="contain";const p=document.createElement("span");p.textContent="Envoyer les contacts sélectionnés",m.appendChild(l),m.appendChild(p);const g=`
          #echoparrot-send-selected:hover {
              background: rgba(22, 22, 22, 1);
              transform: translateY(-2px);
              box-shadow: 0 4px 8px rgba(0,0,0,0.3);
          }
          #echoparrot-send-selected:hover img {
              transform: scale(1.1);
          }
          #echoparrot-send-selected img {
              transition: transform 0.3s ease;
          }
      `,v=document.createElement("style");v.textContent=g,document.head.appendChild(v);const x=S=>new Promise(L=>setTimeout(L,S)),c=async()=>{if(Se()!=="google_contacts"||$e!==!0)return;const L=(()=>{const ne=document.querySelector('div[role="listitem"], div[role="row"]');if(ne){let q=ne.parentElement;for(;q;){const N=window.getComputedStyle(q);if((N.overflowY==="auto"||N.overflowY==="scroll")&&q.scrollHeight>q.clientHeight+20)return q;q=q.parentElement}}const le=Array.from(document.querySelectorAll("div, section, main")).filter(q=>q instanceof HTMLElement).filter(q=>{const N=window.getComputedStyle(q);return(N.overflowY==="auto"||N.overflowY==="scroll")&&q.scrollHeight>q.clientHeight+20}).sort((q,N)=>N.scrollHeight-q.scrollHeight);return le.length>0?le[0]:document.scrollingElement||document.documentElement})(),O=L.scrollTop,K=80;let ee=0,ae=-1;for(let ne=0;ne<K;ne++){ze(),await x(90);const le=L.scrollTop,q=Math.max(0,L.scrollHeight-L.clientHeight);if(q<=0||le>=q-2){if(ee+=1,ee>=2)break}else L.scrollTop=Math.min(q,le+Math.max(120,Math.floor(L.clientHeight*.85))),L.dispatchEvent(new Event("scroll",{bubbles:!0})),await x(120);if(ae===L.scrollTop){if(ee+=1,ee>=4)break}else ee=0;ae=L.scrollTop}ze(),await x(90),L.scrollTop=O,L.dispatchEvent(new Event("scroll",{bubbles:!0})),await x(40)};m.addEventListener("click",async()=>{const S=Se(),L=window.location.href;await c();const O=[],K=new Set,ee=(u,A)=>{const k=(u||"").replace(/[^\d+]/g,""),T=(A||"").trim()||"Inconnu";if(!k||k.length<5)return;const G=k;K.has(G)||(K.add(G),O.push({id:`${k}-${btoa(unescape(encodeURIComponent(T))).slice(0,12)}`,name:T,phone:k,timestamp:new Date().toISOString(),groupId:"default",crm:S!=="unknown"?S:void 0,sourceUrl:L}))};Array.from(ie.values()).forEach(({phone:u,name:A})=>{ee(u,A)});const ae=/(\+?\d[\d\s\-()]{5,}\d)/g,ne=/\+?\d[\d\s\-()]{5,}\d/,le=/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/,q=u=>u.replace(/[^\d+]/g,""),N=u=>(u||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim().substring(0,80),R=u=>{const A=u.querySelector('input[type="checkbox"]');return A?!!A.checked||A.getAttribute("aria-checked")==="true"||A.getAttribute("data-state")==="checked":u.querySelector('[role="checkbox"][aria-checked="true"]')?!0:u.classList.contains("selected")||u.classList.contains("is-selected")},Z=u=>{const A=u.match(ae)||[],k=[];for(const G of A){const _=q(G);!_||_.length<5||k.includes(_)||k.push(_)}if(k.length===0)return null;const T=k[0];if(T.length%2===0){const G=T.substring(0,T.length/2);if(G&&G+G===T)return G}return T},X=(u,A)=>{if(!u)return{phone:null,name:""};const k=(A==="karlia"||A==="sellsy"?u.closest("tbody tr")||u.closest("tr"):null)||u.closest('tr, li, div[role="listitem"], .contact-row, .contact-item, [role="row"]')||u;if(!k)return{phone:null,name:""};const T=k.querySelector(".echoparrot-phone-number"),G=(T==null?void 0:T.getAttribute("data-phone"))||(T==null?void 0:T.textContent)||"",_=q(G),J=k.querySelector('a[href^="tel:"]'),oe=q(((J==null?void 0:J.getAttribute("href"))||"").replace(/^tel:/i,"")),W=N(k.textContent||""),de=Z(W),Be=_&&_.length>=5?_:oe&&oe.length>=5?oe:de;let se="";const xe=k.querySelector("strong, .name, .contact-name, [data-contact-name], h1, h2, h3");if(xe!=null&&xe.textContent&&(se=N(xe.textContent)),!se&&A==="karlia"){const Ae=Array.from(k.querySelectorAll("a"));for(const me of Ae){const ue=N(me.textContent||"");if(ue&&!le.test(ue)&&!ne.test(ue)&&!(ue.length>60)){se=ue;break}}}if(!se&&k.querySelectorAll){const Ae=Array.from(k.querySelectorAll("td"));for(const me of Ae){const ue=N(me.textContent||"");if(!ue||le.test(ue)||ne.test(ue))continue;const Je=ue.toLowerCase();if(!["répertoires","nouveau","client","champs","personnalis","recherche","doublons","corbeille","exporter","importer","actions"].some(_e=>Je.includes(_e))&&!(ue.length>60)){se=ue;break}}}if(!se){const Ae=(k.textContent||"").split(/\n|\r|\t|\s{2,}|\|/).map(me=>N(me)).filter(Boolean);for(const me of Ae)if(!le.test(me)&&!ne.test(me)&&!(me.length>60)){se=me;break}}return{phone:Be,name:se}};if(Array.from(document.querySelectorAll('input[type="checkbox"]')).filter(u=>u.classList.contains("echoparrot-checkbox")||!(u.checked||u.getAttribute("aria-checked")==="true"||u.getAttribute("data-state")==="checked")?!1:!!u.closest('tbody tr, ul li, [role="listitem"]')).forEach(u=>{const{phone:A,name:k}=X(u,S);ee(A||void 0,k||void 0)}),(S==="sellsy"||S==="karlia")&&Array.from(document.querySelectorAll("table tbody tr")).forEach(A=>{if(!R(A))return;const{phone:k,name:T}=X(A,S);ee(k||void 0,T||void 0)}),O.length===0){alert("Aucun numéro sélectionné.");return}Dt(),ie.clear(),$e=null,document.querySelectorAll(".echoparrot-checkbox").forEach(u=>{u.checked=!1});try{const u=O.map((k,T)=>bt({...k,status:"pending",notes:""},T)).filter(k=>!!k);u.length>0&&(await Ge(u,0),await Ze(!0),await Te(),Nt(u.length));const A=await chrome.runtime.sendMessage({action:"openPopupAndSaveMultipleContacts",contacts:O});A!=null&&A.success||(console.error("Échec de l'envoi des contacts",A==null?void 0:A.error),alert("Erreur lors de l'envoi des contacts"+(A!=null&&A.error?` : ${A.error}`:"")))}catch(u){console.error("Erreur lors de l'envoi des contacts :",u),alert("Erreur lors de l'envoi des contacts")}});const E=document.createElement("button");E.id="echoparrot-scrape-page",E.style.cssText=`
        padding: 10px 15px;
        background: rgba(35, 150, 140, 0.85);
        color: white;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        font-size: 14px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.3s ease;
    `;const f=document.createElement("img");f.src=chrome.runtime.getURL("assets/favicon.ico"),f.alt="EchoParrot Logo",f.style.width="16px",f.style.height="16px",f.style.objectFit="contain";const d=document.createElement("span");d.textContent="Scraper la page",E.appendChild(f),E.appendChild(d);const y=`
        #echoparrot-scrape-page:hover {
            background: rgba(35, 150, 140, 1);
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        }
        #echoparrot-scrape-page:hover img {
            transform: scale(1.1);
        }
        #echoparrot-scrape-page img {
            transition: transform 0.3s ease;
        }
    `,B=document.createElement("style");B.textContent=y,document.head.appendChild(B);const M=async()=>{try{const S=await chrome.storage.local.get(["isLoggedIn","accessToken","token","refreshToken","jwtToken"]);return!!(S!=null&&S.isLoggedIn||S!=null&&S.accessToken||S!=null&&S.token||S!=null&&S.refreshToken||S!=null&&S.jwtToken)}catch{return!1}},j=async(S=18e4,L=1e3)=>{const O=Date.now();for(;Date.now()-O<S;){if(await M())return!0;await new Promise(K=>setTimeout(K,L))}return!1},U=async()=>{if(await M())return!0;let S;try{const O=await chrome.runtime.sendMessage({action:"openLoginPopup"});O!=null&&O.success&&typeof O.windowId=="number"&&(S=O.windowId)}catch{}const L=await j();if(L&&typeof S=="number"){try{await chrome.runtime.sendMessage({action:"closePopupWindow",windowId:S})}catch{}return!0}return L||alert("Connexion EchoParrot requise avant de lancer le scraper."),L};E.addEventListener("click",async()=>{var q,N,R,Z,X,te;if(!await U())return;const L=await Jt(300);if(L===null)return;if(!(L!=null&&L.success)){alert("Échec du scraping sur cette page.");return}if(L!=null&&L.multiPageRequest){const u=await on(window.location.href);if(!u)return;if(!await M()){alert("Connexion EchoParrot requise avant le scraping multi-pages.");return}const k=[];let T=0;for(const _ of u.urls)try{const J=await fetch(_,{credentials:"include"}),oe=(J.headers.get("content-type")||"").toLowerCase();if(!J.ok||!oe.includes("text/html"))continue;const W=await J.text(),de=tn(W,120);if(de.length===0)continue;T+=1,k.push(`URL: ${_}
${de.join(`
`)}`)}catch{}if(k.length===0){alert("Aucun contenu exploitable trouvé sur les pages sélectionnées.");return}const G=k.join(`

-----

`);try{const _=`Scraping multi-pages (${u.mode}) - ${window.location.hostname}`,J=new Date().toISOString().slice(0,19).replace(/[-T:]/g,""),oe={name:`${_} | ${J}`,file:window.location.origin,file_type:"text/plain",rag_type:"plugin",file_content_text:G},W=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:oe});if(!(W!=null&&W.success)){const xe=W!=null&&W.error?` (${W.error})`:"";alert(`Extraction multi-pages terminée (${T}/${u.urls.length}), mais l'envoi a échoué${xe}.`);return}const de=((q=W==null?void 0:W.data)==null?void 0:q.rag_id)||((R=(N=W==null?void 0:W.data)==null?void 0:N.data)==null?void 0:R.rag_id)||"",Be=W!=null&&W.status?`HTTP ${W.status}`:"HTTP ?",se=de?` | rag_id: ${de}`:"";alert(`✅ Extraction multi-pages envoyée (${T}/${u.urls.length}) - ${Be}${se}`)}catch(_){const J=_ instanceof Error?_.message:"Erreur inconnue";alert(`Extraction multi-pages terminée (${T}/${u.urls.length}), mais l'envoi a échoué (${J}).`)}return}const O=Array.isArray(L.texts)?L.texts.map(u=>String(u??"")):[],K=(L==null?void 0:L.metadata)||{},ee=O;try{console.group("[EchoParrot][Scraper] Résultat extraction"),console.log("URL:",K.url||window.location.href),console.log("Titre:",K.title||document.title),console.log("Mode de sélection:",K.selectionMode||"fallback"),console.log("Type de site:",K.siteType||"generic"),console.log("Stratégie extraction:",K.extractionStrategy||K.extractionMode||"unknown"),console.log("Racine extraction:",K.extractionRoot||"unknown"),console.log("Logique d'extraction:",K.usedFallback?"Extraction adaptative de la page":"Extraction via sélection visuelle"),console.log("Éléments ciblés trouvés:",K.matchedElements??0),console.log("Nombre de textes extraits:",K.extractedCount??ee.length),console.log("Textes extraits:",ee),console.groupEnd()}catch{}if(ee.length===0){console.log("[EchoParrot][Scraper] Aucun texte trouvé.");return}const ae=ee.map(u=>String(u??"").replace(/\s+/g," ").trim()),ne=`[
${ae.map(u=>`  ${JSON.stringify(u)}`).join(`,
`)}
]`;try{await navigator.clipboard.writeText(ne),console.log(`[EchoParrot][Scraper] ${ae.length} texte(s) copiés dans le presse-papiers.`)}catch{console.log("[EchoParrot][Scraper] Copie automatique impossible sur ce site.")}if(!await M()){console.log(`Extraction terminée (${ae.length} texte(s)). Mode test sans connexion: données copiées localement.`);return}try{const u=String(K.title||document.title||"Scraped Content").trim(),A=new Date().toISOString().slice(0,19).replace(/[-T:]/g,""),k={name:`${u} | ${A}`,file:K.file||K.url||window.location.href,file_type:"text/plain",rag_type:"plugin",file_content_text:ne};console.group("[EchoParrot][Scraper][API] Envoi vers EchoParrot"),console.log("Endpoint action:","saveScrapedContentToRag"),console.log("Payload meta:",{name:k.name,file:k.file,file_type:k.file_type,rag_type:k.rag_type,file_content_text:k.file_content_text});const T=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:k});if(console.log("Réponse API:",T),console.groupEnd(),!(T!=null&&T.success)){const oe=T!=null&&T.error?` (${T.error})`:"";alert(`Extraction terminée (${ee.length} texte(s)), mais l'envoi vers EchoParrot a échoué${oe}.`);return}const G=((Z=T==null?void 0:T.data)==null?void 0:Z.rag_id)||((te=(X=T==null?void 0:T.data)==null?void 0:X.data)==null?void 0:te.rag_id)||"",_=T!=null&&T.status?`HTTP ${T.status}`:"HTTP ?",J=G?` | rag_id: ${G}`:"";alert(`✅ Extraction envoyée vers EchoParrot (${ee.length} texte(s)) - ${_}${J}`)}catch(u){const A=u instanceof Error?u.message:"Erreur inconnue";console.error("[EchoParrot][Scraper][API] Exception envoi RAG:",u),alert(`Extraction terminée (${ee.length} texte(s)), mais l'envoi vers EchoParrot a échoué (${A}).`);return}}),t?(o.appendChild(s),o.appendChild(m)):o.appendChild(E),document.body.appendChild(o)},st=async()=>{const e=await chrome.storage.local.get(["isClick2CallEnabled","isNumberOverlayEnabled"]),t=e.isClick2CallEnabled??!0;console.log("[EchoParrot][Init] toggleFeatures",{click2CallEnabled:t,numberOverlayEnabled:!!e.isNumberOverlayEnabled}),t?_t():pe&&(document.removeEventListener("click",pe),pe=null),Ze(!0),Ct(!!e.isNumberOverlayEnabled)},Et=async()=>{if(console.log("[EchoParrot][Init] initializeEchoParrot start",{url:window.location.href}),qe()){console.log("[EchoParrot][Init] blocked by blacklist"),it();return}vt(),ie.clear(),await It();const e=Se(),t=e!=="unknown";if(console.log("[EchoParrot][Init] crm detection",{currentCRM:e,isCrmPage:t}),Ke=Qt(),Wt(),t){console.log("[EchoParrot][Init] CRM page init flow"),ze(),await st(),Ve=window.setInterval(()=>{ze()},5e3);return}pe&&(document.removeEventListener("click",pe),pe=null),Ze(!1)},Xt=()=>{Ke&&(Ke.disconnect(),Ke=null),Ve&&(clearInterval(Ve),Ve=null),pe&&(document.removeEventListener("click",pe),pe=null),vt(),ie.clear()},St=e=>{e?(Xt(),it()):Et()},ot=async()=>{const{blacklistedWebsites:e=[]}=await chrome.storage.local.get("blacklistedWebsites");if(console.log("[EchoParrot][Init] init called",{blacklistedCount:(e||[]).length,url:window.location.href}),Ye=e.map(t=>{try{return new URL(t).hostname}catch{return""}}).filter(t=>t!==""),chrome.storage.onChanged.addListener(async t=>{if("isClick2CallEnabled"in t&&await st(),"isNumberOverlayEnabled"in t&&Ct(!!t.isNumberOverlayEnabled.newValue),"goals"in t){const s=(t.goals.newValue||[]||[]).map(n=>({id:String((n==null?void 0:n.id)??(n==null?void 0:n.goal_id)??(n==null?void 0:n.goalId)??""),name:String((n==null?void 0:n.name)??(n==null?void 0:n.goal_name)??(n==null?void 0:n.goalName)??"")})).filter(n=>n&&n.id&&n.name);He=s,ct(s)}("callQueue"in t||"callQueueIndex"in t)&&await Te(),"blacklistedWebsites"in t&&(Ye=(t.blacklistedWebsites.newValue||[]).map(s=>{try{return new URL(s).hostname}catch{return""}}).filter(s=>s!==""),St(qe())),("defaultCountry"in t||"isCountryFormattingEnabled"in t)&&document.querySelectorAll(".echoparrot-phone-number").forEach(async o=>{const s=o.getAttribute("data-phone");s&&(o.textContent=await wt(s))})}),qe())it();else{const t=Se();t!=="unknown"?console.log("[EchoParrot] CRM détecté au chargement :",t):console.log("[EchoParrot] CRM inconnu — mode all-url actif"),Et()}};function ct(e){const t=document.getElementById("echoparrot-power-dialer");if(!t)return;const o=t.querySelector("#dialer-objective");if(o){const s=o.value;o.innerHTML=`
      <option value="">Objectif</option>
      ${e.map(n=>`
        <option value="${n.id}" ${n.id===s?"selected":""}>
          ${n.name}
        </option>
      `).join("")}
    `}}const Y=e=>e.replace(/\s+/g," ").trim(),Re=e=>{if(!(e instanceof HTMLElement))return!0;const t=window.getComputedStyle(e);return!(t.display==="none"||t.visibility==="hidden"||t.opacity==="0")},Ne=(e,t)=>{const o=new Set;for(const s of e){if(!Re(s))continue;const n=Y(s.textContent||"");if(n&&!(n.length<2)&&(o.add(n),o.size>=t))break}return Array.from(o)},Xe=()=>{const e=window.location.hostname.toLowerCase();return e.includes("mail.google.com")?"gmail":e.includes("canva.com")?"canva":"generic"},Gt=e=>{const t=[],o=E=>{const f=Y(E||"");!f||f.length<2||t.includes(f)||t.push(f)},s=document.querySelector('h2.hP, h2[data-thread-perm-id], [role="main"] h2');o((s==null?void 0:s.textContent)||"");const n=document.querySelector(".go .gD, .gD[email], span[email][name]"),w=Y((n==null?void 0:n.getAttribute("name"))||(n==null?void 0:n.textContent)||""),i=Y((n==null?void 0:n.getAttribute("email"))||"");(w||i)&&o(i?`${w} <${i}>`:w);const r=document.querySelector('span.g3, [role="main"] .g3');o((r==null?void 0:r.getAttribute("title"))||(r==null?void 0:r.textContent)||"");const m=document.querySelector('.a3s.aiL, .ii.gt .a3s, [role="listitem"] .a3s'),l=m==null?void 0:m.querySelector(".gmail_quote, blockquote"),p=Y((l==null?void 0:l.innerText)||(l==null?void 0:l.textContent)||""),g=Y((m==null?void 0:m.innerText)||(m==null?void 0:m.textContent)||""),x=(p&&g.includes(p)?Y(g.replace(p,"")):g).split(new RegExp("\\n{2,}|(?<=\\.)\\s{2,}")).map(E=>Y(E)).filter(E=>E.length>=20).filter(E=>!/^(répondre|transférer|se désabonner)$/i.test(E));x.slice(0,Math.max(1,e-4)).forEach(o);const c=[...x].reverse().find(E=>/(^|\b)(regards|best|thanks|cordialement|sincerely|team)(\b|,)/i.test(E));return o(c||""),o(p),{texts:t.slice(0,e),strategy:"gmail-structured",rootHint:m?"gmail-body":"gmail-main"}},Zt=e=>{var f;const t=d=>{const y=d.split(/\s+/).filter(Boolean);return!!(d.length<12&&y.length<3||/^(recherche|tabulation|aide|help|menu|labels?|libellés|français|us international|paramétrage des outils de saisie)$/i.test(d))},o=["nav","header","footer","aside",'[role="navigation"]','[role="banner"]','[role="contentinfo"]','[role="complementary"]','[role="tablist"]','[role="menu"]','[role="menubar"]','[role="toolbar"]','[role="dialog"]'].join(", "),s="h1, h2, h3, h4, h5, h6, p, li, blockquote, pre";if(Xe()==="gmail"){const d=Gt(e);if(d.texts.length>0)return d}const w=d=>{const y=Y(d.innerText||d.textContent||"");if(!y)return 1;const B=Array.from(d.querySelectorAll("a")),M=Y(B.map(j=>j.textContent||"").join(" "));return Math.min(1,M.length/Math.max(y.length,1))},i=d=>{const y=Y(d.innerText||d.textContent||"");if(y.length<80)return-1e3;const B=d.querySelectorAll("p").length,M=d.querySelectorAll("h1, h2, h3").length,j=d.querySelectorAll("li").length,U=w(d),S=d.closest(o)?400:0;return Math.min(2500,y.length)+B*90+M*60+j*15-U*900-S},r=["main","article",'[role="main"]',".a3s.aiL",".ii.gt",".adn.ads",'[class*="content"]','[class*="article"]','[class*="post"]'],m=Array.from(new Set(r.flatMap(d=>Array.from(document.querySelectorAll(d))))).filter(d=>!(d instanceof HTMLElement)||!Re(d)||d.closest(o)?!1:Y(d.innerText||d.textContent||"").length>=80);let l=null,p="fallback-global";m.length>0&&(l=m.sort((d,y)=>i(y)-i(d))[0]||null,p="main-area-priority"),l||(l=Array.from(document.querySelectorAll("main, article, section, div")).filter(y=>Re(y)&&!y.closest(o)).slice(0,800).sort((y,B)=>i(B)-i(y))[0]||null,l&&(p="scored-container"));const g=l||document.body,v=Array.from(g.querySelectorAll(s)).filter(d=>!(d.closest(o)||w(d)>.75)),c=Ne(v,e*3).filter(d=>!t(d)).filter((d,y,B)=>!B.some(M=>M!==d&&d.length>M.length+40&&d.includes(M))).slice(0,e);if(c.length>0)return{texts:c,strategy:p,rootHint:g===document.body?"body":g.tagName.toLowerCase()};const E=Y(((f=document.body)==null?void 0:f.innerText)||"");return{texts:E.length>=2?[E]:[],strategy:"fallback-global",rootHint:"body"}},rt=(e,t)=>{const o=typeof t=="number"&&Number.isFinite(t)?Math.max(1,Math.min(1e3,Math.floor(t))):200,s=Zt(o),n=(s==null?void 0:s.texts)||[];return{success:!0,texts:n,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:n.length,extractedCount:n.length,usedFallback:!0,extractionMode:"full-page-structured",extractionStrategy:(s==null?void 0:s.strategy)||"fallback-global",extractionRoot:(s==null?void 0:s.rootHint)||"body",siteType:Xe(),file_type:"",rag_type:"plugin"}}},Jt=e=>{const t=Number.isFinite(e)?Math.max(1,Math.min(1e3,Math.floor(e))):200;return new Promise(o=>{let s=!1;const n=document.createElement("style");n.id="echoparrot-scrape-selector-style",n.textContent=`
            .echoparrot-scrape-selected {
                outline: 2px solid #22c55e !important;
                outline-offset: 2px !important;
                background-color: rgba(34, 197, 94, 0.08) !important;
            }

            .echoparrot-slide-candidate {
                outline: 2px solid #60a5fa !important;
                outline-offset: 2px !important;
                box-shadow: inset 0 0 0 9999px rgba(59, 130, 246, 0.08) !important;
                cursor: pointer !important;
            }

            .echoparrot-slide-selected {
                outline: 2px solid #22c55e !important;
                outline-offset: 2px !important;
                box-shadow: inset 0 0 0 9999px rgba(34, 197, 94, 0.14) !important;
            }

            #echoparrot-scrape-panel button[data-mode="active"] {
                background: #10b981 !important;
                color: #ffffff !important;
            }

            #echoparrot-scrape-panel .echoparrot-section {
                border: 1px solid rgba(148, 163, 184, 0.18);
                border-radius: 8px;
                background: rgba(15, 23, 42, 0.45);
                padding: 8px;
                margin-bottom: 8px;
            }

            #echoparrot-scrape-panel .echoparrot-card-title {
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 0.02em;
                text-transform: uppercase;
                color: #93c5fd;
                margin-bottom: 8px;
            }

            #echoparrot-scrape-panel .echoparrot-btn-row {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
            }

            #echoparrot-scrape-panel button {
                transition: transform .15s ease, filter .15s ease, box-shadow .15s ease;
            }

            #echoparrot-scrape-panel button:hover {
                transform: translateY(-1px);
                filter: brightness(1.05);
            }

            #echoparrot-scrape-panel button:active {
                transform: translateY(0);
                filter: brightness(0.98);
            }
        `,document.head.appendChild(n);const w=document.createElement("div");w.id="echoparrot-scrape-overlay",w.style.cssText=`
            position: fixed;
            inset: 0;
            background: linear-gradient(180deg, rgba(2, 6, 23, 0.07), rgba(2, 6, 23, 0.03));
            z-index: 2147483646;
            pointer-events: none;
        `;const i=document.createElement("div");i.style.cssText=`
            position: fixed;
            border: 2px dashed #22c55e;
            background: rgba(34, 197, 94, 0.12);
            display: none;
            pointer-events: none;
            z-index: 2147483647;
        `,w.appendChild(i);const r=document.createElement("div");r.id="echoparrot-scrape-panel",r.style.cssText=`
            position: fixed;
            top: 20px;
            right: 20px;
            width: 320px;
            background: linear-gradient(180deg, #111827 0%, #0f172a 100%);
            color: #f9fafb;
            border: 1px solid rgba(148, 163, 184, 0.35);
            border-radius: 10px;
            box-shadow: 0 10px 30px rgba(15, 23, 42, 0.45);
            z-index: 2147483647;
            padding: 12px;
            pointer-events: auto;
            font-family: Arial, sans-serif;
        `;const m=document.createElement("div");m.textContent="Mode sélection visuelle",m.style.cssText="font-weight: 700; margin-bottom: 8px; font-size: 14px; color: #fef3c7; text-shadow: 0 1px 0 rgba(0,0,0,.35);";const l=document.createElement("div");l.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",l.style.cssText="font-size: 12px; line-height: 1.4; color: #bfdbfe; margin-bottom: 10px;";const p=document.createElement("div");p.className="echoparrot-section",p.style.cssText="font-size: 12px; margin-bottom: 10px; color: #86efac;",p.textContent="Éléments sélectionnés: 0";const g=document.createElement("div");g.style.cssText="display: flex; flex-direction: column; gap: 8px;";const v=document.createElement("div");v.className="echoparrot-section";const x=document.createElement("div");x.className="echoparrot-card-title",x.textContent="Page unique";const c=document.createElement("div");c.className="echoparrot-btn-row";const E=document.createElement("button");E.textContent="Extraire",E.style.cssText=`
            flex: 1;
            min-width: 90px;
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #10b981 0%, #059669 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(16, 185, 129, .35);
        `;const f=document.createElement("button");f.textContent="Page complète",f.style.cssText=`
            flex: 1;
            min-width: 110px;
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(59, 130, 246, .35);
        `;const d=document.createElement("button");d.textContent="Multi-pages",d.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(14, 165, 233, .35);
        `;const y=document.createElement("button");y.textContent="Annuler",y.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #64748b 0%, #475569 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(71, 85, 105, .35);
        `;const B=document.createElement("div");B.className="echoparrot-section";const M=document.createElement("div");M.className="echoparrot-card-title",M.textContent="Options";const j=document.createElement("div");j.style.cssText="display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 8px;",c.appendChild(E),c.appendChild(f),v.appendChild(x),v.appendChild(c),j.appendChild(d),j.appendChild(y),B.appendChild(M),B.appendChild(j),g.appendChild(v),g.appendChild(B),r.appendChild(m),r.appendChild(l),r.appendChild(p),r.appendChild(g),w.appendChild(r),document.body.appendChild(w);const U=["[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]",".punch-filmstrip-thumbnail",'[data-testid*="page-thumbnail"]','[data-testid*="thumbnail-page"]','[data-testid*="thumbnail"]','[data-testid*="page"]',"[data-page-number]","[aria-posinset]",'[class*="slide-thumbnail"]','[class*="thumbnail"][class*="slide"]','[class*="page-thumbnail"]','[aria-label*="Page "]','[aria-label*="page "]'],L=window.location.hostname.toLowerCase().includes("canva.com"),O=L,K=()=>{const a=new Set,h=z=>{if(!(z instanceof HTMLElement))return null;const H=z.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail')||z.closest('[role="option"], [role="listitem"], .punch-filmstrip-thumbnail')||z;return H instanceof HTMLElement?H:null},b=['#filmstrip [role="option"]','#filmstrip [role="listitem"]','#filmstrip [role="button"]',"#filmstrip [aria-posinset]","#filmstrip [aria-setsize]","#filmstrip .punch-filmstrip-item","#filmstrip .punch-filmstrip-thumbnail",'[aria-label*="Pellicule"] [role="option"]','[aria-label*="Pellicule"] [role="listitem"]','[aria-label*="Pellicule"] [role="button"]','[aria-label*="Pellicule"] [aria-posinset]','[aria-label*="Pellicule"] [aria-setsize]','[aria-label*="Miniatures"] [role="option"]','[aria-label*="Miniatures"] [role="listitem"]','[aria-label*="Miniatures"] [role="button"]','[aria-label*="Miniatures"] [aria-posinset]','[aria-label*="miniatures"] [role="option"]','[aria-label*="miniatures"] [role="listitem"]','[aria-label*="miniatures"] [role="button"]','[aria-label*="miniatures"] [aria-posinset]','[id*="filmstrip"] [role="option"]','[id*="filmstrip"] [role="listitem"]','[id*="filmstrip"] [role="button"]','[id*="filmstrip"] [aria-posinset]','[id*="filmstrip"] [aria-setsize]','[id*="filmstrip"] .punch-filmstrip-item','[id*="filmstrip"] .punch-filmstrip-thumbnail','[class*="filmstrip"] [role="option"]','[class*="filmstrip"] [role="listitem"]','[class*="filmstrip"] [role="button"]','[class*="filmstrip"] [aria-posinset]','[class*="filmstrip"] [aria-setsize]','[class*="filmstrip"] [class*="item"]','[class*="filmstrip"] [class*="thumbnail"]','[class*="pages"] [role="button"][aria-label*="Page"]','[class*="pages"] [class*="thumbnail"]','[aria-label*="Filmstrip"] [role="option"]','[aria-label*="Filmstrip"] [role="listitem"]','[aria-label*="Filmstrip"] [role="button"]','[aria-label*="Filmstrip"] [aria-posinset]','[aria-label*="Filmstrip"] [aria-setsize]',"[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]","[data-page-number]",'[aria-label*="Slide "]','[aria-label*="slide "]','[aria-label*="Diapositive "]','[aria-label*="Page "]'];return[...U,...b].flatMap(z=>Array.from(document.querySelectorAll(z))).forEach(z=>{if(!(z instanceof HTMLElement))return;let $=h(z);if($ instanceof HTMLElement){const V=$.getBoundingClientRect();if(V.width<16||V.height<10){const F=$.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]')||z.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]');F instanceof HTMLElement&&($=F)}}if(!($ instanceof HTMLElement)||!Re($))return;const H=$.getBoundingClientRect();if(H.width<16||H.height<10)return;const D=Y($.innerText||$.textContent||""),re=Y($.getAttribute("aria-label")||""),I=[$.getAttribute("data-slide-id"),$.getAttribute("data-slide-object-id"),$.getAttribute("data-page-id"),$.getAttribute("data-page-number"),$.getAttribute("data-page-index"),$.getAttribute("data-testid"),$.getAttribute("aria-posinset")].some(V=>!!V);!O&&!D&&!re&&!I||L&&!re&&!I&&H.width<24||a.add($)}),Array.from(a).sort((z,$)=>{const H=Number(z.getAttribute("aria-posinset")||0),D=Number($.getAttribute("aria-posinset")||0);if(H&&D&&H!==D)return H-D;const re=Number(z.getAttribute("data-page-number")||z.getAttribute("data-page-index")||0),I=Number($.getAttribute("data-page-number")||$.getAttribute("data-page-index")||0);if(re&&I&&re!==I)return re-I;const V=z.getBoundingClientRect(),F=$.getBoundingClientRect();return Math.abs(V.top-F.top)>2?V.top-F.top:V.left-F.left})},ee=a=>{const h=a.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail, [class*="filmstrip"] [class*="thumbnail"], [class*="pages"] [role="button"][aria-label*="Page"]');if(!(h instanceof HTMLElement))return null;const b=h.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"]')||h;return b instanceof HTMLElement?b:h},ae=O;let ne=()=>{};const le=()=>{ne(),w.remove(),n.remove()},q=a=>{s||(s=!0,le(),o(a))};if(d.addEventListener("click",()=>{q({success:!0,multiPageRequest:!0,metadata:{selectionMode:"multi"}})}),!ae){const a=new Set,h="p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, div",b="nav, header, footer, aside";let P=null,Q=!1,z=!1;l.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",p.textContent="Éléments sélectionnés: 0";const $=()=>{p.textContent=`Éléments sélectionnés: ${a.size}`},H=()=>{a.forEach(C=>C.classList.remove("echoparrot-scrape-selected")),a.clear(),$()},D=C=>{if(C.closest(b)||!Re(C)||Y(C.textContent||"").length<2)return!1;const ce=C.getBoundingClientRect(),Ee=Math.max(1,window.innerWidth*window.innerHeight);return!(Math.max(1,ce.width*ce.height)/Ee>.55)},re=C=>{var we;if(!(C instanceof Element)||r.contains(C))return null;const fe=[];let ce=C;for(;ce&&ce!==document.body;)ce.matches(h)&&D(ce)&&fe.push(ce),ce=ce.parentElement;return fe.length===0?null:((we=fe.map(be=>{const Le=Y(be.textContent||""),je=be.getBoundingClientRect(),De=Math.max(1,je.width*je.height),tt=be.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, td, th, div").length,he=De+Le.length*3+tt*80;return{candidate:be,score:he,textLength:Le.length}}).filter(be=>be.textLength<=6e3).sort((be,Le)=>be.score-Le.score)[0])==null?void 0:we.candidate)||null},I=C=>{a.has(C)?(a.delete(C),C.classList.remove("echoparrot-scrape-selected")):(a.add(C),C.classList.add("echoparrot-scrape-selected")),$()},V=C=>{C.button===0&&(C.target instanceof Element&&r.contains(C.target)||(P={x:C.clientX,y:C.clientY},Q=!1,i.style.display="block",i.style.left=`${C.clientX}px`,i.style.top=`${C.clientY}px`,i.style.width="0px",i.style.height="0px",C.preventDefault(),C.stopPropagation()))},F=C=>{if(!P)return;const fe=Math.min(P.x,C.clientX),ce=Math.min(P.y,C.clientY),Ee=Math.abs(C.clientX-P.x),we=Math.abs(C.clientY-P.y);(Ee>12||we>12)&&(Q=!0),i.style.left=`${fe}px`,i.style.top=`${ce}px`,i.style.width=`${Ee}px`,i.style.height=`${we}px`,C.preventDefault(),C.stopPropagation()},ge=C=>{if(!P)return;const fe=Math.min(P.x,C.clientX),ce=Math.min(P.y,C.clientY),Ee=Math.max(P.x,C.clientX),we=Math.max(P.y,C.clientY),be=Ee-fe,Le=we-ce;if(Q&&be>=20&&Le>=20){const je=Array.from(document.querySelectorAll(h)),De=[];je.forEach(he=>{if(!D(he))return;const Pe=he.getBoundingClientRect();Pe.right<fe||Pe.left>Ee||Pe.bottom<ce||Pe.top>we||De.push(he)});const tt=De.filter(he=>{const Pe=Y(he.textContent||"");return!De.some(Ue=>Ue===he||!Ue.contains(he)?!1:Y(Ue.textContent||"").length>Pe.length+40)});C.ctrlKey||C.metaKey||C.shiftKey||H(),tt.forEach(he=>{a.add(he),he.classList.add("echoparrot-scrape-selected")}),$(),z=!0,setTimeout(()=>{z=!1},0)}P=null,Q=!1,i.style.display="none",C.preventDefault(),C.stopPropagation()},ye=C=>{if(C.target instanceof Element&&r.contains(C.target))return;if(z){C.preventDefault(),C.stopPropagation();return}const fe=re(C.target);fe&&(C.ctrlKey||C.metaKey||C.shiftKey||H(),I(fe),C.preventDefault(),C.stopPropagation())},Fe=C=>{C.key==="Escape"&&q(null)};E.addEventListener("click",()=>{if(a.size===0){q(rt([],t));return}const C=Ne(Array.from(a),t);q({success:!0,texts:C,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:a.size,extractedCount:C.length,usedFallback:!1,selectionMode:"visual",file_type:"",rag_type:"plugin"}})}),f.addEventListener("click",()=>{q(rt([],t))}),y.addEventListener("click",()=>{q(null)}),document.addEventListener("mousedown",V,!0),document.addEventListener("mousemove",F,!0),document.addEventListener("mouseup",ge,!0),document.addEventListener("click",ye,!0),document.addEventListener("keydown",Fe,!0),ne=()=>{document.removeEventListener("mousedown",V,!0),document.removeEventListener("mousemove",F,!0),document.removeEventListener("mouseup",ge,!0),document.removeEventListener("click",ye,!0),document.removeEventListener("keydown",Fe,!0),a.forEach(C=>C.classList.remove("echoparrot-scrape-selected"))};return}const N=new Set,R=new Map,Z=new Map;let X=null,te=[],u="automatic",A=null;const k=new MutationObserver(()=>{A&&window.clearTimeout(A),A=window.setTimeout(()=>{ve()},120)}),T=document.createElement("div");T.style.cssText="display: flex; gap: 8px; margin-bottom: 10px;";const G=document.createElement("button");G.textContent="Mode automatique",G.style.cssText=`
            flex: 1;
            min-width: 130px;
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #334155 0%, #1e293b 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 2px 8px rgba(15, 23, 42, .35);
        `;const _=document.createElement("button");_.textContent="Mode manuel",_.style.cssText=`
            flex: 1;
            min-width: 110px;
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #334155 0%, #1e293b 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 2px 8px rgba(15, 23, 42, .35);
        `,T.appendChild(G),T.appendChild(_),r.insertBefore(T,p),l.textContent="Mode automatique: détecte toutes les slides. Mode manuel: clique sur les miniatures pour sélectionner plusieurs slides.",p.textContent="Slides sélectionnées: 0";const J=document.createElement("div");J.className="echoparrot-section",J.style.cssText="font-size: 12px; margin-bottom: 10px; color: #93c5fd; display: none; border-left: 3px solid #38bdf8;",J.textContent="Slide 0/0 en cours d'extraction",r.insertBefore(J,g),f.remove();const oe=(a,h,b=!1)=>{if(b||h<=0){J.style.display="none";return}J.style.display="block",J.textContent=`Slide ${a}/${h} en cours d'extraction`},W=a=>Y(a).replace(/\b(selected|sélectionnée|sélectionné)\b/gi,"").replace(/\s+/g," ").trim(),de=(a,h)=>{const b=a,P=b.closest('[aria-posinset], [role="option"], [role="listitem"], [data-page-number], [data-page-index], [data-page-id], [data-slide-id], [data-slide-object-id], .punch-filmstrip-item, .punch-filmstrip-thumbnail')||b,Q=P.getAttribute("data-page-id")||b.getAttribute("data-page-id")||"",z=P.getAttribute("data-page-index")||b.getAttribute("data-page-index")||"",$=P.getAttribute("data-page-number")||b.getAttribute("data-page-number")||"",H=P.getAttribute("aria-posinset")||b.getAttribute("aria-posinset")||"",D=W(P.getAttribute("aria-label")||b.getAttribute("aria-label")||""),re=(D.match(/(slide|page|diapositive)\s*\d+/i)||[])[0]||"",I=(D.match(/(?:slide|page|diapositive)\s*(\d+)/i)||[])[1]||"",V=(D.match(/(?:^|\D)(\d{1,4})(?:\D|$)/)||[])[1]||"",F=P.getAttribute("data-slide-id")||P.getAttribute("data-slide-object-id")||Q||z||$||P.id||"",ge=W(P.innerText||P.textContent||b.innerText||b.textContent||"").slice(0,80),ye=H||$||z||I||V;return(ye?`slide-${ye}`:`${F||re||D||ge||"slide"}::${h+1}`).replace(/\s+/g," ").trim()},Be=()=>te.map((a,h)=>({key:de(a,h),index:h})),se=a=>{const h=K();for(let b=0;b<h.length;b++)if(de(h[b],b)===a)return h[b];return null},xe=()=>{const a=te[0];return[a==null?void 0:a.closest('[id*="filmstrip"]'),a==null?void 0:a.closest('[class*="filmstrip"]'),a==null?void 0:a.closest('[class*="thumbnail"]'),document.querySelector('[id*="filmstrip"]'),document.querySelector('[class*="filmstrip"]'),document.querySelector('[class*="thumbnail"][class*="panel"]'),document.querySelector('aside [class*="scroll"], aside [class*="list"]')].find(b=>b?b.scrollHeight>b.clientHeight+20:!1)||null},Ae=async()=>{ve();const a=xe();if(!a)return;let h=0,b=-1;for(;h<40;){const P=te.length;if(a.scrollTop+a.clientHeight>=a.scrollHeight-4&&P===b)break;b=P,a.scrollTop=Math.min(a.scrollTop+Math.max(120,a.clientHeight-80),a.scrollHeight),await Ce(120),ve(),h+=1}a.scrollTop=0,await Ce(80),ve()},me=async(a=12,h=140)=>{for(let b=0;b<a;b++){if(ve(),te.length>0)return!0;await Ce(h)}return!1},ue=()=>Array.from(N),Je=()=>{const a=N.size;p.textContent=`Slides sélectionnées: ${a}`},_e=()=>{try{chrome.storage.local.set({scraperSelectedSlideKeys:Array.from(N)})}catch{}},Ie=()=>{te.forEach(a=>{const h=R.get(a);h&&(u==="manual"?a.classList.add("echoparrot-slide-candidate"):a.classList.remove("echoparrot-slide-candidate"),N.has(h)?a.classList.add("echoparrot-slide-selected"):a.classList.remove("echoparrot-slide-selected"))}),Je()},kt=()=>{Z.forEach((a,h)=>{h.removeEventListener("click",a,!0)}),Z.clear(),X&&(document.removeEventListener("click",X,!0),X=null),te.forEach(a=>{const h=b=>{const P=b;if(u!=="manual"||P.target instanceof Element&&r.contains(P.target))return;const Q=R.get(a);Q&&(N.has(Q)?N.delete(Q):N.add(Q),_e(),Ie(),P.preventDefault(),P.stopPropagation())};a.addEventListener("click",h,!0),Z.set(a,h)}),X=a=>{if(u!=="manual"||!(a.target instanceof Element))return;const h=a.target;if(r.contains(h)||!!!h.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"]'))return;const Q=ee(h)||te.find($=>$===h||$.contains(h)||h.contains($));if(!Q)return;const z=R.get(Q);z&&(N.has(z)?N.delete(z):N.add(z),_e(),Ie(),a.preventDefault(),a.stopPropagation())},document.addEventListener("click",X,!0)},ve=()=>{te=K(),R.clear(),te.forEach((a,h)=>{R.set(a,de(a,h))}),kt(),Ie()},et=a=>{u=a,G.setAttribute("data-mode",a==="automatic"?"active":"inactive"),_.setAttribute("data-mode",a==="manual"?"active":"inactive"),l.textContent=a==="automatic"?"Extraction automatique: toutes les slides détectées seront extraites.":"Extraction manuelle: clique sur 1 ou plusieurs miniatures pour construire la sélection.",Ie()},lt=a=>{a.key==="Escape"&&q(null)},Ce=a=>new Promise(h=>setTimeout(h,a)),At=()=>{const a='#echoparrot-scrape-overlay, #echoparrot-scrape-panel, nav, header, footer, aside, #filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"], [aria-label*="Miniatures"], [aria-label*="Pellicule"], [aria-label*="Toiles"]',h=window.innerWidth*.16,b=window.innerWidth*.96,P=window.innerHeight*.08,Q=window.innerHeight*.92,$=[".sketchy-text-content-text","svg text tspan"].flatMap(H=>Array.from(document.querySelectorAll(H))).filter(H=>H instanceof Element).filter(H=>!H.closest(a)).filter(H=>{const D=H.getBoundingClientRect();return!(D.width<2||D.height<2||D.left<h||D.right>b||D.top<P||D.bottom>Q)}).map(H=>Y(H.textContent||"")).filter(H=>H.length>=2).slice(0,240);return $.length===0?"":Y(Array.from(new Set($)).join(" "))},Tt=()=>{const a=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"], [class*="filmstrip"] [aria-selected="true"]');if(!a)return"";const h=Math.max(0,te.findIndex(b=>b===a));return de(a,h)},dt=async(a,h)=>{for(let P=0;P<4;P++){h.click(),await Ce(100+P*40);const Q=Tt();if(!Q||Q===a)return}},ut=()=>{if(L){const b=At();return b||""}const h=[".punch-viewer-svgpage text tspan",".punch-viewer-content text tspan",".punch-page-content text tspan",".sketchy-text-content-text",'[aria-label*="Zone de texte"]','[aria-label*="Text box"]'].flatMap(b=>Array.from(document.querySelectorAll(b))).map(b=>Y(b.textContent||"")).filter(b=>b.length>=2).filter(b=>!/^(fichier|édition|affichage|insertion|format|diapositive|outils|extensions|aide|page d'accueil|présentations|liste|grille|zoomer|ajuster)$/i.test(b));return h.length>0?Y(Array.from(new Set(h)).join(" ")):""},Lt=async a=>{const h=[],b=a.slice(0,t),P=u,Q=L?55:90,z=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),$=z?de(z,Math.max(0,te.findIndex(I=>I===z))):"",H=(I,V)=>{if(I<0)return;const F=Y(V);!F||F.length<2||h.push(F)},D=u;u="automatic";for(let I=0;I<b.length;I++){const V=b[I];oe(I+1,b.length);const F=se(V);if(!F)continue;await dt(V,F),await Ce(Q);const ge=ut();if(H(I+1,ge||""),h.length>=t)break}if(u=D,oe(0,0,!0),$){const I=se($);I&&I.click()}else z&&z instanceof HTMLElement&&z.click();const re=h.length>0?h.slice(0,t):Ne(K(),t);return{success:!0,texts:re,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:b.length,extractedCount:re.length,usedFallback:re.length===0,selectionMode:P,extractionMode:"slides",extractionStrategy:P==="automatic"?"auto-slide-navigation":"manual-slide-selection-navigation",extractionRoot:"slide-thumbnails",siteType:Xe(),file_type:"",rag_type:"plugin"}}},Pt=async()=>{const a=[],h=new Set;let b=0;const P=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),Q=P?de(P,Math.max(0,te.findIndex(I=>I===P))):"",z=(I,V)=>{if(I<0)return;const F=Y(V);!F||F.length<2||a.push(F)},$=async()=>{ve();const I=Be();for(let V=0;V<I.length;V++){const{key:F}=I[V];if(h.has(F))continue;const ge=se(F);if(!ge)continue;h.add(F),oe(Math.min(h.size,t),Math.max(h.size,1)),await dt(F,ge),await Ce(130),b+=1;const ye=ut();if(z(b,ye||""),a.length>=t)return!0}return!1};let H=await $();const D=xe();if(D&&!H){let I=0,V=0,F=h.size;for(;I<60&&!H;){const ge=D.scrollTop+D.clientHeight>=D.scrollHeight-4;if(D.scrollTop=Math.min(D.scrollTop+Math.max(140,D.clientHeight-70),D.scrollHeight),await Ce(150),H=await $(),h.size===F?V+=1:(V=0,F=h.size),D.scrollTop+D.clientHeight>=D.scrollHeight-4&&(ge||V>=2))break;I+=1}D.scrollTop=0,await Ce(80)}if(oe(0,0,!0),Q){const I=se(Q);I&&I.click()}else P&&P instanceof HTMLElement&&P.click();const re=a.length>0?a.slice(0,t):Ne(K(),t);return{success:!0,texts:re,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:h.size,extractedCount:re.length,usedFallback:re.length===0,selectionMode:"automatic",extractionMode:"slides",extractionStrategy:"auto-slide-navigation",extractionRoot:"slide-thumbnails",siteType:Xe(),file_type:"",rag_type:"plugin"}}};G.addEventListener("click",a=>{a.preventDefault(),a.stopPropagation(),et("automatic")}),_.addEventListener("click",a=>{a.preventDefault(),a.stopPropagation(),et("manual")}),E.addEventListener("click",async a=>{if(a.preventDefault(),a.stopPropagation(),u==="automatic"?await Ae():ve(),!await me(10,120)){oe(0,0,!0),alert("Aucune slide détectée sur cette page. Ouvre la barre des miniatures puis réessaie.");return}if(u==="automatic"){q(await Pt());return}const b=ue();if(b.length===0){oe(0,0,!0),alert("Sélectionne au moins une slide en mode manuel.");return}q(await Lt(b))}),y.addEventListener("click",a=>{a.preventDefault(),a.stopPropagation(),oe(0,0,!0),q(null)}),document.addEventListener("keydown",lt,!0),ne=()=>{document.removeEventListener("keydown",lt,!0),k.disconnect(),oe(0,0,!0),A&&(window.clearTimeout(A),A=null),Z.forEach((a,h)=>{h.removeEventListener("click",a,!0)}),X&&(document.removeEventListener("click",X,!0),X=null),te.forEach(a=>{a.classList.remove("echoparrot-slide-candidate"),a.classList.remove("echoparrot-slide-selected")})},ve();const Mt=xe()||document.body;k.observe(Mt,{childList:!0,subtree:!0}),chrome.storage.local.get(["scraperSelectedSlideKeys"],a=>{(Array.isArray(a.scraperSelectedSlideKeys)?a.scraperSelectedSlideKeys.filter(b=>typeof b=="string"):[]).forEach(b=>N.add(b)),Ie()}),et("automatic")})},at=(e,t)=>{try{const o=new URL(e,window.location.origin);return!["http:","https:"].includes(o.protocol)||o.hostname!==t?null:(o.hash="",o.toString())}catch{return null}},en=(e,t,o)=>{const n=new DOMParser().parseFromString(e,"text/html"),i=Array.from(n.querySelectorAll("a[href]")).map(r=>at(r.getAttribute("href")||"",o)).filter(r=>!!r).filter(r=>!r.includes("/wp-admin")&&!r.includes("/wp-login")).filter(r=>!r.includes("/login")&&!r.includes("/signin")).filter(r=>!r.includes("/account")&&!r.includes("/cart")&&!r.includes("/checkout")).filter(r=>r!==t);return Array.from(new Set(i))},tn=(e,t)=>{const s=new DOMParser().parseFromString(e,"text/html"),n=["main h1, main h2, main h3, main p, main li","article h1, article h2, article h3, article p, article li","h1, h2, h3, p, li"];let w=[];for(const i of n){const r=Array.from(s.querySelectorAll(i));if(r.length>0){w=r;break}}return Ne(w,t).map(i=>Y(i)).filter(i=>i.length>1).slice(0,t)},nn=async(e,t)=>{const o=new URL(e).origin,s=new URL(e).hostname,n=[`${o}/sitemap.xml`],w=new Set,i=new Set;for(;n.length>0&&i.size<t;){const r=n.shift();if(!w.has(r)){w.add(r);try{const m=await fetch(r,{credentials:"include"});if(!m.ok)continue;const l=await m.text(),g=new DOMParser().parseFromString(l,"application/xml");Array.from(g.querySelectorAll("sitemap > loc")).map(c=>at(c.textContent||"",s)).filter(c=>!!c).forEach(c=>{w.has(c)||n.push(c)}),Array.from(g.querySelectorAll("url > loc")).map(c=>at(c.textContent||"",s)).filter(c=>!!c).forEach(c=>{i.size<t&&i.add(c)})}catch{}}}return Array.from(i)},gt=async(e,t)=>{const o=new URL(e).hostname,s=[e],n=new Set,w=new Set([e]),i=Math.max(30,t*3);for(;s.length>0&&w.size<t&&n.size<i;){const r=s.shift();if(!n.has(r)){n.add(r);try{const m=await fetch(r,{credentials:"include"}),l=(m.headers.get("content-type")||"").toLowerCase();if(!m.ok||!l.includes("text/html"))continue;const p=await m.text();en(p,r,o).forEach(v=>{w.size<t&&(w.add(v),n.has(v)||s.push(v))})}catch{}}}return Array.from(w).slice(0,t)},on=e=>new Promise(t=>{let o=!1;const s=M=>{o||(o=!0,n.remove(),t(M))},n=document.createElement("div");n.style.cssText=`
            position: fixed;
            inset: 0;
            background: rgba(2, 6, 23, 0.45);
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        `;const w=document.createElement("div");w.style.cssText=`
            width: min(760px, 96vw);
            max-height: 90vh;
            overflow: auto;
            border-radius: 12px;
            border: 1px solid rgba(148, 163, 184, 0.35);
            background: linear-gradient(180deg, #111827 0%, #0f172a 100%);
            color: #f9fafb;
            box-shadow: 0 20px 40px rgba(2, 6, 23, 0.55);
            font-family: Arial, sans-serif;
            padding: 14px;
        `;const i=document.createElement("div");i.textContent="Scraping multi-pages",i.style.cssText="font-size: 16px; font-weight: 700; margin-bottom: 6px; color: #fef3c7;";const r=document.createElement("div");r.textContent="Choisis une méthode de découverte puis sélectionne les URLs à extraire.",r.style.cssText="font-size: 12px; color: #bfdbfe; margin-bottom: 10px;";const m=document.createElement("div");m.style.cssText="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px;";const l=document.createElement("select");l.style.cssText="padding: 7px 9px; border-radius: 8px; border: 1px solid #334155; background: #0b1220; color: #e2e8f0;",l.innerHTML='<option value="crawl">Exploration du site</option><option value="sitemap">Depuis sitemap.xml</option>';const p=document.createElement("button");p.textContent="Trouver les pages",p.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); color: #fff; cursor: pointer;",m.appendChild(l),m.appendChild(p);const g=document.createElement("div");g.style.cssText="font-size: 12px; color: #86efac; margin-bottom: 8px;",g.textContent="Aucune découverte lancée.";const v=document.createElement("div");v.style.cssText="max-height: 45vh; overflow: auto; border: 1px solid rgba(148, 163, 184, 0.3); border-radius: 10px; padding: 8px; background: rgba(15, 23, 42, 0.45);";const x=new Set,c=new Set,E=()=>{if(v.innerHTML="",x.size===0){const M=document.createElement("div");M.textContent="Aucune URL détectée.",M.style.cssText="font-size: 12px; color: #94a3b8;",v.appendChild(M);return}Array.from(x).forEach(M=>{const j=document.createElement("label");j.style.cssText="display: flex; gap: 8px; align-items: flex-start; margin-bottom: 6px; cursor: pointer;";const U=document.createElement("input");U.type="checkbox",U.checked=c.has(M),U.addEventListener("change",()=>{U.checked?c.add(M):c.delete(M),g.textContent=`${c.size} URL(s) sélectionnée(s) sur ${x.size}.`});const S=document.createElement("span");S.textContent=M,S.style.cssText="font-size: 12px; line-height: 1.3; color: #e2e8f0; word-break: break-all;",j.appendChild(U),j.appendChild(S),v.appendChild(j)})},f=document.createElement("div");f.style.cssText="display: flex; gap: 8px; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap;";const d=document.createElement("button");d.textContent="Tout sélectionner",d.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #14b8a6 0%, #0d9488 100%); color: #fff; cursor: pointer;",d.addEventListener("click",()=>{x.forEach(M=>c.add(M)),E(),g.textContent=`${c.size} URL(s) sélectionnée(s) sur ${x.size}.`});const y=document.createElement("button");y.textContent="Extraire les pages sélectionnées",y.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #10b981 0%, #059669 100%); color: #fff; cursor: pointer;",y.addEventListener("click",()=>{if(c.size===0){alert("Sélectionne au moins une URL.");return}s({mode:l.value==="crawl"?"crawl":"sitemap",urls:Array.from(c)})});const B=document.createElement("button");B.textContent="Annuler",B.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #64748b 0%, #475569 100%); color: #fff; cursor: pointer;",B.addEventListener("click",()=>s(null)),f.appendChild(d),f.appendChild(y),f.appendChild(B),p.addEventListener("click",async()=>{const M=l.value==="crawl"?"crawl":"sitemap",j=500;p.disabled=!0,g.textContent=M==="sitemap"?"Recherche des URLs via sitemap.xml...":"Exploration du site en cours...";try{let U=M,S=M==="sitemap"?await nn(e,j):await gt(e,j);M==="sitemap"&&S.length===0&&(g.textContent="Aucune URL dans sitemap.xml, bascule vers exploration du site...",S=await gt(e,j),U="crawl"),x.clear(),c.clear(),S.forEach(L=>{x.add(L)}),E(),g.textContent=S.length>0?`${S.length} URL(s) détectée(s) via ${U==="sitemap"?"sitemap.xml":"exploration"}, 0 sélectionnée.`:"Aucune URL trouvée avec cette méthode."}catch(U){const S=U instanceof Error?U.message:"Erreur inconnue";g.textContent=`Erreur de découverte: ${S}`}finally{p.disabled=!1}}),n.addEventListener("click",M=>{M.target===n&&s(null)}),w.appendChild(i),w.appendChild(r),w.appendChild(m),w.appendChild(g),w.appendChild(v),w.appendChild(f),n.appendChild(w),document.body.appendChild(n),E()});chrome.runtime.onMessage.addListener((e,t,o)=>{if(e.action==="updateObjectives"&&e.objectives&&(He=e.objectives,ct(e.objectives)),(e.action==="forceUpdateBlacklistStatus"||e.action==="forceBlacklistUpdate")&&(Ye=e.domains,St(e.isBlacklisted)),e.action==="updateSettings"&&st(),e.action==="logCurrentCRM"){const s=Se();return s!=="unknown"?console.log("EchoParrot: CRM détecté après login (depuis content script) =",s):console.log("EchoParrot: aucun CRM spécifique détecté sur cette page"),o({crm:s}),!0}return e.action==="scrapePageText"?(o(rt(void 0,e.maxItems)),!0):!1});document.readyState==="complete"||document.readyState==="interactive"?ot():(document.addEventListener("DOMContentLoaded",ot),window.addEventListener("load",ot));

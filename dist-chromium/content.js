const Pt="modulepreload",$t=function(e){return"/"+e},pt={},qt=function(t,n,a){let r=Promise.resolve();if(n&&n.length>0){document.getElementsByTagName("link");const s=document.querySelector("meta[property=csp-nonce]"),o=(s==null?void 0:s.nonce)||(s==null?void 0:s.getAttribute("nonce"));r=Promise.allSettled(n.map(p=>{if(p=$t(p),p in pt)return;pt[p]=!0;const c=p.endsWith(".css"),d=c?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${p}"]${d}`))return;const y=document.createElement("link");if(y.rel=c?"stylesheet":Pt,c||(y.as="script"),y.crossOrigin="",y.href=p,o&&y.setAttribute("nonce",o),document.head.appendChild(y),c)return new Promise((f,w)=>{y.addEventListener("load",f),y.addEventListener("error",()=>w(new Error(`Unable to preload CSS for ${p}`)))})}))}function x(s){const o=new Event("vite:preloadError",{cancelable:!0});if(o.payload=s,window.dispatchEvent(o),!o.defaultPrevented)throw s}return r.then(s=>{for(const o of s||[])o.status==="rejected"&&x(o.reason);return t().catch(x)})};let et=0,ie=new Map,Me=null,Qe=[];const zt=["app.echoparrot.com"];let Ke=null,Ye=null,pe=null,He=[];chrome.runtime.sendMessage({action:"contentScriptReady"});const Ve=e=>String(e||"").replace(/[^\d+]/g,""),Bt=()=>{const e=Array.from(ie.entries());chrome.storage.local.set({echoSelectionState:e}).catch(()=>null)},It=async()=>{try{const{echoSelectionState:e}=await chrome.storage.local.get("echoSelectionState");Array.isArray(e)&&e.forEach(([t,n])=>{ie.set(t,n)})}catch{}},Dt=()=>{chrome.storage.local.remove("echoSelectionState").catch(()=>null)},De=e=>String(e||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),xt=(e,t)=>{const n=Ve((e==null?void 0:e.phone)||"");return!n||n.length<5?null:{id:String((e==null?void 0:e.id)||`${n}-${t}`),name:String((e==null?void 0:e.name)||"Inconnu").trim()||"Inconnu",phone:n,status:["pending","called","failed","skipped"].includes(e==null?void 0:e.status)?e.status:"pending",notes:String((e==null?void 0:e.notes)||""),crm:e==null?void 0:e.crm,sourceUrl:e==null?void 0:e.sourceUrl,updatedAt:e==null?void 0:e.updatedAt}},rt=async()=>{const e=await chrome.storage.local.get(["callQueue","callQueueIndex"]),t=Array.isArray(e.callQueue)?e.callQueue.map((a,r)=>xt(a,r)).filter(a=>!!a):[],n=typeof e.callQueueIndex=="number"?Math.max(0,Math.min(e.callQueueIndex,Math.max(t.length-1,0))):0;return{queue:t,index:n}},Ht=e=>{const t=document.getElementById("dialer-number-input"),n=document.getElementById("dialer-number-display");t&&(t.value=Ve(e),n&&(n.textContent=t.value),t.focus())},bt=(e,t)=>{var n;if(e.length===0)return 0;for(let a=1;a<=e.length;a++){const r=(t+a)%e.length;if(((n=e[r])==null?void 0:n.status)==="pending")return r}return Math.min(t,e.length-1)},at=async(e,t)=>{await chrome.storage.local.set({callQueue:e,callQueueIndex:Math.max(0,Math.min(t,Math.max(e.length-1,0))),callQueueUpdatedAt:new Date().toISOString()})},Pe=async(e=null)=>{const t=document.getElementById("echoparrot-call-queue");if(!t)return;const{queue:n,index:a}=await rt(),r=n[a]||null,x=n.filter(f=>f.status==="pending").length,s=n.filter(f=>f.status!=="pending").length,o=n.length?Math.round(s/n.length*100):0,p=f=>f==="pending"?"#facc15":f==="called"?"#86efac":f==="failed"?"#fca5a5":"#d1d5db",c=f=>f==="pending"?"rgba(250,204,21,0.12)":f==="called"?"rgba(134,239,172,0.12)":f==="failed"?"rgba(252,165,165,0.12)":"rgba(209,213,219,0.08)",d=n.slice(a+1).filter(f=>f.status==="pending").slice(0,3),y=document.createElement("div");y.innerHTML=`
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
            <span style="font-size:11px; color:#bdbdbd;">${n.length?`${a+1}/${n.length}`:"0/0"} · <span style="color:#86efac;">${x} pending</span></span>
        </div>

        <!-- Progress bar -->
        ${n.length?`
        <div style="height:4px; background:#333; border-radius:4px; margin-bottom:8px; overflow:hidden;">
            <div style="height:100%; width:${o}%; background:linear-gradient(90deg,#2563eb,#86efac); border-radius:4px; transition:width 0.4s ease;"></div>
        </div>`:""}

        ${r?`
            <!-- Current contact card -->
            <div id="ep-contact-card" style="padding:10px 12px; background:#1e1e1e; border:1px solid #454545; border-left:3px solid ${p(r.status)}; border-radius:8px; margin-bottom:8px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <div style="min-width:0;">
                        <div style="font-size:13px; font-weight:700; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${De(r.name)}</div>
                        <div style="font-size:12px; color:#c7d2fe; margin-top:2px; font-family:monospace; letter-spacing:0.5px;">${De(r.phone)}</div>
                    </div>
                    <span style="flex-shrink:0; font-size:10px; font-weight:700; padding:2px 8px; border-radius:20px; background:${c(r.status)}; color:${p(r.status)}; text-transform:uppercase; letter-spacing:0.6px;">${r.status}</span>
                </div>
            </div>

            <!-- Notes -->
            <textarea id="echoparrot-queue-notes" placeholder="Notes…" style="width:100%; min-height:48px; box-sizing:border-box; resize:vertical; padding:7px 9px; background:#2a2a2a; border:1px solid #444; border-radius:6px; color:#e5e7eb; font-size:12px; margin-bottom:8px; outline:none; transition:border-color 0.2s;" onfocus="this.style.borderColor='#2563eb'" onblur="this.style.borderColor='#444'">${De(r.notes)}</textarea>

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
            ${d.length?`
            <div style="margin-top:10px; border-top:1px solid #333; padding-top:8px;">
                <div style="font-size:10px; color:#6b7280; margin-bottom:5px; text-transform:uppercase; letter-spacing:0.5px;">Up next</div>
                ${d.map((f,w)=>`
                <div class="ep-upcoming-item" style="display:flex; align-items:center; gap:8px; padding:5px 6px; border-radius:5px; margin-bottom:3px; background:#1a1a1a; cursor:default; transition:background 0.15s;">
                    <span style="font-size:10px; color:#6b7280; flex-shrink:0;">${w+2}</span>
                    <span style="font-size:11px; color:#d1d5db; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${De(f.name)}</span>
                    <span style="font-size:10px; color:#6b7280; font-family:monospace; flex-shrink:0;">${De(f.phone.slice(-4))}</span>
                </div>`).join("")}
            </div>`:""}
        `:`
            <div style="padding:12px; background:#1a1a1a; border:1px dashed #454545; border-radius:8px; font-size:12px; color:#6b7280; text-align:center;">
                📋 Select contacts and send them to EchoParrot to start a queue.
            </div>
        `}
        ${n.length&&s>0?`<div style="font-size:10px; color:#6b7280; margin-top:6px; text-align:right;">${s}/${n.length} completed</div>`:""}
    `,t.innerHTML="",t.appendChild(y),r&&Ht(r.phone)},Oe=async(e,t=!1)=>{const{queue:n,index:a}=await rt();if(!n[a])return;const r=document.getElementById("echoparrot-queue-notes"),x=(r==null?void 0:r.value)??n[a].notes??"",s=new Date().toISOString();n[a]={...n[a],...e?{status:e}:{},notes:x,updatedAt:s};const o=t?bt(n,a):a;await at(n,o);try{const p=n[a],c=Ve(p.phone),{contacts:d=[]}=await chrome.storage.local.get("contacts"),y=d.findIndex(f=>Ve(f.phone||"")===c);y>=0&&(d[y]={...d[y],notes:x,...e?{lastCallStatus:e,lastCalledAt:s}:{}},await chrome.storage.local.set({contacts:d}))}catch{}await Pe(t?"next":null)},$e=()=>{try{const e=new URL(window.location.href).hostname;return Qe.concat(zt).some(n=>e===n||e.endsWith(`.${n}`))}catch{return!1}},yt=async e=>{const{isCountryFormattingEnabled:t,defaultCountry:n}=await chrome.storage.local.get(["isCountryFormattingEnabled","defaultCountry"]);if(!t||!n)return e;try{const{parsePhoneNumberFromString:a}=await qt(async()=>{const{parsePhoneNumberFromString:x}=await import("./assets/index.js");return{parsePhoneNumberFromString:x}},[]),r=a(e,n);return(r==null?void 0:r.formatInternational())||e}catch{return e}},wt=()=>{document.querySelectorAll(".echoparrot-btn-wrapper").forEach(t=>t.remove());const e=document.getElementById("echoparrot-control-buttons");e&&e.remove(),document.querySelectorAll(".echoparrot-disabled-notice").forEach(t=>t.remove()),document.querySelectorAll(".echoparrot-original").forEach(t=>{t.style.display="",t.classList.remove("echoparrot-original")})},Nt=e=>{const t=document.getElementById("echoparrot-queue-toast");t&&t.remove();const n=document.createElement("div");n.id="echoparrot-queue-toast",n.style.cssText=`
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
    `,n.innerHTML=`
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${e} contact${e>1?"s":""} ajouté${e>1?"s":""} à la queue EchoParrot</span>
    `,document.body.appendChild(n),setTimeout(()=>{n.style.opacity="0",setTimeout(()=>n.remove(),400)},3e3)},it=()=>{if(document.querySelector(".echoparrot-disabled-notice"))return;const t=document.createElement("div");t.className="echoparrot-disabled-notice",t.style.cssText=`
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
    `,t.textContent="EchoParrot: Fonctionnalités désactivées sur ce site",document.body.appendChild(t),setTimeout(()=>t.remove(),3e3)},Se=()=>{try{const e=window.location.hostname.toLowerCase(),t=window.location.href.toLowerCase();return(e==="127.0.0.1"||e==="localhost"||e==="")&&t.includes("queue-test.html")?"hubspot":e.includes("contacts.google.com")?"google_contacts":e.includes("hubspot.com")?"hubspot":e.includes("zoho.com")?"zoho":e.includes("pipedrive.com")?"pipedrive":e.includes("copper.com")||e.includes("prosperworks.com")?"copper":e.includes("salesforce.com")||e.includes("lightning.force.com")?"salesforce":e.includes("gorgias.com")?"gorgias":e.includes("close.com")?"close":e.includes("freshsales")||e.includes("freshworks")?"freshsales":e.includes("karlia")?"karlia":e.includes("sellsy")?"sellsy":e.includes("odoo.com")||t.includes("/web?#id=")?"odoo":"unknown"}catch{return"unknown"}},ke=(e,t=[])=>{var f;if(!e||!(e instanceof Element))return"";const n=w=>(w||"").trim().replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").substring(0,120),a=w=>{const m=n(w),k=m.toLowerCase();return!!(!m||k.includes("favicon_url")||k.includes("favicon")&&k.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(m)||m.includes("/*")||m.includes("*/")||["drag_indicator","more_vert"].some(h=>k.includes(h)))},r=w=>{if(!w)return"";const m=n(w.textContent||"");if(m&&!a(m))return m;const k=n(w.getAttribute("aria-label")||"");if(k&&!a(k))return k;const h=n(w.getAttribute("title")||"");return h&&!a(h)?h:""},x=w=>!w||/^\+?[\d\s\-()]+$/.test(w),s=w=>["appeler","modifier","supprimer","envoyer","call","edit","delete","send"].some(m=>w.toLowerCase().includes(m)),o=[...t,"[data-contact-name]",'[aria-label][role="heading"]',"h1, h2, h3",'div[aria-label]:not([aria-label*="Appeler"])',".FnSee, .gJBRpb, .XXcuqd span",'div[data-id="name"]','div[data-leadin-id="ContactName"]','div[role="heading"]','span[dir="auto"]'],c=e.closest('div[role="listitem"], .XXcuqd, .b8HxTd, .o9Yc0d, .z0H2Od, .Rj2Vlf')||document;for(const w of o){const m=c.querySelector(w),k=r(m);if(k&&!a(k)&&!x(k)&&!s(k))return k}let d=e.parentElement;for(let w=0;w<5&&d;w++){const m=r(d);if(m&&!a(m)&&!x(m)&&d.children.length<=3)return m;d=d.parentElement}const y=Array.from(((f=e.parentElement)==null?void 0:f.children)||[]);for(const w of y)if(w!==e){const m=r(w);if(m&&!a(m)&&!x(m))return m}return""},Rt=e=>{const t=document.getElementById("echoparrot-power-dialer");if(!t){Xe(!0),setTimeout(()=>{const a=document.getElementById("dialer-number-input");a&&(a.value=e,a.focus())},100);return}const n=t.querySelector("#dialer-number-input");n&&(n.value=e,n.focus(),n.style.transform="scale(1.05)",setTimeout(()=>{n.style.transform="scale(1)"},200))},_t=()=>{pe&&document.removeEventListener("click",pe),pe=e=>{var x,s,o;const t=e.target;if(t.closest("input.echoparrot-checkbox")||t.closest("#echoparrot-control-buttons"))return;const n=t.closest(".echoparrot-btn"),a=t.closest('a[href^="tel:"]'),r=p=>{if(!p)return;const c=p.replace(/[^\d+]/g,"");c.length<5||Rt(c)};if(n){e.preventDefault(),e.stopPropagation();const p=n.getAttribute("data-phone")||((s=(x=n.querySelector(".echoparrot-phone-number"))==null?void 0:x.textContent)==null?void 0:s.trim());r(p)}else a&&(e.preventDefault(),e.stopPropagation(),r((o=a.getAttribute("href"))==null?void 0:o.replace("tel:","")))},document.addEventListener("click",pe,!0)},vt=e=>{document.querySelectorAll(".echoparrot-btn").forEach(t=>{t.classList.toggle("echoparrot-overlay",e)})},Xe=async e=>{var r,x;const t=document.getElementById("echoparrot-power-dialer");console.log("[EchoParrot][Dialer] togglePowerDialer called",{enable:e,exists:!!t,readyState:document.readyState,url:window.location.href});const n=s=>{var p;let o=s;return o?Array.isArray(o==null?void 0:o.goals)?o=o.goals:Array.isArray(o==null?void 0:o.data)?o=o.data:Array.isArray((p=o==null?void 0:o.goals)==null?void 0:p.data)?o=o.goals.data:!Array.isArray(o)&&o&&typeof o=="object"&&(o=Object.values(o).find(d=>Array.isArray(d))||[]):o=[],(o||[]).map(c=>({id:String((c==null?void 0:c.goal_id)||(c==null?void 0:c.id)||(c==null?void 0:c._id)||(c==null?void 0:c.goalId)||"").trim(),name:(c==null?void 0:c.name)||(c==null?void 0:c.goal_name)||""})).filter(c=>c&&c.id)};if((async()=>{try{const s=await chrome.storage.local.get("goals");let o=n(s.goals);if(console.log("[EchoParrot][Dialer] goals from storage",{count:o.length}),o.length===0)try{console.log("[Content] No goals in storage, requesting background to fetch goals"),await chrome.runtime.sendMessage({action:"fetchGoals"});const p=await chrome.storage.local.get("goals");o=n(p.goals),console.log("[EchoParrot][Dialer] goals after fetchGoals",{count:o.length})}catch(p){console.warn("[Content] fetchGoals request failed",p)}He=o,ct(o)}catch(s){console.warn("[Content] Failed loading dialer objectives",s)}})(),e&&!t){console.log("[EchoParrot][Dialer] creating dialer UI");const s=document.createElement("div");s.id="echoparrot-power-dialer",s.style.cssText=`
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
        `,s.innerHTML=`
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
                    ${[1,2,3,4,5,6,7,8,9,"*",0,"#"].map(h=>`
                        <button class="dialer-btn" data-number="${h}" style="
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
                            ${h}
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
                    ${He.filter(h=>h&&h.id).map(h=>`
                        <option value="${h.id}">${h.name}</option>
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
        `,document.body.appendChild(s),console.log("[EchoParrot][Dialer] dialer appended to body"),Pe();const o=s.querySelector("#dialer-body"),p=s.querySelector("#dialer-toggle"),c=s.querySelector("#dialer-header"),d=h=>{o&&(o.style.display=h?"none":"block"),p&&(p.textContent=h?"+":"−"),s.style.width=h?"auto":"300px"};chrome.storage.local.get("dialerCollapsed").then(({dialerCollapsed:h})=>{d(!!h)}).catch(()=>null);const y=h=>{if(!h.target.closest("#dialer-header"))return;const l=o.style.display!=="none";d(l),chrome.storage.local.set({dialerCollapsed:l}).catch(()=>null)};c.addEventListener("click",y);const f=s.querySelector("#dialer-number-input"),w=s.querySelector("#dialer-number-display");f.addEventListener("input",h=>{const l=h.target.value;w&&(w.textContent=l)}),f.addEventListener("paste",h=>{var v;h.preventDefault();const l=((v=h.clipboardData)==null?void 0:v.getData("text/plain"))||"";f.value+=l.replace(/[^\d+]/g,""),w&&(w.textContent=f.value)}),s.querySelectorAll(".dialer-btn").forEach(h=>{h.addEventListener("click",()=>{f.value+=h.getAttribute("data-number"),w&&(w.textContent=f.value),f.focus()})}),(r=s.querySelector("#dialer-clear"))==null||r.addEventListener("click",()=>{f.value="",w&&(w.textContent=""),f.focus()}),s.addEventListener("click",async h=>{const l=h.target;if(l.closest("#echoparrot-queue-called")){await Oe("called",!0);return}if(l.closest("#echoparrot-queue-failed")){await Oe("failed",!0);return}if(l.closest("#echoparrot-queue-skip")){await Oe("skipped",!0);return}if(l.closest("#echoparrot-queue-next")){const{queue:v,index:O}=await rt();await at(v,bt(v,O)),await Pe();return}l.closest("#echoparrot-queue-save-notes")&&await Oe(void 0,!1)});const m=h=>{const l=document.getElementById("echoparrot-call-error");l&&l.remove();const v=document.createElement("div");v.id="echoparrot-call-error",v.style.cssText=`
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
    `,v.textContent=h,document.body.appendChild(v),setTimeout(()=>{v.style.opacity="0",setTimeout(()=>v.remove(),300)},5e3)},k=h=>{const l=document.getElementById("echoparrot-call-success");l&&l.remove();const v=document.createElement("div");v.id="echoparrot-call-success",v.style.cssText=`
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
    `,v.textContent=h,document.body.appendChild(v),setTimeout(()=>{v.style.opacity="0",setTimeout(()=>v.remove(),300)},5e3)};(x=s.querySelector("#dialer-call"))==null||x.addEventListener("click",async()=>{var O,q;const h=f.value||(w==null?void 0:w.textContent)||"",l=s.querySelector("#dialer-objective"),v=(l==null?void 0:l.value)||"";if(h){const V=h.replace(/[^\d+]/g,"");if(V.length>=5){if(!v){l.style.border="2px solid #ff5252",setTimeout(()=>{l.style.border="1px solid #555"},2e3);return}try{console.log("[Content] Calling startNewCall (start_new_call) with goalId=",v,"number=",V);const Y=await chrome.runtime.sendMessage({action:"startCall",number:V,objective:v}),S=((O=He.find(L=>L.id===v))==null?void 0:O.name)||"";if(console.log("[Content] startNewCall result:",Y),Y.success){const L=((q=Y.data)==null?void 0:q.message)||Y.message||"Call started successfully";k(L),await chrome.storage.local.set({lastCall:{number:V,objective:v,objectiveName:S,timestamp:new Date().toISOString(),serverResponse:Y.data||null}});const F=s.querySelector("#dialer-call");F&&(F.innerHTML=`
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12L10 17L20 7" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `,F.style.background="#43a047",setTimeout(()=>{F.innerHTML=`
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.487 17.14L16.422 13.645C15.672 13.059 14.471 13.32 14.123 14.192C13.92 14.706 13.246 15.13 12.707 15.028C10.266 14.61 9.37596 13.72 8.96096 11.279C8.85796 10.74 9.27996 10.066 9.79496 9.864C10.666 9.516 10.926 8.315 10.341 7.565L6.85996 3.503C6.28096 2.758 5.11296 2.738 4.35096 3.5L2.90696 4.943C2.03996 5.81 1.81296 7.291 2.81096 8.28C5.75796 11.225 12.773 18.24 15.72 21.188C16.709 22.186 18.19 21.959 19.057 21.092L20.499 19.648C21.262 18.885 21.242 17.717 20.487 17.14Z" fill="white"/>
            </svg>
        `,F.style.background="#4CAF50"},2e3))}else m(`Erreur: ${Y.error||"Échec de l'appel"}`)}catch(Y){console.error("Erreur lors de l'appel:",Y),alert("Une erreur s'est produite lors de l'appel")}}else f.style.color="#ff5252",setTimeout(()=>{f.style.color="#ffffff"},1e3)}})}else!e&&t?(console.log("[EchoParrot][Dialer] hiding existing dialer"),t.style.opacity="0",t.style.transform="translateY(10px)",setTimeout(()=>t.remove(),300)):e&&t?await Pe():console.log("[EchoParrot][Dialer] no DOM action",{enable:e,exists:!!t})},Ft=e=>ke(e,["[data-contact-name]",'[aria-label][role="heading"]','div[data-id="name"]','div[data-id="email"] + div',".b8HxTd > div:first-child"]),jt=e=>ke(e,['[data-selenium-test="profile-name"]','[data-test-id="crm-record-name"]','a[href*="contacts"] span']),Ut=e=>ke(e,[".zd-name",".recordDetailHeader .textOverflowEl",'span[role="heading"]']),Ot=e=>ke(e,[".personName",".detailView .header-title",'a[data-test="person-name"]']),Kt=e=>ke(e,[".slds-page-header__title","records-lwc-detail-panel h1",'slot[name="primaryField"]']),mt=e=>{const t=c=>(c||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim(),n=c=>{const d=t(c),y=d.toLowerCase();return!!(!d||y.includes("favicon_url")||y.includes("favicon")&&y.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(d)||d.includes("/*")||d.includes("*/"))},a=c=>/^\+?[\d\s\-()]{6,}$/.test(c),r=c=>/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/.test(c),x=e.closest("tbody tr")||e.closest("tr");if(!x)return ke(e,[]);const s=x.closest("table"),o=Array.from(x.querySelectorAll("td"));if(s&&o.length){const y=Array.from(s.querySelectorAll("thead th")).map(f=>t(f.textContent||"").toLowerCase()).findIndex(f=>f==="nom"||f.includes("nom")||f.includes("name"));if(y>=0&&y<o.length){const f=o[y],w=f.querySelector("a"),m=t((w==null?void 0:w.textContent)||(w==null?void 0:w.getAttribute("title"))||f.getAttribute("title")||f.textContent||"");if(m&&!n(m)&&!r(m)&&!a(m)&&m.length<=80)return m}}const p=Array.from(x.querySelectorAll("a"));for(const c of p){const d=t(c.textContent||c.getAttribute("title")||"");if(d&&!n(d)&&!(r(d)||a(d))&&!(d.length>80))return d}for(const c of o){const d=t(c.textContent||c.getAttribute("title")||"");if(!d||n(d)||r(d)||a(d))continue;const y=d.toLowerCase();if(!["répertoires","repertoires","exporter","importer","modifier","supprimer","actions"].some(f=>y.includes(f))&&!(d.length>80))return d}return ke(e,[])},Yt=e=>ke(e,[]),ft=(e,t)=>{switch(t){case"google_contacts":return Ft(e);case"hubspot":return jt(e);case"zoho":return Ut(e);case"pipedrive":return Ot(e);case"salesforce":return Kt(e);case"karlia":return mt(e);case"sellsy":return mt(e);case"copper":case"gorgias":case"close":case"freshsales":case"odoo":default:return Yt(e)}},ht=async(e,t,n)=>{var y,f;const a=t.replace(/[\s\-()]/g,""),r=a.replace(/[+]/g,"\\$&");if(e.querySelector(".echoparrot-btn-wrapper")||document.getElementById(`echoparrot-btn-${a}`)||e.classList.contains("echoparrot-original"))return;e instanceof HTMLElement&&(e.classList.add("echoparrot-original"),e.style.display="none");const x=document.createElement("div");x.className="echoparrot-btn-wrapper",x.id=`echoparrot-btn-${a}`,x.setAttribute("data-phone",a);let s=n.replace(/drag_indicator/i,"").trim();s=s.replace(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}).*$/i,"$1");const o=s.search(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/i);o>0&&(s=s.substring(0,o).trim()),s=s.replace(/(\+\d[\d\s()-]{5,}).*$/,"").trim(),s=s.split(/\b(Aperçu|Preview|Voir|Voir plus)\b/i)[0].trim(),s=s.replace(/\s{2,}/g," ");const p=`echoparrot-checkbox-${a}`,c=await yt(t);x.innerHTML=`
        <input type="checkbox" id="${p}" class="echoparrot-checkbox" 
               data-phone="${a}" data-name="${s.replace(/"/g,"&quot;")}">
        <label for="${p}" class="echoparrot-btn" data-phone="${a}">
            <span class="echoparrot-btn-content">
                <img src="${chrome.runtime.getURL("assets/favicon.ico")}" class="echoparrot-phone-icon" alt="EchoParrot">
                <span class="echoparrot-phone-number" data-phone="${a}">${c}</span>
            </span>
        </label>
    `;const d=x.querySelector('input[type="checkbox"]');d&&((()=>{var l;const m=d,k=(((l=m.dataset)==null?void 0:l.name)||"").trim()||"Inconnu",h=a;if(ie.has(a)){m.checked=!0;const v=ie.get(a),O=v!=null&&v.name&&v.name!=="Inconnu"?v.name:k;ie.set(h,{phone:a,name:O});return}Me===!0?(m.checked=!0,ie.set(h,{phone:a,name:k})):Me===!1&&(m.checked=!1,ie.delete(h))})(),d.addEventListener("change",()=>{var h;const m=(((h=d.dataset)==null?void 0:h.name)||"").trim()||"Inconnu",k=a;if(d.checked){const l=ie.get(a),v=l!=null&&l.name&&l.name!=="Inconnu"?l.name:m;ie.set(k,{phone:a,name:v})}else ie.delete(k),Me=null;Bt()})),(y=e.parentNode)!=null&&y.querySelector(`#echoparrot-btn-${r}`)||(f=e.parentNode)==null||f.insertBefore(x,e)},qe=()=>{if($e()){console.log("[EchoParrot] Site blacklisté - fonctionnalités désactivées");return}try{const e=Se();if(e==="unknown")return;const t=document.querySelectorAll('a[href^="tel:"]');if(t.length>0){t.forEach(s=>{var p;const o=((p=s.textContent)==null?void 0:p.trim())||"";if(o){const c=o.replace(/^Appeler\s*\(([^)]+)\)$/,"$1").trim(),d=ft(s,e),y=s.parentElement||s;y&&ht(y,c,d)}});return}const n=`
            div[role="cell"]:not(.echoparrot-btn-wrapper),
            td:not(.echoparrot-btn-wrapper),
            [itemprop="telephone"],
            .phone-number,
            span.phone
        `,r=e!=="unknown"?`${n}, ${{google_contacts:'[data-field="phone"], [data-type="phone"]',hubspot:'[data-field="phone"], [data-test-id="phone"]',zoho:'[data-zcqa="phone"]',pipedrive:'[data-test="phone"]',copper:'[data-field="phone"]',salesforce:'lightning-formatted-phone, [data-fieldname="Phone"]',gorgias:'[data-field="phone"]',close:'[data-test="phone-number"]',freshsales:'[data-test="phone"]',karlia:'[data-field="phone"]',sellsy:'[data-field="phone"]',odoo:'[name="phone"], [name="mobile"]'}[e]}`:n;document.querySelectorAll(r).forEach(s=>{const o=s.textContent||"",p=/(\+?\d[\d\s\-()]{7,}\d)/g;(o.match(p)||[]).forEach(d=>{const y=ft(s,e);ht(s,d,y)})}),et<10&&(et++,setTimeout(qe,1e3*et))}catch(e){console.error("Erreur dans enhancePhoneNumbers:",e)}},Qt=()=>{const e=new MutationObserver(t=>{$e()||t.forEach(n=>{n.addedNodes.length>0&&qe()})});return e.observe(document.body,{childList:!0,subtree:!0,attributes:!1,characterData:!1}),e},Vt=()=>{if($e()||document.getElementById("echoparrot-control-buttons"))return;const t=Se()!=="unknown",n=document.createElement("div");n.id="echoparrot-control-buttons",n.style.cssText=`
        position: fixed;
        top: 50px;
        right: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        z-index: 9999;
    `;const a=document.createElement("button");a.id="echoparrot-select-all",a.style.cssText=`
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
`;const r=document.createElement("img");r.src=chrome.runtime.getURL("assets/favicon.ico"),r.alt="EchoParrot Logo",r.style.width="16px",r.style.height="16px",r.style.objectFit="contain";const x=document.createElement("span");x.textContent="Sélectionner tout",a.appendChild(r),a.appendChild(x);const s=`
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
`,o=document.createElement("style");o.textContent=s,document.head.appendChild(o),a.addEventListener("click",async()=>{const S=Se(),L=N=>{const Z=a.querySelector("span");Z?Z.textContent=N:a.textContent=N};if(S==="sellsy"||S==="karlia"){const N=(u,A)=>{if(!u.disabled&&u.checked!==A){try{u.click()}catch{u.checked=A}u.dispatchEvent(new Event("input",{bubbles:!0})),u.dispatchEvent(new Event("change",{bubbles:!0}))}},Z=()=>{const u=Array.from(document.querySelectorAll("table tbody tr")),A=u.map(E=>E.querySelector('input[type="checkbox"]')).filter(E=>!!E).filter(E=>!E.classList.contains("echoparrot-checkbox")&&E.offsetParent!==null);return{rows:u,cbs:A}},{rows:X,cbs:te}=Z();if(X.length>0&&te.length>0){const u=te.some(R=>!R.checked),A=X[0].closest("table"),E=A==null?void 0:A.querySelector('thead input[type="checkbox"]');E&&E.offsetParent!==null&&!E.classList.contains("echoparrot-checkbox")&&N(E,u);const T=Z().cbs;T.some(R=>R.checked!==u)&&T.forEach(R=>N(R,u)),L(u?"Désélectionner tout":"Sélectionner tout");return}}const F=N=>{const Z=document.querySelectorAll(".echoparrot-checkbox");return Z.forEach(X=>{X.checked=N,X.dispatchEvent(new Event("change",{bubbles:!0}))}),Z.length},j=document.querySelectorAll(".echoparrot-checkbox"),ae=Array.from(j).some(N=>!N.checked),ne=N=>{N||ie.clear(),F(N)};if(j.length>0){Me=ae,S==="google_contacts"?ne(ae):(ae||ie.clear(),F(ae)),L(ae?"Désélectionner tout":"Sélectionner tout");return}const le=['table input[type="checkbox"]','.contact-list input[type="checkbox"]','.contacts input[type="checkbox"]','[role="list"] input[type="checkbox"]','input[type="checkbox"]'];let $=[];for(const N of le){const Z=Array.from(document.querySelectorAll(N)).filter(X=>!X.classList.contains("echoparrot-checkbox")&&X.offsetParent!==null);if(Z.length){$=Z;break}}const H=$.some(N=>!N.checked);$.forEach(N=>{N.checked=H,N.dispatchEvent(new Event("change",{bubbles:!0}))}),L(H?"Désélectionner tout":"Sélectionner tout")});const p=document.createElement("button");p.id="echoparrot-send-selected",p.style.cssText=`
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
      `;const c=document.createElement("img");c.src=chrome.runtime.getURL("assets/favicon.ico"),c.alt="EchoParrot Logo",c.style.width="16px",c.style.height="16px",c.style.objectFit="contain";const d=document.createElement("span");d.textContent="Envoyer les contacts sélectionnés",p.appendChild(c),p.appendChild(d);const y=`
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
      `,f=document.createElement("style");f.textContent=y,document.head.appendChild(f);const w=S=>new Promise(L=>setTimeout(L,S)),m=async()=>{if(Se()!=="google_contacts"||Me!==!0)return;const L=(()=>{const ne=document.querySelector('div[role="listitem"], div[role="row"]');if(ne){let $=ne.parentElement;for(;$;){const H=window.getComputedStyle($);if((H.overflowY==="auto"||H.overflowY==="scroll")&&$.scrollHeight>$.clientHeight+20)return $;$=$.parentElement}}const le=Array.from(document.querySelectorAll("div, section, main")).filter($=>$ instanceof HTMLElement).filter($=>{const H=window.getComputedStyle($);return(H.overflowY==="auto"||H.overflowY==="scroll")&&$.scrollHeight>$.clientHeight+20}).sort(($,H)=>H.scrollHeight-$.scrollHeight);return le.length>0?le[0]:document.scrollingElement||document.documentElement})(),F=L.scrollTop,j=80;let ee=0,ae=-1;for(let ne=0;ne<j;ne++){qe(),await w(90);const le=L.scrollTop,$=Math.max(0,L.scrollHeight-L.clientHeight);if($<=0||le>=$-2){if(ee+=1,ee>=2)break}else L.scrollTop=Math.min($,le+Math.max(120,Math.floor(L.clientHeight*.85))),L.dispatchEvent(new Event("scroll",{bubbles:!0})),await w(120);if(ae===L.scrollTop){if(ee+=1,ee>=4)break}else ee=0;ae=L.scrollTop}qe(),await w(90),L.scrollTop=F,L.dispatchEvent(new Event("scroll",{bubbles:!0})),await w(40)};p.addEventListener("click",async()=>{const S=Se(),L=window.location.href;await m();const F=[],j=new Set,ee=(u,A)=>{const E=(u||"").replace(/[^\d+]/g,""),T=(A||"").trim()||"Inconnu";if(!E||E.length<5)return;const G=E;j.has(G)||(j.add(G),F.push({id:`${E}-${btoa(unescape(encodeURIComponent(T))).slice(0,12)}`,name:T,phone:E,timestamp:new Date().toISOString(),groupId:"default",crm:S!=="unknown"?S:void 0,sourceUrl:L}))};Array.from(ie.values()).forEach(({phone:u,name:A})=>{ee(u,A)});const ae=/(\+?\d[\d\s\-()]{5,}\d)/g,ne=/\+?\d[\d\s\-()]{5,}\d/,le=/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/,$=u=>u.replace(/[^\d+]/g,""),H=u=>(u||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim().substring(0,80),N=u=>{const A=u.querySelector('input[type="checkbox"]');return A?!!A.checked||A.getAttribute("aria-checked")==="true"||A.getAttribute("data-state")==="checked":u.querySelector('[role="checkbox"][aria-checked="true"]')?!0:u.classList.contains("selected")||u.classList.contains("is-selected")},Z=u=>{const A=u.match(ae)||[],E=[];for(const G of A){const R=$(G);!R||R.length<5||E.includes(R)||E.push(R)}if(E.length===0)return null;const T=E[0];if(T.length%2===0){const G=T.substring(0,T.length/2);if(G&&G+G===T)return G}return T},X=(u,A)=>{if(!u)return{phone:null,name:""};const E=(A==="karlia"||A==="sellsy"?u.closest("tbody tr")||u.closest("tr"):null)||u.closest('tr, li, div[role="listitem"], .contact-row, .contact-item, [role="row"]')||u;if(!E)return{phone:null,name:""};const T=E.querySelector(".echoparrot-phone-number"),G=(T==null?void 0:T.getAttribute("data-phone"))||(T==null?void 0:T.textContent)||"",R=$(G),J=E.querySelector('a[href^="tel:"]'),oe=$(((J==null?void 0:J.getAttribute("href"))||"").replace(/^tel:/i,"")),W=H(E.textContent||""),de=Z(W),ze=R&&R.length>=5?R:oe&&oe.length>=5?oe:de;let se="";const xe=E.querySelector("strong, .name, .contact-name, [data-contact-name], h1, h2, h3");if(xe!=null&&xe.textContent&&(se=H(xe.textContent)),!se&&A==="karlia"){const Ae=Array.from(E.querySelectorAll("a"));for(const me of Ae){const ue=H(me.textContent||"");if(ue&&!le.test(ue)&&!ne.test(ue)&&!(ue.length>60)){se=ue;break}}}if(!se&&E.querySelectorAll){const Ae=Array.from(E.querySelectorAll("td"));for(const me of Ae){const ue=H(me.textContent||"");if(!ue||le.test(ue)||ne.test(ue))continue;const Ge=ue.toLowerCase();if(!["répertoires","nouveau","client","champs","personnalis","recherche","doublons","corbeille","exporter","importer","actions"].some(_e=>Ge.includes(_e))&&!(ue.length>60)){se=ue;break}}}if(!se){const Ae=(E.textContent||"").split(/\n|\r|\t|\s{2,}|\|/).map(me=>H(me)).filter(Boolean);for(const me of Ae)if(!le.test(me)&&!ne.test(me)&&!(me.length>60)){se=me;break}}return{phone:ze,name:se}};if(Array.from(document.querySelectorAll('input[type="checkbox"]')).filter(u=>u.classList.contains("echoparrot-checkbox")||!(u.checked||u.getAttribute("aria-checked")==="true"||u.getAttribute("data-state")==="checked")?!1:!!u.closest('tbody tr, ul li, [role="listitem"]')).forEach(u=>{const{phone:A,name:E}=X(u,S);ee(A||void 0,E||void 0)}),(S==="sellsy"||S==="karlia")&&Array.from(document.querySelectorAll("table tbody tr")).forEach(A=>{if(!N(A))return;const{phone:E,name:T}=X(A,S);ee(E||void 0,T||void 0)}),F.length===0){alert("Aucun numéro sélectionné.");return}Dt(),ie.clear(),Me=null,document.querySelectorAll(".echoparrot-checkbox").forEach(u=>{u.checked=!1});try{const u=F.map((E,T)=>xt({...E,status:"pending",notes:""},T)).filter(E=>!!E);u.length>0&&(await at(u,0),await Xe(!0),await Pe(),Nt(u.length));const A=await chrome.runtime.sendMessage({action:"openPopupAndSaveMultipleContacts",contacts:F});A!=null&&A.success||(console.error("Échec de l'envoi des contacts",A==null?void 0:A.error),alert("Erreur lors de l'envoi des contacts"+(A!=null&&A.error?` : ${A.error}`:"")))}catch(u){console.error("Erreur lors de l'envoi des contacts :",u),alert("Erreur lors de l'envoi des contacts")}});const k=document.createElement("button");k.id="echoparrot-scrape-page",k.style.cssText=`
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
    `;const h=document.createElement("img");h.src=chrome.runtime.getURL("assets/favicon.ico"),h.alt="EchoParrot Logo",h.style.width="16px",h.style.height="16px",h.style.objectFit="contain";const l=document.createElement("span");l.textContent="Scraper la page",k.appendChild(h),k.appendChild(l);const v=`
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
    `,O=document.createElement("style");O.textContent=v,document.head.appendChild(O);const q=async()=>{try{const S=await chrome.storage.local.get(["isLoggedIn","accessToken","token","refreshToken","jwtToken"]);return!!(S!=null&&S.isLoggedIn||S!=null&&S.accessToken||S!=null&&S.token||S!=null&&S.refreshToken||S!=null&&S.jwtToken)}catch{return!1}},V=async(S=18e4,L=1e3)=>{const F=Date.now();for(;Date.now()-F<S;){if(await q())return!0;await new Promise(j=>setTimeout(j,L))}return!1},Y=async()=>{if(await q())return!0;let S;try{const F=await chrome.runtime.sendMessage({action:"openLoginPopup"});F!=null&&F.success&&typeof F.windowId=="number"&&(S=F.windowId)}catch{}const L=await V();if(L&&typeof S=="number"){try{await chrome.runtime.sendMessage({action:"closePopupWindow",windowId:S})}catch{}return!0}return L||alert("Connexion EchoParrot requise avant de lancer le scraper."),L};k.addEventListener("click",async()=>{var $,H,N,Z,X,te;if(!await Y())return;const L=await Zt(300);if(L===null)return;if(!(L!=null&&L.success)){alert("Échec du scraping sur cette page.");return}if(L!=null&&L.multiPageRequest){const u=await nn(window.location.href);if(!u)return;if(!await q()){alert("Connexion EchoParrot requise avant le scraping multi-pages.");return}const E=[];let T=0;for(const R of u.urls)try{const J=await fetch(R,{credentials:"include"}),oe=(J.headers.get("content-type")||"").toLowerCase();if(!J.ok||!oe.includes("text/html"))continue;const W=await J.text(),de=en(W,120);if(de.length===0)continue;T+=1,E.push(`URL: ${R}
${de.join(`
`)}`)}catch{}if(E.length===0){alert("Aucun contenu exploitable trouvé sur les pages sélectionnées.");return}const G=E.join(`

-----

`);try{const R=`Scraping multi-pages (${u.mode}) - ${window.location.hostname}`,J=new Date().toISOString().slice(0,19).replace(/[-T:]/g,""),oe={name:`${R} | ${J}`,file:window.location.origin,file_type:"text/plain",rag_type:"plugin",file_content_text:G},W=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:oe});if(!(W!=null&&W.success)){const xe=W!=null&&W.error?` (${W.error})`:"";alert(`Extraction multi-pages terminée (${T}/${u.urls.length}), mais l'envoi a échoué${xe}.`);return}const de=(($=W==null?void 0:W.data)==null?void 0:$.rag_id)||((N=(H=W==null?void 0:W.data)==null?void 0:H.data)==null?void 0:N.rag_id)||"",ze=W!=null&&W.status?`HTTP ${W.status}`:"HTTP ?",se=de?` | rag_id: ${de}`:"";alert(`✅ Extraction multi-pages envoyée (${T}/${u.urls.length}) - ${ze}${se}`)}catch(R){const J=R instanceof Error?R.message:"Erreur inconnue";alert(`Extraction multi-pages terminée (${T}/${u.urls.length}), mais l'envoi a échoué (${J}).`)}return}const F=Array.isArray(L.texts)?L.texts.map(u=>String(u??"")):[],j=(L==null?void 0:L.metadata)||{},ee=F;try{console.group("[EchoParrot][Scraper] Résultat extraction"),console.log("URL:",j.url||window.location.href),console.log("Titre:",j.title||document.title),console.log("Mode de sélection:",j.selectionMode||"fallback"),console.log("Type de site:",j.siteType||"generic"),console.log("Stratégie extraction:",j.extractionStrategy||j.extractionMode||"unknown"),console.log("Racine extraction:",j.extractionRoot||"unknown"),console.log("Logique d'extraction:",j.usedFallback?"Extraction adaptative de la page":"Extraction via sélection visuelle"),console.log("Éléments ciblés trouvés:",j.matchedElements??0),console.log("Nombre de textes extraits:",j.extractedCount??ee.length),console.log("Textes extraits:",ee),console.groupEnd()}catch{}if(ee.length===0){console.log("[EchoParrot][Scraper] Aucun texte trouvé.");return}const ae=ee.map(u=>String(u??"").replace(/\s+/g," ").trim()),ne=`[
${ae.map(u=>`  ${JSON.stringify(u)}`).join(`,
`)}
]`;try{await navigator.clipboard.writeText(ne),console.log(`[EchoParrot][Scraper] ${ae.length} texte(s) copiés dans le presse-papiers.`)}catch{console.log("[EchoParrot][Scraper] Copie automatique impossible sur ce site.")}if(!await q()){console.log(`Extraction terminée (${ae.length} texte(s)). Mode test sans connexion: données copiées localement.`);return}try{const u=String(j.title||document.title||"Scraped Content").trim(),A=new Date().toISOString().slice(0,19).replace(/[-T:]/g,""),E={name:`${u} | ${A}`,file:j.file||j.url||window.location.href,file_type:"text/plain",rag_type:"plugin",file_content_text:ne};console.group("[EchoParrot][Scraper][API] Envoi vers EchoParrot"),console.log("Endpoint action:","saveScrapedContentToRag"),console.log("Payload meta:",{name:E.name,file:E.file,file_type:E.file_type,rag_type:E.rag_type,file_content_text:E.file_content_text});const T=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:E});if(console.log("Réponse API:",T),console.groupEnd(),!(T!=null&&T.success)){const oe=T!=null&&T.error?` (${T.error})`:"";alert(`Extraction terminée (${ee.length} texte(s)), mais l'envoi vers EchoParrot a échoué${oe}.`);return}const G=((Z=T==null?void 0:T.data)==null?void 0:Z.rag_id)||((te=(X=T==null?void 0:T.data)==null?void 0:X.data)==null?void 0:te.rag_id)||"",R=T!=null&&T.status?`HTTP ${T.status}`:"HTTP ?",J=G?` | rag_id: ${G}`:"";alert(`✅ Extraction envoyée vers EchoParrot (${ee.length} texte(s)) - ${R}${J}`)}catch(u){const A=u instanceof Error?u.message:"Erreur inconnue";console.error("[EchoParrot][Scraper][API] Exception envoi RAG:",u),alert(`Extraction terminée (${ee.length} texte(s)), mais l'envoi vers EchoParrot a échoué (${A}).`);return}}),t?(n.appendChild(a),n.appendChild(p)):n.appendChild(k),document.body.appendChild(n)},st=async()=>{const e=await chrome.storage.local.get(["isClick2CallEnabled","isNumberOverlayEnabled"]),t=e.isClick2CallEnabled??!0;console.log("[EchoParrot][Init] toggleFeatures",{click2CallEnabled:t,numberOverlayEnabled:!!e.isNumberOverlayEnabled}),t?_t():pe&&(document.removeEventListener("click",pe),pe=null),Xe(!0),vt(!!e.isNumberOverlayEnabled)},Ct=async()=>{if(console.log("[EchoParrot][Init] initializeEchoParrot start",{url:window.location.href}),$e()){console.log("[EchoParrot][Init] blocked by blacklist"),it();return}wt(),ie.clear(),await It();const e=Se(),t=e!=="unknown";if(console.log("[EchoParrot][Init] crm detection",{currentCRM:e,isCrmPage:t}),Ke=Qt(),Vt(),t){console.log("[EchoParrot][Init] CRM page init flow"),qe(),await st(),Ye=window.setInterval(()=>{qe()},5e3);return}pe&&(document.removeEventListener("click",pe),pe=null),Xe(!1)},Wt=()=>{Ke&&(Ke.disconnect(),Ke=null),Ye&&(clearInterval(Ye),Ye=null),pe&&(document.removeEventListener("click",pe),pe=null),wt(),ie.clear()},Et=e=>{e?(Wt(),it()):Ct()},tt=async()=>{const{blacklistedWebsites:e=[]}=await chrome.storage.local.get("blacklistedWebsites");if(console.log("[EchoParrot][Init] init called",{blacklistedCount:(e||[]).length,url:window.location.href}),Qe=e.map(t=>{try{return new URL(t).hostname}catch{return""}}).filter(t=>t!==""),chrome.storage.onChanged.addListener(async t=>{if("isClick2CallEnabled"in t&&await st(),"isNumberOverlayEnabled"in t&&vt(!!t.isNumberOverlayEnabled.newValue),"goals"in t){const a=(t.goals.newValue||[]||[]).map(r=>({id:String((r==null?void 0:r.id)??(r==null?void 0:r.goal_id)??(r==null?void 0:r.goalId)??""),name:String((r==null?void 0:r.name)??(r==null?void 0:r.goal_name)??(r==null?void 0:r.goalName)??"")})).filter(r=>r&&r.id&&r.name);He=a,ct(a)}("callQueue"in t||"callQueueIndex"in t)&&await Pe(),"blacklistedWebsites"in t&&(Qe=(t.blacklistedWebsites.newValue||[]).map(a=>{try{return new URL(a).hostname}catch{return""}}).filter(a=>a!==""),Et($e())),("defaultCountry"in t||"isCountryFormattingEnabled"in t)&&document.querySelectorAll(".echoparrot-phone-number").forEach(async n=>{const a=n.getAttribute("data-phone");a&&(n.textContent=await yt(a))})}),$e())it();else{const t=Se();t!=="unknown"?console.log("[EchoParrot] CRM détecté au chargement :",t):console.log("[EchoParrot] CRM inconnu — mode all-url actif"),Ct()}};function ct(e){const t=document.getElementById("echoparrot-power-dialer");if(!t)return;const n=t.querySelector("#dialer-objective");if(n){const a=n.value;n.innerHTML=`
      <option value="">Objectif</option>
      ${e.map(r=>`
        <option value="${r.id}" ${r.id===a?"selected":""}>
          ${r.name}
        </option>
      `).join("")}
    `}}const K=e=>e.replace(/\s+/g," ").trim(),Re=e=>{if(!(e instanceof HTMLElement))return!0;const t=window.getComputedStyle(e);return!(t.display==="none"||t.visibility==="hidden"||t.opacity==="0")},Ne=(e,t)=>{const n=new Set;for(const a of e){if(!Re(a))continue;const r=K(a.textContent||"");if(r&&!(r.length<2)&&(n.add(r),n.size>=t))break}return Array.from(n)},We=()=>{const e=window.location.hostname.toLowerCase();return e.includes("mail.google.com")?"gmail":e.includes("canva.com")?"canva":"generic"},Xt=e=>{const t=[],n=k=>{const h=K(k||"");!h||h.length<2||t.includes(h)||t.push(h)},a=document.querySelector('h2.hP, h2[data-thread-perm-id], [role="main"] h2');n((a==null?void 0:a.textContent)||"");const r=document.querySelector(".go .gD, .gD[email], span[email][name]"),x=K((r==null?void 0:r.getAttribute("name"))||(r==null?void 0:r.textContent)||""),s=K((r==null?void 0:r.getAttribute("email"))||"");(x||s)&&n(s?`${x} <${s}>`:x);const o=document.querySelector('span.g3, [role="main"] .g3');n((o==null?void 0:o.getAttribute("title"))||(o==null?void 0:o.textContent)||"");const p=document.querySelector('.a3s.aiL, .ii.gt .a3s, [role="listitem"] .a3s'),c=p==null?void 0:p.querySelector(".gmail_quote, blockquote"),d=K((c==null?void 0:c.innerText)||(c==null?void 0:c.textContent)||""),y=K((p==null?void 0:p.innerText)||(p==null?void 0:p.textContent)||""),w=(d&&y.includes(d)?K(y.replace(d,"")):y).split(new RegExp("\\n{2,}|(?<=\\.)\\s{2,}")).map(k=>K(k)).filter(k=>k.length>=20).filter(k=>!/^(répondre|transférer|se désabonner)$/i.test(k));w.slice(0,Math.max(1,e-4)).forEach(n);const m=[...w].reverse().find(k=>/(^|\b)(regards|best|thanks|cordialement|sincerely|team)(\b|,)/i.test(k));return n(m||""),n(d),{texts:t.slice(0,e),strategy:"gmail-structured",rootHint:p?"gmail-body":"gmail-main"}},Gt=e=>{var h;const t=l=>{const v=l.split(/\s+/).filter(Boolean);return!!(l.length<12&&v.length<3||/^(recherche|tabulation|aide|help|menu|labels?|libellés|français|us international|paramétrage des outils de saisie)$/i.test(l))},n=["nav","header","footer","aside",'[role="navigation"]','[role="banner"]','[role="contentinfo"]','[role="complementary"]','[role="tablist"]','[role="menu"]','[role="menubar"]','[role="toolbar"]','[role="dialog"]'].join(", "),a="h1, h2, h3, h4, h5, h6, p, li, blockquote, pre";if(We()==="gmail"){const l=Xt(e);if(l.texts.length>0)return l}const x=l=>{const v=K(l.innerText||l.textContent||"");if(!v)return 1;const O=Array.from(l.querySelectorAll("a")),q=K(O.map(V=>V.textContent||"").join(" "));return Math.min(1,q.length/Math.max(v.length,1))},s=l=>{const v=K(l.innerText||l.textContent||"");if(v.length<80)return-1e3;const O=l.querySelectorAll("p").length,q=l.querySelectorAll("h1, h2, h3").length,V=l.querySelectorAll("li").length,Y=x(l),S=l.closest(n)?400:0;return Math.min(2500,v.length)+O*90+q*60+V*15-Y*900-S},o=["main","article",'[role="main"]',".a3s.aiL",".ii.gt",".adn.ads",'[class*="content"]','[class*="article"]','[class*="post"]'],p=Array.from(new Set(o.flatMap(l=>Array.from(document.querySelectorAll(l))))).filter(l=>!(l instanceof HTMLElement)||!Re(l)||l.closest(n)?!1:K(l.innerText||l.textContent||"").length>=80);let c=null,d="fallback-global";p.length>0&&(c=p.sort((l,v)=>s(v)-s(l))[0]||null,d="main-area-priority"),c||(c=Array.from(document.querySelectorAll("main, article, section, div")).filter(v=>Re(v)&&!v.closest(n)).slice(0,800).sort((v,O)=>s(O)-s(v))[0]||null,c&&(d="scored-container"));const y=c||document.body,f=Array.from(y.querySelectorAll(a)).filter(l=>!(l.closest(n)||x(l)>.75)),m=Ne(f,e*3).filter(l=>!t(l)).filter((l,v,O)=>!O.some(q=>q!==l&&l.length>q.length+40&&l.includes(q))).slice(0,e);if(m.length>0)return{texts:m,strategy:d,rootHint:y===document.body?"body":y.tagName.toLowerCase()};const k=K(((h=document.body)==null?void 0:h.innerText)||"");return{texts:k.length>=2?[k]:[],strategy:"fallback-global",rootHint:"body"}},nt=(e,t)=>{const n=typeof t=="number"&&Number.isFinite(t)?Math.max(1,Math.min(1e3,Math.floor(t))):200,a=Gt(n),r=(a==null?void 0:a.texts)||[];return{success:!0,texts:r,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:r.length,extractedCount:r.length,usedFallback:!0,extractionMode:"full-page-structured",extractionStrategy:(a==null?void 0:a.strategy)||"fallback-global",extractionRoot:(a==null?void 0:a.rootHint)||"body",siteType:We(),file_type:"",rag_type:"plugin"}}},Zt=e=>{const t=Number.isFinite(e)?Math.max(1,Math.min(1e3,Math.floor(e))):200;return new Promise(n=>{let a=!1;const r=document.createElement("style");r.id="echoparrot-scrape-selector-style",r.textContent=`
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
        `,document.head.appendChild(r);const x=document.createElement("div");x.id="echoparrot-scrape-overlay",x.style.cssText=`
            position: fixed;
            inset: 0;
            background: linear-gradient(180deg, rgba(2, 6, 23, 0.07), rgba(2, 6, 23, 0.03));
            z-index: 2147483646;
            pointer-events: none;
        `;const s=document.createElement("div");s.style.cssText=`
            position: fixed;
            border: 2px dashed #22c55e;
            background: rgba(34, 197, 94, 0.12);
            display: none;
            pointer-events: none;
            z-index: 2147483647;
        `,x.appendChild(s);const o=document.createElement("div");o.id="echoparrot-scrape-panel",o.style.cssText=`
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
        `;const p=document.createElement("div");p.textContent="Mode sélection visuelle",p.style.cssText="font-weight: 700; margin-bottom: 8px; font-size: 14px; color: #fef3c7; text-shadow: 0 1px 0 rgba(0,0,0,.35);";const c=document.createElement("div");c.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",c.style.cssText="font-size: 12px; line-height: 1.4; color: #bfdbfe; margin-bottom: 10px;";const d=document.createElement("div");d.className="echoparrot-section",d.style.cssText="font-size: 12px; margin-bottom: 10px; color: #86efac;",d.textContent="Éléments sélectionnés: 0";const y=document.createElement("div");y.style.cssText="display: flex; flex-direction: column; gap: 8px;";const f=document.createElement("div");f.className="echoparrot-section";const w=document.createElement("div");w.className="echoparrot-card-title",w.textContent="Page unique";const m=document.createElement("div");m.className="echoparrot-btn-row";const k=document.createElement("button");k.textContent="Extraire",k.style.cssText=`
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
        `;const h=document.createElement("button");h.textContent="Page complète",h.style.cssText=`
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
        `;const l=document.createElement("button");l.textContent="Multi-pages",l.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(14, 165, 233, .35);
        `;const v=document.createElement("button");v.textContent="Annuler",v.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #64748b 0%, #475569 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(71, 85, 105, .35);
        `;const O=document.createElement("div");O.className="echoparrot-section";const q=document.createElement("div");q.className="echoparrot-card-title",q.textContent="Options";const V=document.createElement("div");V.style.cssText="display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 8px;",m.appendChild(k),m.appendChild(h),f.appendChild(w),f.appendChild(m),V.appendChild(l),V.appendChild(v),O.appendChild(q),O.appendChild(V),y.appendChild(f),y.appendChild(O),o.appendChild(p),o.appendChild(c),o.appendChild(d),o.appendChild(y),x.appendChild(o),document.body.appendChild(x);const Y=["[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]",".punch-filmstrip-thumbnail",'[data-testid*="page-thumbnail"]','[data-testid*="thumbnail-page"]','[data-testid*="thumbnail"]','[data-testid*="page"]',"[data-page-number]","[aria-posinset]",'[class*="slide-thumbnail"]','[class*="thumbnail"][class*="slide"]','[class*="page-thumbnail"]','[aria-label*="Page "]','[aria-label*="page "]'],L=window.location.hostname.toLowerCase().includes("canva.com"),F=L,j=()=>{const i=new Set,g=z=>{if(!(z instanceof HTMLElement))return null;const D=z.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail')||z.closest('[role="option"], [role="listitem"], .punch-filmstrip-thumbnail')||z;return D instanceof HTMLElement?D:null},b=['#filmstrip [role="option"]','#filmstrip [role="listitem"]','#filmstrip [role="button"]',"#filmstrip [aria-posinset]","#filmstrip [aria-setsize]","#filmstrip .punch-filmstrip-item","#filmstrip .punch-filmstrip-thumbnail",'[aria-label*="Pellicule"] [role="option"]','[aria-label*="Pellicule"] [role="listitem"]','[aria-label*="Pellicule"] [role="button"]','[aria-label*="Pellicule"] [aria-posinset]','[aria-label*="Pellicule"] [aria-setsize]','[aria-label*="Miniatures"] [role="option"]','[aria-label*="Miniatures"] [role="listitem"]','[aria-label*="Miniatures"] [role="button"]','[aria-label*="Miniatures"] [aria-posinset]','[aria-label*="miniatures"] [role="option"]','[aria-label*="miniatures"] [role="listitem"]','[aria-label*="miniatures"] [role="button"]','[aria-label*="miniatures"] [aria-posinset]','[id*="filmstrip"] [role="option"]','[id*="filmstrip"] [role="listitem"]','[id*="filmstrip"] [role="button"]','[id*="filmstrip"] [aria-posinset]','[id*="filmstrip"] [aria-setsize]','[id*="filmstrip"] .punch-filmstrip-item','[id*="filmstrip"] .punch-filmstrip-thumbnail','[class*="filmstrip"] [role="option"]','[class*="filmstrip"] [role="listitem"]','[class*="filmstrip"] [role="button"]','[class*="filmstrip"] [aria-posinset]','[class*="filmstrip"] [aria-setsize]','[class*="filmstrip"] [class*="item"]','[class*="filmstrip"] [class*="thumbnail"]','[class*="pages"] [role="button"][aria-label*="Page"]','[class*="pages"] [class*="thumbnail"]','[aria-label*="Filmstrip"] [role="option"]','[aria-label*="Filmstrip"] [role="listitem"]','[aria-label*="Filmstrip"] [role="button"]','[aria-label*="Filmstrip"] [aria-posinset]','[aria-label*="Filmstrip"] [aria-setsize]',"[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]","[data-page-number]",'[aria-label*="Slide "]','[aria-label*="slide "]','[aria-label*="Diapositive "]','[aria-label*="Page "]'];return[...Y,...b].flatMap(z=>Array.from(document.querySelectorAll(z))).forEach(z=>{if(!(z instanceof HTMLElement))return;let P=g(z);if(P instanceof HTMLElement){const U=P.getBoundingClientRect();if(U.width<16||U.height<10){const _=P.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]')||z.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]');_ instanceof HTMLElement&&(P=_)}}if(!(P instanceof HTMLElement)||!Re(P))return;const D=P.getBoundingClientRect();if(D.width<16||D.height<10)return;const I=K(P.innerText||P.textContent||""),re=K(P.getAttribute("aria-label")||""),B=[P.getAttribute("data-slide-id"),P.getAttribute("data-slide-object-id"),P.getAttribute("data-page-id"),P.getAttribute("data-page-number"),P.getAttribute("data-page-index"),P.getAttribute("data-testid"),P.getAttribute("aria-posinset")].some(U=>!!U);!F&&!I&&!re&&!B||L&&!re&&!B&&D.width<24||i.add(P)}),Array.from(i).sort((z,P)=>{const D=Number(z.getAttribute("aria-posinset")||0),I=Number(P.getAttribute("aria-posinset")||0);if(D&&I&&D!==I)return D-I;const re=Number(z.getAttribute("data-page-number")||z.getAttribute("data-page-index")||0),B=Number(P.getAttribute("data-page-number")||P.getAttribute("data-page-index")||0);if(re&&B&&re!==B)return re-B;const U=z.getBoundingClientRect(),_=P.getBoundingClientRect();return Math.abs(U.top-_.top)>2?U.top-_.top:U.left-_.left})},ee=i=>{const g=i.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail, [class*="filmstrip"] [class*="thumbnail"], [class*="pages"] [role="button"][aria-label*="Page"]');if(!(g instanceof HTMLElement))return null;const b=g.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"]')||g;return b instanceof HTMLElement?b:g},ae=F;let ne=()=>{};const le=()=>{ne(),x.remove(),r.remove()},$=i=>{a||(a=!0,le(),n(i))};if(l.addEventListener("click",()=>{$({success:!0,multiPageRequest:!0,metadata:{selectionMode:"multi"}})}),!ae){const i=new Set,g="p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, div",b="nav, header, footer, aside";let M=null,Q=!1,z=!1;c.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",d.textContent="Éléments sélectionnés: 0";const P=()=>{d.textContent=`Éléments sélectionnés: ${i.size}`},D=()=>{i.forEach(C=>C.classList.remove("echoparrot-scrape-selected")),i.clear(),P()},I=C=>{if(C.closest(b)||!Re(C)||K(C.textContent||"").length<2)return!1;const ce=C.getBoundingClientRect(),Ee=Math.max(1,window.innerWidth*window.innerHeight);return!(Math.max(1,ce.width*ce.height)/Ee>.55)},re=C=>{var we;if(!(C instanceof Element)||o.contains(C))return null;const fe=[];let ce=C;for(;ce&&ce!==document.body;)ce.matches(g)&&I(ce)&&fe.push(ce),ce=ce.parentElement;return fe.length===0?null:((we=fe.map(be=>{const Te=K(be.textContent||""),je=be.getBoundingClientRect(),Ie=Math.max(1,je.width*je.height),Je=be.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, td, th, div").length,he=Ie+Te.length*3+Je*80;return{candidate:be,score:he,textLength:Te.length}}).filter(be=>be.textLength<=6e3).sort((be,Te)=>be.score-Te.score)[0])==null?void 0:we.candidate)||null},B=C=>{i.has(C)?(i.delete(C),C.classList.remove("echoparrot-scrape-selected")):(i.add(C),C.classList.add("echoparrot-scrape-selected")),P()},U=C=>{C.button===0&&(C.target instanceof Element&&o.contains(C.target)||(M={x:C.clientX,y:C.clientY},Q=!1,s.style.display="block",s.style.left=`${C.clientX}px`,s.style.top=`${C.clientY}px`,s.style.width="0px",s.style.height="0px",C.preventDefault(),C.stopPropagation()))},_=C=>{if(!M)return;const fe=Math.min(M.x,C.clientX),ce=Math.min(M.y,C.clientY),Ee=Math.abs(C.clientX-M.x),we=Math.abs(C.clientY-M.y);(Ee>12||we>12)&&(Q=!0),s.style.left=`${fe}px`,s.style.top=`${ce}px`,s.style.width=`${Ee}px`,s.style.height=`${we}px`,C.preventDefault(),C.stopPropagation()},ge=C=>{if(!M)return;const fe=Math.min(M.x,C.clientX),ce=Math.min(M.y,C.clientY),Ee=Math.max(M.x,C.clientX),we=Math.max(M.y,C.clientY),be=Ee-fe,Te=we-ce;if(Q&&be>=20&&Te>=20){const je=Array.from(document.querySelectorAll(g)),Ie=[];je.forEach(he=>{if(!I(he))return;const Le=he.getBoundingClientRect();Le.right<fe||Le.left>Ee||Le.bottom<ce||Le.top>we||Ie.push(he)});const Je=Ie.filter(he=>{const Le=K(he.textContent||"");return!Ie.some(Ue=>Ue===he||!Ue.contains(he)?!1:K(Ue.textContent||"").length>Le.length+40)});C.ctrlKey||C.metaKey||C.shiftKey||D(),Je.forEach(he=>{i.add(he),he.classList.add("echoparrot-scrape-selected")}),P(),z=!0,setTimeout(()=>{z=!1},0)}M=null,Q=!1,s.style.display="none",C.preventDefault(),C.stopPropagation()},ye=C=>{if(C.target instanceof Element&&o.contains(C.target))return;if(z){C.preventDefault(),C.stopPropagation();return}const fe=re(C.target);fe&&(C.ctrlKey||C.metaKey||C.shiftKey||D(),B(fe),C.preventDefault(),C.stopPropagation())},Fe=C=>{C.key==="Escape"&&$(null)};k.addEventListener("click",()=>{if(i.size===0){$(nt([],t));return}const C=Ne(Array.from(i),t);$({success:!0,texts:C,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:i.size,extractedCount:C.length,usedFallback:!1,selectionMode:"visual",file_type:"",rag_type:"plugin"}})}),h.addEventListener("click",()=>{$(nt([],t))}),v.addEventListener("click",()=>{$(null)}),document.addEventListener("mousedown",U,!0),document.addEventListener("mousemove",_,!0),document.addEventListener("mouseup",ge,!0),document.addEventListener("click",ye,!0),document.addEventListener("keydown",Fe,!0),ne=()=>{document.removeEventListener("mousedown",U,!0),document.removeEventListener("mousemove",_,!0),document.removeEventListener("mouseup",ge,!0),document.removeEventListener("click",ye,!0),document.removeEventListener("keydown",Fe,!0),i.forEach(C=>C.classList.remove("echoparrot-scrape-selected"))};return}const H=new Set,N=new Map,Z=new Map;let X=null,te=[],u="automatic",A=null;const E=new MutationObserver(()=>{A&&window.clearTimeout(A),A=window.setTimeout(()=>{ve()},120)}),T=document.createElement("div");T.style.cssText="display: flex; gap: 8px; margin-bottom: 10px;";const G=document.createElement("button");G.textContent="Mode automatique",G.style.cssText=`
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
        `;const R=document.createElement("button");R.textContent="Mode manuel",R.style.cssText=`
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
        `,T.appendChild(G),T.appendChild(R),o.insertBefore(T,d),c.textContent="Mode automatique: détecte toutes les slides. Mode manuel: clique sur les miniatures pour sélectionner plusieurs slides.",d.textContent="Slides sélectionnées: 0";const J=document.createElement("div");J.className="echoparrot-section",J.style.cssText="font-size: 12px; margin-bottom: 10px; color: #93c5fd; display: none; border-left: 3px solid #38bdf8;",J.textContent="Slide 0/0 en cours d'extraction",o.insertBefore(J,y),h.remove();const oe=(i,g,b=!1)=>{if(b||g<=0){J.style.display="none";return}J.style.display="block",J.textContent=`Slide ${i}/${g} en cours d'extraction`},W=i=>K(i).replace(/\b(selected|sélectionnée|sélectionné)\b/gi,"").replace(/\s+/g," ").trim(),de=(i,g)=>{const b=i,M=b.closest('[aria-posinset], [role="option"], [role="listitem"], [data-page-number], [data-page-index], [data-page-id], [data-slide-id], [data-slide-object-id], .punch-filmstrip-item, .punch-filmstrip-thumbnail')||b,Q=M.getAttribute("data-page-id")||b.getAttribute("data-page-id")||"",z=M.getAttribute("data-page-index")||b.getAttribute("data-page-index")||"",P=M.getAttribute("data-page-number")||b.getAttribute("data-page-number")||"",D=M.getAttribute("aria-posinset")||b.getAttribute("aria-posinset")||"",I=W(M.getAttribute("aria-label")||b.getAttribute("aria-label")||""),re=(I.match(/(slide|page|diapositive)\s*\d+/i)||[])[0]||"",B=(I.match(/(?:slide|page|diapositive)\s*(\d+)/i)||[])[1]||"",U=(I.match(/(?:^|\D)(\d{1,4})(?:\D|$)/)||[])[1]||"",_=M.getAttribute("data-slide-id")||M.getAttribute("data-slide-object-id")||Q||z||P||M.id||"",ge=W(M.innerText||M.textContent||b.innerText||b.textContent||"").slice(0,80),ye=D||P||z||B||U;return(ye?`slide-${ye}`:`${_||re||I||ge||"slide"}::${g+1}`).replace(/\s+/g," ").trim()},ze=()=>te.map((i,g)=>({key:de(i,g),index:g})),se=i=>{const g=j();for(let b=0;b<g.length;b++)if(de(g[b],b)===i)return g[b];return null},xe=()=>{const i=te[0];return[i==null?void 0:i.closest('[id*="filmstrip"]'),i==null?void 0:i.closest('[class*="filmstrip"]'),i==null?void 0:i.closest('[class*="thumbnail"]'),document.querySelector('[id*="filmstrip"]'),document.querySelector('[class*="filmstrip"]'),document.querySelector('[class*="thumbnail"][class*="panel"]'),document.querySelector('aside [class*="scroll"], aside [class*="list"]')].find(b=>b?b.scrollHeight>b.clientHeight+20:!1)||null},Ae=async()=>{ve();const i=xe();if(!i)return;let g=0,b=-1;for(;g<40;){const M=te.length;if(i.scrollTop+i.clientHeight>=i.scrollHeight-4&&M===b)break;b=M,i.scrollTop=Math.min(i.scrollTop+Math.max(120,i.clientHeight-80),i.scrollHeight),await Ce(120),ve(),g+=1}i.scrollTop=0,await Ce(80),ve()},me=async(i=12,g=140)=>{for(let b=0;b<i;b++){if(ve(),te.length>0)return!0;await Ce(g)}return!1},ue=()=>Array.from(H),Ge=()=>{const i=H.size;d.textContent=`Slides sélectionnées: ${i}`},_e=()=>{try{chrome.storage.local.set({scraperSelectedSlideKeys:Array.from(H)})}catch{}},Be=()=>{te.forEach(i=>{const g=N.get(i);g&&(u==="manual"?i.classList.add("echoparrot-slide-candidate"):i.classList.remove("echoparrot-slide-candidate"),H.has(g)?i.classList.add("echoparrot-slide-selected"):i.classList.remove("echoparrot-slide-selected"))}),Ge()},St=()=>{Z.forEach((i,g)=>{g.removeEventListener("click",i,!0)}),Z.clear(),X&&(document.removeEventListener("click",X,!0),X=null),te.forEach(i=>{const g=b=>{const M=b;if(u!=="manual"||M.target instanceof Element&&o.contains(M.target))return;const Q=N.get(i);Q&&(H.has(Q)?H.delete(Q):H.add(Q),_e(),Be(),M.preventDefault(),M.stopPropagation())};i.addEventListener("click",g,!0),Z.set(i,g)}),X=i=>{if(u!=="manual"||!(i.target instanceof Element))return;const g=i.target;if(o.contains(g)||!!!g.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"]'))return;const Q=ee(g)||te.find(P=>P===g||P.contains(g)||g.contains(P));if(!Q)return;const z=N.get(Q);z&&(H.has(z)?H.delete(z):H.add(z),_e(),Be(),i.preventDefault(),i.stopPropagation())},document.addEventListener("click",X,!0)},ve=()=>{te=j(),N.clear(),te.forEach((i,g)=>{N.set(i,de(i,g))}),St(),Be()},Ze=i=>{u=i,G.setAttribute("data-mode",i==="automatic"?"active":"inactive"),R.setAttribute("data-mode",i==="manual"?"active":"inactive"),c.textContent=i==="automatic"?"Extraction automatique: toutes les slides détectées seront extraites.":"Extraction manuelle: clique sur 1 ou plusieurs miniatures pour construire la sélection.",Be()},lt=i=>{i.key==="Escape"&&$(null)},Ce=i=>new Promise(g=>setTimeout(g,i)),kt=()=>{const i='#echoparrot-scrape-overlay, #echoparrot-scrape-panel, nav, header, footer, aside, #filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"], [aria-label*="Miniatures"], [aria-label*="Pellicule"], [aria-label*="Toiles"]',g=window.innerWidth*.16,b=window.innerWidth*.96,M=window.innerHeight*.08,Q=window.innerHeight*.92,P=[".sketchy-text-content-text","svg text tspan"].flatMap(D=>Array.from(document.querySelectorAll(D))).filter(D=>D instanceof Element).filter(D=>!D.closest(i)).filter(D=>{const I=D.getBoundingClientRect();return!(I.width<2||I.height<2||I.left<g||I.right>b||I.top<M||I.bottom>Q)}).map(D=>K(D.textContent||"")).filter(D=>D.length>=2).slice(0,240);return P.length===0?"":K(Array.from(new Set(P)).join(" "))},At=()=>{const i=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"], [class*="filmstrip"] [aria-selected="true"]');if(!i)return"";const g=Math.max(0,te.findIndex(b=>b===i));return de(i,g)},dt=async(i,g)=>{for(let M=0;M<4;M++){g.click(),await Ce(100+M*40);const Q=At();if(!Q||Q===i)return}},ut=()=>{if(L){const b=kt();return b||""}const g=[".punch-viewer-svgpage text tspan",".punch-viewer-content text tspan",".punch-page-content text tspan",".sketchy-text-content-text",'[aria-label*="Zone de texte"]','[aria-label*="Text box"]'].flatMap(b=>Array.from(document.querySelectorAll(b))).map(b=>K(b.textContent||"")).filter(b=>b.length>=2).filter(b=>!/^(fichier|édition|affichage|insertion|format|diapositive|outils|extensions|aide|page d'accueil|présentations|liste|grille|zoomer|ajuster)$/i.test(b));return g.length>0?K(Array.from(new Set(g)).join(" ")):""},Tt=async i=>{const g=[],b=i.slice(0,t),M=u,Q=L?55:90,z=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),P=z?de(z,Math.max(0,te.findIndex(B=>B===z))):"",D=(B,U)=>{if(B<0)return;const _=K(U);!_||_.length<2||g.push(_)},I=u;u="automatic";for(let B=0;B<b.length;B++){const U=b[B];oe(B+1,b.length);const _=se(U);if(!_)continue;await dt(U,_),await Ce(Q);const ge=ut();if(D(B+1,ge||""),g.length>=t)break}if(u=I,oe(0,0,!0),P){const B=se(P);B&&B.click()}else z&&z instanceof HTMLElement&&z.click();const re=g.length>0?g.slice(0,t):Ne(j(),t);return{success:!0,texts:re,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:b.length,extractedCount:re.length,usedFallback:re.length===0,selectionMode:M,extractionMode:"slides",extractionStrategy:M==="automatic"?"auto-slide-navigation":"manual-slide-selection-navigation",extractionRoot:"slide-thumbnails",siteType:We(),file_type:"",rag_type:"plugin"}}},Lt=async()=>{const i=[],g=new Set;let b=0;const M=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),Q=M?de(M,Math.max(0,te.findIndex(B=>B===M))):"",z=(B,U)=>{if(B<0)return;const _=K(U);!_||_.length<2||i.push(_)},P=async()=>{ve();const B=ze();for(let U=0;U<B.length;U++){const{key:_}=B[U];if(g.has(_))continue;const ge=se(_);if(!ge)continue;g.add(_),oe(Math.min(g.size,t),Math.max(g.size,1)),await dt(_,ge),await Ce(130),b+=1;const ye=ut();if(z(b,ye||""),i.length>=t)return!0}return!1};let D=await P();const I=xe();if(I&&!D){let B=0,U=0,_=g.size;for(;B<60&&!D;){const ge=I.scrollTop+I.clientHeight>=I.scrollHeight-4;if(I.scrollTop=Math.min(I.scrollTop+Math.max(140,I.clientHeight-70),I.scrollHeight),await Ce(150),D=await P(),g.size===_?U+=1:(U=0,_=g.size),I.scrollTop+I.clientHeight>=I.scrollHeight-4&&(ge||U>=2))break;B+=1}I.scrollTop=0,await Ce(80)}if(oe(0,0,!0),Q){const B=se(Q);B&&B.click()}else M&&M instanceof HTMLElement&&M.click();const re=i.length>0?i.slice(0,t):Ne(j(),t);return{success:!0,texts:re,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:g.size,extractedCount:re.length,usedFallback:re.length===0,selectionMode:"automatic",extractionMode:"slides",extractionStrategy:"auto-slide-navigation",extractionRoot:"slide-thumbnails",siteType:We(),file_type:"",rag_type:"plugin"}}};G.addEventListener("click",i=>{i.preventDefault(),i.stopPropagation(),Ze("automatic")}),R.addEventListener("click",i=>{i.preventDefault(),i.stopPropagation(),Ze("manual")}),k.addEventListener("click",async i=>{if(i.preventDefault(),i.stopPropagation(),u==="automatic"?await Ae():ve(),!await me(10,120)){oe(0,0,!0),alert("Aucune slide détectée sur cette page. Ouvre la barre des miniatures puis réessaie.");return}if(u==="automatic"){$(await Lt());return}const b=ue();if(b.length===0){oe(0,0,!0),alert("Sélectionne au moins une slide en mode manuel.");return}$(await Tt(b))}),v.addEventListener("click",i=>{i.preventDefault(),i.stopPropagation(),oe(0,0,!0),$(null)}),document.addEventListener("keydown",lt,!0),ne=()=>{document.removeEventListener("keydown",lt,!0),E.disconnect(),oe(0,0,!0),A&&(window.clearTimeout(A),A=null),Z.forEach((i,g)=>{g.removeEventListener("click",i,!0)}),X&&(document.removeEventListener("click",X,!0),X=null),te.forEach(i=>{i.classList.remove("echoparrot-slide-candidate"),i.classList.remove("echoparrot-slide-selected")})},ve();const Mt=xe()||document.body;E.observe(Mt,{childList:!0,subtree:!0}),chrome.storage.local.get(["scraperSelectedSlideKeys"],i=>{(Array.isArray(i.scraperSelectedSlideKeys)?i.scraperSelectedSlideKeys.filter(b=>typeof b=="string"):[]).forEach(b=>H.add(b)),Be()}),Ze("automatic")})},ot=(e,t)=>{try{const n=new URL(e,window.location.origin);return!["http:","https:"].includes(n.protocol)||n.hostname!==t?null:(n.hash="",n.toString())}catch{return null}},Jt=(e,t,n)=>{const r=new DOMParser().parseFromString(e,"text/html"),s=Array.from(r.querySelectorAll("a[href]")).map(o=>ot(o.getAttribute("href")||"",n)).filter(o=>!!o).filter(o=>!o.includes("/wp-admin")&&!o.includes("/wp-login")).filter(o=>!o.includes("/login")&&!o.includes("/signin")).filter(o=>!o.includes("/account")&&!o.includes("/cart")&&!o.includes("/checkout")).filter(o=>o!==t);return Array.from(new Set(s))},en=(e,t)=>{const a=new DOMParser().parseFromString(e,"text/html"),r=["main h1, main h2, main h3, main p, main li","article h1, article h2, article h3, article p, article li","h1, h2, h3, p, li"];let x=[];for(const s of r){const o=Array.from(a.querySelectorAll(s));if(o.length>0){x=o;break}}return Ne(x,t).map(s=>K(s)).filter(s=>s.length>1).slice(0,t)},tn=async(e,t)=>{const n=new URL(e).origin,a=new URL(e).hostname,r=[`${n}/sitemap.xml`],x=new Set,s=new Set;for(;r.length>0&&s.size<t;){const o=r.shift();if(!x.has(o)){x.add(o);try{const p=await fetch(o,{credentials:"include"});if(!p.ok)continue;const c=await p.text(),y=new DOMParser().parseFromString(c,"application/xml");Array.from(y.querySelectorAll("sitemap > loc")).map(m=>ot(m.textContent||"",a)).filter(m=>!!m).forEach(m=>{x.has(m)||r.push(m)}),Array.from(y.querySelectorAll("url > loc")).map(m=>ot(m.textContent||"",a)).filter(m=>!!m).forEach(m=>{s.size<t&&s.add(m)})}catch{}}}return Array.from(s)},gt=async(e,t)=>{const n=new URL(e).hostname,a=[e],r=new Set,x=new Set([e]),s=Math.max(30,t*3);for(;a.length>0&&x.size<t&&r.size<s;){const o=a.shift();if(!r.has(o)){r.add(o);try{const p=await fetch(o,{credentials:"include"}),c=(p.headers.get("content-type")||"").toLowerCase();if(!p.ok||!c.includes("text/html"))continue;const d=await p.text();Jt(d,o,n).forEach(f=>{x.size<t&&(x.add(f),r.has(f)||a.push(f))})}catch{}}}return Array.from(x).slice(0,t)},nn=e=>new Promise(t=>{let n=!1;const a=q=>{n||(n=!0,r.remove(),t(q))},r=document.createElement("div");r.style.cssText=`
            position: fixed;
            inset: 0;
            background: rgba(2, 6, 23, 0.45);
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        `;const x=document.createElement("div");x.style.cssText=`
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
        `;const s=document.createElement("div");s.textContent="Scraping multi-pages",s.style.cssText="font-size: 16px; font-weight: 700; margin-bottom: 6px; color: #fef3c7;";const o=document.createElement("div");o.textContent="Choisis une méthode de découverte puis sélectionne les URLs à extraire.",o.style.cssText="font-size: 12px; color: #bfdbfe; margin-bottom: 10px;";const p=document.createElement("div");p.style.cssText="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px;";const c=document.createElement("select");c.style.cssText="padding: 7px 9px; border-radius: 8px; border: 1px solid #334155; background: #0b1220; color: #e2e8f0;",c.innerHTML='<option value="crawl">Exploration du site</option><option value="sitemap">Depuis sitemap.xml</option>';const d=document.createElement("button");d.textContent="Trouver les pages",d.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); color: #fff; cursor: pointer;",p.appendChild(c),p.appendChild(d);const y=document.createElement("div");y.style.cssText="font-size: 12px; color: #86efac; margin-bottom: 8px;",y.textContent="Aucune découverte lancée.";const f=document.createElement("div");f.style.cssText="max-height: 45vh; overflow: auto; border: 1px solid rgba(148, 163, 184, 0.3); border-radius: 10px; padding: 8px; background: rgba(15, 23, 42, 0.45);";const w=new Set,m=new Set,k=()=>{if(f.innerHTML="",w.size===0){const q=document.createElement("div");q.textContent="Aucune URL détectée.",q.style.cssText="font-size: 12px; color: #94a3b8;",f.appendChild(q);return}Array.from(w).forEach(q=>{const V=document.createElement("label");V.style.cssText="display: flex; gap: 8px; align-items: flex-start; margin-bottom: 6px; cursor: pointer;";const Y=document.createElement("input");Y.type="checkbox",Y.checked=m.has(q),Y.addEventListener("change",()=>{Y.checked?m.add(q):m.delete(q),y.textContent=`${m.size} URL(s) sélectionnée(s) sur ${w.size}.`});const S=document.createElement("span");S.textContent=q,S.style.cssText="font-size: 12px; line-height: 1.3; color: #e2e8f0; word-break: break-all;",V.appendChild(Y),V.appendChild(S),f.appendChild(V)})},h=document.createElement("div");h.style.cssText="display: flex; gap: 8px; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap;";const l=document.createElement("button");l.textContent="Tout sélectionner",l.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #14b8a6 0%, #0d9488 100%); color: #fff; cursor: pointer;",l.addEventListener("click",()=>{w.forEach(q=>m.add(q)),k(),y.textContent=`${m.size} URL(s) sélectionnée(s) sur ${w.size}.`});const v=document.createElement("button");v.textContent="Extraire les pages sélectionnées",v.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #10b981 0%, #059669 100%); color: #fff; cursor: pointer;",v.addEventListener("click",()=>{if(m.size===0){alert("Sélectionne au moins une URL.");return}a({mode:c.value==="crawl"?"crawl":"sitemap",urls:Array.from(m)})});const O=document.createElement("button");O.textContent="Annuler",O.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #64748b 0%, #475569 100%); color: #fff; cursor: pointer;",O.addEventListener("click",()=>a(null)),h.appendChild(l),h.appendChild(v),h.appendChild(O),d.addEventListener("click",async()=>{const q=c.value==="crawl"?"crawl":"sitemap",V=500;d.disabled=!0,y.textContent=q==="sitemap"?"Recherche des URLs via sitemap.xml...":"Exploration du site en cours...";try{let Y=q,S=q==="sitemap"?await tn(e,V):await gt(e,V);q==="sitemap"&&S.length===0&&(y.textContent="Aucune URL dans sitemap.xml, bascule vers exploration du site...",S=await gt(e,V),Y="crawl"),w.clear(),m.clear(),S.forEach(L=>{w.add(L)}),k(),y.textContent=S.length>0?`${S.length} URL(s) détectée(s) via ${Y==="sitemap"?"sitemap.xml":"exploration"}, 0 sélectionnée.`:"Aucune URL trouvée avec cette méthode."}catch(Y){const S=Y instanceof Error?Y.message:"Erreur inconnue";y.textContent=`Erreur de découverte: ${S}`}finally{d.disabled=!1}}),r.addEventListener("click",q=>{q.target===r&&a(null)}),x.appendChild(s),x.appendChild(o),x.appendChild(p),x.appendChild(y),x.appendChild(f),x.appendChild(h),r.appendChild(x),document.body.appendChild(r),k()});chrome.runtime.onMessage.addListener((e,t,n)=>{if(e.action==="updateObjectives"&&e.objectives&&(He=e.objectives,ct(e.objectives)),(e.action==="forceUpdateBlacklistStatus"||e.action==="forceBlacklistUpdate")&&(Qe=e.domains,Et(e.isBlacklisted)),e.action==="updateSettings"&&st(),e.action==="logCurrentCRM"){const a=Se();return a!=="unknown"?console.log("EchoParrot: CRM détecté après login (depuis content script) =",a):console.log("EchoParrot: aucun CRM spécifique détecté sur cette page"),n({crm:a}),!0}return e.action==="scrapePageText"?(n(nt(void 0,e.maxItems)),!0):!1});document.readyState==="complete"||document.readyState==="interactive"?tt():(document.addEventListener("DOMContentLoaded",tt),window.addEventListener("load",tt));

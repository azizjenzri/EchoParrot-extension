const Ht="modulepreload",_t=function(e){return"/"+e},mt={},yt=function(t,n,r){let o=Promise.resolve();if(n&&n.length>0){document.getElementsByTagName("link");const a=document.querySelector("meta[property=csp-nonce]"),l=a?.nonce||a?.getAttribute("nonce");o=Promise.allSettled(n.map(v=>{if(v=_t(v),v in mt)return;mt[v]=!0;const b=v.endsWith(".css"),u=b?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${v}"]${u}`))return;const p=document.createElement("link");if(p.rel=b?"stylesheet":Ht,b||(p.as="script"),p.crossOrigin="",p.href=v,l&&p.setAttribute("nonce",l),document.head.appendChild(p),b)return new Promise((x,w)=>{p.addEventListener("load",x),p.addEventListener("error",()=>w(new Error(`Unable to preload CSS for ${v}`)))})}))}function s(a){const l=new Event("vite:preloadError",{cancelable:!0});if(l.payload=a,window.dispatchEvent(l),!l.defaultPrevented)throw a}return o.then(a=>{for(const l of a||[])l.status==="rejected"&&s(l.reason);return t().catch(s)})};async function Ft(){const e=window.location.href,t=new URLSearchParams(window.location.search).get("v")??"",n=document.querySelector("h1.ytd-video-primary-info-renderer")?.textContent?.trim()??document.querySelector("yt-formatted-string.ytd-video-primary-info-renderer")?.textContent?.trim()??document.title.replace(" - YouTube","").trim(),r=document.querySelector("#channel-name a")?.textContent?.trim()??document.querySelector("ytd-channel-name a")?.textContent?.trim()??document.querySelector("#owner-name a")?.textContent?.trim()??"",o=document.querySelector(".view-count")?.textContent?.trim()??document.querySelector("ytd-video-view-count-renderer span")?.textContent?.trim()??"",a=document.querySelector("video")?.duration??0,l=a?Ut(a):document.querySelector(".ytp-time-duration")?.textContent?.trim()??"",v=document.querySelector("#info-strings yt-formatted-string")?.textContent?.trim()??document.querySelector("ytd-video-primary-info-renderer #info-strings")?.textContent?.trim()??"";return{title:n,channel:r,views:o,duration:l,uploadDate:v,url:e,videoId:t}}function Ut(e){const t=Math.floor(e/3600),n=Math.floor(e%3600/60),r=Math.floor(e%60);return t>0?`${t}:${n.toString().padStart(2,"0")}:${r.toString().padStart(2,"0")}`:`${n}:${r.toString().padStart(2,"0")}`}function wt(e){return new Promise(t=>setTimeout(t,e))}function jt(e){const t=e.trim().split(":").map(Number);return t.length===3?t[0]*3600+t[1]*60+t[2]:t.length===2?t[0]*60+t[1]:0}function at(e){const t=new Set;return e.filter(n=>{const r=`${Math.round(n.start)}_${n.text}`;return t.has(r)?!1:(t.add(r),!0)})}async function ft(e,t,n=250){const r=Date.now()+t;for(;Date.now()<r;){const o=e();if(o)return o;await wt(n)}return e()}async function Ot(){let e=document.querySelectorAll("ytd-transcript-segment-renderer");if(!e.length){const n=Array.from(document.querySelectorAll("button, tp-yt-paper-button, yt-button-shape button")).find(r=>r.textContent?.toLowerCase().includes("transcript")||r.getAttribute("aria-label")?.toLowerCase().includes("transcript"));if(n){n.click();const r=await ft(()=>{const o=document.querySelectorAll("ytd-transcript-segment-renderer");return o.length?o:null},6e3);r&&(e=r)}}if(!e.length){const t=document.querySelector("ytd-video-primary-info-renderer #button-shape button, #above-the-fold #menu button[aria-label], ytd-menu-renderer #button button");if(t){t.click(),await wt(600);const r=Array.from(document.querySelectorAll("ytd-menu-service-item-renderer, tp-yt-paper-item, yt-formatted-string")).find(o=>o.textContent?.toLowerCase().includes("transcript"));if(r){r.click();const o=await ft(()=>{const s=document.querySelectorAll("ytd-transcript-segment-renderer");return s.length?s:null},6e3);o&&(e=o)}}}return e.length?Yt(e):null}function Yt(e){const t=[];return e.forEach(n=>{const r=n.querySelector('.segment-timestamp, [class*="timestamp"], yt-formatted-string[class*="timestamp"]'),s=n.querySelector('.segment-text, [class*="segment-text"], yt-formatted-string:not([class*="timestamp"])')?.textContent?.trim()??"",a=r?.textContent?.trim()??"0:00";s&&t.push({start:jt(a),duration:0,text:s})}),t.length?t:null}function vt(){const e=Array.from(document.querySelectorAll("script"));for(const t of e){const n=t.textContent??"",r=n.indexOf("ytInitialPlayerResponse");if(r===-1)continue;const o=n.indexOf("{",r);if(o===-1)continue;let s=0,a=o;for(;a<n.length;){const l=n[a];if(l==='"')for(a++;a<n.length;){if(n[a]==="\\"){a+=2;continue}if(n[a]==='"')break;a++}else if(l==="{")s++;else if(l==="}"&&(s--,s===0))try{return JSON.parse(n.slice(o,a+1))}catch{break}a++}}return null}function Ct(e){const t=new DOMParser().parseFromString(e,"text/xml");return Array.from(t.querySelectorAll("text")).map(n=>({start:parseFloat(n.getAttribute("start")??"0"),duration:parseFloat(n.getAttribute("dur")??"0"),text:(n.textContent??"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim()})).filter(n=>n.text.length>0)}function Kt(e){return e.length?e.find(t=>t.languageCode.startsWith("en"))??e[0]:null}function Et(e){return e.captions?.playerCaptionsTracklistRenderer?.captionTracks??[]}async function St(e,t){const n=e.baseUrl.split("&fmt=")[0],r=t?`&tlang=${encodeURIComponent(t)}`:"";for(const o of["","&fmt=xml","&fmt=srv1","&fmt=srv3"])try{const s=await fetch(n+r+o);if(!s.ok)continue;const a=await s.text();if(a.includes("<text"))return a}catch{continue}return null}async function Vt(){const e=vt();if(!e)return[];const t=Kt(Et(e));if(!t?.baseUrl)return[];const n=await St(t);return n?Ct(n):[]}async function Wt(){try{const e=await Ot();if(e&&e.length>0)return at(e)}catch{}try{const e=await Vt();if(e.length>0)return at(e)}catch{}return[]}async function Qt(e){const t=vt();if(!t)return null;const n=Et(t);if(!n.length)return null;const r=n.find(l=>l.languageCode.split("-")[0]===e),o=r??n[0],s=await St(o,r?void 0:e);if(!s)return null;const a=Ct(s);return a.length?at(a):null}const Xt=10,Gt=1e3;let nt=0,oe=new Map,Pe=null,Ye=[];const Zt=["app.echoparrot.com"];let je=null,Oe=null,le=null,Re=[];chrome.runtime.sendMessage({action:"contentScriptReady"});const Ke=e=>String(e||"").replace(/[^\d+]/g,""),Jt=()=>{const e=Array.from(oe.entries());chrome.storage.local.set({echoSelectionState:e}).catch(()=>null)},en=async()=>{try{const{echoSelectionState:e}=await chrome.storage.local.get("echoSelectionState");Array.isArray(e)&&e.forEach(([t,n])=>{oe.set(t,n)})}catch{}},tn=()=>{chrome.storage.local.remove("echoSelectionState").catch(()=>null)},Se=e=>String(e||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),kt=(e,t)=>{const n=Ke(e?.phone||"");return!n||n.length<5?null:{id:String(e?.id||`${n}-${t}`),name:String(e?.name||"Inconnu").trim()||"Inconnu",phone:n,status:["pending","called","failed","skipped"].includes(e?.status)?e.status:"pending",notes:String(e?.notes||""),crm:e?.crm,sourceUrl:e?.sourceUrl,updatedAt:e?.updatedAt}},Ve=async()=>{const e=await chrome.storage.local.get(["callQueue","callQueueIndex"]),t=Array.isArray(e.callQueue)?e.callQueue.map((r,o)=>kt(r,o)).filter(r=>!!r):[],n=typeof e.callQueueIndex=="number"?Math.max(0,Math.min(e.callQueueIndex,Math.max(t.length-1,0))):0;return{queue:t,index:n}},nn=e=>{const t=document.getElementById("dialer-number-input"),n=document.getElementById("dialer-number-display");t&&(t.value=Ke(e),n&&(n.textContent=t.value),t.focus())},Tt=(e,t)=>{if(e.length===0)return 0;for(let n=1;n<=e.length;n++){const r=(t+n)%e.length;if(e[r]?.status==="pending")return r}return Math.min(t,e.length-1)},Qe=async(e,t)=>{await chrome.storage.local.set({callQueue:e,callQueueIndex:Math.max(0,Math.min(t,Math.max(e.length-1,0))),callQueueUpdatedAt:new Date().toISOString()})},ke=async(e=null)=>{const t=document.getElementById("echoparrot-call-queue");if(!t)return;const{queue:n,index:r}=await Ve(),o=n[r]||null,s=n.filter(i=>i.status==="pending").length,a=n.filter(i=>i.status!=="pending").length,l=n.length?Math.round(a/n.length*100):0,v=i=>i==="pending"?"#facc15":i==="called"?"#86efac":i==="failed"?"#fca5a5":"#d1d5db",b=i=>i==="pending"?"rgba(250,204,21,0.12)":i==="called"?"rgba(134,239,172,0.12)":i==="failed"?"rgba(252,165,165,0.12)":"rgba(209,213,219,0.08)",u=n.slice(r+1).filter(i=>i.status==="pending").slice(0,3),p=document.createElement("div");p.innerHTML=`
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
            <span style="font-size:11px; color:#bdbdbd;">${n.length?`${r+1}/${n.length}`:"0/0"} · <span style="color:#86efac;">${s} pending</span></span>
        </div>

        <!-- Progress bar -->
        ${n.length?`
        <div style="height:4px; background:#333; border-radius:4px; margin-bottom:8px; overflow:hidden;">
            <div style="height:100%; width:${l}%; background:linear-gradient(90deg,#2563eb,#86efac); border-radius:4px; transition:width 0.4s ease;"></div>
        </div>`:""}

        ${o?`
            <!-- Current contact card -->
            <div id="ep-contact-card" style="padding:10px 12px; background:#1e1e1e; border:1px solid #454545; border-left:3px solid ${v(o.status)}; border-radius:8px; margin-bottom:8px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <div style="min-width:0;">
                        <div style="font-size:13px; font-weight:700; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${Se(o.name)}</div>
                        <div style="font-size:12px; color:#c7d2fe; margin-top:2px; font-family:monospace; letter-spacing:0.5px;">${Se(o.phone)}</div>
                    </div>
                    <span style="flex-shrink:0; font-size:10px; font-weight:700; padding:2px 8px; border-radius:20px; background:${b(o.status)}; color:${v(o.status)}; text-transform:uppercase; letter-spacing:0.6px;">${o.status}</span>
                </div>
            </div>

            <!-- Notes -->
            <textarea id="echoparrot-queue-notes" placeholder="Notes…" style="width:100%; min-height:48px; box-sizing:border-box; resize:vertical; padding:7px 9px; background:#2a2a2a; border:1px solid #444; border-radius:6px; color:#e5e7eb; font-size:12px; margin-bottom:8px; outline:none; transition:border-color 0.2s;" onfocus="this.style.borderColor='#2563eb'" onblur="this.style.borderColor='#444'">${Se(o.notes)}</textarea>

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
            ${u.length?`
            <div style="margin-top:10px; border-top:1px solid #333; padding-top:8px;">
                <div style="font-size:10px; color:#6b7280; margin-bottom:5px; text-transform:uppercase; letter-spacing:0.5px;">Up next</div>
                ${u.map((i,h)=>`
                <div class="ep-upcoming-item ep-draggable" draggable="true" data-queue-phone="${Se(i.phone)}" style="display:flex; align-items:center; gap:8px; padding:5px 6px; border-radius:5px; margin-bottom:3px; background:#1a1a1a; cursor:grab; transition:background 0.15s, opacity 0.15s;">
                    <span style="font-size:12px; color:#4b5563; flex-shrink:0; cursor:grab;">⠿</span>
                    <span style="font-size:10px; color:#6b7280; flex-shrink:0;">${h+2}</span>
                    <span style="font-size:11px; color:#d1d5db; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${Se(i.name)}</span>
                    <span style="font-size:10px; color:#6b7280; font-family:monospace; flex-shrink:0;">${Se(i.phone.slice(-4))}</span>
                </div>`).join("")}
            </div>`:""}
        `:`
            <div style="padding:12px; background:#1a1a1a; border:1px dashed #454545; border-radius:8px; font-size:12px; color:#6b7280; text-align:center;">
                📋 Select contacts and send them to EchoParrot to start a queue.
            </div>
        `}
        ${n.length&&a>0?`<div style="font-size:10px; color:#6b7280; margin-top:6px; text-align:right;">${a}/${n.length} completed</div>`:""}
    `,t.innerHTML="",t.appendChild(p),o&&nn(o.phone);let x=null;t.querySelectorAll(".ep-draggable").forEach(i=>{i.addEventListener("dragstart",()=>{x=i.dataset.queuePhone||null,i.style.opacity="0.4"}),i.addEventListener("dragend",()=>{i.style.opacity="1"}),i.addEventListener("dragover",h=>{h.preventDefault(),i.style.background="#2e2e2e"}),i.addEventListener("dragleave",()=>{i.style.background="#1a1a1a"}),i.addEventListener("drop",async h=>{h.preventDefault(),i.style.background="#1a1a1a";const d=i.dataset.queuePhone;if(!x||!d||x===d)return;const{queue:L,index:N}=await Ve(),V=L.findIndex(k=>k.phone===x),P=L.findIndex(k=>k.phone===d);if(V===-1||P===-1)return;const j=[...L],[J]=j.splice(V,1);j.splice(P,0,J),await Qe(j,N),await ke()})})},Ue=async(e,t=!1)=>{const{queue:n,index:r}=await Ve();if(!n[r])return;const s=document.getElementById("echoparrot-queue-notes")?.value??n[r].notes??"",a=new Date().toISOString();n[r]={...n[r],...e?{status:e}:{},notes:s,updatedAt:a};const l=t?Tt(n,r):r;await Qe(n,l);try{const v=n[r],b=Ke(v.phone),{contacts:u=[]}=await chrome.storage.local.get("contacts"),p=u.findIndex(x=>Ke(x.phone||"")===b);p>=0&&(u[p]={...u[p],notes:s,...e?{lastCallStatus:e,lastCalledAt:a}:{}},await chrome.storage.local.set({contacts:u}))}catch{}await ke(t?"next":null)},Me=()=>{try{const e=new URL(window.location.href).hostname;return Ye.concat(Zt).some(n=>e===n||e.endsWith(`.${n}`))}catch{return!1}},At=async e=>{const{isCountryFormattingEnabled:t,defaultCountry:n}=await chrome.storage.local.get(["isCountryFormattingEnabled","defaultCountry"]);if(!t||!n)return e;try{const{parsePhoneNumberFromString:r}=await yt(async()=>{const{parsePhoneNumberFromString:s}=await import("./assets/index.js");return{parsePhoneNumberFromString:s}},[]);return r(e,n)?.formatInternational()||e}catch{return e}},Lt=()=>{document.querySelectorAll(".echoparrot-btn-wrapper").forEach(t=>t.remove());const e=document.getElementById("echoparrot-control-buttons");e&&e.remove(),document.querySelectorAll(".echoparrot-disabled-notice").forEach(t=>t.remove()),document.querySelectorAll(".echoparrot-original").forEach(t=>{t.style.display="",t.classList.remove("echoparrot-original")})},on=e=>{const t=document.getElementById("echoparrot-queue-toast");t&&t.remove();const n=document.createElement("div");n.id="echoparrot-queue-toast",n.style.cssText=`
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
    `,document.body.appendChild(n),setTimeout(()=>{n.style.opacity="0",setTimeout(()=>n.remove(),400)},3e3)},ct=()=>{if(document.querySelector(".echoparrot-disabled-notice"))return;const t=document.createElement("div");t.className="echoparrot-disabled-notice",t.style.cssText=`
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
    `,t.textContent="EchoParrot: Fonctionnalités désactivées sur ce site",document.body.appendChild(t),setTimeout(()=>t.remove(),3e3)},ve=()=>{try{const e=window.location.hostname.toLowerCase(),t=window.location.href.toLowerCase();return(e==="127.0.0.1"||e==="localhost"||e==="")&&t.includes("queue-test.html")?"hubspot":e.includes("contacts.google.com")?"google_contacts":e.includes("hubspot.com")?"hubspot":e.includes("zoho.com")?"zoho":e.includes("pipedrive.com")?"pipedrive":e.includes("copper.com")||e.includes("prosperworks.com")?"copper":e.includes("salesforce.com")||e.includes("lightning.force.com")?"salesforce":e.includes("gorgias.com")?"gorgias":e.includes("close.com")?"close":e.includes("freshsales")||e.includes("freshworks")?"freshsales":e.includes("karlia")?"karlia":e.includes("sellsy")?"sellsy":e.includes("odoo.com")||t.includes("/web?#id=")?"odoo":"unknown"}catch{return"unknown"}},Ce=(e,t=[])=>{if(!e||!(e instanceof Element))return"";const n=x=>(x||"").trim().replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").substring(0,120),r=x=>{const w=n(x),i=w.toLowerCase();return!!(!w||i.includes("favicon_url")||i.includes("favicon")&&i.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(w)||w.includes("/*")||w.includes("*/")||["drag_indicator","more_vert"].some(h=>i.includes(h)))},o=x=>{if(!x)return"";const w=n(x.textContent||"");if(w&&!r(w))return w;const i=n(x.getAttribute("aria-label")||"");if(i&&!r(i))return i;const h=n(x.getAttribute("title")||"");return h&&!r(h)?h:""},s=x=>!x||/^\+?[\d\s\-()]+$/.test(x),a=x=>["appeler","modifier","supprimer","envoyer","call","edit","delete","send"].some(w=>x.toLowerCase().includes(w)),l=[...t,"[data-contact-name]",'[aria-label][role="heading"]',"h1, h2, h3",'div[aria-label]:not([aria-label*="Appeler"])',".FnSee, .gJBRpb, .XXcuqd span",'div[data-id="name"]','div[data-leadin-id="ContactName"]','div[role="heading"]','span[dir="auto"]'],b=e.closest('div[role="listitem"], .XXcuqd, .b8HxTd, .o9Yc0d, .z0H2Od, .Rj2Vlf')||document;for(const x of l){const w=b.querySelector(x),i=o(w);if(i&&!r(i)&&!s(i)&&!a(i))return i}let u=e.parentElement;for(let x=0;x<5&&u;x++){const w=o(u);if(w&&!r(w)&&!s(w)&&u.children.length<=3)return w;u=u.parentElement}const p=Array.from(e.parentElement?.children||[]);for(const x of p)if(x!==e){const w=o(x);if(w&&!r(w)&&!s(w))return w}return""},rn=e=>{const t=document.getElementById("echoparrot-power-dialer");if(!t){Xe(!0),setTimeout(()=>{const r=document.getElementById("dialer-number-input");r&&(r.value=e,r.focus())},100);return}const n=t.querySelector("#dialer-number-input");n&&(n.value=e,n.focus(),n.style.transform="scale(1.05)",setTimeout(()=>{n.style.transform="scale(1)"},200))},an=()=>{le&&document.removeEventListener("click",le),le=e=>{const t=e.target;if(t.closest("input.echoparrot-checkbox")||t.closest("#echoparrot-control-buttons"))return;const n=t.closest(".echoparrot-btn"),r=t.closest('a[href^="tel:"]'),o=s=>{if(!s)return;const a=s.replace(/[^\d+]/g,"");a.length<5||rn(a)};if(n){e.preventDefault(),e.stopPropagation();const s=n.getAttribute("data-phone")||n.querySelector(".echoparrot-phone-number")?.textContent?.trim();o(s)}else r&&(e.preventDefault(),e.stopPropagation(),o(r.getAttribute("href")?.replace("tel:","")))},document.addEventListener("click",le,!0)},Pt=e=>{document.querySelectorAll(".echoparrot-btn").forEach(t=>{t.classList.toggle("echoparrot-overlay",e)})},Xe=async e=>{const t=document.getElementById("echoparrot-power-dialer");console.log("[EchoParrot][Dialer] togglePowerDialer called",{enable:e,exists:!!t,readyState:document.readyState,url:window.location.href});const n=o=>{let s=o;return s?Array.isArray(s?.goals)?s=s.goals:Array.isArray(s?.data)?s=s.data:Array.isArray(s?.goals?.data)?s=s.goals.data:!Array.isArray(s)&&s&&typeof s=="object"&&(s=Object.values(s).find(l=>Array.isArray(l))||[]):s=[],(s||[]).map(a=>({id:String(a?.goal_id||a?.id||a?._id||a?.goalId||"").trim(),name:a?.name||a?.goal_name||""})).filter(a=>a&&a.id)};if((async()=>{try{const o=await chrome.storage.local.get("goals");let s=n(o.goals);if(console.log("[EchoParrot][Dialer] goals from storage",{count:s.length}),s.length===0)try{console.log("[Content] No goals in storage, requesting background to fetch goals"),await chrome.runtime.sendMessage({action:"fetchGoals"});const a=await chrome.storage.local.get("goals");s=n(a.goals),console.log("[EchoParrot][Dialer] goals after fetchGoals",{count:s.length})}catch(a){console.warn("[Content] fetchGoals request failed",a)}Re=s,lt(s)}catch(o){console.warn("[Content] Failed loading dialer objectives",o)}})(),e&&!t){console.log("[EchoParrot][Dialer] creating dialer UI");const o=document.createElement("div");o.id="echoparrot-power-dialer",o.style.cssText=`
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
        `,o.innerHTML=`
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
                    ${[1,2,3,4,5,6,7,8,9,"*",0,"#"].map(i=>`
                        <button class="dialer-btn" data-number="${i}" style="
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
                            ${i}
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
                    ${Re.filter(i=>i&&i.id).map(i=>`
                        <option value="${i.id}">${i.name}</option>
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
        `,document.body.appendChild(o),console.log("[EchoParrot][Dialer] dialer appended to body"),ke();const s=o.querySelector("#dialer-body"),a=o.querySelector("#dialer-toggle"),l=o.querySelector("#dialer-header"),v=i=>{s&&(s.style.display=i?"none":"block"),a&&(a.textContent=i?"+":"−"),o.style.width=i?"auto":"300px"};chrome.storage.local.get("dialerCollapsed").then(({dialerCollapsed:i})=>{v(!!i)}).catch(()=>null);const b=i=>{if(!i.target.closest("#dialer-header"))return;const h=s.style.display!=="none";v(h),chrome.storage.local.set({dialerCollapsed:h}).catch(()=>null)};l.addEventListener("click",b);const u=o.querySelector("#dialer-number-input"),p=o.querySelector("#dialer-number-display");u.addEventListener("input",i=>{const h=i.target.value;p&&(p.textContent=h)}),u.addEventListener("paste",i=>{i.preventDefault();const h=i.clipboardData?.getData("text/plain")||"";u.value+=h.replace(/[^\d+]/g,""),p&&(p.textContent=u.value)}),o.querySelectorAll(".dialer-btn").forEach(i=>{i.addEventListener("click",()=>{u.value+=i.getAttribute("data-number"),p&&(p.textContent=u.value),u.focus()})}),o.querySelector("#dialer-clear")?.addEventListener("click",()=>{u.value="",p&&(p.textContent=""),u.focus()}),o.addEventListener("click",async i=>{const h=i.target;if(h.closest("#echoparrot-queue-called")){await Ue("called",!0);return}if(h.closest("#echoparrot-queue-failed")){await Ue("failed",!0);return}if(h.closest("#echoparrot-queue-skip")){await Ue("skipped",!0);return}if(h.closest("#echoparrot-queue-next")){const{queue:d,index:L}=await Ve();await Qe(d,Tt(d,L)),await ke();return}h.closest("#echoparrot-queue-save-notes")&&await Ue(void 0,!1)});const x=i=>{const h=document.getElementById("echoparrot-call-error");h&&h.remove();const d=document.createElement("div");d.id="echoparrot-call-error",d.style.cssText=`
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
    `,d.textContent=i,document.body.appendChild(d),setTimeout(()=>{d.style.opacity="0",setTimeout(()=>d.remove(),300)},5e3)},w=i=>{const h=document.getElementById("echoparrot-call-success");h&&h.remove();const d=document.createElement("div");d.id="echoparrot-call-success",d.style.cssText=`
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
    `,d.textContent=i,document.body.appendChild(d),setTimeout(()=>{d.style.opacity="0",setTimeout(()=>d.remove(),300)},5e3)};o.querySelector("#dialer-call")?.addEventListener("click",async()=>{const i=u.value||p?.textContent||"",h=o.querySelector("#dialer-objective"),d=h?.value||"";if(i){const L=i.replace(/[^\d+]/g,"");if(L.length>=5){if(!d){h.style.border="2px solid #ff5252",setTimeout(()=>{h.style.border="1px solid #555"},2e3);return}try{console.log("[Content] Calling startNewCall (start_new_call) with goalId=",d,"number=",L);const N=await chrome.runtime.sendMessage({action:"startCall",number:L,objective:d}),V=Re.find(P=>P.id===d)?.name||"";if(console.log("[Content] startNewCall result:",N),N.success){const P=N.data?.message||N.message||"Call started successfully";w(P),await chrome.storage.local.set({lastCall:{number:L,objective:d,objectiveName:V,timestamp:new Date().toISOString(),serverResponse:N.data||null}});const j=o.querySelector("#dialer-call");j&&(j.innerHTML=`
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12L10 17L20 7" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `,j.style.background="#43a047",setTimeout(()=>{j.innerHTML=`
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.487 17.14L16.422 13.645C15.672 13.059 14.471 13.32 14.123 14.192C13.92 14.706 13.246 15.13 12.707 15.028C10.266 14.61 9.37596 13.72 8.96096 11.279C8.85796 10.74 9.27996 10.066 9.79496 9.864C10.666 9.516 10.926 8.315 10.341 7.565L6.85996 3.503C6.28096 2.758 5.11296 2.738 4.35096 3.5L2.90696 4.943C2.03996 5.81 1.81296 7.291 2.81096 8.28C5.75796 11.225 12.773 18.24 15.72 21.188C16.709 22.186 18.19 21.959 19.057 21.092L20.499 19.648C21.262 18.885 21.242 17.717 20.487 17.14Z" fill="white"/>
            </svg>
        `,j.style.background="#4CAF50"},2e3))}else x(`Erreur: ${N.error||"Échec de l'appel"}`)}catch(N){console.error("Erreur lors de l'appel:",N),alert("Une erreur s'est produite lors de l'appel")}}else u.style.color="#ff5252",setTimeout(()=>{u.style.color="#ffffff"},1e3)}})}else!e&&t?(console.log("[EchoParrot][Dialer] hiding existing dialer"),t.style.opacity="0",t.style.transform="translateY(10px)",setTimeout(()=>t.remove(),300)):e&&t?await ke():console.log("[EchoParrot][Dialer] no DOM action",{enable:e,exists:!!t})},sn=e=>Ce(e,["[data-contact-name]",'[aria-label][role="heading"]','div[data-id="name"]','div[data-id="email"] + div',".b8HxTd > div:first-child"]),cn=e=>Ce(e,['[data-selenium-test="profile-name"]','[data-test-id="crm-record-name"]','a[href*="contacts"] span']),ln=e=>Ce(e,[".zd-name",".recordDetailHeader .textOverflowEl",'span[role="heading"]']),dn=e=>Ce(e,[".personName",".detailView .header-title",'a[data-test="person-name"]']),un=e=>Ce(e,[".slds-page-header__title","records-lwc-detail-panel h1",'slot[name="primaryField"]']),ht=e=>{const t=b=>(b||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim(),n=b=>{const u=t(b),p=u.toLowerCase();return!!(!u||p.includes("favicon_url")||p.includes("favicon")&&p.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(u)||u.includes("/*")||u.includes("*/"))},r=b=>/^\+?[\d\s\-()]{6,}$/.test(b),o=b=>/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/.test(b),s=e.closest("tbody tr")||e.closest("tr");if(!s)return Ce(e,[]);const a=s.closest("table"),l=Array.from(s.querySelectorAll("td"));if(a&&l.length){const p=Array.from(a.querySelectorAll("thead th")).map(x=>t(x.textContent||"").toLowerCase()).findIndex(x=>x==="nom"||x.includes("nom")||x.includes("name"));if(p>=0&&p<l.length){const x=l[p],w=x.querySelector("a"),i=t(w?.textContent||w?.getAttribute("title")||x.getAttribute("title")||x.textContent||"");if(i&&!n(i)&&!o(i)&&!r(i)&&i.length<=80)return i}}const v=Array.from(s.querySelectorAll("a"));for(const b of v){const u=t(b.textContent||b.getAttribute("title")||"");if(u&&!n(u)&&!(o(u)||r(u))&&!(u.length>80))return u}for(const b of l){const u=t(b.textContent||b.getAttribute("title")||"");if(!u||n(u)||o(u)||r(u))continue;const p=u.toLowerCase();if(!["répertoires","repertoires","exporter","importer","modifier","supprimer","actions"].some(x=>p.includes(x))&&!(u.length>80))return u}return Ce(e,[])},pn=e=>Ce(e,[]),gt=(e,t)=>{switch(t){case"google_contacts":return sn(e);case"hubspot":return cn(e);case"zoho":return ln(e);case"pipedrive":return dn(e);case"salesforce":return un(e);case"karlia":return ht(e);case"sellsy":return ht(e);case"copper":case"gorgias":case"close":case"freshsales":case"odoo":default:return pn(e)}},mn=async e=>{try{const{defaultCountry:t}=await chrome.storage.local.get(["defaultCountry"]),{parsePhoneNumberFromString:n}=await yt(async()=>{const{parsePhoneNumberFromString:o}=await import("./assets/index.js");return{parsePhoneNumberFromString:o}},[]);if(t){const o=n(e,t);return o?o.isValid():!0}if(e.replace(/[^\d+]/g,"").startsWith("+")){const o=n(e);if(o)return o.isValid()}return!0}catch{return!0}},xt=async(e,t,n)=>{if(!await mn(t))return;const o=t.replace(/[\s\-()]/g,""),s=o.replace(/[+]/g,"\\$&");if(e.querySelector(".echoparrot-btn-wrapper")||document.getElementById(`echoparrot-btn-${o}`)||e.classList.contains("echoparrot-original"))return;e instanceof HTMLElement&&(e.classList.add("echoparrot-original"),e.style.display="none");const a=document.createElement("div");a.className="echoparrot-btn-wrapper",a.id=`echoparrot-btn-${o}`,a.setAttribute("data-phone",o);let l=n.replace(/drag_indicator/i,"").trim();l=l.replace(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}).*$/i,"$1");const v=l.search(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/i);v>0&&(l=l.substring(0,v).trim()),l=l.replace(/(\+\d[\d\s()-]{5,}).*$/,"").trim(),l=l.split(/\b(Aperçu|Preview|Voir|Voir plus)\b/i)[0].trim(),l=l.replace(/\s{2,}/g," ");const b=`echoparrot-checkbox-${o}`,u=await At(t);a.innerHTML=`
        <input type="checkbox" id="${b}" class="echoparrot-checkbox" 
               data-phone="${o}" data-name="${Se(l)}">
        <label for="${b}" class="echoparrot-btn" data-phone="${o}">
            <span class="echoparrot-btn-content">
                <img src="${chrome.runtime.getURL("assets/favicon.ico")}" class="echoparrot-phone-icon" alt="EchoParrot">
                <span class="echoparrot-phone-number" data-phone="${o}">${u}</span>
            </span>
        </label>
    `;const p=a.querySelector('input[type="checkbox"]');p&&((()=>{const w=p,i=(w.dataset?.name||"").trim()||"Inconnu",h=o;if(oe.has(o)){w.checked=!0;const d=oe.get(o),L=d?.name&&d.name!=="Inconnu"?d.name:i;oe.set(h,{phone:o,name:L});return}Pe===!0?(w.checked=!0,oe.set(h,{phone:o,name:i})):Pe===!1&&(w.checked=!1,oe.delete(h))})(),p.addEventListener("change",()=>{const w=(p.dataset?.name||"").trim()||"Inconnu",i=o;if(p.checked){const h=oe.get(o),d=h?.name&&h.name!=="Inconnu"?h.name:w;oe.set(i,{phone:o,name:d})}else oe.delete(i),Pe=null;Jt()})),e.parentNode?.querySelector(`#echoparrot-btn-${s}`)||e.parentNode?.insertBefore(a,e)},qe=()=>{if(Me()){console.log("[EchoParrot] Site blacklisté - fonctionnalités désactivées");return}try{const e=ve();if(e==="unknown")return;const t=document.querySelectorAll('a[href^="tel:"]');if(t.length>0){t.forEach(a=>{const l=a.textContent?.trim()||"";if(l){const v=l.replace(/^Appeler\s*\(([^)]+)\)$/,"$1").trim(),b=gt(a,e),u=a.parentElement||a;u&&xt(u,v,b)}});return}const n=`
            div[role="cell"]:not(.echoparrot-btn-wrapper),
            td:not(.echoparrot-btn-wrapper),
            [itemprop="telephone"],
            .phone-number,
            span.phone
        `,o=e!=="unknown"?`${n}, ${{google_contacts:'[data-field="phone"], [data-type="phone"]',hubspot:'[data-field="phone"], [data-test-id="phone"]',zoho:'[data-zcqa="phone"]',pipedrive:'[data-test="phone"]',copper:'[data-field="phone"]',salesforce:'lightning-formatted-phone, [data-fieldname="Phone"]',gorgias:'[data-field="phone"]',close:'[data-test="phone-number"]',freshsales:'[data-test="phone"]',karlia:'[data-field="phone"]',sellsy:'[data-field="phone"]',odoo:'[name="phone"], [name="mobile"]'}[e]}`:n;document.querySelectorAll(o).forEach(a=>{const l=a.textContent||"",v=/(\+?\d[\d\s\-()]{7,}\d)/g;(l.match(v)||[]).forEach(u=>{const p=gt(a,e);xt(a,u,p)})}),nt<Xt&&(nt++,setTimeout(qe,Gt*nt))}catch(e){console.error("Erreur dans enhancePhoneNumbers:",e)}},fn=()=>{const e=new MutationObserver(t=>{Me()||t.forEach(n=>{n.addedNodes.length>0&&qe()})});return e.observe(document.body,{childList:!0,subtree:!0,attributes:!1,characterData:!1}),e},hn=()=>{if(Me()||document.getElementById("echoparrot-control-buttons"))return;const t=ve()!=="unknown",n=document.createElement("div");n.id="echoparrot-control-buttons",n.style.cssText=`
        position: fixed;
        top: 50px;
        right: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        z-index: 9999;
    `;const r=document.createElement("button");r.id="echoparrot-select-all",r.style.cssText=`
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
`;const o=document.createElement("img");o.src=chrome.runtime.getURL("assets/favicon.ico"),o.alt="EchoParrot Logo",o.style.width="16px",o.style.height="16px",o.style.objectFit="contain";const s=document.createElement("span");s.textContent="Sélectionner tout",r.appendChild(o),r.appendChild(s);const a=`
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
`,l=document.createElement("style");l.textContent=a,document.head.appendChild(l),r.addEventListener("click",async()=>{const k=ve(),M=q=>{const D=r.querySelector("span");D?D.textContent=q:r.textContent=q};if(k==="sellsy"||k==="karlia"){const q=(m,T)=>{if(!m.disabled&&m.checked!==T){try{m.click()}catch{m.checked=T}m.dispatchEvent(new Event("input",{bubbles:!0})),m.dispatchEvent(new Event("change",{bubbles:!0}))}},D=()=>{const m=Array.from(document.querySelectorAll("table tbody tr")),T=m.map(E=>E.querySelector('input[type="checkbox"]')).filter(E=>!!E).filter(E=>!E.classList.contains("echoparrot-checkbox")&&E.offsetParent!==null);return{rows:m,cbs:T}},{rows:W,cbs:O}=D();if(W.length>0&&O.length>0){const m=O.some(Q=>!Q.checked),E=W[0].closest("table")?.querySelector('thead input[type="checkbox"]');E&&E.offsetParent!==null&&!E.classList.contains("echoparrot-checkbox")&&q(E,m);const _=D().cbs;_.some(Q=>Q.checked!==m)&&_.forEach(Q=>q(Q,m)),M(m?"Désélectionner tout":"Sélectionner tout");return}}const X=q=>{const D=document.querySelectorAll(".echoparrot-checkbox");return D.forEach(W=>{W.checked=q,W.dispatchEvent(new Event("change",{bubbles:!0}))}),D.length},F=document.querySelectorAll(".echoparrot-checkbox"),ne=Array.from(F).some(q=>!q.checked),ee=q=>{q||oe.clear(),X(q)};if(F.length>0){Pe=ne,k==="google_contacts"?ee(ne):(ne||oe.clear(),X(ne)),M(ne?"Désélectionner tout":"Sélectionner tout");return}const ie=['table input[type="checkbox"]','.contact-list input[type="checkbox"]','.contacts input[type="checkbox"]','[role="list"] input[type="checkbox"]','input[type="checkbox"]'];let C=[];for(const q of ie){const D=Array.from(document.querySelectorAll(q)).filter(W=>!W.classList.contains("echoparrot-checkbox")&&W.offsetParent!==null);if(D.length){C=D;break}}const I=C.some(q=>!q.checked);C.forEach(q=>{q.checked=I,q.dispatchEvent(new Event("change",{bubbles:!0}))}),M(I?"Désélectionner tout":"Sélectionner tout")});const v=document.createElement("button");v.id="echoparrot-send-selected",v.style.cssText=`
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
      `;const b=document.createElement("img");b.src=chrome.runtime.getURL("assets/favicon.ico"),b.alt="EchoParrot Logo",b.style.width="16px",b.style.height="16px",b.style.objectFit="contain";const u=document.createElement("span");u.textContent="Envoyer les contacts sélectionnés",v.appendChild(b),v.appendChild(u);const p=`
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
      `,x=document.createElement("style");x.textContent=p,document.head.appendChild(x);const w=k=>new Promise(M=>setTimeout(M,k)),i=async()=>{if(ve()!=="google_contacts"||Pe!==!0)return;const M=(()=>{const ee=document.querySelector('div[role="listitem"], div[role="row"]');if(ee){let C=ee.parentElement;for(;C;){const I=window.getComputedStyle(C);if((I.overflowY==="auto"||I.overflowY==="scroll")&&C.scrollHeight>C.clientHeight+20)return C;C=C.parentElement}}const ie=Array.from(document.querySelectorAll("div, section, main")).filter(C=>C instanceof HTMLElement).filter(C=>{const I=window.getComputedStyle(C);return(I.overflowY==="auto"||I.overflowY==="scroll")&&C.scrollHeight>C.clientHeight+20}).sort((C,I)=>I.scrollHeight-C.scrollHeight);return ie.length>0?ie[0]:document.scrollingElement||document.documentElement})(),X=M.scrollTop,F=80;let G=0,ne=-1;for(let ee=0;ee<F;ee++){qe(),await w(90);const ie=M.scrollTop,C=Math.max(0,M.scrollHeight-M.clientHeight);if(C<=0||ie>=C-2){if(G+=1,G>=2)break}else M.scrollTop=Math.min(C,ie+Math.max(120,Math.floor(M.clientHeight*.85))),M.dispatchEvent(new Event("scroll",{bubbles:!0})),await w(120);if(ne===M.scrollTop){if(G+=1,G>=4)break}else G=0;ne=M.scrollTop}qe(),await w(90),M.scrollTop=X,M.dispatchEvent(new Event("scroll",{bubbles:!0})),await w(40)};v.addEventListener("click",async()=>{const k=ve(),M=window.location.href;await i();const X=[],F=new Set,G=(m,T)=>{const E=(m||"").replace(/[^\d+]/g,""),_=(T||"").trim()||"Inconnu";if(!E||E.length<5)return;const Z=E;F.has(Z)||(F.add(Z),X.push({id:`${E}-${btoa(unescape(encodeURIComponent(_))).slice(0,12)}`,name:_,phone:E,timestamp:new Date().toISOString(),groupId:"default",crm:k!=="unknown"?k:void 0,sourceUrl:M}))};Array.from(oe.values()).forEach(({phone:m,name:T})=>{G(m,T)});const ne=/(\+?\d[\d\s\-()]{5,}\d)/g,ee=/\+?\d[\d\s\-()]{5,}\d/,ie=/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/,C=m=>m.replace(/[^\d+]/g,""),I=m=>(m||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim().substring(0,80),q=m=>{const T=m.querySelector('input[type="checkbox"]');return T?!!T.checked||T.getAttribute("aria-checked")==="true"||T.getAttribute("data-state")==="checked":m.querySelector('[role="checkbox"][aria-checked="true"]')?!0:m.classList.contains("selected")||m.classList.contains("is-selected")},D=m=>{const T=m.match(ne)||[],E=[];for(const Z of T){const Q=C(Z);!Q||Q.length<5||E.includes(Q)||E.push(Q)}if(E.length===0)return null;const _=E[0];if(_.length%2===0){const Z=_.substring(0,_.length/2);if(Z&&Z+Z===_)return Z}return _},W=(m,T)=>{if(!m)return{phone:null,name:""};const E=(T==="karlia"||T==="sellsy"?m.closest("tbody tr")||m.closest("tr"):null)||m.closest('tr, li, div[role="listitem"], .contact-row, .contact-item, [role="row"]')||m;if(!E)return{phone:null,name:""};const _=E.querySelector(".echoparrot-phone-number"),Z=_?.getAttribute("data-phone")||_?.textContent||"",Q=C(Z),me=E.querySelector('a[href^="tel:"]'),de=C((me?.getAttribute("href")||"").replace(/^tel:/i,"")),De=I(E.textContent||""),xe=D(De),Ge=Q&&Q.length>=5?Q:de&&de.length>=5?de:xe;let ce="";const Te=E.querySelector("strong, .name, .contact-name, [data-contact-name], h1, h2, h3");if(Te?.textContent&&(ce=I(Te.textContent)),!ce&&T==="karlia"){const Ee=Array.from(E.querySelectorAll("a"));for(const ue of Ee){const se=I(ue.textContent||"");if(se&&!ie.test(se)&&!ee.test(se)&&!(se.length>60)){ce=se;break}}}if(!ce&&E.querySelectorAll){const Ee=Array.from(E.querySelectorAll("td"));for(const ue of Ee){const se=I(ue.textContent||"");if(!se||ie.test(se)||ee.test(se))continue;const Ze=se.toLowerCase();if(!["répertoires","nouveau","client","champs","personnalis","recherche","doublons","corbeille","exporter","importer","actions"].some(Ne=>Ze.includes(Ne))&&!(se.length>60)){ce=se;break}}}if(!ce){const Ee=(E.textContent||"").split(/\n|\r|\t|\s{2,}|\|/).map(ue=>I(ue)).filter(Boolean);for(const ue of Ee)if(!ie.test(ue)&&!ee.test(ue)&&!(ue.length>60)){ce=ue;break}}return{phone:Ge,name:ce}};if(Array.from(document.querySelectorAll('input[type="checkbox"]')).filter(m=>m.classList.contains("echoparrot-checkbox")||!(m.checked||m.getAttribute("aria-checked")==="true"||m.getAttribute("data-state")==="checked")?!1:!!m.closest('tbody tr, ul li, [role="listitem"]')).forEach(m=>{const{phone:T,name:E}=W(m,k);G(T||void 0,E||void 0)}),(k==="sellsy"||k==="karlia")&&Array.from(document.querySelectorAll("table tbody tr")).forEach(T=>{if(!q(T))return;const{phone:E,name:_}=W(T,k);G(E||void 0,_||void 0)}),X.length===0){alert("Aucun numéro sélectionné.");return}tn(),oe.clear(),Pe=null,document.querySelectorAll(".echoparrot-checkbox").forEach(m=>{m.checked=!1});try{const m=X.map((E,_)=>kt({...E,status:"pending",notes:""},_)).filter(E=>!!E);m.length>0&&(await Qe(m,0),await Xe(!0),await ke(),on(m.length));const T=await chrome.runtime.sendMessage({action:"openPopupAndSaveMultipleContacts",contacts:X});T?.success||(console.error("Échec de l'envoi des contacts",T?.error),alert("Erreur lors de l'envoi des contacts"+(T?.error?` : ${T.error}`:"")))}catch(m){console.error("Erreur lors de l'envoi des contacts :",m),alert("Erreur lors de l'envoi des contacts")}});const h=document.createElement("button");h.id="echoparrot-scrape-page",h.style.cssText=`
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
    `;const d=document.createElement("img");d.src=chrome.runtime.getURL("assets/favicon.ico"),d.alt="EchoParrot Logo",d.style.width="16px",d.style.height="16px",d.style.objectFit="contain";const L=document.createElement("span");L.textContent="Scraper la page",h.appendChild(d),h.appendChild(L);const N=`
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
    `,V=document.createElement("style");V.textContent=N,document.head.appendChild(V);const P=async()=>{try{const k=await chrome.storage.local.get(["isLoggedIn","accessToken","token","refreshToken","jwtToken"]);return!!(k?.isLoggedIn||k?.accessToken||k?.token||k?.refreshToken||k?.jwtToken)}catch{return!1}},j=async(k=18e4,M=1e3)=>{const X=Date.now();for(;Date.now()-X<k;){if(await P())return!0;await new Promise(F=>setTimeout(F,M))}return!1},J=async()=>{if(await P())return!0;let k;try{const X=await chrome.runtime.sendMessage({action:"openLoginPopup"});X?.success&&typeof X.windowId=="number"&&(k=X.windowId)}catch{}const M=await j();if(M&&typeof k=="number"){try{await chrome.runtime.sendMessage({action:"closePopupWindow",windowId:k})}catch{}return!0}return M||alert("Connexion EchoParrot requise avant de lancer le scraper."),M};h.addEventListener("click",async()=>{if(!await J())return;const M=await yn(300);if(M===null)return;if(!M?.success){alert("Échec du scraping sur cette page.");return}if(M?.multiPageRequest){const C=await En(window.location.href);if(!C)return;if(!await P()){alert("Connexion EchoParrot requise avant le scraping multi-pages.");return}const q=[];let D=0;for(const O of C.urls)try{const m=await fetch(O,{credentials:"include"}),T=(m.headers.get("content-type")||"").toLowerCase();if(!m.ok||!T.includes("text/html"))continue;const E=await m.text(),_=vn(E,120);if(_.length===0)continue;D+=1,q.push(`URL: ${O}
${_.join(`
`)}`)}catch{}if(q.length===0){alert("Aucun contenu exploitable trouvé sur les pages sélectionnées.");return}const W=q.join(`

-----

`);try{const O=`Scraping multi-pages (${C.mode}) - ${window.location.hostname}`,m=new Date().toISOString().slice(0,19).replace(/[-T:]/g,""),T={name:`${O} | ${m}`,file:window.location.origin,file_type:"text/plain",rag_type:"plugin",file_content_text:W},E=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:T});if(!E?.success){const me=E?.error?` (${E.error})`:"";alert(`Extraction multi-pages terminée (${D}/${C.urls.length}), mais l'envoi a échoué${me}.`);return}const _=E?.data?.rag_id||E?.data?.data?.rag_id||"",Z=E?.status?`HTTP ${E.status}`:"HTTP ?",Q=_?` | rag_id: ${_}`:"";alert(`✅ Extraction multi-pages envoyée (${D}/${C.urls.length}) - ${Z}${Q}`)}catch(O){const m=O instanceof Error?O.message:"Erreur inconnue";alert(`Extraction multi-pages terminée (${D}/${C.urls.length}), mais l'envoi a échoué (${m}).`)}return}const X=Array.isArray(M.texts)?M.texts.map(C=>String(C??"")):[],F=M?.metadata||{},G=X;try{console.group("[EchoParrot][Scraper] Résultat extraction"),console.log("URL:",F.url||window.location.href),console.log("Titre:",F.title||document.title),console.log("Mode de sélection:",F.selectionMode||"fallback"),console.log("Type de site:",F.siteType||"generic"),console.log("Stratégie extraction:",F.extractionStrategy||F.extractionMode||"unknown"),console.log("Racine extraction:",F.extractionRoot||"unknown"),console.log("Logique d'extraction:",F.usedFallback?"Extraction adaptative de la page":"Extraction via sélection visuelle"),console.log("Éléments ciblés trouvés:",F.matchedElements??0),console.log("Nombre de textes extraits:",F.extractedCount??G.length),console.log("Textes extraits:",G),console.groupEnd()}catch{}if(G.length===0){console.log("[EchoParrot][Scraper] Aucun texte trouvé.");return}const ne=G.map(C=>String(C??"").replace(/\s+/g," ").trim()),ee=`[
${ne.map(C=>`  ${JSON.stringify(C)}`).join(`,
`)}
]`;try{await navigator.clipboard.writeText(ee),console.log(`[EchoParrot][Scraper] ${ne.length} texte(s) copiés dans le presse-papiers.`)}catch{console.log("[EchoParrot][Scraper] Copie automatique impossible sur ce site.")}if(!await P()){console.log(`Extraction terminée (${ne.length} texte(s)). Mode test sans connexion: données copiées localement.`);return}try{const C=String(F.title||document.title||"Scraped Content").trim(),I=new Date().toISOString().slice(0,19).replace(/[-T:]/g,""),q={name:`${C} | ${I}`,file:F.file||F.url||window.location.href,file_type:"text/plain",rag_type:"plugin",file_content_text:ee};console.group("[EchoParrot][Scraper][API] Envoi vers EchoParrot"),console.log("Endpoint action:","saveScrapedContentToRag"),console.log("Payload meta:",{name:q.name,file:q.file,file_type:q.file_type,rag_type:q.rag_type,file_content_text:q.file_content_text});const D=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:q});if(console.log("Réponse API:",D),console.groupEnd(),!D?.success){const T=D?.error?` (${D.error})`:"";alert(`Extraction terminée (${G.length} texte(s)), mais l'envoi vers EchoParrot a échoué${T}.`);return}const W=D?.data?.rag_id||D?.data?.data?.rag_id||"",O=D?.status?`HTTP ${D.status}`:"HTTP ?",m=W?` | rag_id: ${W}`:"";alert(`✅ Extraction envoyée vers EchoParrot (${G.length} texte(s)) - ${O}${m}`)}catch(C){const I=C instanceof Error?C.message:"Erreur inconnue";console.error("[EchoParrot][Scraper][API] Exception envoi RAG:",C),alert(`Extraction terminée (${G.length} texte(s)), mais l'envoi vers EchoParrot a échoué (${I}).`);return}}),t?(n.appendChild(r),n.appendChild(v)):n.appendChild(h),document.body.appendChild(n)},Mt=async()=>{const e=await chrome.storage.local.get(["isClick2CallEnabled","isNumberOverlayEnabled"]),t=e.isClick2CallEnabled??!0;console.log("[EchoParrot][Init] toggleFeatures",{click2CallEnabled:t,numberOverlayEnabled:!!e.isNumberOverlayEnabled}),t?an():le&&(document.removeEventListener("click",le),le=null),Xe(!0),Pt(!!e.isNumberOverlayEnabled)},qt=async()=>{if(console.log("[EchoParrot][Init] initializeEchoParrot start",{url:window.location.href}),Me()){console.log("[EchoParrot][Init] blocked by blacklist"),ct();return}Lt(),oe.clear(),await en();const e=ve(),t=e!=="unknown";if(console.log("[EchoParrot][Init] crm detection",{currentCRM:e,isCrmPage:t}),je=fn(),hn(),t){console.log("[EchoParrot][Init] CRM page init flow"),qe(),await Mt(),Oe=window.setInterval(()=>{qe()},5e3);return}le&&(document.removeEventListener("click",le),le=null),Xe(!1)},gn=()=>{je&&(je.disconnect(),je=null),Oe&&(clearInterval(Oe),Oe=null),le&&(document.removeEventListener("click",le),le=null),Lt(),oe.clear()},$t=e=>{e?(gn(),ct()):qt()},ot=async()=>{const{blacklistedWebsites:e=[]}=await chrome.storage.local.get("blacklistedWebsites");if(console.log("[EchoParrot][Init] init called",{blacklistedCount:(e||[]).length,url:window.location.href}),Ye=e.map(t=>{try{return new URL(t).hostname}catch{return""}}).filter(t=>t!==""),chrome.storage.onChanged.addListener(async t=>{if("isClick2CallEnabled"in t&&await Mt(),"isNumberOverlayEnabled"in t&&Pt(!!t.isNumberOverlayEnabled.newValue),"goals"in t){const r=(t.goals.newValue||[]||[]).map(o=>({id:String(o?.id??o?.goal_id??o?.goalId??""),name:String(o?.name??o?.goal_name??o?.goalName??"")})).filter(o=>o&&o.id&&o.name);Re=r,lt(r)}("callQueue"in t||"callQueueIndex"in t)&&await ke(),"blacklistedWebsites"in t&&(Ye=(t.blacklistedWebsites.newValue||[]).map(r=>{try{return new URL(r).hostname}catch{return""}}).filter(r=>r!==""),$t(Me())),("defaultCountry"in t||"isCountryFormattingEnabled"in t)&&document.querySelectorAll(".echoparrot-phone-number").forEach(async n=>{const r=n.getAttribute("data-phone");r&&(n.textContent=await At(r))})}),Me())ct();else{const t=ve();t!=="unknown"?console.log("[EchoParrot] CRM détecté au chargement :",t):console.log("[EchoParrot] CRM inconnu — mode all-url actif"),qt()}};function lt(e){const t=document.getElementById("echoparrot-power-dialer");if(!t)return;const n=t.querySelector("#dialer-objective");if(n){const r=n.value;n.innerHTML="";const o=document.createElement("option");o.value="",o.textContent="Objectif",n.appendChild(o);for(const s of e){const a=document.createElement("option");a.value=s.id,a.textContent=s.name,s.id===r&&(a.selected=!0),n.appendChild(a)}}}const Y=e=>e.replace(/\s+/g," ").trim(),Be=e=>{if(!(e instanceof HTMLElement))return!0;const t=window.getComputedStyle(e);return!(t.display==="none"||t.visibility==="hidden"||t.opacity==="0")},Ie=(e,t)=>{const n=new Set;for(const r of e){if(!Be(r))continue;const o=Y(r.textContent||"");if(o&&!(o.length<2)&&(n.add(o),n.size>=t))break}return Array.from(n)},We=()=>{const e=window.location.hostname.toLowerCase();return e.includes("mail.google.com")?"gmail":e.includes("canva.com")?"canva":"generic"},xn=e=>{const t=[],n=h=>{const d=Y(h||"");!d||d.length<2||t.includes(d)||t.push(d)},r=document.querySelector('h2.hP, h2[data-thread-perm-id], [role="main"] h2');n(r?.textContent||"");const o=document.querySelector(".go .gD, .gD[email], span[email][name]"),s=Y(o?.getAttribute("name")||o?.textContent||""),a=Y(o?.getAttribute("email")||"");(s||a)&&n(a?`${s} <${a}>`:s);const l=document.querySelector('span.g3, [role="main"] .g3');n(l?.getAttribute("title")||l?.textContent||"");const v=document.querySelector('.a3s.aiL, .ii.gt .a3s, [role="listitem"] .a3s'),b=v?.querySelector(".gmail_quote, blockquote"),u=Y(b?.innerText||b?.textContent||""),p=Y(v?.innerText||v?.textContent||""),w=(u&&p.includes(u)?Y(p.replace(u,"")):p).split(/\n{2,}|(?<=\.)\s{2,}/).map(h=>Y(h)).filter(h=>h.length>=20).filter(h=>!/^(répondre|transférer|se désabonner)$/i.test(h));w.slice(0,Math.max(1,e-4)).forEach(n);const i=[...w].reverse().find(h=>/(^|\b)(regards|best|thanks|cordialement|sincerely|team)(\b|,)/i.test(h));return n(i||""),n(u),{texts:t.slice(0,e),strategy:"gmail-structured",rootHint:v?"gmail-body":"gmail-main"}},bn=e=>{const t=d=>{const L=d.split(/\s+/).filter(Boolean);return!!(d.length<12&&L.length<3||/^(recherche|tabulation|aide|help|menu|labels?|libellés|français|us international|paramétrage des outils de saisie)$/i.test(d))},n=["nav","header","footer","aside",'[role="navigation"]','[role="banner"]','[role="contentinfo"]','[role="complementary"]','[role="tablist"]','[role="menu"]','[role="menubar"]','[role="toolbar"]','[role="dialog"]'].join(", "),r="h1, h2, h3, h4, h5, h6, p, li, blockquote, pre";if(We()==="gmail"){const d=xn(e);if(d.texts.length>0)return d}const s=d=>{const L=Y(d.innerText||d.textContent||"");if(!L)return 1;const N=Array.from(d.querySelectorAll("a")),V=Y(N.map(P=>P.textContent||"").join(" "));return Math.min(1,V.length/Math.max(L.length,1))},a=d=>{const L=Y(d.innerText||d.textContent||"");if(L.length<80)return-1e3;const N=d.querySelectorAll("p").length,V=d.querySelectorAll("h1, h2, h3").length,P=d.querySelectorAll("li").length,j=s(d),J=d.closest(n)?400:0;return Math.min(2500,L.length)+N*90+V*60+P*15-j*900-J},l=["main","article",'[role="main"]',".a3s.aiL",".ii.gt",".adn.ads",'[class*="content"]','[class*="article"]','[class*="post"]'],v=Array.from(new Set(l.flatMap(d=>Array.from(document.querySelectorAll(d))))).filter(d=>!(d instanceof HTMLElement)||!Be(d)||d.closest(n)?!1:Y(d.innerText||d.textContent||"").length>=80);let b=null,u="fallback-global";v.length>0&&(b=v.sort((d,L)=>a(L)-a(d))[0]||null,u="main-area-priority"),b||(b=Array.from(document.querySelectorAll("main, article, section, div")).filter(L=>Be(L)&&!L.closest(n)).slice(0,800).sort((L,N)=>a(N)-a(L))[0]||null,b&&(u="scored-container"));const p=b||document.body,x=Array.from(p.querySelectorAll(r)).filter(d=>!(d.closest(n)||s(d)>.75)),i=Ie(x,e*3).filter(d=>!t(d)).filter((d,L,N)=>!N.some(V=>V!==d&&d.length>V.length+40&&d.includes(V))).slice(0,e);if(i.length>0)return{texts:i,strategy:u,rootHint:p===document.body?"body":p.tagName.toLowerCase()};const h=Y(document.body?.innerText||"");return{texts:h.length>=2?[h]:[],strategy:"fallback-global",rootHint:"body"}},it=(e,t)=>{const n=typeof t=="number"&&Number.isFinite(t)?Math.max(1,Math.min(1e3,Math.floor(t))):200,r=bn(n),o=r?.texts||[];return{success:!0,texts:o,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:o.length,extractedCount:o.length,usedFallback:!0,extractionMode:"full-page-structured",extractionStrategy:r?.strategy||"fallback-global",extractionRoot:r?.rootHint||"body",siteType:We(),file_type:"",rag_type:"plugin"}}},yn=e=>{const t=Number.isFinite(e)?Math.max(1,Math.min(1e3,Math.floor(e))):200;return new Promise(n=>{let r=!1;const o=document.createElement("style");o.id="echoparrot-scrape-selector-style",o.textContent=`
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
        `,document.head.appendChild(o);const s=document.createElement("div");s.id="echoparrot-scrape-overlay",s.style.cssText=`
            position: fixed;
            inset: 0;
            background: linear-gradient(180deg, rgba(2, 6, 23, 0.07), rgba(2, 6, 23, 0.03));
            z-index: 2147483646;
            pointer-events: none;
        `;const a=document.createElement("div");a.style.cssText=`
            position: fixed;
            border: 2px dashed #22c55e;
            background: rgba(34, 197, 94, 0.12);
            display: none;
            pointer-events: none;
            z-index: 2147483647;
        `,s.appendChild(a);const l=document.createElement("div");l.id="echoparrot-scrape-panel",l.style.cssText=`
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
        `;const v=document.createElement("div");v.textContent="Mode sélection visuelle",v.style.cssText="font-weight: 700; margin-bottom: 8px; font-size: 14px; color: #fef3c7; text-shadow: 0 1px 0 rgba(0,0,0,.35);";const b=document.createElement("div");b.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",b.style.cssText="font-size: 12px; line-height: 1.4; color: #bfdbfe; margin-bottom: 10px;";const u=document.createElement("div");u.className="echoparrot-section",u.style.cssText="font-size: 12px; margin-bottom: 10px; color: #86efac;",u.textContent="Éléments sélectionnés: 0";const p=document.createElement("div");p.style.cssText="display: flex; flex-direction: column; gap: 8px;";const x=document.createElement("div");x.className="echoparrot-section";const w=document.createElement("div");w.className="echoparrot-card-title",w.textContent="Page unique";const i=document.createElement("div");i.className="echoparrot-btn-row";const h=document.createElement("button");h.textContent="Extraire",h.style.cssText=`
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
        `;const d=document.createElement("button");d.textContent="Page complète",d.style.cssText=`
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
        `;const L=document.createElement("button");L.textContent="Multi-pages",L.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(14, 165, 233, .35);
        `;const N=document.createElement("button");N.textContent="Annuler",N.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #64748b 0%, #475569 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(71, 85, 105, .35);
        `;const V=document.createElement("div");V.className="echoparrot-section";const P=document.createElement("div");P.className="echoparrot-card-title",P.textContent="Options";const j=document.createElement("div");j.style.cssText="display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 8px;",i.appendChild(h),i.appendChild(d),x.appendChild(w),x.appendChild(i),j.appendChild(L),j.appendChild(N),V.appendChild(P),V.appendChild(j),p.appendChild(x),p.appendChild(V),l.appendChild(v),l.appendChild(b),l.appendChild(u),l.appendChild(p),s.appendChild(l),document.body.appendChild(s);const J=["[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]",".punch-filmstrip-thumbnail",'[data-testid*="page-thumbnail"]','[data-testid*="thumbnail-page"]','[data-testid*="thumbnail"]','[data-testid*="page"]',"[data-page-number]","[aria-posinset]",'[class*="slide-thumbnail"]','[class*="thumbnail"][class*="slide"]','[class*="page-thumbnail"]','[aria-label*="Page "]','[aria-label*="page "]'],M=window.location.hostname.toLowerCase().includes("canva.com"),X=M,F=()=>{const c=new Set,f=$=>{if(!($ instanceof HTMLElement))return null;const B=$.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail')||$.closest('[role="option"], [role="listitem"], .punch-filmstrip-thumbnail')||$;return B instanceof HTMLElement?B:null},g=['#filmstrip [role="option"]','#filmstrip [role="listitem"]','#filmstrip [role="button"]',"#filmstrip [aria-posinset]","#filmstrip [aria-setsize]","#filmstrip .punch-filmstrip-item","#filmstrip .punch-filmstrip-thumbnail",'[aria-label*="Pellicule"] [role="option"]','[aria-label*="Pellicule"] [role="listitem"]','[aria-label*="Pellicule"] [role="button"]','[aria-label*="Pellicule"] [aria-posinset]','[aria-label*="Pellicule"] [aria-setsize]','[aria-label*="Miniatures"] [role="option"]','[aria-label*="Miniatures"] [role="listitem"]','[aria-label*="Miniatures"] [role="button"]','[aria-label*="Miniatures"] [aria-posinset]','[aria-label*="miniatures"] [role="option"]','[aria-label*="miniatures"] [role="listitem"]','[aria-label*="miniatures"] [role="button"]','[aria-label*="miniatures"] [aria-posinset]','[id*="filmstrip"] [role="option"]','[id*="filmstrip"] [role="listitem"]','[id*="filmstrip"] [role="button"]','[id*="filmstrip"] [aria-posinset]','[id*="filmstrip"] [aria-setsize]','[id*="filmstrip"] .punch-filmstrip-item','[id*="filmstrip"] .punch-filmstrip-thumbnail','[class*="filmstrip"] [role="option"]','[class*="filmstrip"] [role="listitem"]','[class*="filmstrip"] [role="button"]','[class*="filmstrip"] [aria-posinset]','[class*="filmstrip"] [aria-setsize]','[class*="filmstrip"] [class*="item"]','[class*="filmstrip"] [class*="thumbnail"]','[class*="pages"] [role="button"][aria-label*="Page"]','[class*="pages"] [class*="thumbnail"]','[aria-label*="Filmstrip"] [role="option"]','[aria-label*="Filmstrip"] [role="listitem"]','[aria-label*="Filmstrip"] [role="button"]','[aria-label*="Filmstrip"] [aria-posinset]','[aria-label*="Filmstrip"] [aria-setsize]',"[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]","[data-page-number]",'[aria-label*="Slide "]','[aria-label*="slide "]','[aria-label*="Diapositive "]','[aria-label*="Page "]'];return[...J,...g].flatMap($=>Array.from(document.querySelectorAll($))).forEach($=>{if(!($ instanceof HTMLElement))return;let A=f($);if(A instanceof HTMLElement){const U=A.getBoundingClientRect();if(U.width<16||U.height<10){const H=A.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]')||$.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]');H instanceof HTMLElement&&(A=H)}}if(!(A instanceof HTMLElement)||!Be(A))return;const B=A.getBoundingClientRect();if(B.width<16||B.height<10)return;const R=Y(A.innerText||A.textContent||""),te=Y(A.getAttribute("aria-label")||""),z=[A.getAttribute("data-slide-id"),A.getAttribute("data-slide-object-id"),A.getAttribute("data-page-id"),A.getAttribute("data-page-number"),A.getAttribute("data-page-index"),A.getAttribute("data-testid"),A.getAttribute("aria-posinset")].some(U=>!!U);!X&&!R&&!te&&!z||M&&!te&&!z&&B.width<24||c.add(A)}),Array.from(c).sort(($,A)=>{const B=Number($.getAttribute("aria-posinset")||0),R=Number(A.getAttribute("aria-posinset")||0);if(B&&R&&B!==R)return B-R;const te=Number($.getAttribute("data-page-number")||$.getAttribute("data-page-index")||0),z=Number(A.getAttribute("data-page-number")||A.getAttribute("data-page-index")||0);if(te&&z&&te!==z)return te-z;const U=$.getBoundingClientRect(),H=A.getBoundingClientRect();return Math.abs(U.top-H.top)>2?U.top-H.top:U.left-H.left})},G=c=>{const f=c.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail, [class*="filmstrip"] [class*="thumbnail"], [class*="pages"] [role="button"][aria-label*="Page"]');if(!(f instanceof HTMLElement))return null;const g=f.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"]')||f;return g instanceof HTMLElement?g:f},ne=X;let ee=()=>{};const ie=()=>{ee(),s.remove(),o.remove()},C=c=>{r||(r=!0,ie(),n(c))};if(L.addEventListener("click",()=>{C({success:!0,multiPageRequest:!0,metadata:{selectionMode:"multi"}})}),!ne){const c=new Set,f="p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, div",g="nav, header, footer, aside";let S=null,K=!1,$=!1;b.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",u.textContent="Éléments sélectionnés: 0";const A=()=>{u.textContent=`Éléments sélectionnés: ${c.size}`},B=()=>{c.forEach(y=>y.classList.remove("echoparrot-scrape-selected")),c.clear(),A()},R=y=>{if(y.closest(g)||!Be(y)||Y(y.textContent||"").length<2)return!1;const re=y.getBoundingClientRect(),we=Math.max(1,window.innerWidth*window.innerHeight);return!(Math.max(1,re.width*re.height)/we>.55)},te=y=>{if(!(y instanceof Element)||l.contains(y))return null;const pe=[];let re=y;for(;re&&re!==document.body;)re.matches(f)&&R(re)&&pe.push(re),re=re.parentElement;return pe.length===0?null:pe.map(ae=>{const Ae=Y(ae.textContent||""),_e=ae.getBoundingClientRect(),et=Math.max(1,_e.width*_e.height),ze=ae.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, td, th, div").length,tt=et+Ae.length*3+ze*80;return{candidate:ae,score:tt,textLength:Ae.length}}).filter(ae=>ae.textLength<=6e3).sort((ae,Ae)=>ae.score-Ae.score)[0]?.candidate||null},z=y=>{c.has(y)?(c.delete(y),y.classList.remove("echoparrot-scrape-selected")):(c.add(y),y.classList.add("echoparrot-scrape-selected")),A()},U=y=>{y.button===0&&(y.target instanceof Element&&l.contains(y.target)||(S={x:y.clientX,y:y.clientY},K=!1,a.style.display="block",a.style.left=`${y.clientX}px`,a.style.top=`${y.clientY}px`,a.style.width="0px",a.style.height="0px",y.preventDefault(),y.stopPropagation()))},H=y=>{if(!S)return;const pe=Math.min(S.x,y.clientX),re=Math.min(S.y,y.clientY),we=Math.abs(y.clientX-S.x),ae=Math.abs(y.clientY-S.y);(we>12||ae>12)&&(K=!0),a.style.left=`${pe}px`,a.style.top=`${re}px`,a.style.width=`${we}px`,a.style.height=`${ae}px`,y.preventDefault(),y.stopPropagation()},fe=y=>{if(!S)return;const pe=Math.min(S.x,y.clientX),re=Math.min(S.y,y.clientY),we=Math.max(S.x,y.clientX),ae=Math.max(S.y,y.clientY),Ae=we-pe,_e=ae-re;if(K&&Ae>=20&&_e>=20){const et=Array.from(document.querySelectorAll(f)),ze=[];et.forEach(he=>{if(!R(he))return;const Le=he.getBoundingClientRect();Le.right<pe||Le.left>we||Le.bottom<re||Le.top>ae||ze.push(he)});const tt=ze.filter(he=>{const Le=Y(he.textContent||"");return!ze.some(Fe=>Fe===he||!Fe.contains(he)?!1:Y(Fe.textContent||"").length>Le.length+40)});y.ctrlKey||y.metaKey||y.shiftKey||B(),tt.forEach(he=>{c.add(he),he.classList.add("echoparrot-scrape-selected")}),A(),$=!0,setTimeout(()=>{$=!1},0)}S=null,K=!1,a.style.display="none",y.preventDefault(),y.stopPropagation()},ge=y=>{if(y.target instanceof Element&&l.contains(y.target))return;if($){y.preventDefault(),y.stopPropagation();return}const pe=te(y.target);pe&&(y.ctrlKey||y.metaKey||y.shiftKey||B(),z(pe),y.preventDefault(),y.stopPropagation())},He=y=>{y.key==="Escape"&&C(null)};h.addEventListener("click",()=>{if(c.size===0){C(it([],t));return}const y=Ie(Array.from(c),t);C({success:!0,texts:y,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:c.size,extractedCount:y.length,usedFallback:!1,selectionMode:"visual",file_type:"",rag_type:"plugin"}})}),d.addEventListener("click",()=>{C(it([],t))}),N.addEventListener("click",()=>{C(null)}),document.addEventListener("mousedown",U,!0),document.addEventListener("mousemove",H,!0),document.addEventListener("mouseup",fe,!0),document.addEventListener("click",ge,!0),document.addEventListener("keydown",He,!0),ee=()=>{document.removeEventListener("mousedown",U,!0),document.removeEventListener("mousemove",H,!0),document.removeEventListener("mouseup",fe,!0),document.removeEventListener("click",ge,!0),document.removeEventListener("keydown",He,!0),c.forEach(y=>y.classList.remove("echoparrot-scrape-selected"))};return}const I=new Set,q=new Map,D=new Map;let W=null,O=[],m="automatic",T=null;const E=new MutationObserver(()=>{T&&window.clearTimeout(T),T=window.setTimeout(()=>{be()},120)}),_=document.createElement("div");_.style.cssText="display: flex; gap: 8px; margin-bottom: 10px;";const Z=document.createElement("button");Z.textContent="Mode automatique",Z.style.cssText=`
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
        `;const Q=document.createElement("button");Q.textContent="Mode manuel",Q.style.cssText=`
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
        `,_.appendChild(Z),_.appendChild(Q),l.insertBefore(_,u),b.textContent="Mode automatique: détecte toutes les slides. Mode manuel: clique sur les miniatures pour sélectionner plusieurs slides.",u.textContent="Slides sélectionnées: 0";const me=document.createElement("div");me.className="echoparrot-section",me.style.cssText="font-size: 12px; margin-bottom: 10px; color: #93c5fd; display: none; border-left: 3px solid #38bdf8;",me.textContent="Slide 0/0 en cours d'extraction",l.insertBefore(me,p),d.remove();const de=(c,f,g=!1)=>{if(g||f<=0){me.style.display="none";return}me.style.display="block",me.textContent=`Slide ${c}/${f} en cours d'extraction`},De=c=>Y(c).replace(/\b(selected|sélectionnée|sélectionné)\b/gi,"").replace(/\s+/g," ").trim(),xe=(c,f)=>{const g=c,S=g.closest('[aria-posinset], [role="option"], [role="listitem"], [data-page-number], [data-page-index], [data-page-id], [data-slide-id], [data-slide-object-id], .punch-filmstrip-item, .punch-filmstrip-thumbnail')||g,K=S.getAttribute("data-page-id")||g.getAttribute("data-page-id")||"",$=S.getAttribute("data-page-index")||g.getAttribute("data-page-index")||"",A=S.getAttribute("data-page-number")||g.getAttribute("data-page-number")||"",B=S.getAttribute("aria-posinset")||g.getAttribute("aria-posinset")||"",R=De(S.getAttribute("aria-label")||g.getAttribute("aria-label")||""),te=(R.match(/(slide|page|diapositive)\s*\d+/i)||[])[0]||"",z=(R.match(/(?:slide|page|diapositive)\s*(\d+)/i)||[])[1]||"",U=(R.match(/(?:^|\D)(\d{1,4})(?:\D|$)/)||[])[1]||"",H=S.getAttribute("data-slide-id")||S.getAttribute("data-slide-object-id")||K||$||A||S.id||"",fe=De(S.innerText||S.textContent||g.innerText||g.textContent||"").slice(0,80),ge=B||A||$||z||U;return(ge?`slide-${ge}`:`${H||te||R||fe||"slide"}::${f+1}`).replace(/\s+/g," ").trim()},Ge=()=>O.map((c,f)=>({key:xe(c,f),index:f})),ce=c=>{const f=F();for(let g=0;g<f.length;g++)if(xe(f[g],g)===c)return f[g];return null},Te=()=>{const c=O[0];return[c?.closest('[id*="filmstrip"]'),c?.closest('[class*="filmstrip"]'),c?.closest('[class*="thumbnail"]'),document.querySelector('[id*="filmstrip"]'),document.querySelector('[class*="filmstrip"]'),document.querySelector('[class*="thumbnail"][class*="panel"]'),document.querySelector('aside [class*="scroll"], aside [class*="list"]')].find(g=>g?g.scrollHeight>g.clientHeight+20:!1)||null},Ee=async()=>{be();const c=Te();if(!c)return;let f=0,g=-1;for(;f<40;){const S=O.length;if(c.scrollTop+c.clientHeight>=c.scrollHeight-4&&S===g)break;g=S,c.scrollTop=Math.min(c.scrollTop+Math.max(120,c.clientHeight-80),c.scrollHeight),await ye(120),be(),f+=1}c.scrollTop=0,await ye(80),be()},ue=async(c=12,f=140)=>{for(let g=0;g<c;g++){if(be(),O.length>0)return!0;await ye(f)}return!1},se=()=>Array.from(I),Ze=()=>{const c=I.size;u.textContent=`Slides sélectionnées: ${c}`},Ne=()=>{try{chrome.storage.local.set({scraperSelectedSlideKeys:Array.from(I)})}catch{}},$e=()=>{O.forEach(c=>{const f=q.get(c);f&&(m==="manual"?c.classList.add("echoparrot-slide-candidate"):c.classList.remove("echoparrot-slide-candidate"),I.has(f)?c.classList.add("echoparrot-slide-selected"):c.classList.remove("echoparrot-slide-selected"))}),Ze()},zt=()=>{D.forEach((c,f)=>{f.removeEventListener("click",c,!0)}),D.clear(),W&&(document.removeEventListener("click",W,!0),W=null),O.forEach(c=>{const f=g=>{const S=g;if(m!=="manual"||S.target instanceof Element&&l.contains(S.target))return;const K=q.get(c);K&&(I.has(K)?I.delete(K):I.add(K),Ne(),$e(),S.preventDefault(),S.stopPropagation())};c.addEventListener("click",f,!0),D.set(c,f)}),W=c=>{if(m!=="manual"||!(c.target instanceof Element))return;const f=c.target;if(l.contains(f)||!!!f.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"]'))return;const K=G(f)||O.find(A=>A===f||A.contains(f)||f.contains(A));if(!K)return;const $=q.get(K);$&&(I.has($)?I.delete($):I.add($),Ne(),$e(),c.preventDefault(),c.stopPropagation())},document.addEventListener("click",W,!0)},be=()=>{O=F(),q.clear(),O.forEach((c,f)=>{q.set(c,xe(c,f))}),zt(),$e()},Je=c=>{m=c,Z.setAttribute("data-mode",c==="automatic"?"active":"inactive"),Q.setAttribute("data-mode",c==="manual"?"active":"inactive"),b.textContent=c==="automatic"?"Extraction automatique: toutes les slides détectées seront extraites.":"Extraction manuelle: clique sur 1 ou plusieurs miniatures pour construire la sélection.",$e()},dt=c=>{c.key==="Escape"&&C(null)},ye=c=>new Promise(f=>setTimeout(f,c)),Rt=()=>{const c='#echoparrot-scrape-overlay, #echoparrot-scrape-panel, nav, header, footer, aside, #filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"], [aria-label*="Miniatures"], [aria-label*="Pellicule"], [aria-label*="Toiles"]',f=window.innerWidth*.16,g=window.innerWidth*.96,S=window.innerHeight*.08,K=window.innerHeight*.92,A=[".sketchy-text-content-text","svg text tspan"].flatMap(B=>Array.from(document.querySelectorAll(B))).filter(B=>B instanceof Element).filter(B=>!B.closest(c)).filter(B=>{const R=B.getBoundingClientRect();return!(R.width<2||R.height<2||R.left<f||R.right>g||R.top<S||R.bottom>K)}).map(B=>Y(B.textContent||"")).filter(B=>B.length>=2).slice(0,240);return A.length===0?"":Y(Array.from(new Set(A)).join(" "))},It=()=>{const c=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"], [class*="filmstrip"] [aria-selected="true"]');if(!c)return"";const f=Math.max(0,O.findIndex(g=>g===c));return xe(c,f)},ut=async(c,f)=>{for(let S=0;S<4;S++){f.click(),await ye(100+S*40);const K=It();if(!K||K===c)return}},pt=()=>{if(M){const g=Rt();return g||""}const f=[".punch-viewer-svgpage text tspan",".punch-viewer-content text tspan",".punch-page-content text tspan",".sketchy-text-content-text",'[aria-label*="Zone de texte"]','[aria-label*="Text box"]'].flatMap(g=>Array.from(document.querySelectorAll(g))).map(g=>Y(g.textContent||"")).filter(g=>g.length>=2).filter(g=>!/^(fichier|édition|affichage|insertion|format|diapositive|outils|extensions|aide|page d'accueil|présentations|liste|grille|zoomer|ajuster)$/i.test(g));return f.length>0?Y(Array.from(new Set(f)).join(" ")):""},Bt=async c=>{const f=[],g=c.slice(0,t),S=m,K=M?55:90,$=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),A=$?xe($,Math.max(0,O.findIndex(z=>z===$))):"",B=(z,U)=>{if(z<0)return;const H=Y(U);!H||H.length<2||f.push(H)},R=m;m="automatic";for(let z=0;z<g.length;z++){const U=g[z];de(z+1,g.length);const H=ce(U);if(!H)continue;await ut(U,H),await ye(K);const fe=pt();if(B(z+1,fe||""),f.length>=t)break}if(m=R,de(0,0,!0),A){const z=ce(A);z&&z.click()}else $&&$ instanceof HTMLElement&&$.click();const te=f.length>0?f.slice(0,t):Ie(F(),t);return{success:!0,texts:te,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:g.length,extractedCount:te.length,usedFallback:te.length===0,selectionMode:S,extractionMode:"slides",extractionStrategy:S==="automatic"?"auto-slide-navigation":"manual-slide-selection-navigation",extractionRoot:"slide-thumbnails",siteType:We(),file_type:"",rag_type:"plugin"}}},Dt=async()=>{const c=[],f=new Set;let g=0;const S=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),K=S?xe(S,Math.max(0,O.findIndex(z=>z===S))):"",$=(z,U)=>{if(z<0)return;const H=Y(U);!H||H.length<2||c.push(H)},A=async()=>{be();const z=Ge();for(let U=0;U<z.length;U++){const{key:H}=z[U];if(f.has(H))continue;const fe=ce(H);if(!fe)continue;f.add(H),de(Math.min(f.size,t),Math.max(f.size,1)),await ut(H,fe),await ye(130),g+=1;const ge=pt();if($(g,ge||""),c.length>=t)return!0}return!1};let B=await A();const R=Te();if(R&&!B){let z=0,U=0,H=f.size;for(;z<60&&!B;){const fe=R.scrollTop+R.clientHeight>=R.scrollHeight-4;if(R.scrollTop=Math.min(R.scrollTop+Math.max(140,R.clientHeight-70),R.scrollHeight),await ye(150),B=await A(),f.size===H?U+=1:(U=0,H=f.size),R.scrollTop+R.clientHeight>=R.scrollHeight-4&&(fe||U>=2))break;z+=1}R.scrollTop=0,await ye(80)}if(de(0,0,!0),K){const z=ce(K);z&&z.click()}else S&&S instanceof HTMLElement&&S.click();const te=c.length>0?c.slice(0,t):Ie(F(),t);return{success:!0,texts:te,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:f.size,extractedCount:te.length,usedFallback:te.length===0,selectionMode:"automatic",extractionMode:"slides",extractionStrategy:"auto-slide-navigation",extractionRoot:"slide-thumbnails",siteType:We(),file_type:"",rag_type:"plugin"}}};Z.addEventListener("click",c=>{c.preventDefault(),c.stopPropagation(),Je("automatic")}),Q.addEventListener("click",c=>{c.preventDefault(),c.stopPropagation(),Je("manual")}),h.addEventListener("click",async c=>{if(c.preventDefault(),c.stopPropagation(),m==="automatic"?await Ee():be(),!await ue(10,120)){de(0,0,!0),alert("Aucune slide détectée sur cette page. Ouvre la barre des miniatures puis réessaie.");return}if(m==="automatic"){C(await Dt());return}const g=se();if(g.length===0){de(0,0,!0),alert("Sélectionne au moins une slide en mode manuel.");return}C(await Bt(g))}),N.addEventListener("click",c=>{c.preventDefault(),c.stopPropagation(),de(0,0,!0),C(null)}),document.addEventListener("keydown",dt,!0),ee=()=>{document.removeEventListener("keydown",dt,!0),E.disconnect(),de(0,0,!0),T&&(window.clearTimeout(T),T=null),D.forEach((c,f)=>{f.removeEventListener("click",c,!0)}),W&&(document.removeEventListener("click",W,!0),W=null),O.forEach(c=>{c.classList.remove("echoparrot-slide-candidate"),c.classList.remove("echoparrot-slide-selected")})},be();const Nt=Te()||document.body;E.observe(Nt,{childList:!0,subtree:!0}),chrome.storage.local.get(["scraperSelectedSlideKeys"],c=>{(Array.isArray(c.scraperSelectedSlideKeys)?c.scraperSelectedSlideKeys.filter(g=>typeof g=="string"):[]).forEach(g=>I.add(g)),$e()}),Je("automatic")})},st=(e,t)=>{try{const n=new URL(e,window.location.origin);return!["http:","https:"].includes(n.protocol)||n.hostname!==t?null:(n.hash="",n.toString())}catch{return null}},wn=(e,t,n)=>{const o=new DOMParser().parseFromString(e,"text/html"),a=Array.from(o.querySelectorAll("a[href]")).map(l=>st(l.getAttribute("href")||"",n)).filter(l=>!!l).filter(l=>!l.includes("/wp-admin")&&!l.includes("/wp-login")).filter(l=>!l.includes("/login")&&!l.includes("/signin")).filter(l=>!l.includes("/account")&&!l.includes("/cart")&&!l.includes("/checkout")).filter(l=>l!==t);return Array.from(new Set(a))},vn=(e,t)=>{const r=new DOMParser().parseFromString(e,"text/html"),o=["main h1, main h2, main h3, main p, main li","article h1, article h2, article h3, article p, article li","h1, h2, h3, p, li"];let s=[];for(const a of o){const l=Array.from(r.querySelectorAll(a));if(l.length>0){s=l;break}}return Ie(s,t).map(a=>Y(a)).filter(a=>a.length>1).slice(0,t)},Cn=async(e,t)=>{const n=new URL(e).origin,r=new URL(e).hostname,o=[`${n}/sitemap.xml`],s=new Set,a=new Set;for(;o.length>0&&a.size<t;){const l=o.shift();if(!s.has(l)){s.add(l);try{const v=await fetch(l,{credentials:"include"});if(!v.ok)continue;const b=await v.text(),p=new DOMParser().parseFromString(b,"application/xml");Array.from(p.querySelectorAll("sitemap > loc")).map(i=>st(i.textContent||"",r)).filter(i=>!!i).forEach(i=>{s.has(i)||o.push(i)}),Array.from(p.querySelectorAll("url > loc")).map(i=>st(i.textContent||"",r)).filter(i=>!!i).forEach(i=>{a.size<t&&a.add(i)})}catch{}}}return Array.from(a)},bt=async(e,t)=>{const n=new URL(e).hostname,r=[e],o=new Set,s=new Set([e]),a=Math.max(30,t*3);for(;r.length>0&&s.size<t&&o.size<a;){const l=r.shift();if(!o.has(l)){o.add(l);try{const v=await fetch(l,{credentials:"include"}),b=(v.headers.get("content-type")||"").toLowerCase();if(!v.ok||!b.includes("text/html"))continue;const u=await v.text();wn(u,l,n).forEach(x=>{s.size<t&&(s.add(x),o.has(x)||r.push(x))})}catch{}}}return Array.from(s).slice(0,t)},En=e=>new Promise(t=>{let n=!1;const r=P=>{n||(n=!0,o.remove(),t(P))},o=document.createElement("div");o.style.cssText=`
            position: fixed;
            inset: 0;
            background: rgba(2, 6, 23, 0.45);
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        `;const s=document.createElement("div");s.style.cssText=`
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
        `;const a=document.createElement("div");a.textContent="Scraping multi-pages",a.style.cssText="font-size: 16px; font-weight: 700; margin-bottom: 6px; color: #fef3c7;";const l=document.createElement("div");l.textContent="Choisis une méthode de découverte puis sélectionne les URLs à extraire.",l.style.cssText="font-size: 12px; color: #bfdbfe; margin-bottom: 10px;";const v=document.createElement("div");v.style.cssText="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px;";const b=document.createElement("select");b.style.cssText="padding: 7px 9px; border-radius: 8px; border: 1px solid #334155; background: #0b1220; color: #e2e8f0;",b.innerHTML='<option value="crawl">Exploration du site</option><option value="sitemap">Depuis sitemap.xml</option>';const u=document.createElement("button");u.textContent="Trouver les pages",u.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); color: #fff; cursor: pointer;",v.appendChild(b),v.appendChild(u);const p=document.createElement("div");p.style.cssText="font-size: 12px; color: #86efac; margin-bottom: 8px;",p.textContent="Aucune découverte lancée.";const x=document.createElement("div");x.style.cssText="max-height: 45vh; overflow: auto; border: 1px solid rgba(148, 163, 184, 0.3); border-radius: 10px; padding: 8px; background: rgba(15, 23, 42, 0.45);";const w=new Set,i=new Set,h=()=>{if(x.innerHTML="",w.size===0){const P=document.createElement("div");P.textContent="Aucune URL détectée.",P.style.cssText="font-size: 12px; color: #94a3b8;",x.appendChild(P);return}Array.from(w).forEach(P=>{const j=document.createElement("label");j.style.cssText="display: flex; gap: 8px; align-items: flex-start; margin-bottom: 6px; cursor: pointer;";const J=document.createElement("input");J.type="checkbox",J.checked=i.has(P),J.addEventListener("change",()=>{J.checked?i.add(P):i.delete(P),p.textContent=`${i.size} URL(s) sélectionnée(s) sur ${w.size}.`});const k=document.createElement("span");k.textContent=P,k.style.cssText="font-size: 12px; line-height: 1.3; color: #e2e8f0; word-break: break-all;",j.appendChild(J),j.appendChild(k),x.appendChild(j)})},d=document.createElement("div");d.style.cssText="display: flex; gap: 8px; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap;";const L=document.createElement("button");L.textContent="Tout sélectionner",L.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #14b8a6 0%, #0d9488 100%); color: #fff; cursor: pointer;",L.addEventListener("click",()=>{w.forEach(P=>i.add(P)),h(),p.textContent=`${i.size} URL(s) sélectionnée(s) sur ${w.size}.`});const N=document.createElement("button");N.textContent="Extraire les pages sélectionnées",N.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #10b981 0%, #059669 100%); color: #fff; cursor: pointer;",N.addEventListener("click",()=>{if(i.size===0){alert("Sélectionne au moins une URL.");return}r({mode:b.value==="crawl"?"crawl":"sitemap",urls:Array.from(i)})});const V=document.createElement("button");V.textContent="Annuler",V.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #64748b 0%, #475569 100%); color: #fff; cursor: pointer;",V.addEventListener("click",()=>r(null)),d.appendChild(L),d.appendChild(N),d.appendChild(V),u.addEventListener("click",async()=>{const P=b.value==="crawl"?"crawl":"sitemap",j=500;u.disabled=!0,p.textContent=P==="sitemap"?"Recherche des URLs via sitemap.xml...":"Exploration du site en cours...";try{let J=P,k=P==="sitemap"?await Cn(e,j):await bt(e,j);P==="sitemap"&&k.length===0&&(p.textContent="Aucune URL dans sitemap.xml, bascule vers exploration du site...",k=await bt(e,j),J="crawl"),w.clear(),i.clear(),k.forEach(M=>{w.add(M)}),h(),p.textContent=k.length>0?`${k.length} URL(s) détectée(s) via ${J==="sitemap"?"sitemap.xml":"exploration"}, 0 sélectionnée.`:"Aucune URL trouvée avec cette méthode."}catch(J){const k=J instanceof Error?J.message:"Erreur inconnue";p.textContent=`Erreur de découverte: ${k}`}finally{u.disabled=!1}}),o.addEventListener("click",P=>{P.target===o&&r(null)}),s.appendChild(a),s.appendChild(l),s.appendChild(v),s.appendChild(p),s.appendChild(x),s.appendChild(d),o.appendChild(s),document.body.appendChild(o),h()}),Sn={title:"",channel:"",views:"",duration:"",uploadDate:"",url:"",videoId:""},kn=[],Tn=15e3;function An(e,t,n){return new Promise((r,o)=>{const s=setTimeout(()=>o(new Error(`${n} timed out after ${t}ms`)),t);e.then(a=>{clearTimeout(s),r(a)},a=>{clearTimeout(s),o(a)})})}async function rt(e,t,n){try{return await An(t(),Tn,e)}catch(r){return console.error(`EchoParrot YouTube extraction failed (${e}):`,r),n}}chrome.runtime.onMessage.addListener((e,t,n)=>{if(e.action==="updateObjectives"&&e.objectives&&(Re=e.objectives,lt(e.objectives)),e.action==="forceBlacklistUpdate"&&(Ye=e.domains,$t(e.isBlacklisted)),e.action==="logCurrentCRM"){const r=ve();return r!=="unknown"?console.log("EchoParrot: CRM détecté après login (depuis content script) =",r):console.log("EchoParrot: aucun CRM spécifique détecté sur cette page"),n({crm:r}),!0}if(e.action==="scrapePageText")return n(it(void 0,e.maxItems)),!0;if(e.action==="youtubeExtractAll")return(async()=>{const[r,o]=await Promise.all([rt("extractMetadata",Ft,Sn),rt("fetchTranscript",Wt,kn)]);n({data:{metadata:r,transcript:o}})})(),!0;if(e.action==="youtubeFetchTranscriptLang"){const r=typeof e.lang=="string"?e.lang:"";return(async()=>{const o=await rt("fetchTranscriptInLanguage",()=>Qt(r),null);n({transcript:o})})(),!0}return!1});document.readyState==="complete"||document.readyState==="interactive"?ot():(document.addEventListener("DOMContentLoaded",ot),window.addEventListener("load",ot));
//# sourceMappingURL=content.js.map

const vt="modulepreload",Ct=function(e){return"/"+e},at={},Et=function(n,s,a){let r=Promise.resolve();if(s&&s.length>0){document.getElementsByTagName("link");const i=document.querySelector("meta[property=csp-nonce]"),t=(i==null?void 0:i.nonce)||(i==null?void 0:i.getAttribute("nonce"));r=Promise.allSettled(s.map(u=>{if(u=Ct(u),u in at)return;at[u]=!0;const l=u.endsWith(".css"),m=l?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${u}"]${m}`))return;const d=document.createElement("link");if(d.rel=l?"stylesheet":vt,l||(d.as="script"),d.crossOrigin="",d.href=u,t&&d.setAttribute("nonce",t),document.head.appendChild(d),l)return new Promise((v,p)=>{d.addEventListener("load",v),d.addEventListener("error",()=>p(new Error(`Unable to preload CSS for ${u}`)))})}))}function b(i){const t=new Event("vite:preloadError",{cancelable:!0});if(t.payload=i,window.dispatchEvent(t),!t.defaultPrevented)throw i}return r.then(i=>{for(const t of i||[])t.status==="rejected"&&b(t.reason);return n().catch(b)})};let Ge=0,de=new Map,Be=null,Oe=[];const St=["app.echoparrot.com"];let je=null,Ue=null,ue=null,De=[];chrome.runtime.sendMessage({action:"contentScriptReady"});const Pe=()=>{try{const e=new URL(window.location.href).hostname;return Oe.concat(St).some(s=>e===s||e.endsWith(`.${s}`))}catch{return!1}},dt=async e=>{const{isCountryFormattingEnabled:n,defaultCountry:s}=await chrome.storage.local.get(["isCountryFormattingEnabled","defaultCountry"]);if(!n||!s)return e;try{const{parsePhoneNumberFromString:a}=await Et(async()=>{const{parsePhoneNumberFromString:b}=await import("./assets/index.js");return{parsePhoneNumberFromString:b}},[]),r=a(e,s);return(r==null?void 0:r.formatInternational())||e}catch{return e}},ut=()=>{document.querySelectorAll(".echoparrot-btn-wrapper").forEach(n=>n.remove());const e=document.getElementById("echoparrot-control-buttons");e&&e.remove(),document.querySelectorAll(".echoparrot-disabled-notice").forEach(n=>n.remove()),document.querySelectorAll(".echoparrot-original").forEach(n=>{n.style.display="",n.classList.remove("echoparrot-original")})},Qe=()=>{if(document.querySelector(".echoparrot-disabled-notice"))return;const n=document.createElement("div");n.className="echoparrot-disabled-notice",n.style.cssText=`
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
    `,n.textContent="EchoParrot: Fonctionnalités désactivées sur ce site",document.body.appendChild(n),setTimeout(()=>n.remove(),3e3)},Se=()=>{try{const e=window.location.hostname.toLowerCase(),n=window.location.href.toLowerCase();return e.includes("contacts.google.com")?"google_contacts":e.includes("hubspot.com")?"hubspot":e.includes("zoho.com")?"zoho":e.includes("pipedrive.com")?"pipedrive":e.includes("copper.com")||e.includes("prosperworks.com")?"copper":e.includes("salesforce.com")||e.includes("lightning.force.com")?"salesforce":e.includes("gorgias.com")?"gorgias":e.includes("close.com")?"close":e.includes("freshsales")||e.includes("freshworks")?"freshsales":e.includes("karlia")?"karlia":e.includes("sellsy")?"sellsy":e.includes("odoo.com")||n.includes("/web?#id=")?"odoo":"unknown"}catch{return"unknown"}},ke=(e,n=[])=>{var v;if(!e||!(e instanceof Element))return"";const s=p=>(p||"").trim().replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").substring(0,120),a=p=>{const h=s(p),C=h.toLowerCase();return!!(!h||C.includes("favicon_url")||C.includes("favicon")&&C.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(h)||h.includes("/*")||h.includes("*/")||["drag_indicator","more_vert"].some(T=>C.includes(T)))},r=p=>{if(!p)return"";const h=s(p.textContent||"");if(h&&!a(h))return h;const C=s(p.getAttribute("aria-label")||"");if(C&&!a(C))return C;const T=s(p.getAttribute("title")||"");return T&&!a(T)?T:""},b=p=>!p||/^\+?[\d\s\-()]+$/.test(p),i=p=>["appeler","modifier","supprimer","envoyer","call","edit","delete","send"].some(h=>p.toLowerCase().includes(h)),t=[...n,"[data-contact-name]",'[aria-label][role="heading"]',"h1, h2, h3",'div[aria-label]:not([aria-label*="Appeler"])',".FnSee, .gJBRpb, .XXcuqd span",'div[data-id="name"]','div[data-leadin-id="ContactName"]','div[role="heading"]','span[dir="auto"]'],l=e.closest('div[role="listitem"], .XXcuqd, .b8HxTd, .o9Yc0d, .z0H2Od, .Rj2Vlf')||document;for(const p of t){const h=l.querySelector(p),C=r(h);if(C&&!a(C)&&!b(C)&&!i(C))return C}let m=e.parentElement;for(let p=0;p<5&&m;p++){const h=r(m);if(h&&!a(h)&&!b(h)&&m.children.length<=3)return h;m=m.parentElement}const d=Array.from(((v=e.parentElement)==null?void 0:v.children)||[]);for(const p of d)if(p!==e){const h=r(p);if(h&&!a(h)&&!b(h))return h}return""},kt=e=>{const n=document.getElementById("echoparrot-power-dialer");if(!n){et(!0),setTimeout(()=>{const a=document.getElementById("dialer-number-input");a&&(a.value=e,a.focus())},100);return}const s=n.querySelector("#dialer-number-input");s&&(s.value=e,s.focus(),s.style.transform="scale(1.05)",setTimeout(()=>{s.style.transform="scale(1)"},200))},At=()=>{ue&&document.removeEventListener("click",ue),ue=e=>{var b,i,t;const n=e.target;if(n.closest("input.echoparrot-checkbox")||n.closest("#echoparrot-control-buttons"))return;const s=n.closest(".echoparrot-btn"),a=n.closest('a[href^="tel:"]'),r=u=>{if(!u)return;const l=u.replace(/[^\d+]/g,"");l.length<5||kt(l)};if(s){e.preventDefault(),e.stopPropagation();const u=s.getAttribute("data-phone")||((i=(b=s.querySelector(".echoparrot-phone-number"))==null?void 0:b.textContent)==null?void 0:i.trim());r(u)}else a&&(e.preventDefault(),e.stopPropagation(),r((t=a.getAttribute("href"))==null?void 0:t.replace("tel:","")))},document.addEventListener("click",ue,!0)},pt=e=>{document.querySelectorAll(".echoparrot-btn").forEach(n=>{n.classList.toggle("echoparrot-overlay",e)})},et=async e=>{var r,b;const n=document.getElementById("echoparrot-power-dialer");console.log("[EchoParrot][Dialer] togglePowerDialer called",{enable:e,exists:!!n,readyState:document.readyState,url:window.location.href});const s=i=>{var u;let t=i;return t?Array.isArray(t==null?void 0:t.goals)?t=t.goals:Array.isArray(t==null?void 0:t.data)?t=t.data:Array.isArray((u=t==null?void 0:t.goals)==null?void 0:u.data)?t=t.goals.data:!Array.isArray(t)&&t&&typeof t=="object"&&(t=Object.values(t).find(m=>Array.isArray(m))||[]):t=[],(t||[]).map(l=>({id:String((l==null?void 0:l.goal_id)||(l==null?void 0:l.id)||(l==null?void 0:l._id)||(l==null?void 0:l.goalId)||"").trim(),name:(l==null?void 0:l.name)||(l==null?void 0:l.goal_name)||""})).filter(l=>l&&l.id)};if((async()=>{try{const i=await chrome.storage.local.get("goals");let t=s(i.goals);if(console.log("[EchoParrot][Dialer] goals from storage",{count:t.length}),t.length===0)try{console.log("[Content] No goals in storage, requesting background to fetch goals"),await chrome.runtime.sendMessage({action:"fetchGoals"});const u=await chrome.storage.local.get("goals");t=s(u.goals),console.log("[EchoParrot][Dialer] goals after fetchGoals",{count:t.length})}catch(u){console.warn("[Content] fetchGoals request failed",u)}De=t,nt(t)}catch(i){console.warn("[Content] Failed loading dialer objectives",i)}})(),e&&!n){console.log("[EchoParrot][Dialer] creating dialer UI");const i=document.createElement("div");i.id="echoparrot-power-dialer",i.style.cssText=`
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
            <div style="display: flex; align-items: center; margin-bottom: 15px; border-bottom: 1px solid #444; padding-bottom: 10px;">
                <img src="${chrome.runtime.getURL("assets/favicon.ico")}" 
                     style="width: 24px; height: 24px; margin-right: 10px; filter: brightness(0) invert(1);">
                <h3 style="margin: 0; font-size: 16px; color: rgb(208, 212, 208);">EchoParrot Dialer</h3>
            </div>
            <div style="margin-bottom: 10px; position: relative;">
                <input type="text" id="dialer-number-input" 
                       style="width: 90%; padding: 10px; background: #3a3a3a; border: none; border-radius: 6px; 
                              color: white; font-size: 20px; font-family: monospace;"
                       placeholder="Composer un numéro">
                <div id="dialer-number-display" style="display: none;"></div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 15px;">
                ${[1,2,3,4,5,6,7,8,9,"*",0,"#"].map(d=>`
                    <button class="dialer-btn" data-number="${d}" style="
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
                        ${d}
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
                ${De.filter(d=>d&&d.id).map(d=>`
                    <option value="${d.id}">${d.name}</option>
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
        `,document.body.appendChild(i),console.log("[EchoParrot][Dialer] dialer appended to body");const t=i.querySelector("#dialer-number-input"),u=i.querySelector("#dialer-number-display");t.addEventListener("input",d=>{const v=d.target.value;u&&(u.textContent=v)}),t.addEventListener("paste",d=>{var p;d.preventDefault();const v=((p=d.clipboardData)==null?void 0:p.getData("text/plain"))||"";t.value+=v.replace(/[^\d+]/g,""),u&&(u.textContent=t.value)}),i.querySelectorAll(".dialer-btn").forEach(d=>{d.addEventListener("click",()=>{t.value+=d.getAttribute("data-number"),u&&(u.textContent=t.value),t.focus()})}),(r=i.querySelector("#dialer-clear"))==null||r.addEventListener("click",()=>{t.value="",u&&(u.textContent=""),t.focus()});const l=d=>{const v=document.getElementById("echoparrot-call-error");v&&v.remove();const p=document.createElement("div");p.id="echoparrot-call-error",p.style.cssText=`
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
    `,p.textContent=d,document.body.appendChild(p),setTimeout(()=>{p.style.opacity="0",setTimeout(()=>p.remove(),300)},5e3)},m=d=>{const v=document.getElementById("echoparrot-call-success");v&&v.remove();const p=document.createElement("div");p.id="echoparrot-call-success",p.style.cssText=`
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
    `,p.textContent=d,document.body.appendChild(p),setTimeout(()=>{p.style.opacity="0",setTimeout(()=>p.remove(),300)},5e3)};(b=i.querySelector("#dialer-call"))==null||b.addEventListener("click",async()=>{var h,C;const d=t.value||(u==null?void 0:u.textContent)||"",v=i.querySelector("#dialer-objective"),p=(v==null?void 0:v.value)||"";if(d){const T=d.replace(/[^\d+]/g,"");if(T.length>=5){if(!p){v.style.border="2px solid #ff5252",setTimeout(()=>{v.style.border="1px solid #555"},2e3);return}try{console.log("[Content] Calling startNewCall (start_new_call) with goalId=",p,"number=",T);const g=await chrome.runtime.sendMessage({action:"startCall",number:T,objective:p}),$=((h=De.find(K=>K.id===p))==null?void 0:h.name)||"";if(console.log("[Content] startNewCall result:",g),g.success){const K=((C=g.data)==null?void 0:C.message)||g.message||"Call started successfully";m(K),await chrome.storage.local.set({lastCall:{number:T,objective:p,objectiveName:$,timestamp:new Date().toISOString(),serverResponse:g.data||null}});const P=i.querySelector("#dialer-call");P&&(P.innerHTML=`
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12L10 17L20 7" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `,P.style.background="#43a047",setTimeout(()=>{P.innerHTML=`
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.487 17.14L16.422 13.645C15.672 13.059 14.471 13.32 14.123 14.192C13.92 14.706 13.246 15.13 12.707 15.028C10.266 14.61 9.37596 13.72 8.96096 11.279C8.85796 10.74 9.27996 10.066 9.79496 9.864C10.666 9.516 10.926 8.315 10.341 7.565L6.85996 3.503C6.28096 2.758 5.11296 2.738 4.35096 3.5L2.90696 4.943C2.03996 5.81 1.81296 7.291 2.81096 8.28C5.75796 11.225 12.773 18.24 15.72 21.188C16.709 22.186 18.19 21.959 19.057 21.092L20.499 19.648C21.262 18.885 21.242 17.717 20.487 17.14Z" fill="white"/>
            </svg>
        `,P.style.background="#4CAF50"},2e3))}else l(`Erreur: ${g.error||"Échec de l'appel"}`)}catch(g){console.error("Erreur lors de l'appel:",g),alert("Une erreur s'est produite lors de l'appel")}}else t.style.color="#ff5252",setTimeout(()=>{t.style.color="#ffffff"},1e3)}})}else!e&&n?(console.log("[EchoParrot][Dialer] hiding existing dialer"),n.style.opacity="0",n.style.transform="translateY(10px)",setTimeout(()=>n.remove(),300)):console.log("[EchoParrot][Dialer] no DOM action",{enable:e,exists:!!n})},Tt=e=>ke(e,["[data-contact-name]",'[aria-label][role="heading"]','div[data-id="name"]','div[data-id="email"] + div',".b8HxTd > div:first-child"]),Lt=e=>ke(e,['[data-selenium-test="profile-name"]','[data-test-id="crm-record-name"]','a[href*="contacts"] span']),Pt=e=>ke(e,[".zd-name",".recordDetailHeader .textOverflowEl",'span[role="heading"]']),Mt=e=>ke(e,[".personName",".detailView .header-title",'a[data-test="person-name"]']),$t=e=>ke(e,[".slds-page-header__title","records-lwc-detail-panel h1",'slot[name="primaryField"]']),qt=e=>{const n=l=>(l||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim(),s=l=>{const m=n(l),d=m.toLowerCase();return!!(!m||d.includes("favicon_url")||d.includes("favicon")&&d.includes("title/*")||/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(m)||m.includes("/*")||m.includes("*/"))},a=l=>/^\+?[\d\s\-()]{6,}$/.test(l),r=l=>/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/.test(l),b=e.closest("tbody tr")||e.closest("tr");if(!b)return ke(e,[]);const i=b.closest("table"),t=Array.from(b.querySelectorAll("td"));if(i&&t.length){const d=Array.from(i.querySelectorAll("thead th")).map(v=>n(v.textContent||"").toLowerCase()).findIndex(v=>v==="nom"||v.includes("nom")||v.includes("name"));if(d>=0&&d<t.length){const v=t[d],p=v.querySelector("a"),h=n((p==null?void 0:p.textContent)||(p==null?void 0:p.getAttribute("title"))||v.getAttribute("title")||v.textContent||"");if(h&&!s(h)&&!r(h)&&!a(h)&&h.length<=80)return h}}const u=Array.from(b.querySelectorAll("a"));for(const l of u){const m=n(l.textContent||l.getAttribute("title")||"");if(m&&!s(m)&&!(r(m)||a(m))&&!(m.length>80))return m}for(const l of t){const m=n(l.textContent||l.getAttribute("title")||"");if(!m||s(m)||r(m)||a(m))continue;const d=m.toLowerCase();if(!["répertoires","repertoires","exporter","importer","modifier","supprimer","actions"].some(v=>d.includes(v))&&!(m.length>80))return m}return ke(e,[])},zt=e=>ke(e,[]),st=(e,n)=>{switch(n){case"google_contacts":return Tt(e);case"hubspot":return Lt(e);case"zoho":return Pt(e);case"pipedrive":return Mt(e);case"salesforce":return $t(e);case"karlia":return qt(e);case"copper":case"gorgias":case"close":case"freshsales":case"sellsy":case"odoo":default:return zt(e)}},ct=async(e,n,s)=>{var d,v;const a=n.replace(/[\s\-()]/g,""),r=a.replace(/[+]/g,"\\$&");if(e.querySelector(".echoparrot-btn-wrapper")||document.getElementById(`echoparrot-btn-${a}`)||e.classList.contains("echoparrot-original"))return;e instanceof HTMLElement&&(e.classList.add("echoparrot-original"),e.style.display="none");const b=document.createElement("div");b.className="echoparrot-btn-wrapper",b.id=`echoparrot-btn-${a}`,b.setAttribute("data-phone",a);let i=s.replace(/drag_indicator/i,"").trim();i=i.replace(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}).*$/i,"$1");const t=i.search(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/i);t>0&&(i=i.substring(0,t).trim()),i=i.replace(/(\+\d[\d\s()-]{5,}).*$/,"").trim(),i=i.split(/\b(Aperçu|Preview|Voir|Voir plus)\b/i)[0].trim(),i=i.replace(/\s{2,}/g," ");const u=`echoparrot-checkbox-${a}`,l=await dt(n);b.innerHTML=`
        <input type="checkbox" id="${u}" class="echoparrot-checkbox" 
               data-phone="${a}" data-name="${i.replace(/"/g,"&quot;")}">
        <label for="${u}" class="echoparrot-btn" data-phone="${a}">
            <span class="echoparrot-btn-content">
                <img src="${chrome.runtime.getURL("assets/favicon.ico")}" class="echoparrot-phone-icon" alt="EchoParrot">
                <span class="echoparrot-phone-number" data-phone="${a}">${l}</span>
            </span>
        </label>
    `;const m=b.querySelector('input[type="checkbox"]');m&&((()=>{var g;const h=m,C=(((g=h.dataset)==null?void 0:g.name)||"").trim()||"Inconnu",T=a;if(de.has(a)){h.checked=!0;const $=de.get(a),K=$!=null&&$.name&&$.name!=="Inconnu"?$.name:C;de.set(T,{phone:a,name:K});return}Be===!0?(h.checked=!0,de.set(T,{phone:a,name:C})):Be===!1&&(h.checked=!1,de.delete(T))})(),m.addEventListener("change",()=>{var T;const h=(((T=m.dataset)==null?void 0:T.name)||"").trim()||"Inconnu",C=a;if(m.checked){const g=de.get(a),$=g!=null&&g.name&&g.name!=="Inconnu"?g.name:h;de.set(C,{phone:a,name:$})}else de.delete(C),Be=null})),(d=e.parentNode)!=null&&d.querySelector(`#echoparrot-btn-${r}`)||(v=e.parentNode)==null||v.insertBefore(b,e)},Me=()=>{if(Pe()){console.log("[EchoParrot] Site blacklisté - fonctionnalités désactivées");return}try{const e=Se();if(e==="unknown")return;const n=document.querySelectorAll('a[href^="tel:"]');if(n.length>0){n.forEach(i=>{var u;const t=((u=i.textContent)==null?void 0:u.trim())||"";if(t){const l=t.replace(/^Appeler\s*\(([^)]+)\)$/,"$1").trim(),m=st(i,e),d=i.parentElement||i;d&&ct(d,l,m)}});return}const s=`
            div[role="cell"]:not(.echoparrot-btn-wrapper),
            td:not(.echoparrot-btn-wrapper),
            [itemprop="telephone"],
            .phone-number,
            span.phone
        `,r=e!=="unknown"?`${s}, ${{google_contacts:'[data-field="phone"], [data-type="phone"]',hubspot:'[data-field="phone"], [data-test-id="phone"]',zoho:'[data-zcqa="phone"]',pipedrive:'[data-test="phone"]',copper:'[data-field="phone"]',salesforce:'lightning-formatted-phone, [data-fieldname="Phone"]',gorgias:'[data-field="phone"]',close:'[data-test="phone-number"]',freshsales:'[data-test="phone"]',karlia:'[data-field="phone"]',sellsy:'[data-field="phone"]',odoo:'[name="phone"], [name="mobile"]'}[e]}`:s;document.querySelectorAll(r).forEach(i=>{const t=i.textContent||"",u=/(\+?\d[\d\s\-()]{7,}\d)/g;(t.match(u)||[]).forEach(m=>{const d=st(i,e);ct(i,m,d)})}),Ge<10&&(Ge++,setTimeout(Me,1e3*Ge))}catch(e){console.error("Erreur dans enhancePhoneNumbers:",e)}},Bt=()=>{const e=new MutationObserver(n=>{Pe()||n.forEach(s=>{s.addedNodes.length>0&&Me()})});return e.observe(document.body,{childList:!0,subtree:!0,attributes:!1,characterData:!1}),e},Dt=()=>{if(Pe()||document.getElementById("echoparrot-control-buttons"))return;const n=Se()!=="unknown",s=document.createElement("div");s.id="echoparrot-control-buttons",s.style.cssText=`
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
`;const r=document.createElement("img");r.src=chrome.runtime.getURL("assets/favicon.ico"),r.alt="EchoParrot Logo",r.style.width="16px",r.style.height="16px",r.style.objectFit="contain";const b=document.createElement("span");b.textContent="Sélectionner tout",a.appendChild(r),a.appendChild(b);const i=`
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
`,t=document.createElement("style");t.textContent=i,document.head.appendChild(t),a.addEventListener("click",async()=>{const E=Se(),A=_=>{const X=a.querySelector("span");X?X.textContent=_:a.textContent=_};if(E==="sellsy"||E==="karlia"){const _=(c,w)=>{if(!c.disabled&&c.checked!==w){try{c.click()}catch{c.checked=w}c.dispatchEvent(new Event("input",{bubbles:!0})),c.dispatchEvent(new Event("change",{bubbles:!0}))}},X=()=>{const c=Array.from(document.querySelectorAll("table tbody tr")),w=c.map(k=>k.querySelector('input[type="checkbox"]')).filter(k=>!!k).filter(k=>!k.classList.contains("echoparrot-checkbox")&&k.offsetParent!==null);return{rows:c,cbs:w}},{rows:V,cbs:J}=X();if(V.length>0&&J.length>0){const c=J.some(F=>!F.checked),w=V[0].closest("table"),k=w==null?void 0:w.querySelector('thead input[type="checkbox"]');k&&k.offsetParent!==null&&!k.classList.contains("echoparrot-checkbox")&&_(k,c);const R=X().cbs;R.some(F=>F.checked!==c)&&R.forEach(F=>_(F,c)),A(c?"Désélectionner tout":"Sélectionner tout");return}}const G=_=>{const X=document.querySelectorAll(".echoparrot-checkbox");return X.forEach(V=>{V.checked=_,V.dispatchEvent(new Event("change",{bubbles:!0}))}),X.length},j=document.querySelectorAll(".echoparrot-checkbox"),re=Array.from(j).some(_=>!_.checked),ee=_=>{_||de.clear(),G(_)};if(j.length>0){Be=re,E==="google_contacts"?ee(re):(re||de.clear(),G(re)),A(re?"Désélectionner tout":"Sélectionner tout");return}const ae=['table input[type="checkbox"]','.contact-list input[type="checkbox"]','.contacts input[type="checkbox"]','[role="list"] input[type="checkbox"]','input[type="checkbox"]'];let M=[];for(const _ of ae){const X=Array.from(document.querySelectorAll(_)).filter(V=>!V.classList.contains("echoparrot-checkbox")&&V.offsetParent!==null);if(X.length){M=X;break}}const N=M.some(_=>!_.checked);M.forEach(_=>{_.checked=N,_.dispatchEvent(new Event("change",{bubbles:!0}))}),A(N?"Désélectionner tout":"Sélectionner tout")});const u=document.createElement("button");u.id="echoparrot-send-selected",u.style.cssText=`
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
      `;const l=document.createElement("img");l.src=chrome.runtime.getURL("assets/favicon.ico"),l.alt="EchoParrot Logo",l.style.width="16px",l.style.height="16px",l.style.objectFit="contain";const m=document.createElement("span");m.textContent="Envoyer les contacts sélectionnés",u.appendChild(l),u.appendChild(m);const d=`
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
      `,v=document.createElement("style");v.textContent=d,document.head.appendChild(v);const p=E=>new Promise(A=>setTimeout(A,E)),h=async()=>{if(Se()!=="google_contacts"||Be!==!0)return;const A=(()=>{const ee=document.querySelector('div[role="listitem"], div[role="row"]');if(ee){let M=ee.parentElement;for(;M;){const N=window.getComputedStyle(M);if((N.overflowY==="auto"||N.overflowY==="scroll")&&M.scrollHeight>M.clientHeight+20)return M;M=M.parentElement}}const ae=Array.from(document.querySelectorAll("div, section, main")).filter(M=>M instanceof HTMLElement).filter(M=>{const N=window.getComputedStyle(M);return(N.overflowY==="auto"||N.overflowY==="scroll")&&M.scrollHeight>M.clientHeight+20}).sort((M,N)=>N.scrollHeight-M.scrollHeight);return ae.length>0?ae[0]:document.scrollingElement||document.documentElement})(),G=A.scrollTop,j=80;let Z=0,re=-1;for(let ee=0;ee<j;ee++){Me(),await p(90);const ae=A.scrollTop,M=Math.max(0,A.scrollHeight-A.clientHeight);if(M<=0||ae>=M-2){if(Z+=1,Z>=2)break}else A.scrollTop=Math.min(M,ae+Math.max(120,Math.floor(A.clientHeight*.85))),A.dispatchEvent(new Event("scroll",{bubbles:!0})),await p(120);if(re===A.scrollTop){if(Z+=1,Z>=4)break}else Z=0;re=A.scrollTop}Me(),await p(90),A.scrollTop=G,A.dispatchEvent(new Event("scroll",{bubbles:!0})),await p(40)};u.addEventListener("click",async()=>{const E=Se(),A=window.location.href;await h();const G=[],j=new Set,Z=(c,w)=>{const k=(c||"").replace(/[^\d+]/g,""),R=(w||"").trim()||"Inconnu";if(!k||k.length<5)return;const W=k;j.has(W)||(j.add(W),G.push({id:`${k}-${btoa(unescape(encodeURIComponent(R))).slice(0,12)}`,name:R,phone:k,timestamp:new Date().toISOString(),groupId:"default",crm:E!=="unknown"?E:void 0,sourceUrl:A}))};Array.from(de.values()).forEach(({phone:c,name:w})=>{Z(c,w)});const re=/(\+?\d[\d\s\-()]{5,}\d)/g,ee=/\+?\d[\d\s\-()]{5,}\d/,ae=/[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/,M=c=>c.replace(/[^\d+]/g,""),N=c=>(c||"").replace(/[\n\r\t]+/g," ").replace(/\s{2,}/g," ").trim().substring(0,80),_=c=>{const w=c.querySelector('input[type="checkbox"]');return w?!!w.checked||w.getAttribute("aria-checked")==="true"||w.getAttribute("data-state")==="checked":c.querySelector('[role="checkbox"][aria-checked="true"]')?!0:c.classList.contains("selected")||c.classList.contains("is-selected")},X=c=>{const w=c.match(re)||[],k=[];for(const W of w){const F=M(W);!F||F.length<5||k.includes(F)||k.push(F)}if(k.length===0)return null;const R=k[0];if(R.length%2===0){const W=R.substring(0,R.length/2);if(W&&W+W===R)return W}return R},V=(c,w)=>{if(!c)return{phone:null,name:""};const k=(w==="karlia"||w==="sellsy"?c.closest("tbody tr")||c.closest("tr"):null)||c.closest('tr, li, div[role="listitem"], .contact-row, .contact-item, [role="row"]')||c;if(!k)return{phone:null,name:""};const R=k.querySelector(".echoparrot-phone-number"),W=(R==null?void 0:R.getAttribute("data-phone"))||(R==null?void 0:R.textContent)||"",F=M(W),B=k.querySelector('a[href^="tel:"]'),oe=M(((B==null?void 0:B.getAttribute("href"))||"").replace(/^tel:/i,"")),ye=N(k.textContent||""),ce=X(ye),$e=F&&F.length>=5?F:oe&&oe.length>=5?oe:ce;let le="";const we=k.querySelector("strong, .name, .contact-name, [data-contact-name], h1, h2, h3");if(we!=null&&we.textContent&&(le=N(we.textContent)),!le&&w==="karlia"){const Ae=Array.from(k.querySelectorAll("a"));for(const pe of Ae){const se=N(pe.textContent||"");if(se&&!ae.test(se)&&!ee.test(se)&&!(se.length>60)){le=se;break}}}if(!le&&k.querySelectorAll){const Ae=Array.from(k.querySelectorAll("td"));for(const pe of Ae){const se=N(pe.textContent||"");if(!se||ae.test(se)||ee.test(se))continue;const Ye=se.toLowerCase();if(!["répertoires","nouveau","client","champs","personnalis","recherche","doublons","corbeille","exporter","importer","actions"].some(Ne=>Ye.includes(Ne))&&!(se.length>60)){le=se;break}}}if(!le){const Ae=(k.textContent||"").split(/\n|\r|\t|\s{2,}|\|/).map(pe=>N(pe)).filter(Boolean);for(const pe of Ae)if(!ae.test(pe)&&!ee.test(pe)&&!(pe.length>60)){le=pe;break}}return{phone:$e,name:le}};if(Array.from(document.querySelectorAll('input[type="checkbox"]')).filter(c=>c.classList.contains("echoparrot-checkbox")||!(c.checked||c.getAttribute("aria-checked")==="true"||c.getAttribute("data-state")==="checked")?!1:!!c.closest('tbody tr, ul li, [role="listitem"]')).forEach(c=>{const{phone:w,name:k}=V(c,E);Z(w||void 0,k||void 0)}),(E==="sellsy"||E==="karlia")&&Array.from(document.querySelectorAll("table tbody tr")).forEach(w=>{if(!_(w))return;const{phone:k,name:R}=V(w,E);Z(k||void 0,R||void 0)}),G.length===0){alert("Aucun numéro sélectionné.");return}try{const c=await chrome.runtime.sendMessage({action:"openPopupAndSaveMultipleContacts",contacts:G});c!=null&&c.success||(console.error("Échec de l'envoi des contacts",c==null?void 0:c.error),alert("Erreur lors de l'envoi des contacts"+(c!=null&&c.error?` : ${c.error}`:"")))}catch(c){console.error("Erreur lors de l'envoi des contacts :",c),alert("Erreur lors de l'envoi des contacts")}});const C=document.createElement("button");C.id="echoparrot-scrape-page",C.style.cssText=`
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
    `;const T=document.createElement("img");T.src=chrome.runtime.getURL("assets/favicon.ico"),T.alt="EchoParrot Logo",T.style.width="16px",T.style.height="16px",T.style.objectFit="contain";const g=document.createElement("span");g.textContent="Scraper la page",C.appendChild(T),C.appendChild(g);const $=`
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
    `,K=document.createElement("style");K.textContent=$,document.head.appendChild(K);const P=async()=>{try{const E=await chrome.storage.local.get(["isLoggedIn","accessToken","token","refreshToken","jwtToken"]);return!!(E!=null&&E.isLoggedIn||E!=null&&E.accessToken||E!=null&&E.token||E!=null&&E.refreshToken||E!=null&&E.jwtToken)}catch{return!1}},Q=async(E=18e4,A=1e3)=>{const G=Date.now();for(;Date.now()-G<E;){if(await P())return!0;await new Promise(j=>setTimeout(j,A))}return!1},ne=async()=>{if(await P())return!0;let E;try{const G=await chrome.runtime.sendMessage({action:"openLoginPopup"});G!=null&&G.success&&typeof G.windowId=="number"&&(E=G.windowId)}catch{}const A=await Q();if(A&&typeof E=="number"){try{await chrome.runtime.sendMessage({action:"closePopupWindow",windowId:E})}catch{}return!0}return A||alert("Connexion EchoParrot requise avant de lancer le scraper."),A};C.addEventListener("click",async()=>{var M,N,_,X,V,J;if(!await ne())return;const A=await _t(300);if(A===null)return;if(!(A!=null&&A.success)){alert("Échec du scraping sur cette page.");return}if(A!=null&&A.multiPageRequest){const c=await Ut(window.location.href);if(!c)return;if(!await P()){alert("Connexion EchoParrot requise avant le scraping multi-pages.");return}const k=[];let R=0;for(const F of c.urls)try{const B=await fetch(F,{credentials:"include"}),oe=(B.headers.get("content-type")||"").toLowerCase();if(!B.ok||!oe.includes("text/html"))continue;const ye=await B.text(),ce=It(ye,120);if(ce.length===0)continue;R+=1,k.push(`URL: ${F}
${ce.join(`
`)}`)}catch{}if(k.length===0){alert("Aucun contenu exploitable trouvé sur les pages sélectionnées.");return}const W=k.join(`

-----

`);try{const F={name:`Scraping multi-pages (${c.mode}) - ${window.location.hostname}`,file:window.location.origin,file_type:"text/plain",rag_type:"plugin",file_content_text:W},B=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:F});if(!(B!=null&&B.success)){const $e=B!=null&&B.error?` (${B.error})`:"";alert(`Extraction multi-pages terminée (${R}/${c.urls.length}), mais l'envoi a échoué${$e}.`);return}const oe=((M=B==null?void 0:B.data)==null?void 0:M.rag_id)||((_=(N=B==null?void 0:B.data)==null?void 0:N.data)==null?void 0:_.rag_id)||"",ye=B!=null&&B.status?`HTTP ${B.status}`:"HTTP ?",ce=oe?` | rag_id: ${oe}`:"";alert(`✅ Extraction multi-pages envoyée (${R}/${c.urls.length}) - ${ye}${ce}`)}catch(F){const B=F instanceof Error?F.message:"Erreur inconnue";alert(`Extraction multi-pages terminée (${R}/${c.urls.length}), mais l'envoi a échoué (${B}).`)}return}const G=Array.isArray(A.texts)?A.texts.map(c=>String(c??"")):[],j=(A==null?void 0:A.metadata)||{},Z=G;try{console.group("[EchoParrot][Scraper] Résultat extraction"),console.log("URL:",j.url||window.location.href),console.log("Titre:",j.title||document.title),console.log("Mode de sélection:",j.selectionMode||"fallback"),console.log("Type de site:",j.siteType||"generic"),console.log("Stratégie extraction:",j.extractionStrategy||j.extractionMode||"unknown"),console.log("Racine extraction:",j.extractionRoot||"unknown"),console.log("Logique d'extraction:",j.usedFallback?"Extraction adaptative de la page":"Extraction via sélection visuelle"),console.log("Éléments ciblés trouvés:",j.matchedElements??0),console.log("Nombre de textes extraits:",j.extractedCount??Z.length),console.log("Textes extraits:",Z),console.groupEnd()}catch{}if(Z.length===0){console.log("[EchoParrot][Scraper] Aucun texte trouvé.");return}const re=Z.map(c=>String(c??"").replace(/\s+/g," ").trim()),ee=`[
${re.map(c=>`  ${JSON.stringify(c)}`).join(`,
`)}
]`;try{await navigator.clipboard.writeText(ee),console.log(`[EchoParrot][Scraper] ${re.length} texte(s) copiés dans le presse-papiers.`)}catch{console.log("[EchoParrot][Scraper] Copie automatique impossible sur ce site.")}if(!await P()){console.log(`Extraction terminée (${re.length} texte(s)). Mode test sans connexion: données copiées localement.`);return}try{const c={name:j.title||document.title||"Scraped Content",file:j.file||j.url||window.location.href,file_type:"text/plain",rag_type:"plugin",file_content_text:ee};console.group("[EchoParrot][Scraper][API] Envoi vers EchoParrot"),console.log("Endpoint action:","saveScrapedContentToRag"),console.log("Payload meta:",{name:c.name,file:c.file,file_type:c.file_type,rag_type:c.rag_type,file_content_text:c.file_content_text});const w=await chrome.runtime.sendMessage({action:"saveScrapedContentToRag",payload:c});if(console.log("Réponse API:",w),console.groupEnd(),!(w!=null&&w.success)){const F=w!=null&&w.error?` (${w.error})`:"";alert(`Extraction terminée (${Z.length} texte(s)), mais l'envoi vers EchoParrot a échoué${F}.`);return}const k=((X=w==null?void 0:w.data)==null?void 0:X.rag_id)||((J=(V=w==null?void 0:w.data)==null?void 0:V.data)==null?void 0:J.rag_id)||"",R=w!=null&&w.status?`HTTP ${w.status}`:"HTTP ?",W=k?` | rag_id: ${k}`:"";alert(`✅ Extraction envoyée vers EchoParrot (${Z.length} texte(s)) - ${R}${W}`)}catch(c){const w=c instanceof Error?c.message:"Erreur inconnue";console.error("[EchoParrot][Scraper][API] Exception envoi RAG:",c),alert(`Extraction terminée (${Z.length} texte(s)), mais l'envoi vers EchoParrot a échoué (${w}).`);return}}),n?(s.appendChild(a),s.appendChild(u)):s.appendChild(C),document.body.appendChild(s)},tt=async()=>{const e=await chrome.storage.local.get(["isClick2CallEnabled","isNumberOverlayEnabled"]),n=e.isClick2CallEnabled??!0;console.log("[EchoParrot][Init] toggleFeatures",{click2CallEnabled:n,numberOverlayEnabled:!!e.isNumberOverlayEnabled}),n?At():ue&&(document.removeEventListener("click",ue),ue=null),et(!0),pt(!!e.isNumberOverlayEnabled)},mt=async()=>{if(console.log("[EchoParrot][Init] initializeEchoParrot start",{url:window.location.href}),Pe()){console.log("[EchoParrot][Init] blocked by blacklist"),Qe();return}ut(),de.clear();const e=Se(),n=e!=="unknown";if(console.log("[EchoParrot][Init] crm detection",{currentCRM:e,isCrmPage:n}),je=Bt(),Dt(),n){console.log("[EchoParrot][Init] CRM page init flow"),Me(),await tt(),Ue=window.setInterval(()=>{Me()},5e3);return}ue&&(document.removeEventListener("click",ue),ue=null),et(!1)},Ht=()=>{je&&(je.disconnect(),je=null),Ue&&(clearInterval(Ue),Ue=null),ue&&(document.removeEventListener("click",ue),ue=null),ut(),de.clear()},ht=e=>{e?(Ht(),Qe()):mt()},Xe=async()=>{const{blacklistedWebsites:e=[]}=await chrome.storage.local.get("blacklistedWebsites");if(console.log("[EchoParrot][Init] init called",{blacklistedCount:(e||[]).length,url:window.location.href}),Oe=e.map(n=>{try{return new URL(n).hostname}catch{return""}}).filter(n=>n!==""),chrome.storage.onChanged.addListener(async n=>{if("isClick2CallEnabled"in n&&await tt(),"isNumberOverlayEnabled"in n&&pt(!!n.isNumberOverlayEnabled.newValue),"goals"in n){const a=(n.goals.newValue||[]||[]).map(r=>({id:String((r==null?void 0:r.id)??(r==null?void 0:r.goal_id)??(r==null?void 0:r.goalId)??""),name:String((r==null?void 0:r.name)??(r==null?void 0:r.goal_name)??(r==null?void 0:r.goalName)??"")})).filter(r=>r&&r.id&&r.name);De=a,nt(a)}"blacklistedWebsites"in n&&(Oe=(n.blacklistedWebsites.newValue||[]).map(a=>{try{return new URL(a).hostname}catch{return""}}).filter(a=>a!==""),ht(Pe())),("defaultCountry"in n||"isCountryFormattingEnabled"in n)&&document.querySelectorAll(".echoparrot-phone-number").forEach(async s=>{const a=s.getAttribute("data-phone");a&&(s.textContent=await dt(a))})}),Pe())Qe();else{const n=Se();n!=="unknown"?console.log("[EchoParrot] CRM détecté au chargement :",n):console.log("[EchoParrot] CRM inconnu — mode all-url actif"),mt()}};function nt(e){const n=document.getElementById("echoparrot-power-dialer");if(!n)return;const s=n.querySelector("#dialer-objective");if(s){const a=s.value;s.innerHTML=`
      <option value="">Objectif</option>
      ${e.map(r=>`
        <option value="${r.id}" ${r.id===a?"selected":""}>
          ${r.name}
        </option>
      `).join("")}
    `}}const O=e=>e.replace(/\s+/g," ").trim(),Re=e=>{if(!(e instanceof HTMLElement))return!0;const n=window.getComputedStyle(e);return!(n.display==="none"||n.visibility==="hidden"||n.opacity==="0")},He=(e,n)=>{const s=new Set;for(const a of e){if(!Re(a))continue;const r=O(a.textContent||"");if(r&&!(r.length<2)&&(s.add(r),s.size>=n))break}return Array.from(s)},Ke=()=>{const e=window.location.hostname.toLowerCase();return e.includes("mail.google.com")?"gmail":e.includes("canva.com")?"canva":"generic"},Rt=e=>{const n=[],s=C=>{const T=O(C||"");!T||T.length<2||n.includes(T)||n.push(T)},a=document.querySelector('h2.hP, h2[data-thread-perm-id], [role="main"] h2');s((a==null?void 0:a.textContent)||"");const r=document.querySelector(".go .gD, .gD[email], span[email][name]"),b=O((r==null?void 0:r.getAttribute("name"))||(r==null?void 0:r.textContent)||""),i=O((r==null?void 0:r.getAttribute("email"))||"");(b||i)&&s(i?`${b} <${i}>`:b);const t=document.querySelector('span.g3, [role="main"] .g3');s((t==null?void 0:t.getAttribute("title"))||(t==null?void 0:t.textContent)||"");const u=document.querySelector('.a3s.aiL, .ii.gt .a3s, [role="listitem"] .a3s'),l=u==null?void 0:u.querySelector(".gmail_quote, blockquote"),m=O((l==null?void 0:l.innerText)||(l==null?void 0:l.textContent)||""),d=O((u==null?void 0:u.innerText)||(u==null?void 0:u.textContent)||""),p=(m&&d.includes(m)?O(d.replace(m,"")):d).split(new RegExp("\\n{2,}|(?<=\\.)\\s{2,}")).map(C=>O(C)).filter(C=>C.length>=20).filter(C=>!/^(répondre|transférer|se désabonner)$/i.test(C));p.slice(0,Math.max(1,e-4)).forEach(s);const h=[...p].reverse().find(C=>/(^|\b)(regards|best|thanks|cordialement|sincerely|team)(\b|,)/i.test(C));return s(h||""),s(m),{texts:n.slice(0,e),strategy:"gmail-structured",rootHint:u?"gmail-body":"gmail-main"}},Nt=e=>{var T;const n=g=>{const $=g.split(/\s+/).filter(Boolean);return!!(g.length<12&&$.length<3||/^(recherche|tabulation|aide|help|menu|labels?|libellés|français|us international|paramétrage des outils de saisie)$/i.test(g))},s=["nav","header","footer","aside",'[role="navigation"]','[role="banner"]','[role="contentinfo"]','[role="complementary"]','[role="tablist"]','[role="menu"]','[role="menubar"]','[role="toolbar"]','[role="dialog"]'].join(", "),a="h1, h2, h3, h4, h5, h6, p, li, blockquote, pre";if(Ke()==="gmail"){const g=Rt(e);if(g.texts.length>0)return g}const b=g=>{const $=O(g.innerText||g.textContent||"");if(!$)return 1;const K=Array.from(g.querySelectorAll("a")),P=O(K.map(Q=>Q.textContent||"").join(" "));return Math.min(1,P.length/Math.max($.length,1))},i=g=>{const $=O(g.innerText||g.textContent||"");if($.length<80)return-1e3;const K=g.querySelectorAll("p").length,P=g.querySelectorAll("h1, h2, h3").length,Q=g.querySelectorAll("li").length,ne=b(g),E=g.closest(s)?400:0;return Math.min(2500,$.length)+K*90+P*60+Q*15-ne*900-E},t=["main","article",'[role="main"]',".a3s.aiL",".ii.gt",".adn.ads",'[class*="content"]','[class*="article"]','[class*="post"]'],u=Array.from(new Set(t.flatMap(g=>Array.from(document.querySelectorAll(g))))).filter(g=>!(g instanceof HTMLElement)||!Re(g)||g.closest(s)?!1:O(g.innerText||g.textContent||"").length>=80);let l=null,m="fallback-global";u.length>0&&(l=u.sort((g,$)=>i($)-i(g))[0]||null,m="main-area-priority"),l||(l=Array.from(document.querySelectorAll("main, article, section, div")).filter($=>Re($)&&!$.closest(s)).slice(0,800).sort(($,K)=>i(K)-i($))[0]||null,l&&(m="scored-container"));const d=l||document.body,v=Array.from(d.querySelectorAll(a)).filter(g=>!(g.closest(s)||b(g)>.75)),h=He(v,e*3).filter(g=>!n(g)).filter((g,$,K)=>!K.some(P=>P!==g&&g.length>P.length+40&&g.includes(P))).slice(0,e);if(h.length>0)return{texts:h,strategy:m,rootHint:d===document.body?"body":d.tagName.toLowerCase()};const C=O(((T=document.body)==null?void 0:T.innerText)||"");return{texts:C.length>=2?[C]:[],strategy:"fallback-global",rootHint:"body"}},Ze=(e,n)=>{const s=typeof n=="number"&&Number.isFinite(n)?Math.max(1,Math.min(1e3,Math.floor(n))):200,a=Nt(s),r=(a==null?void 0:a.texts)||[];return{success:!0,texts:r,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:r.length,extractedCount:r.length,usedFallback:!0,extractionMode:"full-page-structured",extractionStrategy:(a==null?void 0:a.strategy)||"fallback-global",extractionRoot:(a==null?void 0:a.rootHint)||"body",siteType:Ke(),file_type:"",rag_type:"plugin"}}},_t=e=>{const n=Number.isFinite(e)?Math.max(1,Math.min(1e3,Math.floor(e))):200;return new Promise(s=>{let a=!1;const r=document.createElement("style");r.id="echoparrot-scrape-selector-style",r.textContent=`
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
        `,document.head.appendChild(r);const b=document.createElement("div");b.id="echoparrot-scrape-overlay",b.style.cssText=`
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
        `,b.appendChild(i);const t=document.createElement("div");t.id="echoparrot-scrape-panel",t.style.cssText=`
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
        `;const u=document.createElement("div");u.textContent="Mode sélection visuelle",u.style.cssText="font-weight: 700; margin-bottom: 8px; font-size: 14px; color: #fef3c7; text-shadow: 0 1px 0 rgba(0,0,0,.35);";const l=document.createElement("div");l.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",l.style.cssText="font-size: 12px; line-height: 1.4; color: #bfdbfe; margin-bottom: 10px;";const m=document.createElement("div");m.className="echoparrot-section",m.style.cssText="font-size: 12px; margin-bottom: 10px; color: #86efac;",m.textContent="Éléments sélectionnés: 0";const d=document.createElement("div");d.style.cssText="display: flex; flex-direction: column; gap: 8px;";const v=document.createElement("div");v.className="echoparrot-section";const p=document.createElement("div");p.className="echoparrot-card-title",p.textContent="Page unique";const h=document.createElement("div");h.className="echoparrot-btn-row";const C=document.createElement("button");C.textContent="Extraire",C.style.cssText=`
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
        `;const T=document.createElement("button");T.textContent="Page complète",T.style.cssText=`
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
        `;const g=document.createElement("button");g.textContent="Multi-pages",g.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(14, 165, 233, .35);
        `;const $=document.createElement("button");$.textContent="Annuler",$.style.cssText=`
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #64748b 0%, #475569 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(71, 85, 105, .35);
        `;const K=document.createElement("div");K.className="echoparrot-section";const P=document.createElement("div");P.className="echoparrot-card-title",P.textContent="Options";const Q=document.createElement("div");Q.style.cssText="display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 8px;",h.appendChild(C),h.appendChild(T),v.appendChild(p),v.appendChild(h),Q.appendChild(g),Q.appendChild($),K.appendChild(P),K.appendChild(Q),d.appendChild(v),d.appendChild(K),t.appendChild(u),t.appendChild(l),t.appendChild(m),t.appendChild(d),b.appendChild(t),document.body.appendChild(b);const ne=["[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]",".punch-filmstrip-thumbnail",'[data-testid*="page-thumbnail"]','[data-testid*="thumbnail-page"]','[data-testid*="thumbnail"]','[data-testid*="page"]',"[data-page-number]","[aria-posinset]",'[class*="slide-thumbnail"]','[class*="thumbnail"][class*="slide"]','[class*="page-thumbnail"]','[aria-label*="Page "]','[aria-label*="page "]'],A=window.location.hostname.toLowerCase().includes("canva.com"),G=A,j=()=>{const o=new Set,f=q=>{if(!(q instanceof HTMLElement))return null;const H=q.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail')||q.closest('[role="option"], [role="listitem"], .punch-filmstrip-thumbnail')||q;return H instanceof HTMLElement?H:null},x=['#filmstrip [role="option"]','#filmstrip [role="listitem"]','#filmstrip [role="button"]',"#filmstrip [aria-posinset]","#filmstrip [aria-setsize]","#filmstrip .punch-filmstrip-item","#filmstrip .punch-filmstrip-thumbnail",'[aria-label*="Pellicule"] [role="option"]','[aria-label*="Pellicule"] [role="listitem"]','[aria-label*="Pellicule"] [role="button"]','[aria-label*="Pellicule"] [aria-posinset]','[aria-label*="Pellicule"] [aria-setsize]','[aria-label*="Miniatures"] [role="option"]','[aria-label*="Miniatures"] [role="listitem"]','[aria-label*="Miniatures"] [role="button"]','[aria-label*="Miniatures"] [aria-posinset]','[aria-label*="miniatures"] [role="option"]','[aria-label*="miniatures"] [role="listitem"]','[aria-label*="miniatures"] [role="button"]','[aria-label*="miniatures"] [aria-posinset]','[id*="filmstrip"] [role="option"]','[id*="filmstrip"] [role="listitem"]','[id*="filmstrip"] [role="button"]','[id*="filmstrip"] [aria-posinset]','[id*="filmstrip"] [aria-setsize]','[id*="filmstrip"] .punch-filmstrip-item','[id*="filmstrip"] .punch-filmstrip-thumbnail','[class*="filmstrip"] [role="option"]','[class*="filmstrip"] [role="listitem"]','[class*="filmstrip"] [role="button"]','[class*="filmstrip"] [aria-posinset]','[class*="filmstrip"] [aria-setsize]','[class*="filmstrip"] [class*="item"]','[class*="filmstrip"] [class*="thumbnail"]','[class*="pages"] [role="button"][aria-label*="Page"]','[class*="pages"] [class*="thumbnail"]','[aria-label*="Filmstrip"] [role="option"]','[aria-label*="Filmstrip"] [role="listitem"]','[aria-label*="Filmstrip"] [role="button"]','[aria-label*="Filmstrip"] [aria-posinset]','[aria-label*="Filmstrip"] [aria-setsize]',"[data-slide-id]","[data-slide-object-id]","[data-page-id]","[data-page-index]","[data-page-number]",'[aria-label*="Slide "]','[aria-label*="slide "]','[aria-label*="Diapositive "]','[aria-label*="Page "]'];return[...ne,...x].flatMap(q=>Array.from(document.querySelectorAll(q))).forEach(q=>{if(!(q instanceof HTMLElement))return;let L=f(q);if(L instanceof HTMLElement){const U=L.getBoundingClientRect();if(U.width<16||U.height<10){const I=L.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]')||q.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]');I instanceof HTMLElement&&(L=I)}}if(!(L instanceof HTMLElement)||!Re(L))return;const H=L.getBoundingClientRect();if(H.width<16||H.height<10)return;const D=O(L.innerText||L.textContent||""),te=O(L.getAttribute("aria-label")||""),z=[L.getAttribute("data-slide-id"),L.getAttribute("data-slide-object-id"),L.getAttribute("data-page-id"),L.getAttribute("data-page-number"),L.getAttribute("data-page-index"),L.getAttribute("data-testid"),L.getAttribute("aria-posinset")].some(U=>!!U);!G&&!D&&!te&&!z||A&&!te&&!z&&H.width<24||o.add(L)}),Array.from(o).sort((q,L)=>{const H=Number(q.getAttribute("aria-posinset")||0),D=Number(L.getAttribute("aria-posinset")||0);if(H&&D&&H!==D)return H-D;const te=Number(q.getAttribute("data-page-number")||q.getAttribute("data-page-index")||0),z=Number(L.getAttribute("data-page-number")||L.getAttribute("data-page-index")||0);if(te&&z&&te!==z)return te-z;const U=q.getBoundingClientRect(),I=L.getBoundingClientRect();return Math.abs(U.top-I.top)>2?U.top-I.top:U.left-I.left})},Z=o=>{const f=o.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail, [class*="filmstrip"] [class*="thumbnail"], [class*="pages"] [role="button"][aria-label*="Page"]');if(!(f instanceof HTMLElement))return null;const x=f.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"]')||f;return x instanceof HTMLElement?x:f},re=G;let ee=()=>{};const ae=()=>{ee(),b.remove(),r.remove()},M=o=>{a||(a=!0,ae(),s(o))};if(g.addEventListener("click",()=>{M({success:!0,multiPageRequest:!0,metadata:{selectionMode:"multi"}})}),!re){const o=new Set,f="p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, div",x="nav, header, footer, aside";let S=null,Y=!1,q=!1;l.textContent="Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.",m.textContent="Éléments sélectionnés: 0";const L=()=>{m.textContent=`Éléments sélectionnés: ${o.size}`},H=()=>{o.forEach(y=>y.classList.remove("echoparrot-scrape-selected")),o.clear(),L()},D=y=>{if(y.closest(x)||!Re(y)||O(y.textContent||"").length<2)return!1;const ie=y.getBoundingClientRect(),Ee=Math.max(1,window.innerWidth*window.innerHeight);return!(Math.max(1,ie.width*ie.height)/Ee>.55)},te=y=>{var be;if(!(y instanceof Element)||t.contains(y))return null;const me=[];let ie=y;for(;ie&&ie!==document.body;)ie.matches(f)&&D(ie)&&me.push(ie),ie=ie.parentElement;return me.length===0?null:((be=me.map(ge=>{const Te=O(ge.textContent||""),Fe=ge.getBoundingClientRect(),ze=Math.max(1,Fe.width*Fe.height),We=ge.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, td, th, div").length,he=ze+Te.length*3+We*80;return{candidate:ge,score:he,textLength:Te.length}}).filter(ge=>ge.textLength<=6e3).sort((ge,Te)=>ge.score-Te.score)[0])==null?void 0:be.candidate)||null},z=y=>{o.has(y)?(o.delete(y),y.classList.remove("echoparrot-scrape-selected")):(o.add(y),y.classList.add("echoparrot-scrape-selected")),L()},U=y=>{y.button===0&&(y.target instanceof Element&&t.contains(y.target)||(S={x:y.clientX,y:y.clientY},Y=!1,i.style.display="block",i.style.left=`${y.clientX}px`,i.style.top=`${y.clientY}px`,i.style.width="0px",i.style.height="0px",y.preventDefault(),y.stopPropagation()))},I=y=>{if(!S)return;const me=Math.min(S.x,y.clientX),ie=Math.min(S.y,y.clientY),Ee=Math.abs(y.clientX-S.x),be=Math.abs(y.clientY-S.y);(Ee>12||be>12)&&(Y=!0),i.style.left=`${me}px`,i.style.top=`${ie}px`,i.style.width=`${Ee}px`,i.style.height=`${be}px`,y.preventDefault(),y.stopPropagation()},fe=y=>{if(!S)return;const me=Math.min(S.x,y.clientX),ie=Math.min(S.y,y.clientY),Ee=Math.max(S.x,y.clientX),be=Math.max(S.y,y.clientY),ge=Ee-me,Te=be-ie;if(Y&&ge>=20&&Te>=20){const Fe=Array.from(document.querySelectorAll(f)),ze=[];Fe.forEach(he=>{if(!D(he))return;const Le=he.getBoundingClientRect();Le.right<me||Le.left>Ee||Le.bottom<ie||Le.top>be||ze.push(he)});const We=ze.filter(he=>{const Le=O(he.textContent||"");return!ze.some(Ie=>Ie===he||!Ie.contains(he)?!1:O(Ie.textContent||"").length>Le.length+40)});y.ctrlKey||y.metaKey||y.shiftKey||H(),We.forEach(he=>{o.add(he),he.classList.add("echoparrot-scrape-selected")}),L(),q=!0,setTimeout(()=>{q=!1},0)}S=null,Y=!1,i.style.display="none",y.preventDefault(),y.stopPropagation()},xe=y=>{if(y.target instanceof Element&&t.contains(y.target))return;if(q){y.preventDefault(),y.stopPropagation();return}const me=te(y.target);me&&(y.ctrlKey||y.metaKey||y.shiftKey||H(),z(me),y.preventDefault(),y.stopPropagation())},_e=y=>{y.key==="Escape"&&M(null)};C.addEventListener("click",()=>{if(o.size===0){M(Ze([],n));return}const y=He(Array.from(o),n);M({success:!0,texts:y,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:o.size,extractedCount:y.length,usedFallback:!1,selectionMode:"visual",file_type:"",rag_type:"plugin"}})}),T.addEventListener("click",()=>{M(Ze([],n))}),$.addEventListener("click",()=>{M(null)}),document.addEventListener("mousedown",U,!0),document.addEventListener("mousemove",I,!0),document.addEventListener("mouseup",fe,!0),document.addEventListener("click",xe,!0),document.addEventListener("keydown",_e,!0),ee=()=>{document.removeEventListener("mousedown",U,!0),document.removeEventListener("mousemove",I,!0),document.removeEventListener("mouseup",fe,!0),document.removeEventListener("click",xe,!0),document.removeEventListener("keydown",_e,!0),o.forEach(y=>y.classList.remove("echoparrot-scrape-selected"))};return}const N=new Set,_=new Map,X=new Map;let V=null,J=[],c="automatic",w=null;const k=new MutationObserver(()=>{w&&window.clearTimeout(w),w=window.setTimeout(()=>{ve()},120)}),R=document.createElement("div");R.style.cssText="display: flex; gap: 8px; margin-bottom: 10px;";const W=document.createElement("button");W.textContent="Mode automatique",W.style.cssText=`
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
        `;const F=document.createElement("button");F.textContent="Mode manuel",F.style.cssText=`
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
        `,R.appendChild(W),R.appendChild(F),t.insertBefore(R,m),l.textContent="Mode automatique: détecte toutes les slides. Mode manuel: clique sur les miniatures pour sélectionner plusieurs slides.",m.textContent="Slides sélectionnées: 0";const B=document.createElement("div");B.className="echoparrot-section",B.style.cssText="font-size: 12px; margin-bottom: 10px; color: #93c5fd; display: none; border-left: 3px solid #38bdf8;",B.textContent="Slide 0/0 en cours d'extraction",t.insertBefore(B,d),T.remove();const oe=(o,f,x=!1)=>{if(x||f<=0){B.style.display="none";return}B.style.display="block",B.textContent=`Slide ${o}/${f} en cours d'extraction`},ye=o=>O(o).replace(/\b(selected|sélectionnée|sélectionné)\b/gi,"").replace(/\s+/g," ").trim(),ce=(o,f)=>{const x=o,S=x.closest('[aria-posinset], [role="option"], [role="listitem"], [data-page-number], [data-page-index], [data-page-id], [data-slide-id], [data-slide-object-id], .punch-filmstrip-item, .punch-filmstrip-thumbnail')||x,Y=S.getAttribute("data-page-id")||x.getAttribute("data-page-id")||"",q=S.getAttribute("data-page-index")||x.getAttribute("data-page-index")||"",L=S.getAttribute("data-page-number")||x.getAttribute("data-page-number")||"",H=S.getAttribute("aria-posinset")||x.getAttribute("aria-posinset")||"",D=ye(S.getAttribute("aria-label")||x.getAttribute("aria-label")||""),te=(D.match(/(slide|page|diapositive)\s*\d+/i)||[])[0]||"",z=(D.match(/(?:slide|page|diapositive)\s*(\d+)/i)||[])[1]||"",U=(D.match(/(?:^|\D)(\d{1,4})(?:\D|$)/)||[])[1]||"",I=S.getAttribute("data-slide-id")||S.getAttribute("data-slide-object-id")||Y||q||L||S.id||"",fe=ye(S.innerText||S.textContent||x.innerText||x.textContent||"").slice(0,80),xe=H||L||q||z||U;return(xe?`slide-${xe}`:`${I||te||D||fe||"slide"}::${f+1}`).replace(/\s+/g," ").trim()},$e=()=>J.map((o,f)=>({key:ce(o,f),index:f})),le=o=>{const f=j();for(let x=0;x<f.length;x++)if(ce(f[x],x)===o)return f[x];return null},we=()=>{const o=J[0];return[o==null?void 0:o.closest('[id*="filmstrip"]'),o==null?void 0:o.closest('[class*="filmstrip"]'),o==null?void 0:o.closest('[class*="thumbnail"]'),document.querySelector('[id*="filmstrip"]'),document.querySelector('[class*="filmstrip"]'),document.querySelector('[class*="thumbnail"][class*="panel"]'),document.querySelector('aside [class*="scroll"], aside [class*="list"]')].find(x=>x?x.scrollHeight>x.clientHeight+20:!1)||null},Ae=async()=>{ve();const o=we();if(!o)return;let f=0,x=-1;for(;f<40;){const S=J.length;if(o.scrollTop+o.clientHeight>=o.scrollHeight-4&&S===x)break;x=S,o.scrollTop=Math.min(o.scrollTop+Math.max(120,o.clientHeight-80),o.scrollHeight),await Ce(120),ve(),f+=1}o.scrollTop=0,await Ce(80),ve()},pe=async(o=12,f=140)=>{for(let x=0;x<o;x++){if(ve(),J.length>0)return!0;await Ce(f)}return!1},se=()=>Array.from(N),Ye=()=>{const o=N.size;m.textContent=`Slides sélectionnées: ${o}`},Ne=()=>{try{chrome.storage.local.set({scraperSelectedSlideKeys:Array.from(N)})}catch{}},qe=()=>{J.forEach(o=>{const f=_.get(o);f&&(c==="manual"?o.classList.add("echoparrot-slide-candidate"):o.classList.remove("echoparrot-slide-candidate"),N.has(f)?o.classList.add("echoparrot-slide-selected"):o.classList.remove("echoparrot-slide-selected"))}),Ye()},ft=()=>{X.forEach((o,f)=>{f.removeEventListener("click",o,!0)}),X.clear(),V&&(document.removeEventListener("click",V,!0),V=null),J.forEach(o=>{const f=x=>{const S=x;if(c!=="manual"||S.target instanceof Element&&t.contains(S.target))return;const Y=_.get(o);Y&&(N.has(Y)?N.delete(Y):N.add(Y),Ne(),qe(),S.preventDefault(),S.stopPropagation())};o.addEventListener("click",f,!0),X.set(o,f)}),V=o=>{if(c!=="manual"||!(o.target instanceof Element))return;const f=o.target;if(t.contains(f)||!!!f.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"]'))return;const Y=Z(f)||J.find(L=>L===f||L.contains(f)||f.contains(L));if(!Y)return;const q=_.get(Y);q&&(N.has(q)?N.delete(q):N.add(q),Ne(),qe(),o.preventDefault(),o.stopPropagation())},document.addEventListener("click",V,!0)},ve=()=>{J=j(),_.clear(),J.forEach((o,f)=>{_.set(o,ce(o,f))}),ft(),qe()},Ve=o=>{c=o,W.setAttribute("data-mode",o==="automatic"?"active":"inactive"),F.setAttribute("data-mode",o==="manual"?"active":"inactive"),l.textContent=o==="automatic"?"Extraction automatique: toutes les slides détectées seront extraites.":"Extraction manuelle: clique sur 1 ou plusieurs miniatures pour construire la sélection.",qe()},ot=o=>{o.key==="Escape"&&M(null)},Ce=o=>new Promise(f=>setTimeout(f,o)),gt=()=>{const o='#echoparrot-scrape-overlay, #echoparrot-scrape-panel, nav, header, footer, aside, #filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"], [aria-label*="Miniatures"], [aria-label*="Pellicule"], [aria-label*="Toiles"]',f=window.innerWidth*.16,x=window.innerWidth*.96,S=window.innerHeight*.08,Y=window.innerHeight*.92,L=[".sketchy-text-content-text","svg text tspan"].flatMap(H=>Array.from(document.querySelectorAll(H))).filter(H=>H instanceof Element).filter(H=>!H.closest(o)).filter(H=>{const D=H.getBoundingClientRect();return!(D.width<2||D.height<2||D.left<f||D.right>x||D.top<S||D.bottom>Y)}).map(H=>O(H.textContent||"")).filter(H=>H.length>=2).slice(0,240);return L.length===0?"":O(Array.from(new Set(L)).join(" "))},xt=()=>{const o=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"], [class*="filmstrip"] [aria-selected="true"]');if(!o)return"";const f=Math.max(0,J.findIndex(x=>x===o));return ce(o,f)},rt=async(o,f)=>{for(let S=0;S<4;S++){f.click(),await Ce(100+S*40);const Y=xt();if(!Y||Y===o)return}},it=()=>{if(A){const x=gt();return x||""}const f=[".punch-viewer-svgpage text tspan",".punch-viewer-content text tspan",".punch-page-content text tspan",".sketchy-text-content-text",'[aria-label*="Zone de texte"]','[aria-label*="Text box"]'].flatMap(x=>Array.from(document.querySelectorAll(x))).map(x=>O(x.textContent||"")).filter(x=>x.length>=2).filter(x=>!/^(fichier|édition|affichage|insertion|format|diapositive|outils|extensions|aide|page d'accueil|présentations|liste|grille|zoomer|ajuster)$/i.test(x));return f.length>0?O(Array.from(new Set(f)).join(" ")):""},bt=async o=>{const f=[],x=o.slice(0,n),S=c,Y=A?55:90,q=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),L=q?ce(q,Math.max(0,J.findIndex(z=>z===q))):"",H=(z,U)=>{if(z<0)return;const I=O(U);!I||I.length<2||f.push(I)},D=c;c="automatic";for(let z=0;z<x.length;z++){const U=x[z];oe(z+1,x.length);const I=le(U);if(!I)continue;await rt(U,I),await Ce(Y);const fe=it();if(H(z+1,fe||""),f.length>=n)break}if(c=D,oe(0,0,!0),L){const z=le(L);z&&z.click()}else q&&q instanceof HTMLElement&&q.click();const te=f.length>0?f.slice(0,n):He(j(),n);return{success:!0,texts:te,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:x.length,extractedCount:te.length,usedFallback:te.length===0,selectionMode:S,extractionMode:"slides",extractionStrategy:S==="automatic"?"auto-slide-navigation":"manual-slide-selection-navigation",extractionRoot:"slide-thumbnails",siteType:Ke(),file_type:"",rag_type:"plugin"}}},yt=async()=>{const o=[],f=new Set;let x=0;const S=document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]'),Y=S?ce(S,Math.max(0,J.findIndex(z=>z===S))):"",q=(z,U)=>{if(z<0)return;const I=O(U);!I||I.length<2||o.push(I)},L=async()=>{ve();const z=$e();for(let U=0;U<z.length;U++){const{key:I}=z[U];if(f.has(I))continue;const fe=le(I);if(!fe)continue;f.add(I),oe(Math.min(f.size,n),Math.max(f.size,1)),await rt(I,fe),await Ce(130),x+=1;const xe=it();if(q(x,xe||""),o.length>=n)return!0}return!1};let H=await L();const D=we();if(D&&!H){let z=0,U=0,I=f.size;for(;z<60&&!H;){const fe=D.scrollTop+D.clientHeight>=D.scrollHeight-4;if(D.scrollTop=Math.min(D.scrollTop+Math.max(140,D.clientHeight-70),D.scrollHeight),await Ce(150),H=await L(),f.size===I?U+=1:(U=0,I=f.size),D.scrollTop+D.clientHeight>=D.scrollHeight-4&&(fe||U>=2))break;z+=1}D.scrollTop=0,await Ce(80)}if(oe(0,0,!0),Y){const z=le(Y);z&&z.click()}else S&&S instanceof HTMLElement&&S.click();const te=o.length>0?o.slice(0,n):He(j(),n);return{success:!0,texts:te,metadata:{url:window.location.href,file:window.location.href,title:document.title,selectorsUsed:[],selectorsWithErrors:[],matchedElements:f.size,extractedCount:te.length,usedFallback:te.length===0,selectionMode:"automatic",extractionMode:"slides",extractionStrategy:"auto-slide-navigation",extractionRoot:"slide-thumbnails",siteType:Ke(),file_type:"",rag_type:"plugin"}}};W.addEventListener("click",o=>{o.preventDefault(),o.stopPropagation(),Ve("automatic")}),F.addEventListener("click",o=>{o.preventDefault(),o.stopPropagation(),Ve("manual")}),C.addEventListener("click",async o=>{if(o.preventDefault(),o.stopPropagation(),c==="automatic"?await Ae():ve(),!await pe(10,120)){oe(0,0,!0),alert("Aucune slide détectée sur cette page. Ouvre la barre des miniatures puis réessaie.");return}if(c==="automatic"){M(await yt());return}const x=se();if(x.length===0){oe(0,0,!0),alert("Sélectionne au moins une slide en mode manuel.");return}M(await bt(x))}),$.addEventListener("click",o=>{o.preventDefault(),o.stopPropagation(),oe(0,0,!0),M(null)}),document.addEventListener("keydown",ot,!0),ee=()=>{document.removeEventListener("keydown",ot,!0),k.disconnect(),oe(0,0,!0),w&&(window.clearTimeout(w),w=null),X.forEach((o,f)=>{f.removeEventListener("click",o,!0)}),V&&(document.removeEventListener("click",V,!0),V=null),J.forEach(o=>{o.classList.remove("echoparrot-slide-candidate"),o.classList.remove("echoparrot-slide-selected")})},ve();const wt=we()||document.body;k.observe(wt,{childList:!0,subtree:!0}),chrome.storage.local.get(["scraperSelectedSlideKeys"],o=>{(Array.isArray(o.scraperSelectedSlideKeys)?o.scraperSelectedSlideKeys.filter(x=>typeof x=="string"):[]).forEach(x=>N.add(x)),qe()}),Ve("automatic")})},Je=(e,n)=>{try{const s=new URL(e,window.location.origin);return!["http:","https:"].includes(s.protocol)||s.hostname!==n?null:(s.hash="",s.toString())}catch{return null}},Ft=(e,n,s)=>{const r=new DOMParser().parseFromString(e,"text/html"),i=Array.from(r.querySelectorAll("a[href]")).map(t=>Je(t.getAttribute("href")||"",s)).filter(t=>!!t).filter(t=>!t.includes("/wp-admin")&&!t.includes("/wp-login")).filter(t=>!t.includes("/login")&&!t.includes("/signin")).filter(t=>!t.includes("/account")&&!t.includes("/cart")&&!t.includes("/checkout")).filter(t=>t!==n);return Array.from(new Set(i))},It=(e,n)=>{const a=new DOMParser().parseFromString(e,"text/html"),r=["main h1, main h2, main h3, main p, main li","article h1, article h2, article h3, article p, article li","h1, h2, h3, p, li"];let b=[];for(const i of r){const t=Array.from(a.querySelectorAll(i));if(t.length>0){b=t;break}}return He(b,n).map(i=>O(i)).filter(i=>i.length>1).slice(0,n)},jt=async(e,n)=>{const s=new URL(e).origin,a=new URL(e).hostname,r=[`${s}/sitemap.xml`],b=new Set,i=new Set;for(;r.length>0&&i.size<n;){const t=r.shift();if(!b.has(t)){b.add(t);try{const u=await fetch(t,{credentials:"include"});if(!u.ok)continue;const l=await u.text(),d=new DOMParser().parseFromString(l,"application/xml");Array.from(d.querySelectorAll("sitemap > loc")).map(h=>Je(h.textContent||"",a)).filter(h=>!!h).forEach(h=>{b.has(h)||r.push(h)}),Array.from(d.querySelectorAll("url > loc")).map(h=>Je(h.textContent||"",a)).filter(h=>!!h).forEach(h=>{i.size<n&&i.add(h)})}catch{}}}return Array.from(i)},lt=async(e,n)=>{const s=new URL(e).hostname,a=[e],r=new Set,b=new Set([e]),i=Math.max(30,n*3);for(;a.length>0&&b.size<n&&r.size<i;){const t=a.shift();if(!r.has(t)){r.add(t);try{const u=await fetch(t,{credentials:"include"}),l=(u.headers.get("content-type")||"").toLowerCase();if(!u.ok||!l.includes("text/html"))continue;const m=await u.text();Ft(m,t,s).forEach(v=>{b.size<n&&(b.add(v),r.has(v)||a.push(v))})}catch{}}}return Array.from(b).slice(0,n)},Ut=e=>new Promise(n=>{let s=!1;const a=P=>{s||(s=!0,r.remove(),n(P))},r=document.createElement("div");r.style.cssText=`
            position: fixed;
            inset: 0;
            background: rgba(2, 6, 23, 0.45);
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        `;const b=document.createElement("div");b.style.cssText=`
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
        `;const i=document.createElement("div");i.textContent="Scraping multi-pages",i.style.cssText="font-size: 16px; font-weight: 700; margin-bottom: 6px; color: #fef3c7;";const t=document.createElement("div");t.textContent="Choisis une méthode de découverte puis sélectionne les URLs à extraire.",t.style.cssText="font-size: 12px; color: #bfdbfe; margin-bottom: 10px;";const u=document.createElement("div");u.style.cssText="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px;";const l=document.createElement("select");l.style.cssText="padding: 7px 9px; border-radius: 8px; border: 1px solid #334155; background: #0b1220; color: #e2e8f0;",l.innerHTML='<option value="crawl">Exploration du site</option><option value="sitemap">Depuis sitemap.xml</option>';const m=document.createElement("button");m.textContent="Trouver les pages",m.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); color: #fff; cursor: pointer;",u.appendChild(l),u.appendChild(m);const d=document.createElement("div");d.style.cssText="font-size: 12px; color: #86efac; margin-bottom: 8px;",d.textContent="Aucune découverte lancée.";const v=document.createElement("div");v.style.cssText="max-height: 45vh; overflow: auto; border: 1px solid rgba(148, 163, 184, 0.3); border-radius: 10px; padding: 8px; background: rgba(15, 23, 42, 0.45);";const p=new Set,h=new Set,C=()=>{if(v.innerHTML="",p.size===0){const P=document.createElement("div");P.textContent="Aucune URL détectée.",P.style.cssText="font-size: 12px; color: #94a3b8;",v.appendChild(P);return}Array.from(p).forEach(P=>{const Q=document.createElement("label");Q.style.cssText="display: flex; gap: 8px; align-items: flex-start; margin-bottom: 6px; cursor: pointer;";const ne=document.createElement("input");ne.type="checkbox",ne.checked=h.has(P),ne.addEventListener("change",()=>{ne.checked?h.add(P):h.delete(P),d.textContent=`${h.size} URL(s) sélectionnée(s) sur ${p.size}.`});const E=document.createElement("span");E.textContent=P,E.style.cssText="font-size: 12px; line-height: 1.3; color: #e2e8f0; word-break: break-all;",Q.appendChild(ne),Q.appendChild(E),v.appendChild(Q)})},T=document.createElement("div");T.style.cssText="display: flex; gap: 8px; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap;";const g=document.createElement("button");g.textContent="Tout sélectionner",g.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #14b8a6 0%, #0d9488 100%); color: #fff; cursor: pointer;",g.addEventListener("click",()=>{p.forEach(P=>h.add(P)),C(),d.textContent=`${h.size} URL(s) sélectionnée(s) sur ${p.size}.`});const $=document.createElement("button");$.textContent="Extraire les pages sélectionnées",$.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #10b981 0%, #059669 100%); color: #fff; cursor: pointer;",$.addEventListener("click",()=>{if(h.size===0){alert("Sélectionne au moins une URL.");return}a({mode:l.value==="crawl"?"crawl":"sitemap",urls:Array.from(h)})});const K=document.createElement("button");K.textContent="Annuler",K.style.cssText="padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #64748b 0%, #475569 100%); color: #fff; cursor: pointer;",K.addEventListener("click",()=>a(null)),T.appendChild(g),T.appendChild($),T.appendChild(K),m.addEventListener("click",async()=>{const P=l.value==="crawl"?"crawl":"sitemap",Q=500;m.disabled=!0,d.textContent=P==="sitemap"?"Recherche des URLs via sitemap.xml...":"Exploration du site en cours...";try{let ne=P,E=P==="sitemap"?await jt(e,Q):await lt(e,Q);P==="sitemap"&&E.length===0&&(d.textContent="Aucune URL dans sitemap.xml, bascule vers exploration du site...",E=await lt(e,Q),ne="crawl"),p.clear(),h.clear(),E.forEach(A=>{p.add(A)}),C(),d.textContent=E.length>0?`${E.length} URL(s) détectée(s) via ${ne==="sitemap"?"sitemap.xml":"exploration"}, 0 sélectionnée.`:"Aucune URL trouvée avec cette méthode."}catch(ne){const E=ne instanceof Error?ne.message:"Erreur inconnue";d.textContent=`Erreur de découverte: ${E}`}finally{m.disabled=!1}}),r.addEventListener("click",P=>{P.target===r&&a(null)}),b.appendChild(i),b.appendChild(t),b.appendChild(u),b.appendChild(d),b.appendChild(v),b.appendChild(T),r.appendChild(b),document.body.appendChild(r),C()});chrome.runtime.onMessage.addListener((e,n,s)=>{if(e.action==="updateObjectives"&&e.objectives&&(De=e.objectives,nt(e.objectives)),(e.action==="forceUpdateBlacklistStatus"||e.action==="forceBlacklistUpdate")&&(Oe=e.domains,ht(e.isBlacklisted)),e.action==="updateSettings"&&tt(),e.action==="logCurrentCRM"){const a=Se();return a!=="unknown"?console.log("EchoParrot: CRM détecté après login (depuis content script) =",a):console.log("EchoParrot: aucun CRM spécifique détecté sur cette page"),s({crm:a}),!0}return e.action==="scrapePageText"?(s(Ze(void 0,e.maxItems)),!0):!1});document.readyState==="complete"||document.readyState==="interactive"?Xe():(document.addEventListener("DOMContentLoaded",Xe),window.addEventListener("load",Xe));

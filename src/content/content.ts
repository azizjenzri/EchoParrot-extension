import './content.css';
import { extractMetadata } from './youtube/metadata';
import { fetchTranscript, fetchTranscriptInLanguage } from './youtube/transcript';
import type { VideoMetadata, TranscriptLine } from '../types/youtube.types';

const MAX_RETRIES = 10;
const RETRY_DELAY = 1000;
let retryCount = 0;
// Store selection by phone so duplicate rows with same number are merged.
let selectedContacts = new Map<string, { phone: string; name: string }>();
// When user clicks "Sélectionner tout" using EchoParrot checkboxes, keep the desired state
// so newly injected checkboxes (virtualized lists like Google Contacts) inherit it.
let echoSelectAllState: boolean | null = null;
let blacklistedDomains: string[] = [];
const hardBlockedDomains = ['app.echoparrot.com'];
let currentObserver: MutationObserver | null = null;
let currentInterval: number | null = null;
let clickToCallHandler: ((e: Event) => void) | null = null;

let currentObjectives: {id: string, name: string}[] = [];
chrome.runtime.sendMessage({ action: 'contentScriptReady' });

type CallQueueStatus = 'pending' | 'called' | 'failed' | 'skipped';
type CallQueueItem = {
    id: string;
    name: string;
    phone: string;
    status: CallQueueStatus;
    notes: string;
    crm?: string;
    sourceUrl?: string;
    updatedAt?: string;
};

const normalizeQueuePhone = (phone: string) => String(phone || '').replace(/[^\d+]/g, '');

const saveSelectionToStorage = () => {
    const data = Array.from(selectedContacts.entries());
    chrome.storage.local.set({ echoSelectionState: data }).catch(() => null);
};

const restoreSelectionFromStorage = async () => {
    try {
        const { echoSelectionState } = await chrome.storage.local.get('echoSelectionState');
        if (Array.isArray(echoSelectionState)) {
            echoSelectionState.forEach(([phone, contact]: [string, { phone: string; name: string }]) => {
                selectedContacts.set(phone, contact);
            });
        }
    } catch {
        // ignore
    }
};

const clearSelectionFromStorage = () => {
    chrome.storage.local.remove('echoSelectionState').catch(() => null);
};

const escapeQueueText = (value: string) =>
    String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const normalizeCallQueueItem = (item: any, index: number): CallQueueItem | null => {
    const phone = normalizeQueuePhone(item?.phone || '');
    if (!phone || phone.length < 5) return null;

    return {
        id: String(item?.id || `${phone}-${index}`),
        name: String(item?.name || 'Inconnu').trim() || 'Inconnu',
        phone,
        status: (['pending', 'called', 'failed', 'skipped'].includes(item?.status) ? item.status : 'pending') as CallQueueStatus,
        notes: String(item?.notes || ''),
        crm: item?.crm,
        sourceUrl: item?.sourceUrl,
        updatedAt: item?.updatedAt
    };
};

const getCallQueueState = async (): Promise<{ queue: CallQueueItem[]; index: number }> => {
    const stored = await chrome.storage.local.get(['callQueue', 'callQueueIndex']);
    const queue = Array.isArray(stored.callQueue)
        ? stored.callQueue
            .map((item: any, index: number) => normalizeCallQueueItem(item, index))
            .filter((item: CallQueueItem | null): item is CallQueueItem => !!item)
        : [];
    const index = typeof stored.callQueueIndex === 'number'
        ? Math.max(0, Math.min(stored.callQueueIndex, Math.max(queue.length - 1, 0)))
        : 0;

    return { queue, index };
};

const setDialerNumber = (phone: string) => {
    const dialerInput = document.getElementById('dialer-number-input') as HTMLInputElement | null;
    const numberDisplay = document.getElementById('dialer-number-display') as HTMLElement | null;
    if (!dialerInput) return;
    dialerInput.value = normalizeQueuePhone(phone);
    if (numberDisplay) numberDisplay.textContent = dialerInput.value;
    dialerInput.focus();
};

const findNextPendingQueueIndex = (queue: CallQueueItem[], fromIndex: number) => {
    if (queue.length === 0) return 0;
    for (let offset = 1; offset <= queue.length; offset++) {
        const idx = (fromIndex + offset) % queue.length;
        if (queue[idx]?.status === 'pending') return idx;
    }
    return Math.min(fromIndex, queue.length - 1);
};

const saveCallQueueState = async (queue: CallQueueItem[], index: number) => {
    await chrome.storage.local.set({
        callQueue: queue,
        callQueueIndex: Math.max(0, Math.min(index, Math.max(queue.length - 1, 0))),
        callQueueUpdatedAt: new Date().toISOString()
    });
};

const renderCallQueuePanel = async (animateDirection: 'next' | 'prev' | null = null) => {
    const panel = document.getElementById('echoparrot-call-queue');
    if (!panel) return;

    const { queue, index } = await getCallQueueState();
    const current = queue[index] || null;
    const pendingCount = queue.filter(item => item.status === 'pending').length;
    const completedCount = queue.filter(item => item.status !== 'pending').length;
    const progressPct = queue.length ? Math.round((completedCount / queue.length) * 100) : 0;

    const statusColor = (s: string) =>
        s === 'pending' ? '#facc15' : s === 'called' ? '#86efac' : s === 'failed' ? '#fca5a5' : '#d1d5db';
    const statusBg = (s: string) =>
        s === 'pending' ? 'rgba(250,204,21,0.12)' : s === 'called' ? 'rgba(134,239,172,0.12)' : s === 'failed' ? 'rgba(252,165,165,0.12)' : 'rgba(209,213,219,0.08)';

    // Up to 3 upcoming contacts after current
    const upcomingItems = queue
        .slice(index + 1)
        .filter(i => i.status === 'pending')
        .slice(0, 3);

    const newContent = document.createElement('div');
    newContent.innerHTML = `
        <style>
            @keyframes ep-slide-in-right { from { opacity:0; transform:translateX(28px); } to { opacity:1; transform:translateX(0); } }
            @keyframes ep-slide-in-left  { from { opacity:0; transform:translateX(-28px); } to { opacity:1; transform:translateX(0); } }
            @keyframes ep-fade-in        { from { opacity:0; } to { opacity:1; } }
            #ep-contact-card { animation: ${animateDirection === 'next' ? 'ep-slide-in-right' : animateDirection === 'prev' ? 'ep-slide-in-left' : 'ep-fade-in'} 0.22s ease; }
            .ep-action-btn { transition: filter 0.15s, transform 0.1s; }
            .ep-action-btn:hover { filter: brightness(1.18); transform: translateY(-1px); }
            .ep-action-btn:active { transform: scale(0.95); }
            .ep-upcoming-item:hover { background: #2e2e2e !important; }
        </style>

        <!-- Header row -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="font-size:13px; color:#f5f5f5;">Call queue</strong>
            <span style="font-size:11px; color:#bdbdbd;">${queue.length ? `${index + 1}/${queue.length}` : '0/0'} · <span style="color:#86efac;">${pendingCount} pending</span></span>
        </div>

        <!-- Progress bar -->
        ${queue.length ? `
        <div style="height:4px; background:#333; border-radius:4px; margin-bottom:8px; overflow:hidden;">
            <div style="height:100%; width:${progressPct}%; background:linear-gradient(90deg,#2563eb,#86efac); border-radius:4px; transition:width 0.4s ease;"></div>
        </div>` : ''}

        ${current ? `
            <!-- Current contact card -->
            <div id="ep-contact-card" style="padding:10px 12px; background:#1e1e1e; border:1px solid #454545; border-left:3px solid ${statusColor(current.status)}; border-radius:8px; margin-bottom:8px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <div style="min-width:0;">
                        <div style="font-size:13px; font-weight:700; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeQueueText(current.name)}</div>
                        <div style="font-size:12px; color:#c7d2fe; margin-top:2px; font-family:monospace; letter-spacing:0.5px;">${escapeQueueText(current.phone)}</div>
                    </div>
                    <span style="flex-shrink:0; font-size:10px; font-weight:700; padding:2px 8px; border-radius:20px; background:${statusBg(current.status)}; color:${statusColor(current.status)}; text-transform:uppercase; letter-spacing:0.6px;">${current.status}</span>
                </div>
            </div>

            <!-- Notes -->
            <textarea id="echoparrot-queue-notes" placeholder="Notes…" style="width:100%; min-height:48px; box-sizing:border-box; resize:vertical; padding:7px 9px; background:#2a2a2a; border:1px solid #444; border-radius:6px; color:#e5e7eb; font-size:12px; margin-bottom:8px; outline:none; transition:border-color 0.2s;" onfocus="this.style.borderColor='#2563eb'" onblur="this.style.borderColor='#444'">${escapeQueueText(current.notes)}</textarea>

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
            ${upcomingItems.length ? `
            <div style="margin-top:10px; border-top:1px solid #333; padding-top:8px;">
                <div style="font-size:10px; color:#6b7280; margin-bottom:5px; text-transform:uppercase; letter-spacing:0.5px;">Up next</div>
                ${upcomingItems.map((item, i) => `
                <div class="ep-upcoming-item ep-draggable" draggable="true" data-queue-phone="${escapeQueueText(item.phone)}" style="display:flex; align-items:center; gap:8px; padding:5px 6px; border-radius:5px; margin-bottom:3px; background:#1a1a1a; cursor:grab; transition:background 0.15s, opacity 0.15s;">
                    <span style="font-size:12px; color:#4b5563; flex-shrink:0; cursor:grab;">⠿</span>
                    <span style="font-size:10px; color:#6b7280; flex-shrink:0;">${i + 2}</span>
                    <span style="font-size:11px; color:#d1d5db; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${escapeQueueText(item.name)}</span>
                    <span style="font-size:10px; color:#6b7280; font-family:monospace; flex-shrink:0;">${escapeQueueText(item.phone.slice(-4))}</span>
                </div>`).join('')}
            </div>` : ''}
        ` : `
            <div style="padding:12px; background:#1a1a1a; border:1px dashed #454545; border-radius:8px; font-size:12px; color:#6b7280; text-align:center;">
                📋 Select contacts and send them to EchoParrot to start a queue.
            </div>
        `}
        ${queue.length && completedCount > 0 ? `<div style="font-size:10px; color:#6b7280; margin-top:6px; text-align:right;">${completedCount}/${queue.length} completed</div>` : ''}
    `;

    // Swap content
    panel.innerHTML = '';
    panel.appendChild(newContent);

    if (current) {
        setDialerNumber(current.phone);
    }

    // ── Drag & drop for upcoming queue items ──
    let dragSrcPhone: string | null = null;
    const draggables = panel.querySelectorAll<HTMLElement>('.ep-draggable');
    draggables.forEach(el => {
        el.addEventListener('dragstart', () => {
            dragSrcPhone = el.dataset.queuePhone || null;
            el.style.opacity = '0.4';
        });
        el.addEventListener('dragend', () => { el.style.opacity = '1'; });
        el.addEventListener('dragover', e => { e.preventDefault(); el.style.background = '#2e2e2e'; });
        el.addEventListener('dragleave', () => { el.style.background = '#1a1a1a'; });
        el.addEventListener('drop', async e => {
            e.preventDefault();
            el.style.background = '#1a1a1a';
            const targetPhone = el.dataset.queuePhone;
            if (!dragSrcPhone || !targetPhone || dragSrcPhone === targetPhone) return;

            const { queue, index } = await getCallQueueState();
            const srcIdx = queue.findIndex(q => q.phone === dragSrcPhone);
            const tgtIdx = queue.findIndex(q => q.phone === targetPhone);
            if (srcIdx === -1 || tgtIdx === -1) return;

            // Move src before/after target
            const reordered = [...queue];
            const [moved] = reordered.splice(srcIdx, 1);
            reordered.splice(tgtIdx, 0, moved);
            await saveCallQueueState(reordered, index);
            await renderCallQueuePanel();
        });
    });
};

const updateCallQueueItem = async (status?: CallQueueStatus, moveNext = false) => {
    const { queue, index } = await getCallQueueState();
    if (!queue[index]) return;

    const notesInput = document.getElementById('echoparrot-queue-notes') as HTMLTextAreaElement | null;
    const updatedNotes = notesInput?.value ?? queue[index].notes ?? '';
    const updatedAt = new Date().toISOString();

    queue[index] = {
        ...queue[index],
        ...(status ? { status } : {}),
        notes: updatedNotes,
        updatedAt
    };

    const nextIndex = moveNext ? findNextPendingQueueIndex(queue, index) : index;
    await saveCallQueueState(queue, nextIndex);

    // Sync notes + call status back to the persistent contacts list
    try {
        const item = queue[index];
        const itemPhone = normalizeQueuePhone(item.phone);
        const { contacts: storedContacts = [] } = await chrome.storage.local.get('contacts');
        const contactIndex = (storedContacts as any[]).findIndex(
            (c: any) => normalizeQueuePhone(c.phone || '') === itemPhone
        );
        if (contactIndex >= 0) {
            storedContacts[contactIndex] = {
                ...storedContacts[contactIndex],
                notes: updatedNotes,
                ...(status ? { lastCallStatus: status, lastCalledAt: updatedAt } : {})
            };
            await chrome.storage.local.set({ contacts: storedContacts });
        }
    } catch {
        // ignore storage sync errors
    }

    await renderCallQueuePanel(moveNext ? 'next' : null);
};

// Vérifie si le site est blacklisté
const isSiteBlacklisted = (): boolean => {
    try {
        const currentHost = new URL(window.location.href).hostname;
        const allBlocked = blacklistedDomains.concat(hardBlockedDomains);
        return allBlocked.some(domain => 
            currentHost === domain || currentHost.endsWith(`.${domain}`)
        );
    } catch {
        return false;
    }
};

// Fonction pour utiliser le formatage

const formatPhoneNumber = async (phone: string): Promise<string> => {
    const { 
      isCountryFormattingEnabled, 
      defaultCountry 
    } = await chrome.storage.local.get([
      'isCountryFormattingEnabled', 
      'defaultCountry'
    ]);
  
    if (!isCountryFormattingEnabled || !defaultCountry) return phone;
  
    try {
      const { parsePhoneNumberFromString } = await import('libphonenumber-js');
      const phoneNumber = parsePhoneNumberFromString(phone, defaultCountry);
      return phoneNumber?.formatInternational() || phone;
    } catch {
      return phone;
    }
  };

// Fonction pour nettoyer tous les éléments EchoParrot
const cleanAllEchoParrotElements = () => {
    document.querySelectorAll('.echoparrot-btn-wrapper').forEach(el => el.remove());
    const controlButtons = document.getElementById('echoparrot-control-buttons');
    if (controlButtons) controlButtons.remove();
    
    document.querySelectorAll('.echoparrot-disabled-notice').forEach(el => el.remove());
    
    document.querySelectorAll('.echoparrot-original').forEach(el => {
        (el as HTMLElement).style.display = '';
        el.classList.remove('echoparrot-original');
    });
};

const showQueueToast = (count: number) => {
    const existing = document.getElementById('echoparrot-queue-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'echoparrot-queue-toast';
    toast.style.cssText = `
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
    `;
    toast.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${count} contact${count > 1 ? 's' : ''} ajouté${count > 1 ? 's' : ''} à la queue EchoParrot</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 400);
    }, 3000);
};

// Fonction pour afficher la notification de désactivation
const showDisabledNotice = () => {
    const existingNotice = document.querySelector('.echoparrot-disabled-notice');
    if (existingNotice) return;

    const notice = document.createElement('div');
    notice.className = 'echoparrot-disabled-notice';
    notice.style.cssText = `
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
    `;
    notice.textContent = 'EchoParrot: Fonctionnalités désactivées sur ce site';
    document.body.appendChild(notice);
    
    setTimeout(() => notice.remove(), 3000);
};


// Détection automatique du CRM courant à partir de l'URL
type SupportedCRM =
    | 'google_contacts'
    | 'hubspot'
    | 'zoho'
    | 'pipedrive'
    | 'copper'
    | 'salesforce'
    | 'gorgias'
    | 'close'
    | 'freshsales'
    | 'karlia'
    | 'sellsy'
    | 'odoo';

const detectCurrentCRM = (): SupportedCRM | 'unknown' => {
    try {
        const host = window.location.hostname.toLowerCase();
        const href = window.location.href.toLowerCase();

        if ((host === '127.0.0.1' || host === 'localhost' || host === '') && href.includes('queue-test.html')) {
            return 'hubspot';
        }

        if (host.includes('contacts.google.com')) return 'google_contacts';

        if (host.includes('hubspot.com')) return 'hubspot';

        if (host.includes('zoho.com')) return 'zoho';

        if (host.includes('pipedrive.com')) return 'pipedrive';

        if (host.includes('copper.com') || host.includes('prosperworks.com')) return 'copper';

        if (host.includes('salesforce.com') || host.includes('lightning.force.com')) return 'salesforce';

        if (host.includes('gorgias.com')) return 'gorgias';

        if (host.includes('close.com')) return 'close';

        if (host.includes('freshsales') || host.includes('freshworks')) return 'freshsales';

        if (host.includes('karlia')) return 'karlia';

        if (host.includes('sellsy')) return 'sellsy';

        if (host.includes('odoo.com') || href.includes('/web?#id=')) return 'odoo';

        return 'unknown';
    } catch {
        return 'unknown';
    }
};

// Extraction générique du nom à proximité d'un numéro
const extractNameGeneric = (element: Element, extraSelectors: string[] = []): string => {
    if (!element || !(element instanceof Element)) return '';

    const normalize = (value: string) =>
        (value || '')
            .trim()
            .replace(/[\n\r\t]+/g, ' ')
            .replace(/\s{2,}/g, ' ')
            .substring(0, 120);

    const isGarbage = (text: string) => {
        const t = normalize(text);
        const lower = t.toLowerCase();
        if (!t) return true;
        if (lower.includes('favicon_url')) return true;
        if (lower.includes('favicon') && lower.includes('title/*')) return true;
        if (/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(t)) return true;
        if (t.includes('/*') || t.includes('*/')) return true;
        if (['drag_indicator', 'more_vert'].some(w => lower.includes(w))) return true;
        return false;
    };

    const safeText = (node: Element | null | undefined) => {
        if (!node) return '';
        const text = normalize(node.textContent || '');
        if (text && !isGarbage(text)) return text;
        const aria = normalize(node.getAttribute('aria-label') || '');
        if (aria && !isGarbage(aria)) return aria;
        const title = normalize(node.getAttribute('title') || '');
        if (title && !isGarbage(title)) return title;
        return '';
    };

    const isProbablyPhone = (text: string | undefined | null) =>
        !text || /^\+?[\d\s\-()]+$/.test(text);

    const isActionText = (text: string) =>
        ['appeler', 'modifier', 'supprimer', 'envoyer', 'call', 'edit', 'delete', 'send'].some(action =>
            text.toLowerCase().includes(action)
        );

    const selectors = [
        ...extraSelectors,
        '[data-contact-name]',
        '[aria-label][role="heading"]',
        'h1, h2, h3',
        'div[aria-label]:not([aria-label*="Appeler"])',
        '.FnSee, .gJBRpb, .XXcuqd span',
        'div[data-id="name"]',
        'div[data-leadin-id="ContactName"]',
        'div[role="heading"]',
        'span[dir="auto"]'
    ];

    const rootCard = element.closest('div[role="listitem"], .XXcuqd, .b8HxTd, .o9Yc0d, .z0H2Od, .Rj2Vlf');
    const searchRoot: Element | Document = (rootCard as Element) || document;

    for (const selector of selectors) {
        const candidate = searchRoot.querySelector(selector) as Element | null;
        const text = safeText(candidate);
        if (text && !isGarbage(text) && !isProbablyPhone(text) && !isActionText(text)) return text;
    }

    let parent: Element | null = element.parentElement;
    for (let i = 0; i < 5 && parent; i++) {
        const text = safeText(parent);
        if (text && !isGarbage(text) && !isProbablyPhone(text) && parent.children.length <= 3) return text;
        parent = parent.parentElement;
    }

    const siblings = Array.from(element.parentElement?.children || []);
    for (const sibling of siblings) {
        if (sibling !== element) {
            const text = safeText(sibling as Element);
            if (text && !isGarbage(text) && !isProbablyPhone(text)) return text;
        }
    }

    return '';
};

const updatePowerDialerNumber = (phoneNumber: string) => {
    const dialer = document.getElementById('echoparrot-power-dialer');
    if (!dialer) {
        togglePowerDialer(true);
        // Petite pause pour laisser le temps au dialer de s'afficher
        setTimeout(() => {
            const dialerInput = document.getElementById('dialer-number-input') as HTMLInputElement;
            if (dialerInput) {
                dialerInput.value = phoneNumber;
                dialerInput.focus();
            }
        }, 100);
        return;
    }
    
    const dialerInput = dialer.querySelector('#dialer-number-input') as HTMLInputElement;
    if (dialerInput) {
        dialerInput.value = phoneNumber;
        dialerInput.focus();
        
        // Animation de feedback
        dialerInput.style.transform = 'scale(1.05)';
        setTimeout(() => {
            dialerInput.style.transform = 'scale(1)';
        }, 200);
    }
};

// Gestionnaire Click-to-Call
const setupClickToCall = () => {
    if (clickToCallHandler) {
        document.removeEventListener('click', clickToCallHandler);
    }

    clickToCallHandler = (e) => {
        const target = e.target as HTMLElement;
        // IMPORTANT: selecting contacts must not push anything into the dialer.
        // Ignore clicks on the selection checkbox (Google Contacts & other CRMs).
        if (target.closest('input.echoparrot-checkbox')) return;

        // Ignore clicks on EchoParrot control buttons (Select All / Send Selected).
        if (target.closest('#echoparrot-control-buttons')) return;

        // Only treat clicks on the phone button UI as click-to-call.
        const phoneBtn = target.closest('.echoparrot-btn');
        const phoneLink = target.closest('a[href^="tel:"]');

        const handleCall = (phone: string | null | undefined) => {
            if (!phone) return;
            
            const cleanPhone = phone.replace(/[^\d+]/g, '');
            if (cleanPhone.length < 5) return;
            
            
            updatePowerDialerNumber(cleanPhone);
        };

        if (phoneBtn) {
            e.preventDefault();
            e.stopPropagation();
            const phone = phoneBtn.getAttribute('data-phone') || 
                         (phoneBtn.querySelector('.echoparrot-phone-number')?.textContent?.trim());
            handleCall(phone);
        } else if (phoneLink) {
            e.preventDefault();
            e.stopPropagation();
            handleCall(phoneLink.getAttribute('href')?.replace('tel:', ''));
        }
    };

    document.addEventListener('click', clickToCallHandler, true);
};

// Fonction pour activer/désactiver le Number Overlay
const toggleNumberOverlay = (enable: boolean) => {
    document.querySelectorAll('.echoparrot-btn').forEach(btn => {
        btn.classList.toggle('echoparrot-overlay', enable);
    });
};

// Fonction pour activer/désactiver le Power Dialer
const togglePowerDialer = async (enable: boolean) => {
    const dialer = document.getElementById('echoparrot-power-dialer');
    console.log('[EchoParrot][Dialer] togglePowerDialer called', {
        enable,
        exists: !!dialer,
        readyState: document.readyState,
        url: window.location.href
    });
    const normalizeGoals = (rawGoals: any): { id: string; name: string }[] => {
        let goals: any = rawGoals;
        if (!goals) goals = [];
        else if (Array.isArray(goals?.goals)) goals = goals.goals;
        else if (Array.isArray(goals?.data)) goals = goals.data;
        else if (Array.isArray(goals?.goals?.data)) goals = goals.goals.data;
        else if (!Array.isArray(goals) && goals && typeof goals === 'object') {
            const arr = Object.values(goals).find(v => Array.isArray(v));
            goals = arr || [];
        }

        return (goals || []).map((g: any) => ({
            id: String(g?.goal_id || g?.id || g?._id || g?.goalId || '').trim(),
            name: g?.name || g?.goal_name || ''
        })).filter((o: any) => o && o.id);
    };

    const loadObjectivesForDialer = async () => {
        try {
            const stored = await chrome.storage.local.get('goals');
            let normalized = normalizeGoals(stored.goals);
            console.log('[EchoParrot][Dialer] goals from storage', {
                count: normalized.length
            });

            if (normalized.length === 0) {
                try {
                    console.log('[Content] No goals in storage, requesting background to fetch goals');
                    await chrome.runtime.sendMessage({ action: 'fetchGoals' });
                    const stored2 = await chrome.storage.local.get('goals');
                    normalized = normalizeGoals(stored2.goals);
                    console.log('[EchoParrot][Dialer] goals after fetchGoals', {
                        count: normalized.length
                    });
                } catch (e) {
                    console.warn('[Content] fetchGoals request failed', e);
                }
            }

            currentObjectives = normalized;
            updateDialerObjectives(normalized);
        } catch (e) {
            console.warn('[Content] Failed loading dialer objectives', e);
        }
    };

    // Do not block dialer rendering on goals fetch.
    void loadObjectivesForDialer();
    if (enable && !dialer) {
        console.log('[EchoParrot][Dialer] creating dialer UI');
        const dialerContainer = document.createElement('div');
        dialerContainer.id = 'echoparrot-power-dialer';
        dialerContainer.style.cssText = `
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
        `;
        
        dialerContainer.innerHTML = `
            <div id="dialer-header" style="display: flex; align-items: center; cursor: pointer; padding-bottom: 10px; margin-bottom: 0; border-bottom: 1px solid #444; user-select: none;">
                <img src="${chrome.runtime.getURL('assets/favicon.ico')}"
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
                    ${[1, 2, 3, 4, 5, 6, 7, 8, 9, '*', 0, '#'].map(num => `
                        <button class="dialer-btn" data-number="${num}" style="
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
                            ${num}
                        </button>
                    `).join('')}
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
                    ${currentObjectives.filter(o => o && o.id).map(obj => `
                        <option value="${obj.id}">${obj.name}</option>
                    `).join('')}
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
        `;

        document.body.appendChild(dialerContainer);
    console.log('[EchoParrot][Dialer] dialer appended to body');
        void renderCallQueuePanel();

        // Minimize / maximize toggle
        const dialerBody = dialerContainer.querySelector('#dialer-body') as HTMLElement;
        const toggleBtn = dialerContainer.querySelector('#dialer-toggle') as HTMLButtonElement;
        const dialerHeader = dialerContainer.querySelector('#dialer-header') as HTMLElement;

        const applyCollapsed = (collapsed: boolean) => {
            if (dialerBody) dialerBody.style.display = collapsed ? 'none' : 'block';
            if (toggleBtn) toggleBtn.textContent = collapsed ? '+' : '−';
            dialerContainer.style.width = collapsed ? 'auto' : '300px';
        };

        // Restore persisted state
        chrome.storage.local.get('dialerCollapsed').then(({ dialerCollapsed }) => {
            applyCollapsed(!!dialerCollapsed);
        }).catch(() => null);

        const onToggle = (e: Event) => {
            // Only toggle when clicking the button or the header (not inputs inside body)
            if (!(e.target as HTMLElement).closest('#dialer-header')) return;
            const nowCollapsed = dialerBody.style.display !== 'none';
            applyCollapsed(nowCollapsed);
            chrome.storage.local.set({ dialerCollapsed: nowCollapsed }).catch(() => null);
        };

        dialerHeader.addEventListener('click', onToggle);

        const numberInput = dialerContainer.querySelector('#dialer-number-input') as HTMLInputElement;
        const numberDisplay = dialerContainer.querySelector('#dialer-number-display') as HTMLElement;
        
        // Gestion de la saisie manuelle
        numberInput.addEventListener('input', (e) => {
            const value = (e.target as HTMLInputElement).value;
            if (numberDisplay) {
                numberDisplay.textContent = value;
            }
        });

        // Gestion du collage (Ctrl+V)
        numberInput.addEventListener('paste', (e) => {
            e.preventDefault();
            const pastedText = e.clipboardData?.getData('text/plain') || '';
            numberInput.value += pastedText.replace(/[^\d+]/g, '');
            if (numberDisplay) {
                numberDisplay.textContent = numberInput.value;
            }
        });

        // Boutons du cadran
        dialerContainer.querySelectorAll('.dialer-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                numberInput.value += btn.getAttribute('data-number');
                if (numberDisplay) {
                    numberDisplay.textContent = numberInput.value;
                }
                numberInput.focus();
            });
        });

        // Bouton effacer
        dialerContainer.querySelector('#dialer-clear')?.addEventListener('click', () => {
            numberInput.value = '';
            if (numberDisplay) {
                numberDisplay.textContent = '';
            }
            numberInput.focus();
        });

        dialerContainer.addEventListener('click', async (event) => {
            const target = event.target as HTMLElement;
            if (target.closest('#echoparrot-queue-called')) {
                await updateCallQueueItem('called', true);
                return;
            }

            if (target.closest('#echoparrot-queue-failed')) {
                await updateCallQueueItem('failed', true);
                return;
            }

            if (target.closest('#echoparrot-queue-skip')) {
                await updateCallQueueItem('skipped', true);
                return;
            }

            if (target.closest('#echoparrot-queue-next')) {
                const { queue, index } = await getCallQueueState();
                await saveCallQueueState(queue, findNextPendingQueueIndex(queue, index));
                await renderCallQueuePanel();
                return;
            }

            if (target.closest('#echoparrot-queue-save-notes')) {
                await updateCallQueueItem(undefined, false);
            }
        });

        
   const showErrorNotification = (message: string) => {
    const existingError = document.getElementById('echoparrot-call-error');
    if (existingError) existingError.remove();

    const errorElement = document.createElement('div');
    errorElement.id = 'echoparrot-call-error';
    errorElement.style.cssText = `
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
    `;
    errorElement.textContent = message;
    document.body.appendChild(errorElement);

    setTimeout(() => {
        errorElement.style.opacity = '0';
        setTimeout(() => errorElement.remove(), 300);
    }, 5000);
};
const showSuccessNotification = (message: string) => {
    const existing = document.getElementById('echoparrot-call-success');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'echoparrot-call-success';
    el.style.cssText = `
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
    `;
    el.textContent = message;
    document.body.appendChild(el);

    setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 300);
    }, 5000);
};
// Bouton appeler
dialerContainer.querySelector('#dialer-call')?.addEventListener('click', async () => {
    const numberToCall = numberInput.value || (numberDisplay?.textContent || '');
    const objectiveSelect = dialerContainer.querySelector('#dialer-objective') as HTMLSelectElement;
    const selectedObjective = objectiveSelect?.value || '';
    
    if (numberToCall) {
        const cleanNumber = numberToCall.replace(/[^\d+]/g, '');
        if (cleanNumber.length >= 5) {
            // Validation de l'objectif
            if (!selectedObjective) {
                // Animation d'erreur si pas d'objectif sélectionné
                objectiveSelect.style.border = '2px solid #ff5252';
                setTimeout(() => {
                    objectiveSelect.style.border = '1px solid #555';
                }, 2000);
                return;
            }

            try {
                // 1. Démarrer l'appel côté serveur via l'endpoint /calls/start_new_call
                console.log('[Content] Calling startNewCall (start_new_call) with goalId=', selectedObjective, 'number=', cleanNumber);
                const response = await chrome.runtime.sendMessage({
                    action: 'startCall',
                    number: cleanNumber,
                    objective: selectedObjective
                });

                // 2. Enregistrer l'appel localement
                const objectiveName = currentObjectives.find(obj => obj.id === selectedObjective)?.name || '';

                console.log('[Content] startNewCall result:', response);

                if (response.success) {
                    // show success notification with server message (do NOT navigate away)
                    const serverMsg = response.data?.message || response.message || 'Call started successfully';
                    showSuccessNotification(serverMsg);

                    // 4. Sauvegarder localement les données de l'appel
                    await chrome.storage.local.set({ 
                        lastCall: {
                            number: cleanNumber,
                            objective: selectedObjective,
                            objectiveName,
                            timestamp: new Date().toISOString(),
                            serverResponse: response.data || null
                        }
                    });

                    // Animation de confirmation
                   // Dans la partie gestion du click sur dialer-call
const callBtn = dialerContainer.querySelector('#dialer-call') as HTMLElement;
if (callBtn) {
    callBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12L10 17L20 7" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;
    callBtn.style.background = '#43a047';
    
    setTimeout(() => {
        callBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.487 17.14L16.422 13.645C15.672 13.059 14.471 13.32 14.123 14.192C13.92 14.706 13.246 15.13 12.707 15.028C10.266 14.61 9.37596 13.72 8.96096 11.279C8.85796 10.74 9.27996 10.066 9.79496 9.864C10.666 9.516 10.926 8.315 10.341 7.565L6.85996 3.503C6.28096 2.758 5.11296 2.738 4.35096 3.5L2.90696 4.943C2.03996 5.81 1.81296 7.291 2.81096 8.28C5.75796 11.225 12.773 18.24 15.72 21.188C16.709 22.186 18.19 21.959 19.057 21.092L20.499 19.648C21.262 18.885 21.242 17.717 20.487 17.14Z" fill="white"/>
            </svg>
        `;
        callBtn.style.background = '#4CAF50';
    }, 2000);
}
                } else {//erreur de l'api
    showErrorNotification(`Erreur: ${response.error || "Échec de l'appel"}`);
}
            } catch (error) {
                console.error('Erreur lors de l\'appel:', error);
                alert("Une erreur s'est produite lors de l'appel");
            }
        } else {
            // Animation d'erreur pour numéro invalide
            numberInput.style.color = '#ff5252';
            setTimeout(() => {
                numberInput.style.color = '#ffffff';
            }, 1000);
        }
    }
});
    } else if (!enable && dialer) {
        console.log('[EchoParrot][Dialer] hiding existing dialer');
        dialer.style.opacity = '0';
        dialer.style.transform = 'translateY(10px)';
        setTimeout(() => dialer.remove(), 300);
    } else if (enable && dialer) {
        await renderCallQueuePanel();
    } else {
        console.log('[EchoParrot][Dialer] no DOM action', {
            enable,
            exists: !!dialer
        });
    }
};

// Fonction pour extraire les noms selon le CRM détecté
const extractNameFromGoogleContacts = (element: Element): string => {
    return extractNameGeneric(element, [
        '[data-contact-name]',
        '[aria-label][role="heading"]',
        'div[data-id="name"]',
        'div[data-id="email"] + div',
        '.b8HxTd > div:first-child'
    ]);
};

const extractNameFromHubspot = (element: Element): string => {
    return extractNameGeneric(element, [
        '[data-selenium-test="profile-name"]',
        '[data-test-id="crm-record-name"]',
        'a[href*="contacts"] span'
    ]);
};

const extractNameFromZoho = (element: Element): string => {
    return extractNameGeneric(element, [
        '.zd-name',
        '.recordDetailHeader .textOverflowEl',
        'span[role="heading"]'
    ]);
};

const extractNameFromPipedrive = (element: Element): string => {
    return extractNameGeneric(element, [
        '.personName',
        '.detailView .header-title',
        'a[data-test="person-name"]'
    ]);
};

const extractNameFromSalesforce = (element: Element): string => {
    return extractNameGeneric(element, [
        '.slds-page-header__title',
        'records-lwc-detail-panel h1',
        'slot[name="primaryField"]'
    ]);
};

const extractNameFromKarlia = (element: Element): string => {
    const normalize = (raw: string) =>
        (raw || '')
            .replace(/[\n\r\t]+/g, ' ')
            .replace(/\s{2,}/g, ' ')
            .trim();

    const isGarbage = (text: string) => {
        const t = normalize(text);
        const lower = t.toLowerCase();
        if (!t) return true;
        if (lower.includes('favicon_url')) return true;
        if (lower.includes('favicon') && lower.includes('title/*')) return true;
        if (/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(t)) return true;
        if (t.includes('/*') || t.includes('*/')) return true;
        return false;
    };

    const isPhoneLike = (text: string) => /^\+?[\d\s\-()]{6,}$/.test(text);
    const isEmailLike = (text: string) => /[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/.test(text);

    const row = element.closest('tbody tr') || element.closest('tr');
    if (!row) return extractNameGeneric(element, []);

    const table = row.closest('table');
    const cells = Array.from(row.querySelectorAll('td')) as HTMLElement[];

    // Prefer the column whose header includes "NOM"
    if (table && cells.length) {
        const ths = Array.from(table.querySelectorAll('thead th')) as HTMLElement[];
        const headers = ths.map(th => normalize(th.textContent || '').toLowerCase());
        const nameIndex = headers.findIndex(h => h === 'nom' || h.includes('nom') || h.includes('name'));
        if (nameIndex >= 0 && nameIndex < cells.length) {
            const cell = cells[nameIndex];
            const a = cell.querySelector('a') as HTMLAnchorElement | null;
            const t = normalize((a?.textContent || a?.getAttribute('title') || cell.getAttribute('title') || cell.textContent || ''));
            if (t && !isGarbage(t) && !isEmailLike(t) && !isPhoneLike(t) && t.length <= 80) return t;
        }
    }

    // Fallback: first meaningful link in the row
    const anchors = Array.from(row.querySelectorAll('a')) as HTMLAnchorElement[];
    for (const a of anchors) {
        const t = normalize(a.textContent || a.getAttribute('title') || '');
        if (!t) continue;
        if (isGarbage(t)) continue;
        if (isEmailLike(t) || isPhoneLike(t)) continue;
        if (t.length > 80) continue;
        return t;
    }

    // Fallback: first meaningful cell text
    for (const cell of cells) {
        const t = normalize(cell.textContent || cell.getAttribute('title') || '');
        if (!t) continue;
        if (isGarbage(t)) continue;
        if (isEmailLike(t) || isPhoneLike(t)) continue;
        const lower = t.toLowerCase();
        if (['répertoires', 'repertoires', 'exporter', 'importer', 'modifier', 'supprimer', 'actions'].some(w => lower.includes(w))) continue;
        if (t.length > 80) continue;
        return t;
    }

    return extractNameGeneric(element, []);
};

const extractNameFromSimpleCRM = (element: Element): string => {
    return extractNameGeneric(element, []);
};

const extractNameByCRM = (element: Element, crm: SupportedCRM | 'unknown'): string => {
    switch (crm) {
        case 'google_contacts':
            return extractNameFromGoogleContacts(element);
        case 'hubspot':
            return extractNameFromHubspot(element);
        case 'zoho':
            return extractNameFromZoho(element);
        case 'pipedrive':
            return extractNameFromPipedrive(element);
        case 'salesforce':
            return extractNameFromSalesforce(element);
        case 'karlia':
            return extractNameFromKarlia(element);
        case 'sellsy':
            return extractNameFromKarlia(element);
        case 'copper':
        case 'gorgias':
        case 'close':
        case 'freshsales':
        case 'odoo':
        default:
            return extractNameFromSimpleCRM(element);
    }
};

// Valide qu'un numéro est réel via libphonenumber-js
// On rejette uniquement si on est certain que le numéro est invalide :
// - avec pays configuré et libphonenumber dit invalide → false
// - avec + international et libphonenumber dit invalide → false
// - sans pays et sans +, on accepte (on ne peut pas déterminer la validité)
const isRealPhoneNumber = async (phone: string): Promise<boolean> => {
    try {
        const { defaultCountry } = await chrome.storage.local.get(['defaultCountry']);
        const { parsePhoneNumberFromString } = await import('libphonenumber-js');

        if (defaultCountry) {
            const parsed = parsePhoneNumberFromString(phone, defaultCountry);
            if (parsed) return parsed.isValid();
            // libphonenumber couldn't parse even with country → still accept
            return true;
        }

        // No default country: only validate if number starts with +
        const cleaned = phone.replace(/[^\d+]/g, '');
        if (cleaned.startsWith('+')) {
            const parsed = parsePhoneNumberFromString(phone);
            if (parsed) return parsed.isValid();
        }

        // No country context at all → accept the number
        return true;
    } catch {
        return true; // en cas d'erreur, on accepte plutôt que de bloquer
    }
};

// Crée un bouton de téléphone EchoParrot
const createPhoneButton = async (container: Element, phone: string, name: string) => {
    // Valider que le numéro est réel avant de créer le bouton
    const valid = await isRealPhoneNumber(phone);
    if (!valid) return;

    // Échapper les caractères spéciaux dans l'ID
    const cleanedPhone = phone.replace(/[\s\-()]/g, '');
    const escapedPhone = cleanedPhone.replace(/[+]/g, '\\$&');
    

    // Vérification des doublons avec le nouvel ID échappé
    if (container.querySelector('.echoparrot-btn-wrapper') || 
        document.getElementById(`echoparrot-btn-${cleanedPhone}`) || 
        container.classList.contains('echoparrot-original')) {
        return;
    }

    if (container instanceof HTMLElement) {
        container.classList.add('echoparrot-original');
        container.style.display = 'none';
    }

    const btnWrapper = document.createElement('div');
    btnWrapper.className = 'echoparrot-btn-wrapper';
    btnWrapper.id = `echoparrot-btn-${cleanedPhone}`; // Utiliser l'ID non échappé pour l'attribut id
    btnWrapper.setAttribute('data-phone', cleanedPhone);

    // Nettoyage avancé du nom pour éviter d'afficher toute la ligne (email, téléphone, labels...)
    let cleanedName = name.replace(/drag_indicator/i, '').trim();

    // Couper tout ce qui suit un email
    cleanedName = cleanedName.replace(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}).*$/i, '$1');

    // Si l'email est collé au nom, garder uniquement la partie avant l'email
    const emailIndex = cleanedName.search(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/i);
    if (emailIndex > 0) {
        cleanedName = cleanedName.substring(0, emailIndex).trim();
    }

    // Couper avant un numéro de téléphone international (+chiffres)
    cleanedName = cleanedName.replace(/(\+\d[\d\s()-]{5,}).*$/, '').trim();

    // Couper avant certains mots d'action fréquents (ex: "Aperçu" dans HubSpot)
    cleanedName = cleanedName.split(/\b(Aperçu|Preview|Voir|Voir plus)\b/i)[0].trim();

    // Normaliser les espaces
    cleanedName = cleanedName.replace(/\s{2,}/g, ' ');

    const checkboxId = `echoparrot-checkbox-${cleanedPhone}`;
    const formattedPhone = await formatPhoneNumber(phone);
    
    btnWrapper.innerHTML = `
        <input type="checkbox" id="${checkboxId}" class="echoparrot-checkbox" 
               data-phone="${cleanedPhone}" data-name="${escapeQueueText(cleanedName)}">
        <label for="${checkboxId}" class="echoparrot-btn" data-phone="${cleanedPhone}">
            <span class="echoparrot-btn-content">
                <img src="${chrome.runtime.getURL('assets/favicon.ico')}" class="echoparrot-phone-icon" alt="EchoParrot">
                <span class="echoparrot-phone-number" data-phone="${cleanedPhone}">${formattedPhone}</span>
            </span>
        </label>
    `;

    const checkbox = btnWrapper.querySelector('input[type="checkbox"]');
    if (checkbox) {
        const syncSelectionFromState = () => {
            const input = checkbox as HTMLInputElement;
            const nameFromDataset = (input.dataset?.name || '').trim() || 'Inconnu';
            const key = cleanedPhone;

            // Restore selection for recycled DOM nodes (Google Contacts virtual list)
            if (selectedContacts.has(cleanedPhone)) {
                input.checked = true;
                const existing = selectedContacts.get(cleanedPhone);
                const bestName = (existing?.name && existing.name !== 'Inconnu') ? existing.name : nameFromDataset;
                selectedContacts.set(key, { phone: cleanedPhone, name: bestName });
                return;
            }

            // Apply persistent select-all mode if enabled
            if (echoSelectAllState === true) {
                input.checked = true;
                selectedContacts.set(key, { phone: cleanedPhone, name: nameFromDataset });
            } else if (echoSelectAllState === false) {
                input.checked = false;
                selectedContacts.delete(key);
            }
        };

        syncSelectionFromState();

        checkbox.addEventListener('change', () => {
            const nameFromDataset = ((checkbox as HTMLInputElement).dataset?.name || '').trim() || 'Inconnu';
            const key = cleanedPhone;
            if ((checkbox as HTMLInputElement).checked) {
                const existing = selectedContacts.get(cleanedPhone);
                const bestName = (existing?.name && existing.name !== 'Inconnu') ? existing.name : nameFromDataset;
                selectedContacts.set(key, { phone: cleanedPhone, name: bestName });
            } else {
                selectedContacts.delete(key);
                // If user starts manually tweaking selection, we stop forcing a global mode
                echoSelectAllState = null;
            }
            saveSelectionToStorage();
        });
    }

    if (!container.parentNode?.querySelector(`#echoparrot-btn-${escapedPhone}`)) {
        container.parentNode?.insertBefore(btnWrapper, container);
    }
};

// Améliore les numéros de téléphone sur la page
const enhancePhoneNumbers = () => {
    if (isSiteBlacklisted()) {
        console.log('[EchoParrot] Site blacklisté - fonctionnalités désactivées');
        return;
    }

    try {
        const currentCRM = detectCurrentCRM();

        if ((currentCRM as string) === 'unknown') {
            return;
        }

        const phoneLinks = document.querySelectorAll('a[href^="tel:"]');
        if (phoneLinks.length > 0) {
            phoneLinks.forEach(link => {
                const phone = link.textContent?.trim() || '';
                if (phone) {
                    const cleanPhone = phone.replace(/^Appeler\s*\(([^)]+)\)$/, '$1').trim();
                    const name = extractNameByCRM(link, currentCRM);
                    const parent = link.parentElement || link;
                    if (parent) {
                        createPhoneButton(parent, cleanPhone, name);
                    }
                }
            });
            return;
        }

        const basePhoneSelectors = `
            div[role="cell"]:not(.echoparrot-btn-wrapper),
            td:not(.echoparrot-btn-wrapper),
            [itemprop="telephone"],
            .phone-number,
            span.phone
        `;

        const crmSpecificSelectors: Record<SupportedCRM, string> = {
            google_contacts: '[data-field="phone"], [data-type="phone"]',
            hubspot: '[data-field="phone"], [data-test-id="phone"]',
            zoho: '[data-zcqa="phone"]',
            pipedrive: '[data-test="phone"]',
            copper: '[data-field="phone"]',
            salesforce: 'lightning-formatted-phone, [data-fieldname="Phone"]',
            gorgias: '[data-field="phone"]',
            close: '[data-test="phone-number"]',
            freshsales: '[data-test="phone"]',
            karlia: '[data-field="phone"]',
            sellsy: '[data-field="phone"]',
            odoo: '[name="phone"], [name="mobile"]'
        };

        const selectors =
            (currentCRM as string) !== 'unknown'
                ? `${basePhoneSelectors}, ${crmSpecificSelectors[currentCRM as SupportedCRM]}`
                : basePhoneSelectors;

        const phoneElements = document.querySelectorAll(selectors);

        phoneElements.forEach(el => {
            const text = el.textContent || '';
            const phoneRegex = /(\+?\d[\d\s\-()]{7,}\d)/g;
            const matches = text.match(phoneRegex) || [];

            matches.forEach(phone => {
                const name = extractNameByCRM(el, currentCRM);
                createPhoneButton(el, phone, name);
            });
        });

        if (retryCount < MAX_RETRIES) {
            retryCount++;
            setTimeout(enhancePhoneNumbers, RETRY_DELAY * retryCount);
        }
    } catch (error) {
        console.error('Erreur dans enhancePhoneNumbers:', error);
    }
};

// Initialise l'observateur de mutations
const initObserver = (): MutationObserver => {
    const observer = new MutationObserver((mutations) => {
        if (isSiteBlacklisted()) return;
        
        mutations.forEach((mutation) => {
            if (mutation.addedNodes.length > 0) {
                enhancePhoneNumbers();
            }
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: false,
        characterData: false
    });

    return observer;
};

// Ajoute les boutons de contrôle
const addControlButtons = () => {
    if (isSiteBlacklisted() || document.getElementById('echoparrot-control-buttons')) return;
    const currentCRM = detectCurrentCRM();
    const isCrmPage = (currentCRM as string) !== 'unknown';

    const buttonsContainer = document.createElement('div');
    buttonsContainer.id = 'echoparrot-control-buttons';
    buttonsContainer.style.cssText = `
        position: fixed;
        top: 50px;
        right: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        z-index: 9999;
    `;

    const selectAllBtn = document.createElement('button');
selectAllBtn.id = 'echoparrot-select-all';
selectAllBtn.style.cssText = `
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
`;

// Création du logo 
const logoImgSelectAll = document.createElement('img');
logoImgSelectAll.src = chrome.runtime.getURL('assets/favicon.ico');
logoImgSelectAll.alt = 'EchoParrot Logo';
logoImgSelectAll.style.width = '16px';
logoImgSelectAll.style.height = '16px';
logoImgSelectAll.style.objectFit = 'contain';

// Texte du bouton
const selectAllBtnText = document.createElement('span');
selectAllBtnText.textContent = 'Sélectionner tout';

// Ajout des éléments au bouton
selectAllBtn.appendChild(logoImgSelectAll);
selectAllBtn.appendChild(selectAllBtnText);

// Style au survol pour ce bouton
const selectAllHoverStyle = `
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
`;

const selectAllStyleElement = document.createElement('style');
selectAllStyleElement.textContent = selectAllHoverStyle;
document.head.appendChild(selectAllStyleElement);

    selectAllBtn.addEventListener('click', async () => {
        const currentCRM = detectCurrentCRM();

        const setSelectAllLabel = (label: string) => {
            const span = selectAllBtn.querySelector('span');
            if (span) span.textContent = label;
            else selectAllBtn.textContent = label;
        };

        // CRM-specific: Sellsy & Karlia have table rows where we must toggle the row checkboxes
        if ((currentCRM as string) === 'sellsy' || (currentCRM as string) === 'karlia') {
            const toggleCheckboxTo = (cb: HTMLInputElement, desired: boolean) => {
                if (cb.disabled) return;
                if (cb.checked === desired) return;
                try {
                    cb.click();
                } catch {
                    cb.checked = desired;
                }
                cb.dispatchEvent(new Event('input', { bubbles: true }));
                cb.dispatchEvent(new Event('change', { bubbles: true }));
            };

            const visibleRowCheckboxes = () => {
                const rows = Array.from(document.querySelectorAll('table tbody tr')) as HTMLTableRowElement[];
                const cbs = rows
                    .map(r => r.querySelector('input[type="checkbox"]') as HTMLInputElement | null)
                    .filter((cb): cb is HTMLInputElement => !!cb)
                    .filter(cb => !cb.classList.contains('echoparrot-checkbox') && cb.offsetParent !== null);
                return { rows, cbs };
            };

            const { rows, cbs } = visibleRowCheckboxes();
            if (rows.length > 0 && cbs.length > 0) {
                const desired = cbs.some(cb => !cb.checked);

                // Karlia often supports a master checkbox in the table header; prefer clicking it.
                const table = rows[0].closest('table');
                const headerCb = table?.querySelector('thead input[type="checkbox"]') as HTMLInputElement | null;
                if (headerCb && headerCb.offsetParent !== null && !headerCb.classList.contains('echoparrot-checkbox')) {
                    toggleCheckboxTo(headerCb, desired);
                }

                // Verify and fall back to toggling row checkboxes individually
                const after = visibleRowCheckboxes().cbs;
                const stillWrong = after.some(cb => cb.checked !== desired);
                if (stillWrong) {
                    after.forEach(cb => toggleCheckboxTo(cb, desired));
                }

                setSelectAllLabel(desired ? 'Désélectionner tout' : 'Sélectionner tout');
                return;
            }
        }

        // Try to toggle EchoParrot checkboxes first
        const toggleEchoCheckboxes = (desired: boolean) => {
            const echoCheckboxes = document.querySelectorAll('.echoparrot-checkbox') as NodeListOf<HTMLInputElement>;
            echoCheckboxes.forEach(checkbox => {
                checkbox.checked = desired;
                checkbox.dispatchEvent(new Event('change', { bubbles: true }));
            });
            return echoCheckboxes.length;
        };

        const echoCheckboxes = document.querySelectorAll('.echoparrot-checkbox') as NodeListOf<HTMLInputElement>;
        const anyEchoUnchecked = Array.from(echoCheckboxes).some(checkbox => !checkbox.checked);
        const desired = anyEchoUnchecked;

        // Google Contacts uses a virtualized list. "Sélectionner tout" should be instant and
        // must NOT auto-scroll the page. We only toggle what's currently rendered, and we rely
        // on `echoSelectAllState` so newly injected rows inherit the selection as the user scrolls.
        const selectAllVisibleGoogleContacts = (desiredState: boolean) => {
            if (!desiredState) selectedContacts.clear();
            toggleEchoCheckboxes(desiredState);
        };

        if (echoCheckboxes.length > 0) {
            // Keep a persistent mode so newly injected checkboxes inherit state
            echoSelectAllState = desired;

            if ((currentCRM as string) === 'google_contacts') {
                selectAllVisibleGoogleContacts(desired);
            } else {
                if (!desired) selectedContacts.clear();
                toggleEchoCheckboxes(desired);
            }
            setSelectAllLabel(desired ? 'Désélectionner tout' : 'Sélectionner tout');
            return;
        }

        // Fallback: try to toggle native checkboxes shown by the CRM (karlia, sellsy...)
        const nativeSelectorCandidates = [
            'table input[type="checkbox"]',
            '.contact-list input[type="checkbox"]',
            '.contacts input[type="checkbox"]',
            '[role="list"] input[type="checkbox"]',
            'input[type="checkbox"]'
        ];

        let nativeBoxes: HTMLInputElement[] = [];
        for (const sel of nativeSelectorCandidates) {
            const found = Array.from(document.querySelectorAll(sel) as NodeListOf<HTMLInputElement>)
                .filter(b => !b.classList.contains('echoparrot-checkbox') && b.offsetParent !== null);
            if (found.length) {
                nativeBoxes = found;
                break;
            }
        }

        const anyNativeUnchecked = nativeBoxes.some(b => !b.checked);
        nativeBoxes.forEach(b => {
            b.checked = anyNativeUnchecked;
            b.dispatchEvent(new Event('change', { bubbles: true }));
        });
                setSelectAllLabel(anyNativeUnchecked ? 'Désélectionner tout' : 'Sélectionner tout');
      });

      const sendBtn = document.createElement('button');
      sendBtn.id = 'echoparrot-send-selected';
      sendBtn.style.cssText = `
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
      `;
      
      // Création de l'élément image pour  logo
      const logoImg = document.createElement('img');
      logoImg.src = chrome.runtime.getURL('assets/favicon.ico');
      logoImg.alt = 'EchoParrot Logo';
      logoImg.style.width = '16px';
      logoImg.style.height = '16px';
      logoImg.style.objectFit = 'contain';
      
      // Texte du bouton
      const btnText = document.createElement('span');
      btnText.textContent = 'Envoyer les contacts sélectionnés';
      
      // Ajout des éléments au bouton
      sendBtn.appendChild(logoImg);
      sendBtn.appendChild(btnText);
      
      // Style au survol
      const hoverStyle = `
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
      `;
      
      const styleElement = document.createElement('style');
      styleElement.textContent = hoverStyle;
      document.head.appendChild(styleElement);

    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    // Google Contacts uses a virtualized list. When "select all" is active, only visible rows
    // are immediately present in the DOM. This pass scrolls through the list once so all rows
    // get rendered, enhanced and selected before opening the popup.
    const hydrateGoogleVirtualizedSelection = async () => {
        if (detectCurrentCRM() !== 'google_contacts' || echoSelectAllState !== true) return;

        const getScrollableContainer = (): HTMLElement => {
            const row = document.querySelector('div[role="listitem"], div[role="row"]');
            if (row) {
                let parent = row.parentElement;
                while (parent) {
                    const style = window.getComputedStyle(parent);
                    const scrollable = (style.overflowY === 'auto' || style.overflowY === 'scroll') && parent.scrollHeight > parent.clientHeight + 20;
                    if (scrollable) return parent;
                    parent = parent.parentElement;
                }
            }

            const allScrollable = Array.from(document.querySelectorAll('div, section, main'))
                .filter((el): el is HTMLElement => el instanceof HTMLElement)
                .filter(el => {
                    const style = window.getComputedStyle(el);
                    return (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 20;
                })
                .sort((a, b) => b.scrollHeight - a.scrollHeight);

            if (allScrollable.length > 0) return allScrollable[0];
            return (document.scrollingElement as HTMLElement) || document.documentElement;
        };

        const scroller = getScrollableContainer();
        const startTop = scroller.scrollTop;
        const maxLoops = 80;
        let stableLoops = 0;
        let previousTop = -1;

        for (let i = 0; i < maxLoops; i++) {
            enhancePhoneNumbers();
            await sleep(90);

            const currentTop = scroller.scrollTop;
            const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);

            if (maxTop <= 0 || currentTop >= maxTop - 2) {
                stableLoops += 1;
                if (stableLoops >= 2) break;
            } else {
                scroller.scrollTop = Math.min(maxTop, currentTop + Math.max(120, Math.floor(scroller.clientHeight * 0.85)));
                scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
                await sleep(120);
            }

            if (previousTop === scroller.scrollTop) {
                stableLoops += 1;
                if (stableLoops >= 4) break;
            } else {
                stableLoops = 0;
            }
            previousTop = scroller.scrollTop;
        }

        // One extra enhance pass at bottom, then restore previous viewport position.
        enhancePhoneNumbers();
        await sleep(90);
        scroller.scrollTop = startTop;
        scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
        await sleep(40);
    };

    sendBtn.addEventListener('click', async () => {
        const currentCRM = detectCurrentCRM();
        const sourceUrl = window.location.href;

        // Ensure "select all" contains all virtualized Google Contacts rows before building payload.
        await hydrateGoogleVirtualizedSelection();

        // Build a contact list from selections.
        // IMPORTANT: dedupe by phone so repeated numbers are sent once.
        const contactList: any[] = [];
        const seenKeys = new Set<string>();

        const pushContact = (phoneRaw: string | null | undefined, nameRaw: string | null | undefined) => {
            const phone = (phoneRaw || '').replace(/[^\d+]/g, '');
            const name = (nameRaw || '').trim() || 'Inconnu';
            if (!phone || phone.length < 5) return;
            const key = phone;
            if (seenKeys.has(key)) return;
            seenKeys.add(key);
            contactList.push({
                id: `${phone}-${btoa(unescape(encodeURIComponent(name))).slice(0, 12)}`,
                name,
                phone,
                timestamp: new Date().toISOString(),
                groupId: 'default',
                crm: (currentCRM as string) !== 'unknown' ? currentCRM : undefined,
                sourceUrl
            });
        };

        // Start with EchoParrot-selected contacts (deduped by phone)
        Array.from(selectedContacts.values()).forEach(({ phone, name }) => {
            pushContact(phone, name);
        });

        const phoneMatchRegex = /(\+?\d[\d\s\-()]{5,}\d)/g;
        const phoneLikeRegex = /\+?\d[\d\s\-()]{5,}\d/;
        const emailLikeRegex = /[@\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/;

        const normalizePhone = (raw: string) => raw.replace(/[^\d+]/g, '');

        const normalizeName = (raw: string) =>
            (raw || '')
                .replace(/[\n\r\t]+/g, ' ')
                .replace(/\s{2,}/g, ' ')
                .trim()
                .substring(0, 80);

        const isRowSelected = (row: Element) => {
            const cb = row.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
            if (cb) {
                return !!cb.checked || cb.getAttribute('aria-checked') === 'true' || cb.getAttribute('data-state') === 'checked';
            }
            // fallback for custom checkbox implementations
            const aria = row.querySelector('[role="checkbox"][aria-checked="true"]');
            if (aria) return true;
            return row.classList.contains('selected') || row.classList.contains('is-selected');
        };

        const pickBestPhoneFromText = (text: string): string | null => {
            const matches = text.match(phoneMatchRegex) || [];
            const normalizedUnique: string[] = [];
            for (const m of matches) {
                const n = normalizePhone(m);
                if (!n || n.length < 5) continue;
                if (!normalizedUnique.includes(n)) normalizedUnique.push(n);
            }
            if (normalizedUnique.length === 0) return null;

            // Fix common duplication like 0623...0623...
            const first = normalizedUnique[0];
            if (first.length % 2 === 0) {
                const half = first.substring(0, first.length / 2);
                if (half && half + half === first) return half;
            }
            return first;
        };

        const extractFromRow = (el: Element | null, crm: SupportedCRM | 'unknown') => {
            if (!el) return { phone: null as string | null, name: '' };
            const row = (
                // For Karlia/Sellsy, ensure we stay within the actual table row
                ((crm as string) === 'karlia' || (crm as string) === 'sellsy'
                    ? (el.closest('tbody tr') || el.closest('tr'))
                    : null)
            ) || el.closest('tr, li, div[role="listitem"], .contact-row, .contact-item, [role="row"]') || el;
            if (!row) return { phone: null as string | null, name: '' };

            // Phone: prefer our injected EchoParrot phone element
            const epPhoneEl = row.querySelector('.echoparrot-phone-number') as HTMLElement | null;
            const epPhone = epPhoneEl?.getAttribute('data-phone') || epPhoneEl?.textContent || '';
            const epPhoneNorm = normalizePhone(epPhone);

            // Phone: or tel: links
            const telLink = row.querySelector('a[href^="tel:"]') as HTMLAnchorElement | null;
            const telPhoneNorm = normalizePhone((telLink?.getAttribute('href') || '').replace(/^tel:/i, ''));

            // Fallback: regex on row text, de-duplicated
            const rowText = normalizeName(row.textContent || '');
            const regexPhoneNorm = pickBestPhoneFromText(rowText);

            const phone = (epPhoneNorm && epPhoneNorm.length >= 5)
                ? epPhoneNorm
                : (telPhoneNorm && telPhoneNorm.length >= 5)
                    ? telPhoneNorm
                    : regexPhoneNorm;

            // Name: prefer obvious name elements
            let name = '';
            const strong = row.querySelector('strong, .name, .contact-name, [data-contact-name], h1, h2, h3') as HTMLElement | null;
            if (strong?.textContent) name = normalizeName(strong.textContent);

            // Karlia: name is typically a link in the NOM column
            if (!name && (crm as string) === 'karlia') {
                const anchors = Array.from(row.querySelectorAll('a')) as HTMLAnchorElement[];
                for (const a of anchors) {
                    const t = normalizeName(a.textContent || '');
                    if (!t) continue;
                    if (emailLikeRegex.test(t)) continue;
                    if (phoneLikeRegex.test(t)) continue;
                    if (t.length > 60) continue;
                    name = t;
                    break;
                }
            }

            // For tables, try first meaningful text cell
            if (!name && (row as HTMLElement).querySelectorAll) {
                const cells = Array.from(row.querySelectorAll('td')) as HTMLElement[];
                for (const cell of cells) {
                    const t = normalizeName(cell.textContent || '');
                    if (!t) continue;
                    if (emailLikeRegex.test(t)) continue;
                    if (phoneLikeRegex.test(t)) continue;
                    // Skip obvious UI/action words commonly present in Karlia/Sellsy
                    const lower = t.toLowerCase();
                    if (['répertoires', 'nouveau', 'client', 'champs', 'personnalis', 'recherche', 'doublons', 'corbeille', 'exporter', 'importer', 'actions'].some(w => lower.includes(w))) {
                        continue;
                    }
                    if (t.length > 60) continue;
                    name = t;
                    break;
                }
            }

            if (!name) {
                // fallback: first token that isn't phone/email
                const tokens = (row.textContent || '').split(/\n|\r|\t|\s{2,}|\|/).map(t => normalizeName(t)).filter(Boolean);
                for (const t of tokens) {
                    if (emailLikeRegex.test(t)) continue;
                    if (phoneLikeRegex.test(t)) continue;
                    if (t.length > 60) continue;
                    name = t;
                    break;
                }
            }

            return { phone, name };
        };

        // Also include native checked checkboxes from CRM tables/lists (exclude header/select-all)
        const nativeChecked = Array.from(document.querySelectorAll('input[type="checkbox"]') as NodeListOf<HTMLInputElement>)
            .filter(cb => {
                if (cb.classList.contains('echoparrot-checkbox')) return false;
                if (!(cb.checked || cb.getAttribute('aria-checked') === 'true' || cb.getAttribute('data-state') === 'checked')) return false;
                // Prefer row checkboxes
                const row = cb.closest('tbody tr, ul li, [role="listitem"]');
                return !!row;
            });

        nativeChecked.forEach(cb => {
            const { phone, name } = extractFromRow(cb, currentCRM);
            pushContact(phone || undefined, name || undefined);
        });

        // CRM-specific: Sellsy/Karlia selection is reliably represented at the row level
        if ((currentCRM as string) === 'sellsy' || (currentCRM as string) === 'karlia') {
            const rows = Array.from(document.querySelectorAll('table tbody tr')) as Element[];
            rows.forEach(r => {
                if (!isRowSelected(r)) return;
                const { phone, name } = extractFromRow(r, currentCRM);
                pushContact(phone || undefined, name || undefined);
            });
        }

        if (contactList.length === 0) {
            alert("Aucun numéro sélectionné.");
            return;
        }

        clearSelectionFromStorage();
        selectedContacts.clear();
        echoSelectAllState = null;
        document.querySelectorAll<HTMLInputElement>('.echoparrot-checkbox').forEach(cb => { cb.checked = false; });

        try {
            const queueItems: CallQueueItem[] = contactList
                .map((contact, index) => normalizeCallQueueItem({
                    ...contact,
                    status: 'pending',
                    notes: ''
                }, index))
                .filter((item: CallQueueItem | null): item is CallQueueItem => !!item);

            if (queueItems.length > 0) {
                await saveCallQueueState(queueItems, 0);
                await togglePowerDialer(true);
                await renderCallQueuePanel();
                showQueueToast(queueItems.length);
            }

            const response = await chrome.runtime.sendMessage({
                action: 'openPopupAndSaveMultipleContacts',
                contacts: contactList
            });

            if (!response?.success) {
                console.error("Échec de l'envoi des contacts", response?.error);
                alert("Erreur lors de l'envoi des contacts" + (response?.error ? ` : ${response.error}` : ''));
            }
        } catch (error) {
            console.error('Erreur lors de l\'envoi des contacts :', error);
            alert("Erreur lors de l'envoi des contacts");
        }
    });

    const scrapeBtn = document.createElement('button');
    scrapeBtn.id = 'echoparrot-scrape-page';
    scrapeBtn.style.cssText = `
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
    `;

    const scrapeLogo = document.createElement('img');
    scrapeLogo.src = chrome.runtime.getURL('assets/favicon.ico');
    scrapeLogo.alt = 'EchoParrot Logo';
    scrapeLogo.style.width = '16px';
    scrapeLogo.style.height = '16px';
    scrapeLogo.style.objectFit = 'contain';

    const scrapeBtnText = document.createElement('span');
    scrapeBtnText.textContent = 'Scraper la page';

    scrapeBtn.appendChild(scrapeLogo);
    scrapeBtn.appendChild(scrapeBtnText);

    const scrapeHoverStyle = `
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
    `;

    const scrapeStyleElement = document.createElement('style');
    scrapeStyleElement.textContent = scrapeHoverStyle;
    document.head.appendChild(scrapeStyleElement);

    const hasScraperAuth = async (): Promise<boolean> => {
        try {
            const auth = await chrome.storage.local.get([
                'isLoggedIn',
                'accessToken',
                'token',
                'refreshToken',
                'jwtToken'
            ]);
            return !!(
                auth?.isLoggedIn ||
                auth?.accessToken ||
                auth?.token ||
                auth?.refreshToken ||
                auth?.jwtToken
            );
        } catch {
            return false;
        }
    };

    const waitForScraperAuth = async (timeoutMs = 180000, pollMs = 1000): Promise<boolean> => {
        const startedAt = Date.now();
        while (Date.now() - startedAt < timeoutMs) {
            if (await hasScraperAuth()) return true;
            await new Promise<void>((resolve) => setTimeout(resolve, pollMs));
        }
        return false;
    };

    const ensureScraperAuthBeforeScrape = async (): Promise<boolean> => {
        if (await hasScraperAuth()) return true;

        let loginWindowId: number | undefined;
        try {
            const openResp = await chrome.runtime.sendMessage({ action: 'openLoginPopup' });
            if (openResp?.success && typeof openResp.windowId === 'number') {
                loginWindowId = openResp.windowId;
            }
        } catch {
            // ignore popup open errors and still wait for potential auth change
        }

        const authenticated = await waitForScraperAuth();

        if (authenticated && typeof loginWindowId === 'number') {
            try {
                await chrome.runtime.sendMessage({ action: 'closePopupWindow', windowId: loginWindowId });
            } catch {
                // ignore close popup errors
            }
            return true;
        }

        if (!authenticated) {
            alert('Connexion EchoParrot requise avant de lancer le scraper.');
        }

        return authenticated;
    };

    scrapeBtn.addEventListener('click', async () => {
        const canStartScraper = await ensureScraperAuthBeforeScrape();
        if (!canStartScraper) return;

        const result = await openVisualScrapeSelector(300);
        if (result === null) return;
        if (!result?.success) {
            alert('Échec du scraping sur cette page.');
            return;
        }

        if (result?.multiPageRequest) {
            const multiSelection = await openMultiPageScrapeSelector(window.location.href);
            if (!multiSelection) return;

            const authenticated = await hasScraperAuth();
            if (!authenticated) {
                alert('Connexion EchoParrot requise avant le scraping multi-pages.');
                return;
            }

            const sections: string[] = [];
            let extractedPages = 0;

            for (const pageUrl of multiSelection.urls) {
                try {
                    const response = await fetch(pageUrl, { credentials: 'include' });
                    const contentType = (response.headers.get('content-type') || '').toLowerCase();
                    if (!response.ok || !contentType.includes('text/html')) {
                        continue;
                    }

                    const html = await response.text();
                    const pageTexts = extractTextsFromHtmlDocument(html, 120);
                    if (pageTexts.length === 0) continue;

                    extractedPages += 1;
                    sections.push(`URL: ${pageUrl}\n${pageTexts.join('\n')}`);
                } catch {
                    // ignore per-page fetch errors and continue
                }
            }

            if (sections.length === 0) {
                alert('Aucun contenu exploitable trouvé sur les pages sélectionnées.');
                return;
            }

            const fileContentText = sections.join('\n\n-----\n\n');

            try {
                const baseName = `Scraping multi-pages (${multiSelection.mode}) - ${window.location.hostname}`;
                const uniqueSuffix = new Date().toISOString().slice(0, 19).replace(/[-T:]/g, '');
                const ragPayload = {
                    name: `${baseName} | ${uniqueSuffix}`,
                    file: window.location.origin,
                    file_type: 'text/plain',
                    rag_type: 'plugin',
                    file_content_text: fileContentText
                };

                const saveResp = await chrome.runtime.sendMessage({
                    action: 'saveScrapedContentToRag',
                    payload: ragPayload
                });

                if (!saveResp?.success) {
                    const errMsg = saveResp?.error ? ` (${saveResp.error})` : '';
                    alert(`Extraction multi-pages terminée (${extractedPages}/${multiSelection.urls.length}), mais l'envoi a échoué${errMsg}.`);
                    return;
                }

                const ragId = saveResp?.data?.rag_id || saveResp?.data?.data?.rag_id || '';
                const status = saveResp?.status ? `HTTP ${saveResp.status}` : 'HTTP ?';
                const ragSuffix = ragId ? ` | rag_id: ${ragId}` : '';
                alert(`✅ Extraction multi-pages envoyée (${extractedPages}/${multiSelection.urls.length}) - ${status}${ragSuffix}`);
            } catch (error) {
                const msg = error instanceof Error ? error.message : 'Erreur inconnue';
                alert(`Extraction multi-pages terminée (${extractedPages}/${multiSelection.urls.length}), mais l'envoi a échoué (${msg}).`);
            }
            return;
        }

        const rawTexts: string[] = Array.isArray(result.texts)
            ? result.texts.map((entry: unknown) => String(entry ?? ''))
            : [];
        const metadata = result?.metadata || {};
        const texts = rawTexts;

        try {
            console.group('[EchoParrot][Scraper] Résultat extraction');
            console.log('URL:', metadata.url || window.location.href);
            console.log('Titre:', metadata.title || document.title);
            console.log('Mode de sélection:', metadata.selectionMode || 'fallback');
                console.log('Type de site:', metadata.siteType || 'generic');
                console.log('Stratégie extraction:', metadata.extractionStrategy || metadata.extractionMode || 'unknown');
                console.log('Racine extraction:', metadata.extractionRoot || 'unknown');
            
            console.log(
                'Logique d\'extraction:',
                metadata.usedFallback
                    ? 'Extraction adaptative de la page'
                    : 'Extraction via sélection visuelle'
            );
            console.log('Éléments ciblés trouvés:', metadata.matchedElements ?? 0);
            console.log('Nombre de textes extraits:', metadata.extractedCount ?? texts.length);
            console.log('Textes extraits:', texts);
            console.groupEnd();
        } catch {
            // ignore logging errors
        }

        if (texts.length === 0) {
            console.log('[EchoParrot][Scraper] Aucun texte trouvé.');
            return;
        }

        // Normalize each slide to a single line and build an array-style string
        const singleLineTexts = texts.map(t => String(t ?? '').replace(/\s+/g, ' ').trim());
        const fileContentText = `[\n${singleLineTexts.map(s => `  ${JSON.stringify(s)}`).join(',\n')}\n]`;

        // Always allow local scraping tests without login. Copy the formatted array to clipboard.
        try {
            await navigator.clipboard.writeText(fileContentText);
            console.log(`[EchoParrot][Scraper] ${singleLineTexts.length} texte(s) copiés dans le presse-papiers.`);
        } catch {
            console.log('[EchoParrot][Scraper] Copie automatique impossible sur ce site.');
        }

        // Do not show modal alerts here; use console logs instead and proceed if authenticated.
        const authenticated = await hasScraperAuth();
        if (!authenticated) {
            console.log(`Extraction terminée (${singleLineTexts.length} texte(s)). Mode test sans connexion: données copiées localement.`);
            return;
        }

        try {
            const baseName = String(metadata.title || document.title || 'Scraped Content').trim();
            const uniqueSuffix = new Date().toISOString().slice(0, 19).replace(/[-T:]/g, '');
            const ragPayload = {
                name: `${baseName} | ${uniqueSuffix}`,
                file: metadata.file || metadata.url || window.location.href,
                file_type: 'text/plain',
                rag_type: 'plugin',
                file_content_text: fileContentText
            };

            console.group('[EchoParrot][Scraper][API] Envoi vers EchoParrot');
            console.log('Endpoint action:', 'saveScrapedContentToRag');
            console.log('Payload meta:', {
                name: ragPayload.name,
                file: ragPayload.file,
                file_type: ragPayload.file_type,
                rag_type: ragPayload.rag_type,
                file_content_text: ragPayload.file_content_text
            });

            const saveResp = await chrome.runtime.sendMessage({
                action: 'saveScrapedContentToRag',
                payload: ragPayload
            });

            console.log('Réponse API:', saveResp);
            console.groupEnd();

            if (!saveResp?.success) {
                const errMsg = saveResp?.error ? ` (${saveResp.error})` : '';
                alert(`Extraction terminée (${texts.length} texte(s)), mais l'envoi vers EchoParrot a échoué${errMsg}.`);
                return;
            }

            const ragId = saveResp?.data?.rag_id || saveResp?.data?.data?.rag_id || '';
            const status = saveResp?.status ? `HTTP ${saveResp.status}` : 'HTTP ?';
            const ragSuffix = ragId ? ` | rag_id: ${ragId}` : '';
            alert(`✅ Extraction envoyée vers EchoParrot (${texts.length} texte(s)) - ${status}${ragSuffix}`);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Erreur inconnue';
            console.error('[EchoParrot][Scraper][API] Exception envoi RAG:', error);
            alert(`Extraction terminée (${texts.length} texte(s)), mais l'envoi vers EchoParrot a échoué (${msg}).`);
            return;
        }
    });

    if (isCrmPage) {
        buttonsContainer.appendChild(selectAllBtn);
        buttonsContainer.appendChild(sendBtn);
    } else {
        buttonsContainer.appendChild(scrapeBtn);
    }
    document.body.appendChild(buttonsContainer);
};

// Fonction pour activer/désactiver toutes les fonctionnalités
const toggleFeatures = async () => {
    const settings = await chrome.storage.local.get([
        'isClick2CallEnabled',
        'isNumberOverlayEnabled'
    ]);

    const click2CallEnabled = settings.isClick2CallEnabled ?? true;
    console.log('[EchoParrot][Init] toggleFeatures', {
        click2CallEnabled,
        numberOverlayEnabled: !!settings.isNumberOverlayEnabled
    });

    // Default to enabled when missing
    if (click2CallEnabled) {
        setupClickToCall();
    } else {
        if (clickToCallHandler) {
            document.removeEventListener('click', clickToCallHandler);
            clickToCallHandler = null;
        }
    }

    // Show dialer immediately on CRM page load.
    togglePowerDialer(true);

    toggleNumberOverlay(!!settings.isNumberOverlayEnabled);
};

// Initialisation principale
const initializeEchoParrot = async () => {
    console.log('[EchoParrot][Init] initializeEchoParrot start', {
        url: window.location.href
    });
    if (isSiteBlacklisted()) {
        console.log('[EchoParrot][Init] blocked by blacklist');
        showDisabledNotice();
        return;
    }

    cleanAllEchoParrotElements();
    selectedContacts.clear();
    await restoreSelectionFromStorage();
    const currentCRM = detectCurrentCRM();
    const isCrmPage = (currentCRM as string) !== 'unknown';
    console.log('[EchoParrot][Init] crm detection', {
        currentCRM,
        isCrmPage
    });
    
    currentObserver = initObserver();
    addControlButtons();
    
    if (isCrmPage) {
        console.log('[EchoParrot][Init] CRM page init flow');
        enhancePhoneNumbers();
        await toggleFeatures();

        currentInterval = window.setInterval(() => {
            enhancePhoneNumbers();
        }, 5000);
        return;
    }

    if (clickToCallHandler) {
        document.removeEventListener('click', clickToCallHandler);
        clickToCallHandler = null;
    }
    togglePowerDialer(false);

};

// Nettoyage complet
const destroyEchoParrot = () => {
    if (currentObserver) {
        currentObserver.disconnect();
        currentObserver = null;
    }

    if (currentInterval) {
        clearInterval(currentInterval);
        currentInterval = null;
    }

    if (clickToCallHandler) {
        document.removeEventListener('click', clickToCallHandler);
        clickToCallHandler = null;
    }

    cleanAllEchoParrotElements();
    selectedContacts.clear();
};

// Gestion de la blacklist
const handleBlacklistUpdate = (isBlacklisted: boolean) => {
    if (isBlacklisted) {
        destroyEchoParrot();
        showDisabledNotice();
    } else {
        initializeEchoParrot();
    }
};

// Initialisation au chargement
const init = async () => {
    const { blacklistedWebsites = [] } = await chrome.storage.local.get('blacklistedWebsites');
    console.log('[EchoParrot][Init] init called', {
        blacklistedCount: (blacklistedWebsites || []).length,
        url: window.location.href
    });
    blacklistedDomains = blacklistedWebsites.map((url: string) => {
        try {
            return new URL(url).hostname;
        } catch {
            return '';
        }
    }).filter((domain: string) => domain !== '');

    // Écoute les changements de configuration en temps réel
    chrome.storage.onChanged.addListener(async (changes) => {
        if ('isClick2CallEnabled' in changes) {
            await toggleFeatures();
        }
        if ('isNumberOverlayEnabled' in changes) {
            toggleNumberOverlay(!!changes.isNumberOverlayEnabled.newValue);
        }

        if ('goals' in changes) {
            const rawGoals = changes.goals.newValue || [];
            const normalized = (rawGoals || []).map((g: any) => ({
                id: String(g?.id ?? g?.goal_id ?? g?.goalId ?? ''),
                name: String(g?.name ?? g?.goal_name ?? g?.goalName ?? ''),
            })).filter((o: any) => o && o.id && o.name);

            currentObjectives = normalized;
            updateDialerObjectives(normalized);
        }

        if ('callQueue' in changes || 'callQueueIndex' in changes) {
            await renderCallQueuePanel();
        }
        
        if ('blacklistedWebsites' in changes) {
            const newBlacklistedWebsites = changes.blacklistedWebsites.newValue || [];
            blacklistedDomains = newBlacklistedWebsites.map((url: string) => {
                try {
                    return new URL(url).hostname;
                } catch {
                    return '';
                }
            }).filter((domain: string) => domain !== '');
            
            handleBlacklistUpdate(isSiteBlacklisted());
        }

        if ('defaultCountry' in changes || 'isCountryFormattingEnabled' in changes) {
            // Re-formate tous les numéros affichés
            document.querySelectorAll('.echoparrot-phone-number').forEach(async (el) => {
              const phone = el.getAttribute('data-phone');
              if (phone) {
                el.textContent = await formatPhoneNumber(phone);
              }
            });
          }
    });

    if (!isSiteBlacklisted()) {
        const crm = detectCurrentCRM();
        if ((crm as string) !== 'unknown') {
            console.log('[EchoParrot] CRM détecté au chargement :', crm);
        } else {
            console.log('[EchoParrot] CRM inconnu — mode all-url actif');
        }
        initializeEchoParrot();
    } else {
        showDisabledNotice();
    }
};
function updateDialerObjectives(objectives: {id: string, name: string}[]) {
  const dialer = document.getElementById('echoparrot-power-dialer');
  if (!dialer) return;
  
  const select = dialer.querySelector('#dialer-objective') as HTMLSelectElement;
  if (select) {
    const currentValue = select.value;
    select.innerHTML = '';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Objectif';
    select.appendChild(placeholder);

    for (const obj of objectives) {
      const option = document.createElement('option');
      option.value = obj.id;
      option.textContent = obj.name;
      if (obj.id === currentValue) option.selected = true;
      select.appendChild(option);
    }
  }
}

const normalizeExtractedText = (value: string): string => value.replace(/\s+/g, ' ').trim();

const isElementExtractable = (element: Element): boolean => {
    if (!(element instanceof HTMLElement)) return true;
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (style.opacity === '0') return false;
    return true;
};

const extractTextsFromElements = (elements: Element[], maxItems: number): string[] => {
    const uniqueTexts = new Set<string>();

    for (const element of elements) {
        if (!isElementExtractable(element)) continue;
        const text = normalizeExtractedText(element.textContent || '');
        if (!text) continue;
        if (text.length < 2) continue;
        uniqueTexts.add(text);
        if (uniqueTexts.size >= maxItems) break;
    }

    return Array.from(uniqueTexts);
};

type StructuredExtractionResult = {
    texts: string[];
    strategy: string;
    rootHint: string;
};

const detectScrapeSiteType = (): 'gmail' | 'canva' | 'generic' => {
    const host = window.location.hostname.toLowerCase();
    if (host.includes('mail.google.com')) return 'gmail';
    if (host.includes('canva.com')) return 'canva';
    return 'generic';
};

const extractGmailStructuredTexts = (maxItems: number): StructuredExtractionResult => {
    const blocks: string[] = [];

    const pushIfValid = (value: string | null | undefined) => {
        const text = normalizeExtractedText(value || '');
        if (!text || text.length < 2) return;
        if (!blocks.includes(text)) blocks.push(text);
    };

    const subjectEl = document.querySelector('h2.hP, h2[data-thread-perm-id], [role="main"] h2');
    pushIfValid(subjectEl?.textContent || '');

    const senderEl = document.querySelector('.go .gD, .gD[email], span[email][name]') as HTMLElement | null;
    const senderName = normalizeExtractedText(senderEl?.getAttribute('name') || senderEl?.textContent || '');
    const senderEmail = normalizeExtractedText(senderEl?.getAttribute('email') || '');
    if (senderName || senderEmail) {
        pushIfValid(senderEmail ? `${senderName} <${senderEmail}>` : senderName);
    }

    const dateEl = document.querySelector('span.g3, [role="main"] .g3') as HTMLElement | null;
    pushIfValid(dateEl?.getAttribute('title') || dateEl?.textContent || '');

    const bodyEl = document.querySelector('.a3s.aiL, .ii.gt .a3s, [role="listitem"] .a3s') as HTMLElement | null;
    const quoteEl = bodyEl?.querySelector('.gmail_quote, blockquote') as HTMLElement | null;

    const quoteText = normalizeExtractedText(quoteEl?.innerText || quoteEl?.textContent || '');
    const bodyRaw = normalizeExtractedText(bodyEl?.innerText || bodyEl?.textContent || '');
    const bodyText = quoteText && bodyRaw.includes(quoteText)
        ? normalizeExtractedText(bodyRaw.replace(quoteText, ''))
        : bodyRaw;

    const bodyChunks = bodyText
        .split(/\n{2,}|(?<=\.)\s{2,}/)
        .map((part) => normalizeExtractedText(part))
        .filter((part) => part.length >= 20)
        .filter((part) => !/^(répondre|transférer|se désabonner)$/i.test(part));

    bodyChunks.slice(0, Math.max(1, maxItems - 4)).forEach(pushIfValid);

    const signatureChunk = [...bodyChunks].reverse().find((part) =>
        /(^|\b)(regards|best|thanks|cordialement|sincerely|team)(\b|,)/i.test(part)
    );
    pushIfValid(signatureChunk || '');

    pushIfValid(quoteText);

    return {
        texts: blocks.slice(0, maxItems),
        strategy: 'gmail-structured',
        rootHint: bodyEl ? 'gmail-body' : 'gmail-main'
    };
};

const extractStructuredFullPageTexts = (maxItems: number): StructuredExtractionResult => {
    const isLikelyUiNoise = (text: string): boolean => {
        const words = text.split(/\s+/).filter(Boolean);
        if (text.length < 12 && words.length < 3) return true;
        if (/^(recherche|tabulation|aide|help|menu|labels?|libellés|français|us international|paramétrage des outils de saisie)$/i.test(text)) return true;
        return false;
    };

    const uiChromeSelector = [
        'nav',
        'header',
        'footer',
        'aside',
        '[role="navigation"]',
        '[role="banner"]',
        '[role="contentinfo"]',
        '[role="complementary"]',
        '[role="tablist"]',
        '[role="menu"]',
        '[role="menubar"]',
        '[role="toolbar"]',
        '[role="dialog"]'
    ].join(', ');

    const structuredSelector = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, pre';
    const siteType = detectScrapeSiteType();

    if (siteType === 'gmail') {
        const gmailResult = extractGmailStructuredTexts(maxItems);
        if (gmailResult.texts.length > 0) return gmailResult;
    }

    const getLinkDensity = (el: Element): number => {
        const containerText = normalizeExtractedText((el as HTMLElement).innerText || el.textContent || '');
        if (!containerText) return 1;
        const links = Array.from(el.querySelectorAll('a'));
        const linksText = normalizeExtractedText(links.map((a) => a.textContent || '').join(' '));
        return Math.min(1, linksText.length / Math.max(containerText.length, 1));
    };

    const scoreContainer = (el: Element): number => {
        const text = normalizeExtractedText((el as HTMLElement).innerText || el.textContent || '');
        if (text.length < 80) return -1000;
        const paragraphCount = el.querySelectorAll('p').length;
        const headingCount = el.querySelectorAll('h1, h2, h3').length;
        const listCount = el.querySelectorAll('li').length;
        const linkDensity = getLinkDensity(el);
        const uiPenalty = el.closest(uiChromeSelector) ? 400 : 0;
        const denseTextBonus = Math.min(2500, text.length);

        return denseTextBonus + paragraphCount * 90 + headingCount * 60 + listCount * 15 - linkDensity * 900 - uiPenalty;
    };

    const candidateRootSelectors = [
        'main',
        'article',
        '[role="main"]',
        '.a3s.aiL',
        '.ii.gt',
        '.adn.ads',
        '[class*="content"]',
        '[class*="article"]',
        '[class*="post"]'
    ];

    const prioritizedRoots = Array.from(
        new Set(
            candidateRootSelectors.flatMap((selector) =>
                Array.from(document.querySelectorAll(selector))
            )
        )
    ).filter((root) => {
        if (!(root instanceof HTMLElement)) return false;
        if (!isElementExtractable(root)) return false;
        if (root.closest(uiChromeSelector)) return false;
        const text = normalizeExtractedText(root.innerText || root.textContent || '');
        return text.length >= 80;
    });

    let bestRoot: Element | null = null;
    let strategy = 'fallback-global';

    if (prioritizedRoots.length > 0) {
        bestRoot = prioritizedRoots.sort((a, b) => scoreContainer(b) - scoreContainer(a))[0] || null;
        strategy = 'main-area-priority';
    }

    if (!bestRoot) {
        const broadCandidates = Array.from(document.querySelectorAll('main, article, section, div'))
            .filter((el) => isElementExtractable(el) && !el.closest(uiChromeSelector))
            .slice(0, 800);

        bestRoot = broadCandidates.sort((a, b) => scoreContainer(b) - scoreContainer(a))[0] || null;
        if (bestRoot) strategy = 'scored-container';
    }

    const sourceRoot = bestRoot || document.body;

    const structuredElements = Array.from(sourceRoot.querySelectorAll(structuredSelector)).filter((el) => {
        if (el.closest(uiChromeSelector)) return false;
        const linkDensity = getLinkDensity(el);
        if (linkDensity > 0.75) return false;
        return true;
    });

    const texts = extractTextsFromElements(structuredElements, maxItems * 3)
        .filter((text) => !isLikelyUiNoise(text));

    const dedupedByContainment = texts.filter((text, _index, all) => {
        return !all.some((other) =>
            other !== text &&
            text.length > other.length + 40 &&
            text.includes(other)
        );
    }).slice(0, maxItems);

    if (dedupedByContainment.length > 0) {
        return {
            texts: dedupedByContainment,
            strategy,
            rootHint: sourceRoot === document.body ? 'body' : (sourceRoot as HTMLElement).tagName.toLowerCase()
        };
    }

    const fullPageText = normalizeExtractedText(document.body?.innerText || '');
    return {
        texts: fullPageText.length >= 2 ? [fullPageText] : [],
        strategy: 'fallback-global',
        rootHint: 'body'
    };
};

const scrapePageText = (_selectorsIgnored: unknown, maxItemsRaw: unknown) => {
    const maxItems = typeof maxItemsRaw === 'number' && Number.isFinite(maxItemsRaw)
        ? Math.max(1, Math.min(1000, Math.floor(maxItemsRaw)))
        : 200;

    const structuredResult = extractStructuredFullPageTexts(maxItems);
    const texts = structuredResult?.texts || [];

    return {
        success: true,
        texts,
        metadata: {
            url: window.location.href,
            file: window.location.href,
            title: document.title,
            selectorsUsed: [],
            selectorsWithErrors: [],
            matchedElements: texts.length,
            extractedCount: texts.length,
            usedFallback: true,
            extractionMode: 'full-page-structured',
            extractionStrategy: structuredResult?.strategy || 'fallback-global',
            extractionRoot: structuredResult?.rootHint || 'body',
            siteType: detectScrapeSiteType(),
            file_type: '',
            rag_type: 'plugin'
        }
    };
};

const openVisualScrapeSelector = (maxItemsRaw: unknown) => {
    const maxItems = typeof maxItemsRaw === 'number' && Number.isFinite(maxItemsRaw)
        ? Math.max(1, Math.min(1000, Math.floor(maxItemsRaw)))
        : 200;

    return new Promise<any>((resolve) => {
        let isDone = false;

        const style = document.createElement('style');
        style.id = 'echoparrot-scrape-selector-style';
        style.textContent = `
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
        `;
        document.head.appendChild(style);

        const overlay = document.createElement('div');
        overlay.id = 'echoparrot-scrape-overlay';
        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            background: linear-gradient(180deg, rgba(2, 6, 23, 0.07), rgba(2, 6, 23, 0.03));
            z-index: 2147483646;
            pointer-events: none;
        `;

        const dragBox = document.createElement('div');
        dragBox.style.cssText = `
            position: fixed;
            border: 2px dashed #22c55e;
            background: rgba(34, 197, 94, 0.12);
            display: none;
            pointer-events: none;
            z-index: 2147483647;
        `;
        overlay.appendChild(dragBox);

        const panel = document.createElement('div');
        panel.id = 'echoparrot-scrape-panel';
        panel.style.cssText = `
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
        `;

        const title = document.createElement('div');
        title.textContent = 'Mode sélection visuelle';
        title.style.cssText = 'font-weight: 700; margin-bottom: 8px; font-size: 14px; color: #fef3c7; text-shadow: 0 1px 0 rgba(0,0,0,.35);';

        const description = document.createElement('div');
        description.textContent = 'Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.';
        description.style.cssText = 'font-size: 12px; line-height: 1.4; color: #bfdbfe; margin-bottom: 10px;';

        const count = document.createElement('div');
        count.className = 'echoparrot-section';
        count.style.cssText = 'font-size: 12px; margin-bottom: 10px; color: #86efac;';
        count.textContent = 'Éléments sélectionnés: 0';

        const buttons = document.createElement('div');
        buttons.style.cssText = 'display: flex; flex-direction: column; gap: 8px;';

        const singlePageSection = document.createElement('div');
        singlePageSection.className = 'echoparrot-section';

        const singlePageTitle = document.createElement('div');
        singlePageTitle.className = 'echoparrot-card-title';
        singlePageTitle.textContent = 'Page unique';

        const singlePageRow = document.createElement('div');
        singlePageRow.className = 'echoparrot-btn-row';

        const extractBtn = document.createElement('button');
        extractBtn.textContent = 'Extraire';
        extractBtn.style.cssText = `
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
        `;

        const fullBtn = document.createElement('button');
        fullBtn.textContent = 'Page complète';
        fullBtn.style.cssText = `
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
        `;

        const multiBtn = document.createElement('button');
        multiBtn.textContent = 'Multi-pages';
        multiBtn.style.cssText = `
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(14, 165, 233, .35);
        `;

        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = 'Annuler';
        cancelBtn.style.cssText = `
            border: none;
            border-radius: 6px;
            padding: 8px 10px;
            cursor: pointer;
            background: linear-gradient(180deg, #64748b 0%, #475569 100%);
            color: white;
            font-size: 12px;
            box-shadow: 0 3px 10px rgba(71, 85, 105, .35);
        `;

        const utilitySection = document.createElement('div');
        utilitySection.className = 'echoparrot-section';

        const utilityTitle = document.createElement('div');
        utilityTitle.className = 'echoparrot-card-title';
        utilityTitle.textContent = 'Options';

        const utilityRow = document.createElement('div');
        utilityRow.style.cssText = 'display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 8px;';

        singlePageRow.appendChild(extractBtn);
        singlePageRow.appendChild(fullBtn);
        singlePageSection.appendChild(singlePageTitle);
        singlePageSection.appendChild(singlePageRow);

        utilityRow.appendChild(multiBtn);
        utilityRow.appendChild(cancelBtn);
        utilitySection.appendChild(utilityTitle);
        utilitySection.appendChild(utilityRow);

        buttons.appendChild(singlePageSection);
        buttons.appendChild(utilitySection);
        panel.appendChild(title);
        panel.appendChild(description);
        panel.appendChild(count);
        panel.appendChild(buttons);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        const slideSelectors = [
            '[data-slide-id]',
            '[data-slide-object-id]',
            '[data-page-id]',
            '[data-page-index]',
            '.punch-filmstrip-thumbnail',
            '[data-testid*="page-thumbnail"]',
            '[data-testid*="thumbnail-page"]',
            '[data-testid*="thumbnail"]',
            '[data-testid*="page"]',
            '[data-page-number]',
            '[aria-posinset]',
            '[class*="slide-thumbnail"]',
            '[class*="thumbnail"][class*="slide"]',
            '[class*="page-thumbnail"]',
            '[aria-label*="Page "]',
            '[aria-label*="page "]'
        ];

        const host = window.location.hostname.toLowerCase();
        const isCanvaHost = host.includes('canva.com');
        const isGoogleSlidesHost = false;
        const isSlidesHost = isCanvaHost;

        const detectSlideElements = (): HTMLElement[] => {
            const seen = new Set<HTMLElement>();
            const sortSlides = (slides: HTMLElement[]) => slides.sort((a, b) => {
                const aPos = Number(a.getAttribute('aria-posinset') || 0);
                const bPos = Number(b.getAttribute('aria-posinset') || 0);
                if (aPos && bPos && aPos !== bPos) return aPos - bPos;

                const aPage = Number(a.getAttribute('data-page-number') || a.getAttribute('data-page-index') || 0);
                const bPage = Number(b.getAttribute('data-page-number') || b.getAttribute('data-page-index') || 0);
                if (aPage && bPage && aPage !== bPage) return aPage - bPage;

                const aRect = a.getBoundingClientRect();
                const bRect = b.getBoundingClientRect();
                if (Math.abs(aRect.top - bRect.top) > 2) return aRect.top - bRect.top;
                return aRect.left - bRect.left;
            });

            const toCanonicalSlideNode = (candidate: Element): HTMLElement | null => {
                if (!(candidate instanceof HTMLElement)) return null;

                const direct = candidate.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail');
                const normalized = (direct || candidate.closest('[role="option"], [role="listitem"], .punch-filmstrip-thumbnail') || candidate) as HTMLElement;

                // Keep the filmstrip item root to preserve stable attributes (aria-posinset/data-page-*).
                return normalized instanceof HTMLElement ? normalized : null;
            };

            if (isGoogleSlidesHost) {
                const filmstripRoots = Array.from(
                    document.querySelectorAll('#filmstrip, [id*="filmstrip"], [class*="filmstrip"]')
                ).filter((root): root is HTMLElement => root instanceof HTMLElement);

                const strictSelectors = [
                    '[aria-posinset][role="option"]',
                    '[aria-posinset][role="listitem"]',
                    '[role="option"][aria-setsize]',
                    '[role="listitem"][aria-setsize]',
                    '.punch-filmstrip-item[aria-posinset]',
                    '.punch-filmstrip-item[data-page-id]',
                    '.punch-filmstrip-thumbnail',
                    '[data-page-id]',
                    '[data-page-index]',
                    '[data-page-number]'
                ];

                filmstripRoots.forEach((root) => {
                    strictSelectors
                        .flatMap((selector) => Array.from(root.querySelectorAll(selector)))
                        .forEach((candidate) => {
                            if (!(candidate instanceof HTMLElement)) return;
                            const normalized = toCanonicalSlideNode(candidate);
                            if (!(normalized instanceof HTMLElement)) return;
                            if (!normalized.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"]')) return;
                            if (!isElementExtractable(normalized)) return;
                            if (normalized.closest('#docs-menubar, #docs-toolbar-wrapper, [role="menubar"], header, nav')) return;

                            const rect = normalized.getBoundingClientRect();
                            const centerX = rect.left + rect.width / 2;
                            const ratio = rect.width / Math.max(1, rect.height);

                            // Reject top global UI and non-thumbnail sized elements.
                            if (rect.top < 70) return;
                            if (centerX > window.innerWidth * 0.45) return;
                            if (rect.width < 28 || rect.height < 20) return;
                            if (rect.width > 420 || rect.height > 320) return;
                            if (rect.width * rect.height > 90000) return;
                            if (ratio < 0.45 || ratio > 3.6) return;

                            seen.add(normalized);
                        });
                });

                // Fallback for Google Slides variants where #filmstrip classes/ids differ,
                // while keeping clicks constrained to the left thumbnail rail.
                if (seen.size === 0) {
                    const fallbackCandidates = Array.from(
                        document.querySelectorAll(
                            '[aria-posinset], [data-page-id], [data-page-index], [data-page-number], .punch-filmstrip-item, .punch-filmstrip-thumbnail, [role="option"], [role="listitem"]'
                        )
                    );

                    fallbackCandidates.forEach((candidate) => {
                        if (!(candidate instanceof HTMLElement)) return;
                        const normalized = toCanonicalSlideNode(candidate);
                        if (!(normalized instanceof HTMLElement)) return;
                        if (!isElementExtractable(normalized)) return;
                        if (normalized.closest('#docs-menubar, #docs-toolbar-wrapper, [role="menubar"], header, nav')) return;

                        const rect = normalized.getBoundingClientRect();
                        const centerX = rect.left + rect.width / 2;
                        const ratio = rect.width / Math.max(1, rect.height);
                        const hasSlideSignal = !!(
                            normalized.getAttribute('aria-posinset') ||
                            normalized.getAttribute('data-page-id') ||
                            normalized.getAttribute('data-page-index') ||
                            normalized.getAttribute('data-page-number') ||
                            /(?:slide|page|diapositive)/i.test(normalized.getAttribute('aria-label') || '')
                        );

                        if (!hasSlideSignal) return;
                        if (rect.top < 70) return;
                        if (centerX > window.innerWidth * 0.5) return;
                        if (rect.width < 24 || rect.height < 16) return;
                        if (rect.width > 440 || rect.height > 340) return;
                        if (ratio < 0.4 || ratio > 4.0) return;

                        seen.add(normalized);
                    });
                }

                // Canvas-like visual fallback: detect thumbnail rail by geometry and
                // collect one clickable candidate per visible thumbnail row.
                if (seen.size === 0) {
                    const findVisualRail = (): HTMLElement | null => {
                        const explicitRail = document.querySelector('#filmstrip, [id*="filmstrip"], [class*="filmstrip"]') as HTMLElement | null;
                        if (explicitRail instanceof HTMLElement) return explicitRail;

                        const leftPanels = Array.from(document.querySelectorAll('div, aside, section'))
                            .filter((el): el is HTMLElement => el instanceof HTMLElement)
                            .filter((el) => {
                                const rect = el.getBoundingClientRect();
                                if (rect.left < -2 || rect.top < 0) return false;
                                if (rect.left > window.innerWidth * 0.32) return false;
                                if (rect.width < 120 || rect.width > 360) return false;
                                if (rect.height < window.innerHeight * 0.35) return false;
                                return el.scrollHeight > el.clientHeight + 24;
                            })
                            .sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight));

                        return leftPanels[0] || null;
                    };

                    const rail = findVisualRail();
                    if (rail) {
                        const visualCandidates = Array.from(rail.querySelectorAll('div, li, [role="button"], [role="option"], [role="listitem"]'))
                            .filter((el): el is HTMLElement => el instanceof HTMLElement)
                            .filter((el) => isElementExtractable(el))
                            .filter((el) => {
                                const rect = el.getBoundingClientRect();
                                if (rect.width < 70 || rect.width > 340) return false;
                                if (rect.height < 35 || rect.height > 260) return false;
                                if (rect.left > window.innerWidth * 0.36) return false;
                                if (rect.top < 65) return false;

                                const hasPreview = !!el.querySelector('img, canvas, svg');
                                const hasSlideSignal = !!(
                                    el.getAttribute('aria-posinset') ||
                                    el.getAttribute('data-page-id') ||
                                    el.getAttribute('data-page-index') ||
                                    el.getAttribute('data-page-number') ||
                                    /(?:slide|page|diapositive)/i.test(el.getAttribute('aria-label') || '')
                                );

                                return hasPreview || hasSlideSignal;
                            })
                            .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

                        const rowPicked = new Set<number>();
                        visualCandidates.forEach((el) => {
                            const rect = el.getBoundingClientRect();
                            const rowKey = Math.round(rect.top / 16);
                            if (rowPicked.has(rowKey)) return;
                            rowPicked.add(rowKey);
                            seen.add(el);
                        });
                    }
                }

                return sortSlides(Array.from(seen));
            }

            const filmstripSelectors = [
                '#filmstrip [role="option"]',
                '#filmstrip [role="listitem"]',
                '#filmstrip [role="button"]',
                '#filmstrip [aria-posinset]',
                '#filmstrip [aria-setsize]',
                '#filmstrip .punch-filmstrip-item',
                '#filmstrip .punch-filmstrip-thumbnail',
                '[aria-label*="Pellicule"] [role="option"]',
                '[aria-label*="Pellicule"] [role="listitem"]',
                '[aria-label*="Pellicule"] [role="button"]',
                '[aria-label*="Pellicule"] [aria-posinset]',
                '[aria-label*="Pellicule"] [aria-setsize]',
                '[aria-label*="Miniatures"] [role="option"]',
                '[aria-label*="Miniatures"] [role="listitem"]',
                '[aria-label*="Miniatures"] [role="button"]',
                '[aria-label*="Miniatures"] [aria-posinset]',
                '[aria-label*="miniatures"] [role="option"]',
                '[aria-label*="miniatures"] [role="listitem"]',
                '[aria-label*="miniatures"] [role="button"]',
                '[aria-label*="miniatures"] [aria-posinset]',
                '[id*="filmstrip"] [role="option"]',
                '[id*="filmstrip"] [role="listitem"]',
                '[id*="filmstrip"] [role="button"]',
                '[id*="filmstrip"] [aria-posinset]',
                '[id*="filmstrip"] [aria-setsize]',
                '[id*="filmstrip"] .punch-filmstrip-item',
                '[id*="filmstrip"] .punch-filmstrip-thumbnail',
                '[class*="filmstrip"] [role="option"]',
                '[class*="filmstrip"] [role="listitem"]',
                '[class*="filmstrip"] [role="button"]',
                '[class*="filmstrip"] [aria-posinset]',
                '[class*="filmstrip"] [aria-setsize]',
                '[class*="filmstrip"] [class*="item"]',
                '[class*="filmstrip"] [class*="thumbnail"]',
                '[class*="pages"] [role="button"][aria-label*="Page"]',
                '[class*="pages"] [class*="thumbnail"]',
                '[aria-label*="Filmstrip"] [role="option"]',
                '[aria-label*="Filmstrip"] [role="listitem"]',
                '[aria-label*="Filmstrip"] [role="button"]',
                '[aria-label*="Filmstrip"] [aria-posinset]',
                '[aria-label*="Filmstrip"] [aria-setsize]',
                '[data-slide-id]',
                '[data-slide-object-id]',
                '[data-page-id]',
                '[data-page-index]',
                '[data-page-number]',
                '[aria-label*="Slide "]',
                '[aria-label*="slide "]',
                '[aria-label*="Diapositive "]',
                '[aria-label*="Page "]'
            ];

            const sourceSelectors = [...slideSelectors, ...filmstripSelectors];

            const candidates = sourceSelectors
                .flatMap((selector) => Array.from(document.querySelectorAll(selector)));

            candidates.forEach((candidate) => {
                if (!(candidate instanceof HTMLElement)) return;

                let normalizedCandidate = toCanonicalSlideNode(candidate);

                if (isGoogleSlidesHost && normalizedCandidate instanceof HTMLElement) {
                    const slideContainer = normalizedCandidate.closest('[aria-posinset], [role="option"], [role="listitem"], .punch-filmstrip-item, .punch-filmstrip-thumbnail') as HTMLElement | null;
                    if (slideContainer instanceof HTMLElement) {
                        normalizedCandidate = slideContainer;
                    }
                }

                if (normalizedCandidate instanceof HTMLElement) {
                    const candidateRect = normalizedCandidate.getBoundingClientRect();
                    if (candidateRect.width < 16 || candidateRect.height < 10) {
                        const richerNode = (
                            normalizedCandidate.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]') ||
                            candidate.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"], [role="button"], [data-page-id], [data-slide-id], [aria-label*="Slide "], [aria-label*="Diapositive "], [aria-label*="Page "]')
                        ) as HTMLElement | null;

                        if (richerNode instanceof HTMLElement) {
                            normalizedCandidate = richerNode;
                        }
                    }
                }

                if (!(normalizedCandidate instanceof HTMLElement)) return;
                if (!isElementExtractable(normalizedCandidate)) return;

                const rect = normalizedCandidate.getBoundingClientRect();
                if (rect.width < 16 || rect.height < 10) return;

                if (isGoogleSlidesHost) {
                    const inThumbRail = !!normalizedCandidate.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"], [aria-label*="Miniatures"], [aria-label*="miniatures"], [aria-label*="Pellicule"], [role="listbox"]');
                    if (!inThumbRail) return;
                }

                const text = normalizeExtractedText(normalizedCandidate.innerText || normalizedCandidate.textContent || '');
                const aria = normalizeExtractedText(normalizedCandidate.getAttribute('aria-label') || '');
                const dataSignals = [
                    normalizedCandidate.getAttribute('data-slide-id'),
                    normalizedCandidate.getAttribute('data-slide-object-id'),
                    normalizedCandidate.getAttribute('data-page-id'),
                    normalizedCandidate.getAttribute('data-page-number'),
                    normalizedCandidate.getAttribute('data-page-index'),
                    normalizedCandidate.getAttribute('data-testid'),
                    normalizedCandidate.getAttribute('aria-posinset')
                ].some((v) => !!v);

                if (!isSlidesHost && !text && !aria && !dataSignals) return;
                if (isCanvaHost && !aria && !dataSignals && rect.width < 24) return;

                seen.add(normalizedCandidate);
            });

            return Array.from(seen).sort((a, b) => {
                const aPos = Number(a.getAttribute('aria-posinset') || 0);
                const bPos = Number(b.getAttribute('aria-posinset') || 0);
                if (aPos && bPos && aPos !== bPos) return aPos - bPos;

                const aPage = Number(a.getAttribute('data-page-number') || a.getAttribute('data-page-index') || 0);
                const bPage = Number(b.getAttribute('data-page-number') || b.getAttribute('data-page-index') || 0);
                if (aPage && bPage && aPage !== bPage) return aPage - bPage;

                const aRect = a.getBoundingClientRect();
                const bRect = b.getBoundingClientRect();
                if (Math.abs(aRect.top - bRect.top) > 2) return aRect.top - bRect.top;
                return aRect.left - bRect.left;
            });
        };

        const findSlideElementFromTarget = (target: Element): HTMLElement | null => {
            if (isGoogleSlidesHost) {
                const googleRoot = target.closest('#filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-item, #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] .punch-filmstrip-thumbnail');
                if (googleRoot instanceof HTMLElement && googleRoot.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"]')) {
                    return googleRoot;
                }

                // Visual rail fallback for manual clicks when DOM roles are missing.
                const visualRoot = target.closest('div, li, [role="button"], [role="option"], [role="listitem"]') as HTMLElement | null;
                if (!(visualRoot instanceof HTMLElement)) return null;
                const rect = visualRoot.getBoundingClientRect();
                if (rect.left > window.innerWidth * 0.36) return null;
                if (rect.width < 70 || rect.width > 340) return null;
                if (rect.height < 35 || rect.height > 260) return null;
                if (rect.top < 65) return null;
                return visualRoot;
            }

            const slideRoot = target.closest('#filmstrip .punch-filmstrip-item, #filmstrip [role="option"], #filmstrip [role="listitem"], #filmstrip .punch-filmstrip-thumbnail, [id*="filmstrip"] .punch-filmstrip-item, [id*="filmstrip"] [role="option"], [id*="filmstrip"] [role="listitem"], [id*="filmstrip"] .punch-filmstrip-thumbnail, [class*="filmstrip"] [class*="thumbnail"], [class*="pages"] [role="button"][aria-label*="Page"]');
            if (!(slideRoot instanceof HTMLElement)) return null;

            const canonical = (slideRoot.querySelector('.punch-filmstrip-thumbnail, [class*="thumbnail"]') || slideRoot) as HTMLElement;
            return canonical instanceof HTMLElement ? canonical : slideRoot;
        };

        const useSlideMode = isSlidesHost;

        let cleanupListeners = () => {
            // no-op, assigned per mode
        };

        const cleanup = () => {
            cleanupListeners();
            overlay.remove();
            style.remove();
        };

        const finalize = (result: any) => {
            if (isDone) return;
            isDone = true;
            cleanup();
            resolve(result);
        };

        multiBtn.addEventListener('click', () => {
            finalize({
                success: true,
                multiPageRequest: true,
                metadata: {
                    selectionMode: 'multi'
                }
            });
        });

        if (!useSlideMode) {
            const selectedElements = new Set<Element>();
            const selectableSelector = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, div';
            const excludedContainerSelector = 'nav, header, footer, aside';
            let dragStart: { x: number; y: number } | null = null;
            let didDrag = false;
            let justDragged = false;

            description.textContent = 'Clique des blocs pour les sélectionner, ou clique-glisse pour encadrer. Sans sélection, extraction de la page complète.';
            count.textContent = 'Éléments sélectionnés: 0';

            const updateCount = () => {
                count.textContent = `Éléments sélectionnés: ${selectedElements.size}`;
            };

            const clearSelection = () => {
                selectedElements.forEach((el) => el.classList.remove('echoparrot-scrape-selected'));
                selectedElements.clear();
                updateCount();
            };

            const isElementSelectable = (el: Element) => {
                if (el.closest(excludedContainerSelector)) return false;
                if (!isElementExtractable(el)) return false;
                const text = normalizeExtractedText(el.textContent || '');
                if (text.length < 2) return false;
                const rect = el.getBoundingClientRect();
                const viewportArea = Math.max(1, window.innerWidth * window.innerHeight);
                const elArea = Math.max(1, rect.width * rect.height);
                if (elArea / viewportArea > 0.55) return false;
                return true;
            };

            const getSelectableTarget = (target: EventTarget | null): Element | null => {
                if (!(target instanceof Element)) return null;
                if (panel.contains(target)) return null;

                const candidates: Element[] = [];
                let current: Element | null = target;
                while (current && current !== document.body) {
                    if (current.matches(selectableSelector) && isElementSelectable(current)) {
                        candidates.push(current);
                    }
                    current = current.parentElement;
                }

                if (candidates.length === 0) return null;

                const scored = candidates
                    .map((candidate) => {
                        const text = normalizeExtractedText(candidate.textContent || '');
                        const rect = candidate.getBoundingClientRect();
                        const area = Math.max(1, rect.width * rect.height);
                        const childBlockCount = candidate.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, td, th, div').length;
                        const score = area + text.length * 3 + childBlockCount * 80;
                        return { candidate, score, textLength: text.length };
                    })
                    .filter((item) => item.textLength <= 6000)
                    .sort((a, b) => a.score - b.score);

                return scored[0]?.candidate || null;
            };

            const toggleSelection = (el: Element) => {
                if (selectedElements.has(el)) {
                    selectedElements.delete(el);
                    el.classList.remove('echoparrot-scrape-selected');
                } else {
                    selectedElements.add(el);
                    el.classList.add('echoparrot-scrape-selected');
                }
                updateCount();
            };

            const onMouseDown = (e: MouseEvent) => {
                if (e.button !== 0) return;
                if (e.target instanceof Element && panel.contains(e.target)) return;
                dragStart = { x: e.clientX, y: e.clientY };
                didDrag = false;
                dragBox.style.display = 'block';
                dragBox.style.left = `${e.clientX}px`;
                dragBox.style.top = `${e.clientY}px`;
                dragBox.style.width = '0px';
                dragBox.style.height = '0px';
                e.preventDefault();
                e.stopPropagation();
            };

            const onMouseMove = (e: MouseEvent) => {
                if (!dragStart) return;
                const x = Math.min(dragStart.x, e.clientX);
                const y = Math.min(dragStart.y, e.clientY);
                const w = Math.abs(e.clientX - dragStart.x);
                const h = Math.abs(e.clientY - dragStart.y);
                if (w > 12 || h > 12) didDrag = true;
                dragBox.style.left = `${x}px`;
                dragBox.style.top = `${y}px`;
                dragBox.style.width = `${w}px`;
                dragBox.style.height = `${h}px`;
                e.preventDefault();
                e.stopPropagation();
            };

            const onMouseUp = (e: MouseEvent) => {
                if (!dragStart) return;

                const x1 = Math.min(dragStart.x, e.clientX);
                const y1 = Math.min(dragStart.y, e.clientY);
                const x2 = Math.max(dragStart.x, e.clientX);
                const y2 = Math.max(dragStart.y, e.clientY);
                const width = x2 - x1;
                const height = y2 - y1;

                if (didDrag && width >= 20 && height >= 20) {
                    const candidates = Array.from(document.querySelectorAll(selectableSelector));
                    const intersecting: Element[] = [];
                    candidates.forEach((el) => {
                        if (!isElementSelectable(el)) return;
                        const rect = el.getBoundingClientRect();
                        const intersects = !(rect.right < x1 || rect.left > x2 || rect.bottom < y1 || rect.top > y2);
                        if (!intersects) return;
                        intersecting.push(el);
                    });

                    const reduced = intersecting.filter((candidate) => {
                        const candidateText = normalizeExtractedText(candidate.textContent || '');
                        return !intersecting.some((other) => {
                            if (other === candidate) return false;
                            if (!other.contains(candidate)) return false;
                            const otherText = normalizeExtractedText(other.textContent || '');
                            return otherText.length > candidateText.length + 40;
                        });
                    });

                    if (!(e.ctrlKey || e.metaKey || e.shiftKey)) {
                        clearSelection();
                    }

                    reduced.forEach((el) => {
                        selectedElements.add(el);
                        el.classList.add('echoparrot-scrape-selected');
                    });

                    updateCount();
                    justDragged = true;
                    setTimeout(() => {
                        justDragged = false;
                    }, 0);
                }

                dragStart = null;
                didDrag = false;
                dragBox.style.display = 'none';
                e.preventDefault();
                e.stopPropagation();
            };

            const onClick = (e: MouseEvent) => {
                if (e.target instanceof Element && panel.contains(e.target)) return;
                if (justDragged) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                const target = getSelectableTarget(e.target);
                if (!target) return;

                if (!(e.ctrlKey || e.metaKey || e.shiftKey)) {
                    clearSelection();
                }

                toggleSelection(target);
                e.preventDefault();
                e.stopPropagation();
            };

            const onKeyDown = (e: KeyboardEvent) => {
                if (e.key === 'Escape') {
                    finalize(null);
                }
            };

            extractBtn.addEventListener('click', () => {
                if (selectedElements.size === 0) {
                    finalize(scrapePageText([], maxItems));
                    return;
                }

                const texts = extractTextsFromElements(Array.from(selectedElements), maxItems);
                finalize({
                    success: true,
                    texts,
                    metadata: {
                        url: window.location.href,
                        file: window.location.href,
                        title: document.title,
                        selectorsUsed: [],
                        selectorsWithErrors: [],
                        matchedElements: selectedElements.size,
                        extractedCount: texts.length,
                        usedFallback: false,
                        selectionMode: 'visual',
                        file_type: '',
                        rag_type: 'plugin'
                    }
                });
            });

            fullBtn.addEventListener('click', () => {
                finalize(scrapePageText([], maxItems));
            });

            cancelBtn.addEventListener('click', () => {
                finalize(null);
            });

            document.addEventListener('mousedown', onMouseDown, true);
            document.addEventListener('mousemove', onMouseMove, true);
            document.addEventListener('mouseup', onMouseUp, true);
            document.addEventListener('click', onClick, true);
            document.addEventListener('keydown', onKeyDown, true);

            cleanupListeners = () => {
                document.removeEventListener('mousedown', onMouseDown, true);
                document.removeEventListener('mousemove', onMouseMove, true);
                document.removeEventListener('mouseup', onMouseUp, true);
                document.removeEventListener('click', onClick, true);
                document.removeEventListener('keydown', onKeyDown, true);
                selectedElements.forEach((el) => el.classList.remove('echoparrot-scrape-selected'));
            };

            return;
        }

        const selectedSlideKeys = new Set<string>();
        const slideKeyByElement = new Map<Element, string>();
        const clickHandlersByElement = new Map<Element, EventListener>();
        let manualSelectionHandler: ((event: MouseEvent) => void) | null = null;
        let slideElements: HTMLElement[] = [];
        let activeMode: 'automatic' | 'manual' = 'automatic';
        let slideRefreshTimer: number | null = null;
        const slidesMutationObserver = new MutationObserver(() => {
            if (slideRefreshTimer) {
                window.clearTimeout(slideRefreshTimer);
            }
            slideRefreshTimer = window.setTimeout(() => {
                refreshSlides();
            }, 120);
        });

        const modeButtons = document.createElement('div');
        modeButtons.style.cssText = 'display: flex; gap: 8px; margin-bottom: 10px;';

        const autoModeBtn = document.createElement('button');
        autoModeBtn.textContent = 'Mode automatique';
        autoModeBtn.style.cssText = `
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
        `;

        const manualModeBtn = document.createElement('button');
        manualModeBtn.textContent = 'Mode manuel';
        manualModeBtn.style.cssText = `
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
        `;

        modeButtons.appendChild(autoModeBtn);
        modeButtons.appendChild(manualModeBtn);
        panel.insertBefore(modeButtons, count);
        description.textContent = 'Mode automatique: détecte toutes les slides. Mode manuel: clique sur les miniatures pour sélectionner plusieurs slides.';
        count.textContent = 'Slides sélectionnées: 0';
        const progress = document.createElement('div');
        progress.className = 'echoparrot-section';
        progress.style.cssText = 'font-size: 12px; margin-bottom: 10px; color: #93c5fd; display: none; border-left: 3px solid #38bdf8;';
        progress.textContent = 'Slide 0/0 en cours d\'extraction';
        panel.insertBefore(progress, buttons);
        fullBtn.remove();

        const setProgress = (current: number, total: number, done = false) => {
            if (done || total <= 0) {
                progress.style.display = 'none';
                return;
            }
            progress.style.display = 'block';
            progress.textContent = `Slide ${current}/${total} en cours d'extraction`;
        };

        const normalizeSlideLabel = (value: string) =>
            normalizeExtractedText(value)
                .replace(/\b(selected|sélectionnée|sélectionné)\b/gi, '')
                .replace(/\s+/g, ' ')
                .trim();

        const getSlideKey = (el: Element, index: number): string => {
            const element = el as HTMLElement;
            const keyOwner = (element.closest('[aria-posinset], [role="option"], [role="listitem"], [data-page-number], [data-page-index], [data-page-id], [data-slide-id], [data-slide-object-id], .punch-filmstrip-item, .punch-filmstrip-thumbnail') || element) as HTMLElement;
            const dataPageId = keyOwner.getAttribute('data-page-id') || element.getAttribute('data-page-id') || '';
            const dataPageIndex = keyOwner.getAttribute('data-page-index') || element.getAttribute('data-page-index') || '';
            const dataPageNumber = keyOwner.getAttribute('data-page-number') || element.getAttribute('data-page-number') || '';
            const ariaPos = keyOwner.getAttribute('aria-posinset') || element.getAttribute('aria-posinset') || '';
            const aria = normalizeSlideLabel(keyOwner.getAttribute('aria-label') || element.getAttribute('aria-label') || '');
            const numberedLabel = (aria.match(/(slide|page|diapositive)\s*\d+/i) || [])[0] || '';
            const slideNumberFromLabel = (aria.match(/(?:slide|page|diapositive)\s*(\d+)/i) || [])[1] || '';
            const anyNumberFromAria = (aria.match(/(?:^|\D)(\d{1,4})(?:\D|$)/) || [])[1] || '';

            const explicitId =
                keyOwner.getAttribute('data-slide-id') ||
                keyOwner.getAttribute('data-slide-object-id') ||
                dataPageId ||
                dataPageIndex ||
                dataPageNumber ||
                keyOwner.id ||
                '';
            const text = normalizeSlideLabel(keyOwner.innerText || keyOwner.textContent || element.innerText || element.textContent || '').slice(0, 80);
            const stableOrdinal = ariaPos || dataPageNumber || dataPageIndex || slideNumberFromLabel || anyNumberFromAria;
            const identity = stableOrdinal
                ? `slide-${stableOrdinal}`
                : `${explicitId || numberedLabel || aria || text || 'slide'}::${index + 1}`;
            return identity.replace(/\s+/g, ' ').trim();
        };

        const getSlidesSnapshot = () => {
            return slideElements.map((slide, index) => ({
                key: getSlideKey(slide, index),
                index
            }));
        };

        const resolveSlideElementByKey = (key: string): HTMLElement | null => {
            const latest = detectSlideElements();
            for (let index = 0; index < latest.length; index++) {
                if (getSlideKey(latest[index], index) === key) return latest[index];
            }
            return null;
        };

        const findSlideScrollableContainer = (): HTMLElement | null => {
            const fromSlide = slideElements[0] as HTMLElement | undefined;
            const candidates: (HTMLElement | null | undefined)[] = [
                fromSlide?.closest('[id*="filmstrip"]') as HTMLElement | null,
                fromSlide?.closest('[class*="filmstrip"]') as HTMLElement | null,
                fromSlide?.closest('[class*="thumbnail"]') as HTMLElement | null,
                document.querySelector('[id*="filmstrip"]') as HTMLElement | null,
                document.querySelector('[class*="filmstrip"]') as HTMLElement | null,
                document.querySelector('[class*="thumbnail"][class*="panel"]') as HTMLElement | null,
                document.querySelector('aside [class*="scroll"], aside [class*="list"]') as HTMLElement | null
            ];

            return candidates.find((container) => {
                if (!container) return false;
                return container.scrollHeight > container.clientHeight + 20;
            }) || null;
        };

        const collectAllSlidesInSidebar = async () => {
            refreshSlides();
            const scrollContainer = findSlideScrollableContainer();
            if (!scrollContainer) return;

            let guard = 0;
            let previousCount = -1;

            while (guard < 40) {
                const currentCount = slideElements.length;
                const reachedBottom = scrollContainer.scrollTop + scrollContainer.clientHeight >= scrollContainer.scrollHeight - 4;

                if (reachedBottom && currentCount === previousCount) {
                    break;
                }

                previousCount = currentCount;
                scrollContainer.scrollTop = Math.min(
                    scrollContainer.scrollTop + Math.max(120, scrollContainer.clientHeight - 80),
                    scrollContainer.scrollHeight
                );
                await delay(120);
                refreshSlides();
                guard += 1;
            }

            scrollContainer.scrollTop = 0;
            await delay(80);
            refreshSlides();
        };

        const ensureSlidesDetected = async (attempts = 12, delayMs = 140): Promise<boolean> => {
            for (let i = 0; i < attempts; i++) {
                refreshSlides();
                if (slideElements.length > 0) return true;
                await delay(delayMs);
            }
            return false;
        };

        const getCurrentlySelectedSlides = (): string[] => Array.from(selectedSlideKeys);

        const updateCount = () => {
            const selectedSlides = selectedSlideKeys.size;
            count.textContent = `Slides sélectionnées: ${selectedSlides}`;
        };

        const persistSelectedSlides = () => {
            try {
                chrome.storage.local.set({
                    scraperSelectedSlideKeys: Array.from(selectedSlideKeys)
                });
            } catch {
                // ignore persistence errors
            }
        };

        const syncSlideVisualState = () => {
            slideElements.forEach((element) => {
                const key = slideKeyByElement.get(element);
                if (!key) return;

                if (activeMode === 'manual') {
                    element.classList.add('echoparrot-slide-candidate');
                } else {
                    element.classList.remove('echoparrot-slide-candidate');
                }

                if (selectedSlideKeys.has(key)) {
                    element.classList.add('echoparrot-slide-selected');
                } else {
                    element.classList.remove('echoparrot-slide-selected');
                }
            });

            updateCount();
        };

        const attachSlideHandlers = () => {
            clickHandlersByElement.forEach((handler, element) => {
                element.removeEventListener('click', handler, true);
            });
            clickHandlersByElement.clear();

            if (manualSelectionHandler) {
                document.removeEventListener('click', manualSelectionHandler, true);
                manualSelectionHandler = null;
            }

            slideElements.forEach((element) => {
                const handler: EventListener = (event: Event) => {
                    const e = event as MouseEvent;
                    if (activeMode !== 'manual') return;
                    if (e.target instanceof Element && panel.contains(e.target)) return;

                    const key = slideKeyByElement.get(element);
                    if (!key) return;

                    if (selectedSlideKeys.has(key)) {
                        selectedSlideKeys.delete(key);
                    } else {
                        selectedSlideKeys.add(key);
                    }

                    persistSelectedSlides();
                    syncSlideVisualState();
                    e.preventDefault();
                    e.stopPropagation();
                };

                element.addEventListener('click', handler, true);
                clickHandlersByElement.set(element, handler);
            });

            manualSelectionHandler = (event: MouseEvent) => {
                if (activeMode !== 'manual') return;
                if (!(event.target instanceof Element)) return;
                const clickTarget = event.target;
                if (panel.contains(clickTarget)) return;

                const inSidebar = !!clickTarget.closest('#filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"]');
                if (!inSidebar) return;

                const directMatched = findSlideElementFromTarget(clickTarget);
                const matched = directMatched || slideElements.find((slide) => slide === clickTarget || slide.contains(clickTarget) || clickTarget.contains(slide));
                if (!matched) return;

                const key = slideKeyByElement.get(matched);
                if (!key) return;

                if (selectedSlideKeys.has(key)) {
                    selectedSlideKeys.delete(key);
                } else {
                    selectedSlideKeys.add(key);
                }

                persistSelectedSlides();
                syncSlideVisualState();
                event.preventDefault();
                event.stopPropagation();
            };

            document.addEventListener('click', manualSelectionHandler, true);
        };

        const refreshSlides = () => {
            slideElements = detectSlideElements();
            slideKeyByElement.clear();
            slideElements.forEach((element, index) => {
                slideKeyByElement.set(element, getSlideKey(element, index));
            });

            attachSlideHandlers();
            syncSlideVisualState();
        };

        const setMode = (mode: 'automatic' | 'manual') => {
            activeMode = mode;
            autoModeBtn.setAttribute('data-mode', mode === 'automatic' ? 'active' : 'inactive');
            manualModeBtn.setAttribute('data-mode', mode === 'manual' ? 'active' : 'inactive');
            description.textContent = mode === 'automatic'
                ? 'Extraction automatique: toutes les slides détectées seront extraites.'
                : 'Extraction manuelle: clique sur 1 ou plusieurs miniatures pour construire la sélection.';
            syncSlideVisualState();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                finalize(null);
            }
        };

        const delay = (ms: number) => new Promise<void>((resolveDelay) => setTimeout(resolveDelay, ms));

        const extractCurrentCanvaSlideTextFast = (): string => {
            const excluded = '#echoparrot-scrape-overlay, #echoparrot-scrape-panel, nav, header, footer, aside, #filmstrip, [id*="filmstrip"], [class*="filmstrip"], [class*="pages"], [aria-label*="Miniatures"], [aria-label*="Pellicule"], [aria-label*="Toiles"]';
            const viewportLeft = window.innerWidth * 0.16;
            const viewportRight = window.innerWidth * 0.96;
            const viewportTop = window.innerHeight * 0.08;
            const viewportBottom = window.innerHeight * 0.92;

            const fastSelectors = [
                '.sketchy-text-content-text',
                'svg text tspan'
            ];

            const chunks = fastSelectors
                .flatMap((selector) => Array.from(document.querySelectorAll(selector)))
                .filter((node) => node instanceof Element)
                .filter((node) => !node.closest(excluded))
                .filter((node) => {
                    const rect = node.getBoundingClientRect();
                    if (rect.width < 2 || rect.height < 2) return false;
                    if (rect.left < viewportLeft || rect.right > viewportRight) return false;
                    if (rect.top < viewportTop || rect.bottom > viewportBottom) return false;
                    return true;
                })
                .map((node) => normalizeExtractedText(node.textContent || ''))
                .filter((value) => value.length >= 2)
                .slice(0, 240);

            if (chunks.length === 0) return '';
            return normalizeExtractedText(Array.from(new Set(chunks)).join(' '));
        };

        const getActiveSlideKey = (): string => {
            const selected = document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"], [class*="filmstrip"] [aria-selected="true"]') as HTMLElement | null;
            if (!selected) return '';
            const index = Math.max(0, slideElements.findIndex((el) => el === selected));
            return getSlideKey(selected, index);
        };

        const activateSlideByKey = async (key: string, slide: HTMLElement): Promise<void> => {
            const maxAttempts = 4;
            for (let attempt = 0; attempt < maxAttempts; attempt++) {
                slide.click();
                await delay(100 + attempt * 40);
                const activeKey = getActiveSlideKey();
                if (!activeKey || activeKey === key) {
                    return;
                }
            }
        };

        const extractCurrentSlideText = (): string => {
            if (isCanvaHost) {
                const fast = extractCurrentCanvaSlideTextFast();
                if (fast) return fast;
                return '';
            }

            const textSelectors = [
                '.punch-viewer-svgpage text tspan',
                '.punch-viewer-content text tspan',
                '.punch-page-content text tspan',
                '.sketchy-text-content-text',
                '[aria-label*="Zone de texte"]',
                '[aria-label*="Text box"]'
            ];

            const chunks = textSelectors
                .flatMap((selector) => Array.from(document.querySelectorAll(selector)))
                .map((node) => normalizeExtractedText(node.textContent || ''))
                .filter((chunk) => chunk.length >= 2)
                .filter((chunk) => !/^(fichier|édition|affichage|insertion|format|diapositive|outils|extensions|aide|page d'accueil|présentations|liste|grille|zoomer|ajuster)$/i.test(chunk));

            if (chunks.length > 0) {
                return normalizeExtractedText(Array.from(new Set(chunks)).join(' '));
            }

            return '';
        };

        const isSlideUiNoise = (text: string): boolean => {
            const normalized = normalizeExtractedText(text).toLowerCase();
            if (!normalized) return true;
            if (/^(grille|liste|page d'accueil|présentations?|accueil|menu)$/i.test(normalized)) return true;
            if (normalized.length <= 24 && /(grille|liste|accueil|menu|ouvrir|plus)/i.test(normalized)) return true;
            return false;
        };

        const extractTextFromSlideThumbnail = (slide: HTMLElement): string => {
            const raw = normalizeExtractedText(slide.getAttribute('aria-label') || slide.innerText || slide.textContent || '');
            if (!raw) return '';
            const cleaned = normalizeExtractedText(
                raw
                    .replace(/^(slide|diapositive|page)\s*\d+\s*[:\-]?\s*/i, '')
                    .replace(/\b(selected|sélectionnée|sélectionné)\b/gi, '')
            );
            if (!cleaned || cleaned.length < 3) return '';
            if (isSlideUiNoise(cleaned)) return '';
            return cleaned;
        };

        const extractFromSlides = async (slideKeys: string[]) => {
            const orderedTexts: string[] = [];
            const targetSlideKeys = slideKeys.slice(0, maxItems);
            const selectionModeSnapshot: 'automatic' | 'manual' = activeMode;
            const perSlideDelayMs = isCanvaHost ? 55 : 90;

            const activeBefore = document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]') as HTMLElement | null;
            const activeBeforeKey = activeBefore
                ? getSlideKey(activeBefore, Math.max(0, slideElements.findIndex((el) => el === activeBefore)))
                : '';

            const addSlideLine = (slideNumber: number, value: string) => {
                if (slideNumber < 0) return;
                const text = normalizeExtractedText(value);
                if (!text || text.length < 2) return;
                orderedTexts.push(text);
            };

            const modeBeforeExtraction = activeMode;
            activeMode = 'automatic';

            for (let index = 0; index < targetSlideKeys.length; index++) {
                const key = targetSlideKeys[index];
                setProgress(index + 1, targetSlideKeys.length);

                const slide = resolveSlideElementByKey(key);
                if (!slide) continue;

                await activateSlideByKey(key, slide);
                await delay(perSlideDelayMs);

                const currentSlideText = extractCurrentSlideText();
                const thumbFallbackText = isGoogleSlidesHost ? extractTextFromSlideThumbnail(slide) : '';
                addSlideLine(index + 1, currentSlideText || thumbFallbackText);

                if (orderedTexts.length >= maxItems) break;
            }

            activeMode = modeBeforeExtraction;

            setProgress(0, 0, true);

            if (activeBeforeKey) {
                const activeAgain = resolveSlideElementByKey(activeBeforeKey);
                if (activeAgain) activeAgain.click();
            } else if (activeBefore && activeBefore instanceof HTMLElement) {
                activeBefore.click();
            }

            const texts = orderedTexts.length > 0
                ? orderedTexts.slice(0, maxItems)
                : extractTextsFromElements(detectSlideElements(), maxItems);

            return {
                success: true,
                texts,
                metadata: {
                    url: window.location.href,
                    file: window.location.href,
                    title: document.title,
                    selectorsUsed: [],
                    selectorsWithErrors: [],
                    matchedElements: targetSlideKeys.length,
                    extractedCount: texts.length,
                    usedFallback: texts.length === 0,
                    selectionMode: selectionModeSnapshot,
                    extractionMode: 'slides',
                    extractionStrategy: selectionModeSnapshot === 'automatic' ? 'auto-slide-navigation' : 'manual-slide-selection-navigation',
                    extractionRoot: 'slide-thumbnails',
                    siteType: detectScrapeSiteType(),
                    file_type: '',
                    rag_type: 'plugin'
                }
            };
        };

        const extractAllSlidesAutomatically = async () => {
            const orderedTexts: string[] = [];
            const processedSlideKeys = new Set<string>();
            let extractedSlideCount = 0;

            const activeBefore = document.querySelector('#filmstrip [aria-selected="true"], [id*="filmstrip"] [aria-selected="true"]') as HTMLElement | null;
            const activeBeforeKey = activeBefore
                ? getSlideKey(activeBefore, Math.max(0, slideElements.findIndex((el) => el === activeBefore)))
                : '';

            const addSlideLine = (slideNumber: number, value: string) => {
                if (slideNumber < 0) return;
                const text = normalizeExtractedText(value);
                if (!text || text.length < 2) return;
                orderedTexts.push(text);
            };

            const processVisibleSlides = async () => {
                refreshSlides();
                const snapshot = getSlidesSnapshot();

                for (let index = 0; index < snapshot.length; index++) {
                    const { key } = snapshot[index];
                    if (processedSlideKeys.has(key)) continue;

                    const slide = resolveSlideElementByKey(key);
                    if (!slide) continue;

                    processedSlideKeys.add(key);
                    setProgress(Math.min(processedSlideKeys.size, maxItems), Math.max(processedSlideKeys.size, 1));

                    await activateSlideByKey(key, slide);
                    await delay(130);

                    extractedSlideCount += 1;
                    const currentSlideText = extractCurrentSlideText();
                    const thumbFallbackText = isGoogleSlidesHost ? extractTextFromSlideThumbnail(slide) : '';
                    addSlideLine(extractedSlideCount, currentSlideText || thumbFallbackText);

                    if (orderedTexts.length >= maxItems) return true;
                }

                return false;
            };

            let reachedMax = await processVisibleSlides();

            const scrollContainer = findSlideScrollableContainer();
            if (scrollContainer && !reachedMax) {
                let guard = 0;
                let stagnantPasses = 0;
                let lastProcessedCount = processedSlideKeys.size;

                while (guard < 60 && !reachedMax) {
                    const wasAtBottom = scrollContainer.scrollTop + scrollContainer.clientHeight >= scrollContainer.scrollHeight - 4;
                    scrollContainer.scrollTop = Math.min(
                        scrollContainer.scrollTop + Math.max(140, scrollContainer.clientHeight - 70),
                        scrollContainer.scrollHeight
                    );

                    await delay(150);
                    reachedMax = await processVisibleSlides();

                    if (processedSlideKeys.size === lastProcessedCount) {
                        stagnantPasses += 1;
                    } else {
                        stagnantPasses = 0;
                        lastProcessedCount = processedSlideKeys.size;
                    }

                    const nowAtBottom = scrollContainer.scrollTop + scrollContainer.clientHeight >= scrollContainer.scrollHeight - 4;
                    if (nowAtBottom && (wasAtBottom || stagnantPasses >= 2)) {
                        break;
                    }

                    guard += 1;
                }

                scrollContainer.scrollTop = 0;
                await delay(80);
            }

            setProgress(0, 0, true);

            if (activeBeforeKey) {
                const activeAgain = resolveSlideElementByKey(activeBeforeKey);
                if (activeAgain) activeAgain.click();
            } else if (activeBefore && activeBefore instanceof HTMLElement) {
                activeBefore.click();
            }

            const texts = orderedTexts.length > 0
                ? orderedTexts.slice(0, maxItems)
                : extractTextsFromElements(detectSlideElements(), maxItems);

            return {
                success: true,
                texts,
                metadata: {
                    url: window.location.href,
                    file: window.location.href,
                    title: document.title,
                    selectorsUsed: [],
                    selectorsWithErrors: [],
                    matchedElements: processedSlideKeys.size,
                    extractedCount: texts.length,
                    usedFallback: texts.length === 0,
                    selectionMode: 'automatic',
                    extractionMode: 'slides',
                    extractionStrategy: 'auto-slide-navigation',
                    extractionRoot: 'slide-thumbnails',
                    siteType: detectScrapeSiteType(),
                    file_type: '',
                    rag_type: 'plugin'
                }
            };
        };

        autoModeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setMode('automatic');
        });

        manualModeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setMode('manual');
        });

        extractBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            if (activeMode === 'automatic') {
                await collectAllSlidesInSidebar();
            } else {
                refreshSlides();
            }

            const hasSlides = await ensureSlidesDetected(10, 120);
            if (!hasSlides) {
                setProgress(0, 0, true);
                alert('Aucune slide détectée sur cette page. Ouvre la barre des miniatures puis réessaie.');
                return;
            }

            if (activeMode === 'automatic') {
                finalize(await extractAllSlidesAutomatically());
                return;
            }

            const manuallySelectedSlides = getCurrentlySelectedSlides();
            if (manuallySelectedSlides.length === 0) {
                setProgress(0, 0, true);
                alert('Sélectionne au moins une slide en mode manuel.');
                return;
            }

            finalize(await extractFromSlides(manuallySelectedSlides));
        });

        cancelBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setProgress(0, 0, true);
            finalize(null);
        });

        document.addEventListener('keydown', onKeyDown, true);

        cleanupListeners = () => {
            document.removeEventListener('keydown', onKeyDown, true);
            slidesMutationObserver.disconnect();
            setProgress(0, 0, true);
            if (slideRefreshTimer) {
                window.clearTimeout(slideRefreshTimer);
                slideRefreshTimer = null;
            }
            clickHandlersByElement.forEach((handler, element) => {
                element.removeEventListener('click', handler, true);
            });
            if (manualSelectionHandler) {
                document.removeEventListener('click', manualSelectionHandler, true);
                manualSelectionHandler = null;
            }
            slideElements.forEach((el) => {
                el.classList.remove('echoparrot-slide-candidate');
                el.classList.remove('echoparrot-slide-selected');
            });
        };

        refreshSlides();
        const observedRoot = (findSlideScrollableContainer() || document.body) as Node;
        slidesMutationObserver.observe(observedRoot, { childList: true, subtree: true });
        chrome.storage.local.get(['scraperSelectedSlideKeys'], (result) => {
            const saved = Array.isArray(result.scraperSelectedSlideKeys)
                ? result.scraperSelectedSlideKeys.filter((key: unknown): key is string => typeof key === 'string')
                : [];

            saved.forEach((key) => selectedSlideKeys.add(key));
            syncSlideVisualState();
        });
        setMode('automatic');

        return;
    });
};

const normalizeSiteUrl = (rawUrl: string, host: string): string | null => {
    try {
        const parsed = new URL(rawUrl, window.location.origin);
        if (!['http:', 'https:'].includes(parsed.protocol)) return null;
        if (parsed.hostname !== host) return null;
        parsed.hash = '';
        return parsed.toString();
    } catch {
        return null;
    }
};

const extractCandidateUrlsFromHtml = (html: string, pageUrl: string, host: string): string[] => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const anchors = Array.from(doc.querySelectorAll('a[href]'));
    const urls = anchors
        .map((a) => normalizeSiteUrl((a as HTMLAnchorElement).getAttribute('href') || '', host))
        .filter((u): u is string => !!u)
        .filter((u) => !u.includes('/wp-admin') && !u.includes('/wp-login'))
        .filter((u) => !u.includes('/login') && !u.includes('/signin'))
        .filter((u) => !u.includes('/account') && !u.includes('/cart') && !u.includes('/checkout'))
        .filter((u) => u !== pageUrl);
    return Array.from(new Set(urls));
};

const extractTextsFromHtmlDocument = (html: string, maxItems: number): string[] => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const selectors = [
        'main h1, main h2, main h3, main p, main li',
        'article h1, article h2, article h3, article p, article li',
        'h1, h2, h3, p, li'
    ];

    let elements: Element[] = [];
    for (const selector of selectors) {
        const found = Array.from(doc.querySelectorAll(selector));
        if (found.length > 0) {
            elements = found;
            break;
        }
    }

    return extractTextsFromElements(elements, maxItems)
        .map((text) => normalizeExtractedText(text))
        .filter((text) => text.length > 1)
        .slice(0, maxItems);
};

const discoverUrlsFromSitemap = async (originUrl: string, maxUrls: number): Promise<string[]> => {
    const origin = new URL(originUrl).origin;
    const host = new URL(originUrl).hostname;
    const sitemapQueue: string[] = [`${origin}/sitemap.xml`];
    const visitedSitemaps = new Set<string>();
    const collectedUrls = new Set<string>();

    while (sitemapQueue.length > 0 && collectedUrls.size < maxUrls) {
        const sitemapUrl = sitemapQueue.shift() as string;
        if (visitedSitemaps.has(sitemapUrl)) continue;
        visitedSitemaps.add(sitemapUrl);

        try {
            const response = await fetch(sitemapUrl, { credentials: 'include' });
            if (!response.ok) continue;

            const xml = await response.text();
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xml, 'application/xml');

            const nestedSitemaps = Array.from(xmlDoc.querySelectorAll('sitemap > loc'))
                .map((node) => normalizeSiteUrl(node.textContent || '', host))
                .filter((u): u is string => !!u);

            nestedSitemaps.forEach((u) => {
                if (!visitedSitemaps.has(u)) sitemapQueue.push(u);
            });

            const urls = Array.from(xmlDoc.querySelectorAll('url > loc'))
                .map((node) => normalizeSiteUrl(node.textContent || '', host))
                .filter((u): u is string => !!u);

            urls.forEach((u) => {
                if (collectedUrls.size < maxUrls) {
                    collectedUrls.add(u);
                }
            });
        } catch {
            // ignore sitemap fetch errors and continue
        }
    }

    return Array.from(collectedUrls);
};

const discoverUrlsByCrawling = async (startUrl: string, maxUrls: number): Promise<string[]> => {
    const host = new URL(startUrl).hostname;
    const queue: string[] = [startUrl];
    const visited = new Set<string>();
    const discovered = new Set<string>([startUrl]);
    const maxVisitedPages = Math.max(30, maxUrls * 3);

    while (queue.length > 0 && discovered.size < maxUrls && visited.size < maxVisitedPages) {
        const current = queue.shift() as string;
        if (visited.has(current)) continue;
        visited.add(current);

        try {
            const response = await fetch(current, { credentials: 'include' });
            const contentType = (response.headers.get('content-type') || '').toLowerCase();
            if (!response.ok || !contentType.includes('text/html')) continue;

            const html = await response.text();
            const links = extractCandidateUrlsFromHtml(html, current, host);

            links.forEach((url) => {
                if (discovered.size < maxUrls) {
                    discovered.add(url);
                    if (!visited.has(url)) queue.push(url);
                }
            });
        } catch {
            // ignore crawl errors and continue
        }
    }

    return Array.from(discovered).slice(0, maxUrls);
};

const openMultiPageScrapeSelector = (baseUrl: string): Promise<{ mode: 'sitemap' | 'crawl'; urls: string[] } | null> => {
    return new Promise((resolve) => {
        let isDone = false;

        const finish = (value: { mode: 'sitemap' | 'crawl'; urls: string[] } | null) => {
            if (isDone) return;
            isDone = true;
            overlay.remove();
            resolve(value);
        };

        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(2, 6, 23, 0.45);
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        `;

        const panel = document.createElement('div');
        panel.style.cssText = `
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
        `;

        const title = document.createElement('div');
        title.textContent = 'Scraping multi-pages';
        title.style.cssText = 'font-size: 16px; font-weight: 700; margin-bottom: 6px; color: #fef3c7;';

        const description = document.createElement('div');
        description.textContent = 'Choisis une méthode de découverte puis sélectionne les URLs à extraire.';
        description.style.cssText = 'font-size: 12px; color: #bfdbfe; margin-bottom: 10px;';

        const controls = document.createElement('div');
        controls.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px;';

        const sourceSelect = document.createElement('select');
        sourceSelect.style.cssText = 'padding: 7px 9px; border-radius: 8px; border: 1px solid #334155; background: #0b1220; color: #e2e8f0;';
        sourceSelect.innerHTML = '<option value="crawl">Exploration du site</option><option value="sitemap">Depuis sitemap.xml</option>';

        const discoverBtn = document.createElement('button');
        discoverBtn.textContent = 'Trouver les pages';
        discoverBtn.style.cssText = 'padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); color: #fff; cursor: pointer;';

        controls.appendChild(sourceSelect);
        controls.appendChild(discoverBtn);

        const status = document.createElement('div');
        status.style.cssText = 'font-size: 12px; color: #86efac; margin-bottom: 8px;';
        status.textContent = 'Aucune découverte lancée.';

        const list = document.createElement('div');
        list.style.cssText = 'max-height: 45vh; overflow: auto; border: 1px solid rgba(148, 163, 184, 0.3); border-radius: 10px; padding: 8px; background: rgba(15, 23, 42, 0.45);';

        const discoveredUrls = new Set<string>();
        const selectedUrls = new Set<string>();

        const renderList = () => {
            list.innerHTML = '';
            if (discoveredUrls.size === 0) {
                const empty = document.createElement('div');
                empty.textContent = 'Aucune URL détectée.';
                empty.style.cssText = 'font-size: 12px; color: #94a3b8;';
                list.appendChild(empty);
                return;
            }

            Array.from(discoveredUrls).forEach((url) => {
                const row = document.createElement('label');
                row.style.cssText = 'display: flex; gap: 8px; align-items: flex-start; margin-bottom: 6px; cursor: pointer;';

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.checked = selectedUrls.has(url);
                checkbox.addEventListener('change', () => {
                    if (checkbox.checked) selectedUrls.add(url);
                    else selectedUrls.delete(url);
                    status.textContent = `${selectedUrls.size} URL(s) sélectionnée(s) sur ${discoveredUrls.size}.`;
                });

                const text = document.createElement('span');
                text.textContent = url;
                text.style.cssText = 'font-size: 12px; line-height: 1.3; color: #e2e8f0; word-break: break-all;';

                row.appendChild(checkbox);
                row.appendChild(text);
                list.appendChild(row);
            });
        };

        const bottomActions = document.createElement('div');
        bottomActions.style.cssText = 'display: flex; gap: 8px; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap;';

        const selectAllBtn = document.createElement('button');
        selectAllBtn.textContent = 'Tout sélectionner';
        selectAllBtn.style.cssText = 'padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #14b8a6 0%, #0d9488 100%); color: #fff; cursor: pointer;';
        selectAllBtn.addEventListener('click', () => {
            discoveredUrls.forEach((url) => selectedUrls.add(url));
            renderList();
            status.textContent = `${selectedUrls.size} URL(s) sélectionnée(s) sur ${discoveredUrls.size}.`;
        });

        const startBtn = document.createElement('button');
        startBtn.textContent = 'Extraire les pages sélectionnées';
        startBtn.style.cssText = 'padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #10b981 0%, #059669 100%); color: #fff; cursor: pointer;';
        startBtn.addEventListener('click', () => {
            if (selectedUrls.size === 0) {
                alert('Sélectionne au moins une URL.');
                return;
            }
            finish({
                mode: (sourceSelect.value === 'crawl' ? 'crawl' : 'sitemap'),
                urls: Array.from(selectedUrls)
            });
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = 'Annuler';
        cancelBtn.style.cssText = 'padding: 8px 10px; border: none; border-radius: 8px; background: linear-gradient(180deg, #64748b 0%, #475569 100%); color: #fff; cursor: pointer;';
        cancelBtn.addEventListener('click', () => finish(null));

        bottomActions.appendChild(selectAllBtn);
        bottomActions.appendChild(startBtn);
        bottomActions.appendChild(cancelBtn);

        discoverBtn.addEventListener('click', async () => {
            const mode = sourceSelect.value === 'crawl' ? 'crawl' : 'sitemap';
            const maxPages = 500;

            discoverBtn.disabled = true;
            status.textContent = mode === 'sitemap'
                ? 'Recherche des URLs via sitemap.xml...'
                : 'Exploration du site en cours...';

            try {
                let discoveryModeUsed: 'sitemap' | 'crawl' = mode;
                let found = mode === 'sitemap'
                    ? await discoverUrlsFromSitemap(baseUrl, maxPages)
                    : await discoverUrlsByCrawling(baseUrl, maxPages);

                if (mode === 'sitemap' && found.length === 0) {
                    status.textContent = 'Aucune URL dans sitemap.xml, bascule vers exploration du site...';
                    found = await discoverUrlsByCrawling(baseUrl, maxPages);
                    discoveryModeUsed = 'crawl';
                }

                discoveredUrls.clear();
                selectedUrls.clear();
                found.forEach((url) => {
                    discoveredUrls.add(url);
                });
                renderList();

                status.textContent = found.length > 0
                    ? `${found.length} URL(s) détectée(s) via ${discoveryModeUsed === 'sitemap' ? 'sitemap.xml' : 'exploration'}, 0 sélectionnée.`
                    : 'Aucune URL trouvée avec cette méthode.';
            } catch (error) {
                const msg = error instanceof Error ? error.message : 'Erreur inconnue';
                status.textContent = `Erreur de découverte: ${msg}`;
            } finally {
                discoverBtn.disabled = false;
            }
        });

        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) finish(null);
        });

        panel.appendChild(title);
        panel.appendChild(description);
        panel.appendChild(controls);
        panel.appendChild(status);
        panel.appendChild(list);
        panel.appendChild(bottomActions);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);
        renderList();
    });
};

// --- YouTube extraction (ported from ep-plugin-ytb) ---
const YOUTUBE_EMPTY_METADATA: VideoMetadata = {
    title: '', channel: '', views: '', duration: '', uploadDate: '', url: '', videoId: '',
};
const YOUTUBE_EMPTY_TRANSCRIPT: TranscriptLine[] = [];
const YOUTUBE_EXTRACT_TIMEOUT_MS = 15000;

function withYoutubeTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
        promise.then(
            (value) => { clearTimeout(timer); resolve(value); },
            (error) => { clearTimeout(timer); reject(error); }
        );
    });
}

// Runs a YouTube extractor and guarantees it resolves (never rejects, never hangs past
// the timeout) so a YouTube DOM change or network hiccup can't hang the popup.
async function safeYoutubeExtract<T>(label: string, run: () => Promise<T>, fallback: T): Promise<T> {
    try {
        return await withYoutubeTimeout(run(), YOUTUBE_EXTRACT_TIMEOUT_MS, label);
    } catch (e) {
        console.error(`EchoParrot YouTube extraction failed (${label}):`, e);
        return fallback;
    }
}

// Gestion des messages de l'extension
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.action === 'updateObjectives' && request.objectives) {
        currentObjectives = request.objectives;
        updateDialerObjectives(request.objectives);
    }

    if (request.action === 'forceBlacklistUpdate') {
        blacklistedDomains = request.domains;
        handleBlacklistUpdate(request.isBlacklisted);
    }

    if (request.action === 'logCurrentCRM') {
        const crm = detectCurrentCRM();
        if ((crm as string) !== 'unknown') {
            console.log('EchoParrot: CRM détecté après login (depuis content script) =', crm);
        } else {
            console.log('EchoParrot: aucun CRM spécifique détecté sur cette page');
        }
        sendResponse({ crm });
        return true;
    }

    if (request.action === 'scrapePageText') {
        sendResponse(scrapePageText(undefined, request.maxItems));
        return true;
    }

    if (request.action === 'youtubeExtractAll') {
        (async () => {
            const [metadata, transcript] = await Promise.all([
                safeYoutubeExtract('extractMetadata', extractMetadata, YOUTUBE_EMPTY_METADATA),
                safeYoutubeExtract('fetchTranscript', fetchTranscript, YOUTUBE_EMPTY_TRANSCRIPT),
            ]);
            sendResponse({ data: { metadata, transcript } });
        })();
        return true;
    }

    if (request.action === 'youtubeFetchTranscriptLang') {
        const lang = typeof request.lang === 'string' ? request.lang : '';
        (async () => {
            const transcript = await safeYoutubeExtract(
                'fetchTranscriptInLanguage',
                () => fetchTranscriptInLanguage(lang),
                null
            );
            sendResponse({ transcript });
        })();
        return true;
    }

    return false;
});

// Démarrage de l'extension
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
} else {
    document.addEventListener('DOMContentLoaded', init);
    window.addEventListener('load', init);
}

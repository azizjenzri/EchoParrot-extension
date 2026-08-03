import { ragService } from '../utils/api';
import { scraperService } from './scraper/engine';
import type { Contact, Group } from '../types/types';
import { sanitizeContactName } from '../utils/sanitizeContact';

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ 
    contacts: [] as Contact[],
    groups: [] as Group[],
    isLoggedIn: false,
    // Enable click-to-call by default
    isClick2CallEnabled: true
  });
});

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  
 
  const handleRequest = async () => {
    switch (request.action) {
      case 'contentScriptReady':
        // Track the last tab where the content script is running.
        // This helps the popup (which runs in its own window) find a real web tab.
        try {
          const tabId = _sender?.tab?.id;
          const tabUrl = _sender?.tab?.url;
          if (typeof tabId === 'number') {
            await chrome.storage.local.set({
              lastContentTabId: tabId,
              lastContentTabUrl: tabUrl || null
            });
          }
        } catch (e) {
          // ignore
        }
        return { success: true };

      case 'getCurrentCRM':
        return await handleGetCurrentCRM();

      case 'openPopupAndSaveMultipleContacts':
        return await handlePopupAndSaveMultipleContacts(request.contacts);

      case 'startCall':
        return await handleStartCall(request.number, request.objective);

      case 'startNewGoal':
        return await handleStartNewGoal(request.goalId, request.requestOrigin);

      case 'fetchGoals':
        return await handleFetchGoals();

      case 'openEchoParrotUrl':
        return await handleOpenEchoParrotUrl(request.url);

      case 'extractYoutubeData':
        return await handleExtractYoutubeData();

      case 'fetchYoutubeTranscriptLang':
        return await handleFetchYoutubeTranscriptLang(request.lang);

      case 'scraperStartDiscovery':
        return await handleScraperStartDiscovery(request.payload);

      case 'scraperGetDiscoveryJob':
        return await handleScraperGetDiscoveryJob(request.jobId);

      case 'scraperCancelDiscovery':
        return await handleScraperCancelDiscovery(request.jobId);

      case 'scraperStartScrape':
        return await handleScraperStartScrape(request.payload);

      case 'scraperGetScrapeJob':
        return await handleScraperGetScrapeJob(request.jobId);

      case 'scraperCancelScrape':
        return await handleScraperCancelScrape(request.jobId);

      case 'scraperRetryPage':
        return await handleScraperRetryPage(request.jobId, request.pageId);

      case 'scraperGetPageText':
        return await handleScraperGetPageText(request.jobId, request.pageId);

      case 'scraperDownloadExportZip':
        return await handleScraperDownloadExportZip(request.jobId);

      case 'saveScrapedContentToRag':
        return await handleSaveScrapedContentToRag(request.payload);

      case 'openLoginPopup':
        return await handleOpenLoginPopup();

      case 'closePopupWindow':
        return await handleClosePopupWindow(request.windowId);

      default:
        return { success: false, error: 'Action non reconnue' };
    }
  };

  handleRequest()
    .then(sendResponse)
    .catch((err) => sendResponse({ success: false, error: err instanceof Error ? err.message : String(err) }));
  return true;
});

async function handleGetCurrentCRM() {
  try {
    const tabId = await resolveTargetTabId();

    if (typeof tabId !== 'number') {
      return { success: false, error: 'No tab available to detect CRM' };
    }

    const crm = await new Promise<string>((resolve) => {
      chrome.tabs.sendMessage(tabId as number, { action: 'logCurrentCRM' }, (resp) => {
        if (chrome.runtime.lastError) {
          resolve('unknown');
          return;
        }
        resolve(resp?.crm || 'unknown');
      });
    });

    await chrome.storage.local.set({ lastKnownCRM: crm });
    return { success: true, crm };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function resolveTargetTabId(): Promise<number | undefined> {
  const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const activeCandidate = (tabs || []).find(t =>
    typeof t.id === 'number' &&
    !!t.url &&
    !t.url.startsWith('chrome-extension://') &&
    !t.url.startsWith('chrome://')
  );

  if (activeCandidate?.id) {
    return activeCandidate.id;
  }

  const stored = await chrome.storage.local.get(['lastContentTabId']);
  if (typeof stored.lastContentTabId === 'number') {
    return stored.lastContentTabId;
  }

  return undefined;
}

async function sendYoutubeMessage(tabId: number, message: Record<string, unknown>) {
  return await new Promise<any>((resolve) => {
    chrome.tabs.sendMessage(tabId, message, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ error: chrome.runtime.lastError.message || 'Content script unavailable' });
        return;
      }
      resolve(resp || { error: 'No response from content script' });
    });
  });
}

async function handleExtractYoutubeData() {
  try {
    const tabId = await resolveTargetTabId();
    if (typeof tabId !== 'number') {
      return { success: false, error: 'No tab available for YouTube extraction' };
    }

    let result = await sendYoutubeMessage(tabId, { action: 'youtubeExtractAll' });

    if (!result?.data) {
      try {
        await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
        result = await sendYoutubeMessage(tabId, { action: 'youtubeExtractAll' });
      } catch {
        // keep original result
      }
    }

    if (!result?.data) {
      return { success: false, error: result?.error || 'No response from content script' };
    }

    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function handleFetchYoutubeTranscriptLang(lang: unknown) {
  try {
    const tabId = await resolveTargetTabId();
    if (typeof tabId !== 'number') {
      return { success: false, error: 'No tab available for YouTube extraction' };
    }

    const langStr = typeof lang === 'string' ? lang : '';
    const result = await sendYoutubeMessage(tabId, { action: 'youtubeFetchTranscriptLang', lang: langStr });

    if (result?.error) {
      return { success: false, error: result.error };
    }

    return { success: true, transcript: result?.transcript ?? null };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function handleScraperStartDiscovery(payload: unknown) {
  const p = (payload || {}) as { url?: string; maxDepth?: number; maxPages?: number; respectRobotsTxt?: boolean; concurrency?: number };
  if (!p.url || typeof p.url !== 'string') {
    return { success: false, error: 'Missing url' };
  }
  const result = await scraperService.startDiscovery({
    url: p.url,
    maxDepth: p.maxDepth,
    maxPages: p.maxPages,
    respectRobotsTxt: p.respectRobotsTxt,
    concurrency: p.concurrency,
  });
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { jobId: string; job: unknown };
  return { success: true, jobId: data.jobId, job: data.job };
}

async function handleScraperGetDiscoveryJob(jobId: unknown) {
  if (typeof jobId !== 'string' || !jobId) return { success: false, error: 'Missing jobId' };
  const result = await scraperService.getDiscoveryJob(jobId);
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { job: unknown };
  return { success: true, job: data.job };
}

async function handleScraperCancelDiscovery(jobId: unknown) {
  if (typeof jobId !== 'string' || !jobId) return { success: false, error: 'Missing jobId' };
  const result = await scraperService.cancelDiscovery(jobId);
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { cancelled: boolean };
  return { success: true, cancelled: data.cancelled };
}

async function handleScraperStartScrape(payload: unknown) {
  const p = (payload || {}) as { discoveryJobId?: string; scrapeAll?: boolean; pageIds?: string[]; concurrency?: number };
  if (!p.discoveryJobId || typeof p.discoveryJobId !== 'string') {
    return { success: false, error: 'Missing discoveryJobId' };
  }
  const result = await scraperService.startScrape({
    discoveryJobId: p.discoveryJobId,
    scrapeAll: p.scrapeAll,
    pageIds: p.pageIds,
    concurrency: p.concurrency,
  });
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { jobId: string; job: unknown };
  return { success: true, jobId: data.jobId, job: data.job };
}

async function handleScraperGetScrapeJob(jobId: unknown) {
  if (typeof jobId !== 'string' || !jobId) return { success: false, error: 'Missing jobId' };
  const result = await scraperService.getScrapeJob(jobId);
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { job: unknown };
  return { success: true, job: data.job };
}

async function handleScraperCancelScrape(jobId: unknown) {
  if (typeof jobId !== 'string' || !jobId) return { success: false, error: 'Missing jobId' };
  const result = await scraperService.cancelScrape(jobId);
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { cancelled: boolean };
  return { success: true, cancelled: data.cancelled };
}

async function handleScraperRetryPage(jobId: unknown, pageId: unknown) {
  if (typeof jobId !== 'string' || !jobId || typeof pageId !== 'string' || !pageId) {
    return { success: false, error: 'Missing jobId or pageId' };
  }
  const result = await scraperService.retryPage(jobId, pageId);
  if (!result.success) return { success: false, error: result.error };
  const data = result.data as { result: unknown };
  return { success: true, result: data.result };
}

async function handleScraperGetPageText(jobId: unknown, pageId: unknown) {
  if (typeof jobId !== 'string' || !jobId || typeof pageId !== 'string' || !pageId) {
    return { success: false, error: 'Missing jobId or pageId' };
  }
  const result = await scraperService.getPageText(jobId, pageId);
  if (!result.success) return { success: false, error: result.error };
  return { success: true, text: result.data as string };
}

async function handleScraperDownloadExportZip(jobId: unknown) {
  if (typeof jobId !== 'string' || !jobId) return { success: false, error: 'Missing jobId' };
  try {
    const result = await scraperService.exportZipBlob(jobId);
    if (!result.success) return { success: false, error: result.error };
    const data = result.data as { blob: Blob; fileName: string };

    const objectUrl = URL.createObjectURL(data.blob);
    const downloadId = await chrome.downloads.download({ url: objectUrl, filename: data.fileName });

    // Revoke once the download has settled so the blob URL doesn't leak for the
    // remainder of the service worker's lifetime.
    const onChanged = (delta: chrome.downloads.DownloadDelta) => {
      if (delta.id === downloadId && delta.state && delta.state.current !== 'in_progress') {
        URL.revokeObjectURL(objectUrl);
        chrome.downloads.onChanged.removeListener(onChanged);
      }
    };
    chrome.downloads.onChanged.addListener(onChanged);

    return { success: true, downloadId };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function handleOpenEchoParrotUrl(url: string) {
  if (!url || typeof url !== 'string') {
    return { success: false, error: 'Missing url' };
  }

  try {
    // Find existing EchoParrot dashboard tab and reuse it, or open a new one
    const existingTabs = await new Promise<chrome.tabs.Tab[]>((resolve) => {
      chrome.tabs.query({ url: 'https://app.echoparrot.com/*' }, (tabs) => resolve(tabs || []));
    });

    if (existingTabs.length > 0) {
      const tab = existingTabs[0];
      await new Promise<void>((resolve) => {
        chrome.tabs.update(tab.id!, { url, active: true }, () => resolve());
      });
      if (tab.windowId) {
        chrome.windows.update(tab.windowId, { focused: true }).catch(() => null);
      }
      return { success: true, tabId: tab.id };
    }

    const tab = await new Promise<chrome.tabs.Tab | undefined>((resolve) => {
      chrome.tabs.create({ url, active: true }, (created) => resolve(created));
    });

    return { success: true, tabId: tab?.id };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}
async function handleStartCall(number: string, objective: string) {
    try {
        const { apiUrl = 'https://app.echoparrot.com/api' } = await chrome.storage.local.get('apiUrl');
        const { contacts = [] } = await chrome.storage.local.get('contacts');
        const contact = contacts.find((c: { phone: string; }) => c.phone === number);
    // Attempt to resolve the goal object from storage when possible
    const stored = await chrome.storage.local.get(['goals', 'lastSelectedGoal']);
    let storedGoals: any = stored.goals;
    if (!storedGoals) storedGoals = [];
    else if (Array.isArray(storedGoals)) {
      // ok
    } else if (Array.isArray(storedGoals?.goals)) {
      storedGoals = storedGoals.goals;
    } else if (Array.isArray(storedGoals?.data)) {
      storedGoals = storedGoals.data;
    } else if (Array.isArray(storedGoals?.goals?.data)) {
      storedGoals = storedGoals.goals.data;
    } else if (storedGoals && typeof storedGoals === 'object') {
      const arr = Object.values(storedGoals).find((v: any) => Array.isArray(v));
      if (arr) storedGoals = arr; else storedGoals = [];
    }

    const normalizeId = (g: any) => String(g?.goal_id || g?.id || g?._id || g?.goalId || '').trim();
    const matchedGoal = (storedGoals || []).find((g: any) => normalizeId(g) === String(objective || '').trim());

    // If no objective provided, try lastSelectedGoal or fallback to first available goal
    let objectiveToUse = String(objective || '').trim();
    if (!objectiveToUse) {
      const last = stored.lastSelectedGoal || null;
      if (last && (last.id || last.goal_id || last._id || last.goalId)) {
        objectiveToUse = normalizeId(last);
      } else if ((storedGoals || []).length > 0) {
        objectiveToUse = normalizeId(storedGoals[0]);
      }
    }

    //  corps de requête selon le format attendu par l'API
    const requestBody = {
      goal_id: objectiveToUse || objective,
      numbers: [{
        phone: number,
        name: contact?.name || 'Contact'
      }]
    };

    console.log('[Background] startNewCall payload:', requestBody);
    const response = await fetch(`${apiUrl}/calls/start_new_call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(requestBody)
    });

    const text = await response.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }

    console.log('[Background] startNewCall response status:', response.status, 'body:', data);

    if (!response.ok) {
      const errMsg = (data && data.message) || (data && data.error) || text || 'Échec de l\'appel';
      return { 
        success: false, 
        error: errMsg, 
        status: response.status,
        data,
        goal: matchedGoal || null
      };
    }

    return { success: true, status: response.status, data, goal: matchedGoal || null };
    } catch (error) {
        return { 
            success: false, 
            error: error instanceof Error ? error.message : 'Erreur réseau' 
        };
    }
}

async function handleStartNewGoal(goalId: string, requestOrigin: string) {
  try {
    const { apiUrl = 'https://app.echoparrot.com/api' } = await chrome.storage.local.get('apiUrl');
    const tryOrigins = [
      requestOrigin,
      'GOOGLE_CONTACT',
      'GOOGLE_CONTACTS',
      'CONTACT',
      'CONTACTS',
      'GOOGLE',
      'GOOGLE_CONTACT_WEB',
      'GOOGLE_CONTACTS_WEB'
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    let lastError: any = null;
    for (const origin of tryOrigins) {
      const payload = { goalID: goalId, request_origin: origin };
      console.log('[Background] startNewGoal trying origin:', origin, 'payload:', payload);

      try {
        const resp = await fetch(`${apiUrl}/assistant/StartNewGoal`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        });

        const text = await resp.text();
        let data: any = null;
        try { data = text ? JSON.parse(text) : null; } catch { data = text; }

        console.log('[Background] startNewGoal response for origin', origin, 'status:', resp.status, 'body:', data);

        if (resp.ok) {
          return { success: true, status: resp.status, data, usedOrigin: origin };
        } 

        // If server returned explicit invalid request origin, keep trying
        lastError = { status: resp.status, error: data || text, origin };
        const errText = String(data || text || '').toLowerCase();
        if (!errText.includes('invalid request origin')) {
          // If it's some other error (auth, server), stop and return it
          return { success: false, status: resp.status, error: data || text, origin };
        }
        // otherwise continue to next candidate
      } catch (err) {
        console.error('[Background] startNewGoal fetch error for origin', origin, err);
        lastError = { error: err instanceof Error ? err.message : String(err), origin };
      }
    }

    return { success: false, tried: tryOrigins, lastError };
  } catch (err) {
    console.error('[Background] handleStartNewGoal error:', err);
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function handleFetchGoals() {
  try {
    const { apiUrl = 'https://app.echoparrot.com/api' } = await chrome.storage.local.get('apiUrl');
    const response = await fetch(`${apiUrl}/goals/get_goals`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include'
    });
    const text = await response.text();
    if (!response.ok) {
      console.error('[Background] fetchGoals failed:', response.status, text);
      return { success: false, status: response.status, error: text };
    }

    let data: any = null;
    try { data = JSON.parse(text); } catch { data = text; }

    // Normalize different possible API response shapes
    let rawGoals: any[] = [];
    if (Array.isArray(data?.goals)) rawGoals = data.goals;
    else if (Array.isArray(data?.data?.goals)) rawGoals = data.data.goals;
    else if (Array.isArray(data)) rawGoals = data;
    else if (Array.isArray(data?.goals?.data)) rawGoals = data.goals.data;

    // Normalize each goal to {id, name, ...} and filter out items without an id
    const normalizedGoals = (rawGoals || []).map((g: any) => ({
      id: String(g.goal_id || g.id || g._id || g?.goalId || '').trim(),
      name: g.name || g.goal_name || '',
      description: g.description,
      goal_template_type: g.goal_template_type,
      created_at: g.created_at,
      updated_at: g.updated_at
    })).filter(g => !!g.id);

    // store normalized goals in local storage for content scripts
    await chrome.storage.local.set({ goals: normalizedGoals });
    console.log('[Background] fetchGoals stored (normalized)', normalizedGoals);
    return { success: true, data };
  } catch (err) {
    console.error('[Background] handleFetchGoals error:', err);
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}
 


// Fonction pour gérer l'exclusion des domaines blacklistés

async function excludeBlacklistedDomains() {
  const { blacklistedWebsites = [] } = await chrome.storage.local.get('blacklistedWebsites');
  const domains = blacklistedWebsites.map((url: string) => {
      try {
          return new URL(url).hostname;
      } catch {
          return '';
      }
  }).filter((domain: string) => domain !== '');

  chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
          if (tab.id && tab.url) {
              try {
                  const currentHost = new URL(tab.url).hostname;
                  const isBlacklisted = domains.some((domain: string) => 
                      currentHost === domain || currentHost.endsWith(`.${domain}`)
                  );

                  chrome.tabs.sendMessage(tab.id, {
                      action: 'forceBlacklistUpdate',
                      isBlacklisted,
                      domains,
                      url: tab.url // Envoyez l'URL pour vérification supplémentaire
                  }).catch(() => {});
              } catch (e) {
                  console.error('Error processing tab URL:', e);
              }
          }
      });
  });
}

// Écouter les changements de la blacklist
chrome.storage.onChanged.addListener((changes) => {
  if (changes.blacklistedWebsites) {
      excludeBlacklistedDomains();
  }
});

// Exécuter au démarrage pour s'assurer que tous les onglets sont à jour
chrome.runtime.onStartup.addListener(() => {
  excludeBlacklistedDomains();
});

chrome.runtime.onInstalled.addListener(() => {
  excludeBlacklistedDomains();
});

async function handlePopupAndSaveMultipleContacts(contacts: Contact[]) {
  try {
    // Store the raw multi-selection so the popup can show exactly what was selected
    // (do not collapse by phone only; some CRMs can have repeated numbers across rows)
    try {
      const normalizePhone = (phone: string) => phone.replace(/[^\d+]/g, '');
      const normalizedSelection: Contact[] = (contacts || []).map((c) => {
        const normalizedPhone = normalizePhone(c.phone || '');
        const cleanedName = sanitizeContactName(c.name, normalizedPhone) || 'Inconnu';
        return {
          ...c,
          id: c.id || `${normalizedPhone}-${cleanedName}`,
          name: cleanedName,
          phone: normalizedPhone,
          timestamp: c.timestamp || new Date().toISOString()
        };
      });
      await chrome.storage.local.set({
        lastMultiSelection: normalizedSelection,
        lastMultiSelectionAt: new Date().toISOString()
      });
    } catch {
      // ignore
    }

    // 1. Récupère les contacts existants
    const { contacts: existing = [] } = await chrome.storage.local.get('contacts');
    
    // 2. Normalisation des numéros
    const normalizePhone = (phone: string) => phone.replace(/[^\d+]/g, '');

    // 3. Traitement des contacts
    const updatedContacts = [...existing];
    const changes: Contact[] = [];
    const seenPhones = new Set<string>();

    contacts.forEach(newContact => {
      // Normalisation des données
      const normalizedPhone = normalizePhone(newContact.phone);
      const normalizedName = sanitizeContactName(newContact.name, normalizedPhone) || 'Inconnu';
      
      // Vérification des doublons dans le batch actuel
      if (seenPhones.has(normalizedPhone)) return;
      seenPhones.add(normalizedPhone);

      // Recherche du contact existant
      const existingIndex = updatedContacts.findIndex(c => 
        normalizePhone(c.phone) === normalizedPhone
      );

      if (existingIndex >= 0) {
        // Mise à jour du contact existant
        const updatedContact = {
          ...updatedContacts[existingIndex],
          name: normalizedName, // Toujours mettre à jour le nom
          phone: newContact.phone, // Garder le format original
          timestamp: new Date().toISOString(),
          groupId: newContact.groupId || updatedContacts[existingIndex].groupId
        };
        updatedContacts[existingIndex] = updatedContact;
        changes.push(updatedContact);
      } else {
        // Ajout d'un nouveau contact
        const newContactWithId = {
          ...newContact,
          id: normalizedPhone,
          name: normalizedName,
          phone: newContact.phone, // Garder le format original
          timestamp: new Date().toISOString(),
          groupId: newContact.groupId || 'default'
        };
        updatedContacts.push(newContactWithId);
        changes.push(newContactWithId);
      }
    });

    // 4. Sauvegarde (limite à 200 contacts récents)
    const sortedContacts = updatedContacts
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 200);

    // Déterminer le CRM de contexte pour ce batch (s'ils viennent tous du même CRM)
    const contextCrm = contacts[0]?.crm || null;

    await chrome.storage.local.set({ 
      contacts: sortedContacts,
      lastCrmContext: contextCrm
    });

    // 5. Ouverture du popup — réutilise une fenêtre EchoParrot existante si possible
    const popupUrl = chrome.runtime.getURL('index.html');
    const existingTabs = await new Promise<chrome.tabs.Tab[]>((resolve) => {
      chrome.tabs.query({ url: chrome.runtime.getURL('index.html*') }, (tabs) => resolve(tabs || []));
    });

    if (existingTabs.length > 0) {
      const tab = existingTabs[0];
      // Rafraîchit l'URL pour forcer un rechargement des contacts puis focus
      await new Promise<void>((resolve) => {
        chrome.tabs.update(tab.id!, { url: popupUrl + '?multi=1', active: true }, () => resolve());
      });
      if (tab.windowId) {
        chrome.windows.update(tab.windowId, { focused: true }).catch(() => null);
      }
      return { success: true, count: changes.length, windowId: tab.windowId };
    }

    return new Promise((resolve) => {
      chrome.windows.getCurrent((currentWindow) => {
        const width = 1000;
        const height = 800;
        const left = Math.round((currentWindow?.width || 800) / 2 - width / 2);
        const top = Math.round((currentWindow?.height || 600) / 2 - height / 2);

        chrome.windows.create({
          url: chrome.runtime.getURL('index.html?multi=1'),
          type: 'popup',
          width,
          height,
          left,
          top,
          focused: true
        }, (window) => {
          if (chrome.runtime.lastError) {
            console.error('Error creating window:', chrome.runtime.lastError);
            resolve({ success: false, error: chrome.runtime.lastError.message });
          } else {
            resolve({ success: true, count: changes.length, windowId: window?.id });
          }
        });
      });
    });

  } catch (error) {
    console.error('Error in handlePopupAndSaveMultipleContacts:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

async function handleOpenLoginPopup() {
  return new Promise((resolve) => {
    chrome.windows.getCurrent((currentWindow) => {
      const width = 1000;
      const height = 800;
      const left = Math.round((currentWindow?.width || 800) / 2 - width / 2);
      const top = Math.round((currentWindow?.height || 600) / 2 - height / 2);

      chrome.windows.create({
        url: chrome.runtime.getURL('index.html'),
        type: 'popup',
        width,
        height,
        left,
        top,
        focused: true
      }, (window) => {
        if (chrome.runtime.lastError) {
          resolve({ success: false, error: chrome.runtime.lastError.message });
          return;
        }

        resolve({ success: true, windowId: window?.id });
      });
    });
  });
}

async function handleClosePopupWindow(windowId?: number) {
  if (typeof windowId !== 'number') {
    return { success: false, error: 'Missing windowId' };
  }

  return new Promise((resolve) => {
    chrome.windows.remove(windowId, () => {
      if (chrome.runtime.lastError) {
        resolve({ success: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve({ success: true });
    });
  });
}

async function handleSaveScrapedContentToRag(payload: {
  name: string;
  file: string;
  file_type: string;
  rag_type: string;
  file_content_text: string;
}) {
  if (!payload || typeof payload !== 'object') {
    return { success: false, error: 'Missing payload' };
  }

  const normalizedPayload = {
    name: String(payload.name ?? '').trim(),
    file: String(payload.file ?? '').trim(),
    file_type: String(payload.file_type ?? '').trim(),
    rag_type: String(payload.rag_type ?? '').trim(),
    file_content_text: String(payload.file_content_text ?? '')
  };

  if (
    !normalizedPayload.name ||
    !normalizedPayload.file ||
    !normalizedPayload.file_type ||
    !normalizedPayload.rag_type ||
    !normalizedPayload.file_content_text.trim()
  ) {
    return { success: false, error: 'Missing required RAG payload fields' };
  }

  return await ragService.saveContentToPlatform(normalizedPayload);
}

chrome.cookies.onChanged.addListener((changeInfo) => {
  if (changeInfo.cookie.domain === 'echoparrot.com' && changeInfo.cookie.name === 'jwt') {
    chrome.storage.local.set({
      jwtToken: changeInfo.cookie.value,
      lastAuth: new Date().toISOString()
    });
  }
});
import { useState, useEffect, useMemo } from 'react';
import { CountryCode, getCountries, parsePhoneNumberFromString } from 'libphonenumber-js';
import { authService, goalService, groupService } from '../utils/api';
import type { Contact, Goal, Group } from '../types/types';
import { i18n } from '../utils/i18n';
import favicon from '../assets/favicon.ico';
import logo1 from '../assets/logo1.ico';

import { Chip } from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { IconButton, ListItemIcon, Menu, MenuItem, Tooltip } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import SettingsIcon from '@mui/icons-material/Settings';
import TranslateIcon from '@mui/icons-material/Translate';
import { normalizeWhitespace, sanitizeContactName } from '../utils/sanitizeContact';
import YoutubeTab from '../popup/youtube/YoutubeTab';
import ScraperTab from '../popup/scraper/ScraperTab';
import FeatureChooser, { type ChooserTarget } from '../popup/FeatureChooser';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import './Popup.css';

type Tab = 'CONTACTS' | 'OPTIONS' | 'EXCEPTIONS' | 'GROUPS' | 'OBJECTIVES';
type View = 'chooser' | ChooserTarget;
type Country = {
  code: string;
  name: string;
};

export const Popup = () => {
  // True when this window was opened by background.ts's handlePopupAndSave*Contact*
  // (a dedicated large chrome.windows.create window), as opposed to the normal
  // small toolbar dropdown popup — used to size .popup-container accordingly.
  const isContactSaveWindow = (() => {
    const params = new URLSearchParams(window.location.search);
    return !!(params.get('multi') || params.get('phone'));
  })();

  // Chrome sizes the popup window itself from <body>'s dimensions (see
  // Popup.css) — toggle the wide variant on body, not just this component's
  // own container, so the dedicated contact-save window gets full room.
  useEffect(() => {
    document.body.classList.toggle('popup-wide', isContactSaveWindow);
  }, [isContactSaveWindow]);

  // Ajoutez cet état pour gérer le thème
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Ajoutez cette fonction pour basculer le thème
  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    // Sauvegarder le thème dans le stockage local pour le conserver
    chrome.storage.local.set({ theme: newTheme });
  };

  // Ajoutez cet effet pour initialiser le thème au chargement
  useEffect(() => {
    // Récupérer le thème sauvegardé s'il existe
    chrome.storage.local.get(['theme'], (result) => {
      const savedTheme = result.theme || 'dark';
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    });
  }, []);
  
  // États d'authentification
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  // États des contacts
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [currentContact, setCurrentContact] = useState<Contact | null>(null);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);

  // Badge sur l'icône de l'extension — mis à jour à chaque sélection
  useEffect(() => {
    try {
      if (selectedContacts.length > 0) {
        chrome.action.setBadgeText({ text: String(selectedContacts.length) });
        chrome.action.setBadgeBackgroundColor({ color: '#23968c' });
      } else {
        chrome.action.setBadgeText({ text: '' });
      }
    } catch { /* ignore si l'API n'est pas disponible */ }
  }, [selectedContacts]);

  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [editedContactName, setEditedContactName] = useState('');
  const [editedContactPhone, setEditedContactPhone] = useState('');
  
  // États UI
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fileUrlWarning, setFileUrlWarning] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('CONTACTS');
  // A contact-save flow opens a fresh popup window with ?phone=/&name= or
  // ?multi=1 in the URL — land straight in the dialer instead of the chooser.
  const [view, setView] = useState<View>(isContactSaveWindow ? 'dialer' : 'chooser');
  const [currentLanguage, setCurrentLanguage] = useState<'fr' | 'en' | 'ar'| 'es' | 'de'>(i18n.getLocale());
  
  // États des groupes
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [showAddToExistingGroupForm, setShowAddToExistingGroupForm] = useState(false); // Nouvelle: modale pour ajouter à groupe existant
  const [selectedGroupForAdd, setSelectedGroupForAdd] = useState<Group | null>(null);
  const [newGroup, setNewGroup] = useState({
    name: '',
    color: '#bbdefb',
    objective: ''
  });
  const [pendingGroup, setPendingGroup] = useState<Group | null>(null);

  // Normalize group shapes coming from storage or API which sometimes use `_id` or `group_id`
  const normalizeGroups = (raw: any[] = []): Group[] => {
    return (raw || []).map(g => ({
      id: g.id || g._id || g.group_id || String(g.id || g._id || Date.now()),
      name: g.name || g.group_name || 'Unnamed group',
      color: g.color || '#bbdefb',
      objective: g.objective || g.goal || ''
    }));
  };

  

  // États update group (simplified - detailed editing removed)

  const [selectedObjective, setSelectedObjective] = useState<string>('');
  const [goals, setGoals] = useState<Goal[]>([]);
  const [, setLoadingGoals] = useState(false);
  const [pushingContactIds, setPushingContactIds] = useState<string[]>([]);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'called' | 'failed' | 'skipped' | 'pending'>('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'status'>('date');
  const [isCompact, setIsCompact] = useState(false);
  const [showAddObjectiveForm, setShowAddObjectiveForm] = useState(false);
  const [newObjectiveId, setNewObjectiveId] = useState('');
  const [newObjectiveName, setNewObjectiveName] = useState('');

  // États des exceptions
  const [blacklistedWebsites, setBlacklistedWebsites] = useState<string[]>([]);
  const [protocol, setProtocol] = useState('https://');
  const [domain, setDomain] = useState('');
  const [path, setPath] = useState('');
  
  // Récupérer les contacts sélectionnés pour le push
  
  // États des options
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [isCountryFormattingEnabled, setIsCountryFormattingEnabled] = useState(false);
  const [isClick2CallEnabled, setIsClick2CallEnabled] = useState(true);
  const [isNumberOverlayEnabled, setIsNumberOverlayEnabled] = useState(false);
  const [countries, setCountries] = useState<Country[]>([]);

  const sanitizeContact = (c: Contact): Contact => {
    const phone = normalizeWhitespace(String(c.phone || ''));
    const name = sanitizeContactName(c.name, phone);
    return { ...c, phone, name };
  };

  const APP_COOKIE_URL = 'https://app.echoparrot.com/';

  const getJwtExpiry = (token: string): number | null => {
    try {
      const parts = token.split('.');
      if (parts.length < 2) return null;
      const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
      const json = atob(padded);
      const data = JSON.parse(json);
      return typeof data?.exp === 'number' ? data.exp : null;
    } catch {
      return null;
    }
  };

  const isJwtExpired = (token: string, skewSeconds = 60): boolean => {
    const exp = getJwtExpiry(token);
    if (!exp) return true;
    const now = Math.floor(Date.now() / 1000);
    return exp <= (now + skewSeconds);
  };

  const isCookieValid = (cookie?: chrome.cookies.Cookie | null, skewSeconds = 60): boolean => {
    if (!cookie || !cookie.value) return false;
    if (cookie.value.includes('.')) {
      if (isJwtExpired(cookie.value, skewSeconds)) return false;
    }
    if (cookie.expirationDate) {
      const expMs = cookie.expirationDate * 1000;
      if (expMs <= (Date.now() + (skewSeconds * 1000))) return false;
    }
    return true;
  };

  const ensureAuthCookies = async (): Promise<boolean> => {
    try {
     
      const [accessCookie, refreshCookie] = await Promise.all([
        chrome.cookies.get({ url: APP_COOKIE_URL, name: 'plugin_access_token' }),
        chrome.cookies.get({ url: APP_COOKIE_URL, name: 'plugin_refresh_token' })
      ]);


      const accessCookieValid = isCookieValid(accessCookie);
      const refreshCookieValid = isCookieValid(refreshCookie);

      if (accessCookieValid && refreshCookieValid) {
        return true;
      }

      if (accessCookieValid && !refreshCookieValid) {
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_refresh_token'
        }).catch(() => null);
      }

      if (!accessCookieValid && (accessCookie || refreshCookie)) {
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_access_token'
        }).catch(() => null);
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_refresh_token'
        }).catch(() => null);
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_id_token'
        }).catch(() => null);
      }

      const { accessToken, refreshToken, idToken, token } = await chrome.storage.local.get([
        'accessToken',
        'refreshToken',
        'idToken',
        'token'
      ]);

      const resolvedAccessToken = accessToken || token || null;

      if (!resolvedAccessToken) return false;
      if (isJwtExpired(resolvedAccessToken)) {
        await chrome.storage.local.set({
          accessToken: null,
          refreshToken: null,
          idToken: null,
          token: null,
          isLoggedIn: false
        });
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_access_token'
        }).catch(() => null);
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_refresh_token'
        }).catch(() => null);
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_id_token'
        }).catch(() => null);
        return false;
      }

      if (refreshToken && isJwtExpired(refreshToken)) {
        await chrome.storage.local.set({
          refreshToken: null,
          refreshTokenExpiredAt: Date.now()
        });
        await chrome.cookies.remove({
          url: APP_COOKIE_URL,
          name: 'plugin_refresh_token'
        }).catch(() => null);
      }

      await chrome.cookies.set({
        url: APP_COOKIE_URL,
        name: 'plugin_access_token',
        value: resolvedAccessToken,
        path: '/',
        secure: true,
        sameSite: 'no_restriction'
      });

      if (!accessToken && resolvedAccessToken) {
        await chrome.storage.local.set({ accessToken: resolvedAccessToken });
      }

      if (refreshToken) {
        await chrome.cookies.set({
          url: APP_COOKIE_URL,
          name: 'plugin_refresh_token',
          value: refreshToken,
          path: '/',
          secure: true,
          sameSite: 'no_restriction'
        });
      }

      if (idToken && !isJwtExpired(idToken)) {
        await chrome.cookies.set({
          url: APP_COOKIE_URL,
          name: 'plugin_id_token',
          value: idToken,
          path: '/',
          secure: true,
          sameSite: 'no_restriction'
        });
      }

      return true;
    } catch (err) {
      return false;
    }
  };

  // Charger la langue au démarrage
  useEffect(() => {
    const loadLanguage = async () => {
      await i18n.init();
      setCurrentLanguage(i18n.getLocale());
    };
    loadLanguage();
  }, []);

  // Auto-clear error messages after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Changer la langue
  const changeLanguage = (lang: 'fr' | 'en' | 'ar' | 'es' | 'de') => {
    i18n.setLocale(lang);
    setCurrentLanguage(lang);
    //setSuccessMessage(i18n.notifications.languageChanged());
    //setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Charger les objectifs
  const fetchGoals = async () => {
    setLoadingGoals(true);
    try {
      const result = await goalService.getGoals();
      if (result.success) {
        // Support multiple possible shapes returned by the API
        const raw = result.data as any;
        let rawGoals: any[] = [];

        if (Array.isArray(raw?.goals)) rawGoals = raw.goals;
        else if (Array.isArray(raw?.data?.goals)) rawGoals = raw.data.goals;
        else if (Array.isArray(raw)) rawGoals = raw;
        else if (Array.isArray(raw?.goals?.data)) rawGoals = raw.goals.data;

        // Normalize to Goal[] and filter out items without an id
        const normalizedGoals: Goal[] = (rawGoals || []).map((g: any) => ({
          id: String(g.goal_id || g.id || g._id || g?.goalId || '').trim(),
          name: g.name || g.goal_name || '' ,
          description: g.description,
          goal_template_type: g.goal_template_type,
          created_at: g.created_at,
          updated_at: g.updated_at
        })).filter(g => !!g.id);

        setGoals(normalizedGoals);
        await chrome.storage.local.set({ goals: normalizedGoals });
      } else {
        setError(result.error || i18n.notifications.error());
      }
    } catch (err) {
      setError(i18n.notifications.error());
    } finally {
      setLoadingGoals(false);
    }
  };

  // Charger les groupes depuis l'API et stocker localement
  const fetchGroups = async () => {
    try {
      const result = await groupService.getGroups();
      if (result.success && result.data?.groups) {
        const normalized = normalizeGroups(result.data.groups || []);
        setGroups(normalized);
        await chrome.storage.local.set({ groups: normalized });
      } else {
        // keep existing groups from storage if API returns nothing
      }
    } catch (err) {
      void err;
    }
  };

  // Sync notes/status in real-time when content script updates contacts storage
  useEffect(() => {
    const handleStorageChange = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes.contacts?.newValue) {
        const updated: Contact[] = (changes.contacts.newValue as Contact[]).map((c: Contact) => {
          const phone = normalizeWhitespace(String(c.phone || ''));
          const name = sanitizeContactName(c.name, phone) || (c.name || 'Inconnu');
          return { ...c, phone, name };
        });
        setContacts(updated);
      }
    };
    try { chrome.storage.onChanged.addListener(handleStorageChange); } catch { /* ignore */ }
    return () => { try { chrome.storage.onChanged.removeListener(handleStorageChange); } catch { /* ignore */ } };
  }, []);

  // Initialisation
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    void urlParams.get('multi'); // kept for future use

    const loadCountries = () => {
      const countryList = getCountries().map(code => ({
        code,
        name: new Intl.DisplayNames([currentLanguage], { type: 'region' }).of(code) || code
      }));
      setCountries(countryList);
    };

    const loadSettings = async () => {
      const result = await chrome.storage.local.get([
        'contacts', 'groups', 'isLoggedIn', 'blacklistedWebsites',
        'isClick2CallEnabled', 'isNumberOverlayEnabled',
        'defaultCountry', 'defaultCountryName', 'isCountryFormattingEnabled',
        'selectedObjective',
        'goals',
        'lastCrmContext',
        'lastMultiSelection'
      ]);

      const rawContacts: Contact[] = (result.contacts || []);
      const allContacts: Contact[] = rawContacts.map((c: Contact) => sanitizeContact(c));

      // Opportunistic cleanup: persist sanitized names/phones back to storage
      try {
        const needsCleanup = rawContacts.some((c, idx) => {
          const sc = allContacts[idx];
          return (c?.name || '') !== (sc?.name || '') || (c?.phone || '') !== (sc?.phone || '');
        });
        if (needsCleanup) {
          await chrome.storage.local.set({ contacts: allContacts });
        }
      } catch {
        // ignore
      }

      // Always show ALL contacts (sorted newest first) so the user sees every accumulated contact,
      // including notes added during calls.
      setContacts(allContacts);
      setGroups(normalizeGroups(result.groups || []));
      // Load cached goals (if any)
      try {
        const cachedGoals = result.goals || [];
        if (Array.isArray(cachedGoals) && cachedGoals.length > 0) {
          setGoals(cachedGoals as Goal[]);
        }
      } catch (e) {
        // ignore
      }
      setIsLoggedIn(result.isLoggedIn || false);
      setBlacklistedWebsites(result.blacklistedWebsites || []);

      setIsClick2CallEnabled(result.isClick2CallEnabled ?? true);
      setIsNumberOverlayEnabled(result.isNumberOverlayEnabled ?? false);

      // Enable number formatting by default; can change country selection
      setIsCountryFormattingEnabled(result.isCountryFormattingEnabled ?? true);

      if (result.defaultCountry) {
        setSelectedCountry({
          code: result.defaultCountry,
          name: result.defaultCountryName || result.defaultCountry
        });
      }

      loadCountries();
    };

    const init = async () => {
      await loadSettings();
      // If user is logged in according to stored settings, fetch goals and groups
      const stored = await chrome.storage.local.get(['isLoggedIn']);
      if (stored.isLoggedIn) {
        fetchGoals();
        fetchGroups();
      }
      // Warn if the active tab is a file:// URL (requires "Allow access to file URLs")
      try {
        const tabs = await new Promise<chrome.tabs.Tab[]>(resolve =>
          chrome.tabs.query({ active: true, currentWindow: true }, t => resolve(t || []))
        );
        if (tabs[0]?.url?.startsWith('file://')) {
          setFileUrlWarning(true);
        }
      } catch {
        // ignore — tabs API may be unavailable in some contexts
      }
    };

    init();

    const phone = urlParams.get('phone');
    const name = urlParams.get('name');

    if (phone && name) {
      setCurrentContact({
        id: phone,
        name: sanitizeContactName(name, phone),
        phone: normalizeWhitespace(phone),
        timestamp: new Date().toISOString(),
        groupId: 'default'
      });
    }

    const messageListener = (request: { action?: string; contacts?: Contact[] }) => {
      if (request.action === 'saveContacts' && request.contacts) {
        const newContacts = request.contacts;
        setContacts(prevContacts => {
          const updatedContacts = [...prevContacts];

          newContacts.forEach((newContact: Contact) => {
            const sanitizedNew = sanitizeContact(newContact);
            const existingIndex = prevContacts.findIndex(c => c.id === newContact.id);
            if (existingIndex >= 0) {
              updatedContacts[existingIndex] = { 
                ...updatedContacts[existingIndex], 
                name: sanitizedNew.name,
                phone: sanitizedNew.phone
              };
            } else {
              updatedContacts.push(sanitizedNew);
            }
          });

          chrome.storage.local.set({ contacts: updatedContacts });
          return updatedContacts;
        });
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);
    return () => chrome.runtime.onMessage.removeListener(messageListener);
  }, [isLoggedIn, currentLanguage]);

  // Fonctions d'authentification
  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await authService.login({ email, password });
      if (result.success && result.data?.token) {
        setIsLoggedIn(true);
        await chrome.storage.local.set({ 
          isLoggedIn: true,
          token: result.data.token 
        });
        setActiveTab('CONTACTS');
        setSuccessMessage(i18n.notifications.success());
        setTimeout(() => setSuccessMessage(''), 3000);
        fetchGoals();

        // Après login, récupérer le CRM via le background (le popup est dans une fenêtre sans onglet actif)
        try {
          const resp = await chrome.runtime.sendMessage({ action: 'getCurrentCRM' });
          if (resp?.success && resp?.crm) {
          }
        } catch (e) {
          // Silent: CRM is informational only
        }
      } else {
        setError(result.error || i18n.login.error());
      }
    } catch (err) {
      setError(i18n.login.error());
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggedIn(false);
    setContacts([]);
    setGroups([]);
    setSelectedObjective('');
    setPushingContactIds([]);
    setPendingGroup(null);
    await chrome.storage.local.set({
      isLoggedIn: false,
      contacts: [],
      groups: [],
      accessToken: null,
      refreshToken: null,
      idToken: null
    });
    // Clear all cookies
    await chrome.cookies.remove({
      url: 'https://app.echoparrot.com/',
      name: 'plugin_access_token'
    }).catch(() => null);
    await chrome.cookies.remove({
      url: 'https://app.echoparrot.com/',
      name: 'plugin_refresh_token'
    }).catch(() => null);
    await chrome.cookies.remove({
      url: 'https://app.echoparrot.com/',
      name: 'plugin_id_token'
    }).catch(() => null);
  };

  // Fonctions de gestion des contacts
  const toggleSelectAllContacts = () => {
    setSelectedContacts(prev => 
      prev.length === contacts.length ? [] : contacts.map(c => c.id)
    );
  };

  // ======== HANDLERS: AJOUTER LES CONTACTS AUX GROUPES ========
  
  /**
   * Créer un nouveau groupe et ajouter les contacts sélectionnés
   */
  const handleCreateGroupWithContacts = async () => {
    if (!newGroup.name.trim()) {
      setError('Veuillez entrer un nom de groupe');
      return;
    }

    try {
      setLoading(true);
      
      const numbers = contacts
        .filter(c => selectedContacts.includes(c.id))
        .map(c => ({ phone: c.phone, name: c.name }));

      // Create group on SERVER first
      const apiResp = await groupService.createGroup(newGroup.name, numbers);

      if (!apiResp?.success) {
        setError(`Failed to create group: ${apiResp?.error || 'Unknown error'}`);
        setTimeout(() => setError(''), 3000);
        setLoading(false);
        return;
      }

      // Use the SERVER's group ID, not a local UUID
      const serverGroupData = apiResp.data?.group || apiResp.data?.data?.group;
      const serverGroupId = serverGroupData?.id || serverGroupData?._id || serverGroupData?.group_id;

      if (!serverGroupId) {
        setError('Server did not return group ID');
        setTimeout(() => setError(''), 3000);
        setLoading(false);
        return;
      }

      // Build group object with server ID
      const newGroupObj: Group = {
        id: serverGroupId,
        name: newGroup.name,
        color: newGroup.color,
        objective: newGroup.objective || ''
      };

      // Assign selected contacts to this group
      const updatedContacts = contacts.map(c =>
        selectedContacts.includes(c.id) ? { ...c, groupId: newGroupObj.id } : c
      );

      // Update local storage with server group
      const updatedGroups = [...groups, newGroupObj];
      setGroups(updatedGroups);
      setContacts(updatedContacts);
      await chrome.storage.local.set({
        groups: updatedGroups,
        contacts: updatedContacts
      });

      // Reset form
      setNewGroup({ name: '', color: '#bbdefb', objective: '' });
      setPendingGroup(newGroupObj);
      // Keep the created group as pending so user can later add it to a goal
      setPendingGroup(newGroupObj);

      setSuccessMessage(`✅ Groupe "${newGroupObj.name}" créé et ${selectedContacts.length} contact(s) ajouté(s)`);
      setTimeout(() => setSuccessMessage(''), 3000);
      
    } catch (err) {
      setError(`Error: ${String(err)}`);
      setTimeout(() => setError(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Ajouter les contacts sélectionnés à un groupe existant
   */
  // Note: adding contacts to existing group via API removed — flow now navigates to OBJECTIVES

  /**
   * Annuler l'ajout aux groupe existant
   */
  const handleCancelAddToExistingGroup = () => {
    setShowAddToExistingGroupForm(false);
    setSelectedGroupForAdd(null);
  };

  /**
   * Handler: "Push to group" button du CONTACTS tab
   * Navigue vers GROUPES et ouvre le form "Ajouter aux groupe existant"
   */
  const handlePushToGroup = () => {
    if (selectedContacts.length === 0) {
      setError('Veuillez sélectionner au moins un contact');
      return;
    }
    setActiveTab('GROUPS'); // Navigue vers GROUPES
    setShowGroupForm(false);
    setShowAddToExistingGroupForm(true); // Ouvre le form "Ajouter aux groupe existant"
    setSelectedGroupForAdd(null);
  };

  const handleUpdateContact = async (contactId: string) => {
    if (!editedContactName.trim() || !editedContactPhone.trim()) {
      setError(i18n.contact.nameRequired());
      setTimeout(() => setError(''), 3000);
      return;
    }

    // Validation du numéro selon le pays sélectionné (si le formatage est activé)
    if (isCountryFormattingEnabled && selectedCountry) {
      try {
        const phoneNumber = parsePhoneNumberFromString(editedContactPhone, selectedCountry.code as CountryCode);
        if (!phoneNumber || !phoneNumber.isValid()) {
          setError(`Numéro invalide pour ${selectedCountry.name}`);
          setTimeout(() => setError(''), 3000);
          return;
        }
      } catch {
        setError(`Numéro invalide pour ${selectedCountry.name}`);
        setTimeout(() => setError(''), 3000);
        return;
      }
    }
    const updatedContacts = contacts.map(c => 
      c.id === contactId ? { ...c, name: editedContactName, phone: editedContactPhone } : c
    );
    setContacts(updatedContacts);
    await chrome.storage.local.set({ contacts: updatedContacts });
    setEditingContactId(null);
    setSuccessMessage(i18n.notifications.success());
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleExportCSV = () => {
    const headers = ['Name', 'Phone', 'Group', 'CRM', 'Source URL', 'Notes', 'Last Call Status', 'Last Called At', 'Added At'];
    const escape = (v?: string | null) => {
      const s = v ?? '';
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const rows = contacts.map(c => {
      const groupName = groups.find(g => g.id === c.groupId)?.name ?? '';
      return [
        escape(c.name),
        escape(c.phone),
        escape(groupName),
        escape(c.crm),
        escape(c.sourceUrl),
        escape(c.notes),
        escape(c.lastCallStatus),
        escape(c.lastCalledAt),
        escape(c.timestamp),
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `echoparrot-contacts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteContact = async (contactId: string) => {
    const updatedContacts = contacts.filter(c => c.id !== contactId);
    setContacts(updatedContacts);
    await chrome.storage.local.set({ contacts: updatedContacts });
    setSuccessMessage(i18n.notifications.success());
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleAddClientsToGroup = async (groupId: string, contactIds: string[]) => {
    // Récupérer les contacts sélectionnés
    const selectedContactsData = contacts.filter(c => contactIds.includes(c.id));

    if (selectedContactsData.length === 0) {
      setError('Aucun contact sélectionné');
      return;
    }

    // Transformer les contacts au format requis par l'API {name, phone}
    const clientsToAdd = selectedContactsData.map(c => ({
      name: c.name,
      phone: c.phone
    }));

    try {
      setLoading(true);
      const resp = await groupService.addClientsToExistingGroup(groupId, clientsToAdd);
      
      if (!resp.success) {
        setError(resp.error || 'Failed to add clients to group');
        setLoading(false);
        return;
      }
      setSuccessMessage(`${clientsToAdd.length} contact(s) ajouté(s) au groupe`);
      setTimeout(() => setSuccessMessage(''), 3000);
      
      // Maintenant naviguer vers OBJECTIVES
      setPushingContactIds(contactIds);
      setPendingGroup({ id: groupId, name: selectedGroupForAdd?.name || '', color: '#bbdefb', objective: '' });
      setActiveTab('OBJECTIVES');
      setShowAddToExistingGroupForm(false);
    } catch (err) {
      setError('Erreur lors de l\'ajout des contacts au groupe');
    } finally {
      setLoading(false);
    }
  };

  const handlePushContactsToGoal = (goalId: string) => {
    (async () => {
      const selectedContactsForGoal = contacts.filter(c => pushingContactIds.includes(c.id));

      if (!goalId) {
        setError('Please select a goal');
        return;
      }

      const goal = goals.find(g => g.id === goalId);
      if (!goal) {
        setError('Goal not found');
        return;
      }

      const clients = selectedContactsForGoal.map(c => {
        // Try to detect the country from the phone number, fall back to selectedCountry or 'TN'
        const parsed = parsePhoneNumberFromString(c.phone as string);
        const countryCode = parsed?.country || selectedCountry?.code || 'TN';
        return { phone: c.phone, country: countryCode, name: c.name };
      });
      try {
        const cookiesOk = await ensureAuthCookies();
        if (!cookiesOk) {
          setError('Veuillez vous connecter a EchoParrot dans l\'extension');
          return;
        }

        const resp = await goalService.addClientsToGoal(goal.id, clients);
        const rawBody = (resp as any)?.data?.rawBody;
        const shouldOpenGoalEvenIfPushFailed = !resp.success && (
          resp.status === 400 ||
          resp.status === 404 ||
          (typeof rawBody === 'string' && (rawBody.includes('<!DOCTYPE html') || rawBody.includes('_not-found')))
        );
        // Detailed logging for failures to help debug 400/500/HTML error pages
        if (!resp.success) {
          if (!shouldOpenGoalEvenIfPushFailed) {
            setError(resp.error || 'Failed to add clients to goal');
            return;
          }

          setSuccessMessage('Objectif ouvert: ajout automatique indisponible pour ce goal');
          setTimeout(() => setSuccessMessage(''), 3500);
        }

        if (resp.success) {
          const added = (resp as any)?.data?.added_count
            ?? (resp as any)?.data?.count
            ?? (resp as any)?.data?.clients_added
            ?? clients.length;
          const rejected = (resp as any)?.data?.rejected_count
            ?? (resp as any)?.data?.clients_rejected
            ?? 0;
          const summary = rejected > 0
            ? `✅ ${added} contact(s) envoyé(s) vers "${goal.name}" · ⚠️ ${rejected} rejeté(s)`
            : `✅ ${added} contact(s) envoyé(s) avec succès vers "${goal.name}"`;
          setSuccessMessage(summary);
          setTimeout(() => setSuccessMessage(''), 5000);
        }

        // Open EchoParrot page after successful API push
        const baseUrl = 'https://app.echoparrot.com/dashboard/assistants/Goals/CreateEdit';
        const templateType = goal.goal_template_type || 'DEMARCHAGE';
        const url = `${baseUrl}/${goal.id}?templateType=${encodeURIComponent(templateType)}&goalName=${encodeURIComponent(goal.name)}`;
        try {
          const cookiesOk = await ensureAuthCookies();
          if (!cookiesOk) {
            setError('Veuillez vous connecter a EchoParrot dans l\'extension');
            return;
          }

          setTimeout(async () => {
            const resp = await chrome.runtime.sendMessage({ action: 'openEchoParrotUrl', url });
            if (resp?.success) {
            } else {
              setError(`Could not open EchoParrot: ${resp?.error || 'Unknown error'}`);
              setTimeout(() => setError(''), 3000);
            }
          }, 400);
        } catch (err) {
          setError(`Could not open EchoParrot: ${String(err)}`);
          setTimeout(() => setError(''), 3000);
        }
      } catch (err) {
        setError('Error pushing contacts to goal');
      }
    })();
  };

  const handleAddGroupToGoal = async (goalId: string, groupId: string) => {
    if (!goalId) {
      setError('Please select a goal');
      return;
    }

    if (!groupId) {
      const cookiesOk = await ensureAuthCookies();
      if (!cookiesOk) {
        setError('Veuillez vous connecter a EchoParrot dans l\'extension');
        return;
      }
      setError('No group selected');
      return;
    }

    try {
      setLoading(true);
      
      const resp = await goalService.addGroupToGoal(goalId, groupId);

      if (!resp.success) {
        let errorMessage = resp.error || 'Failed to add group to goal';
        const rawBody = (resp as any)?.data?.rawBody;
        const shouldOpenGoalEvenIfPushFailed =
          resp.status === 400 ||
          resp.status === 404 ||
          (typeof errorMessage === 'string' && errorMessage.toLowerCase().includes("reading 'length'")) ||
          (typeof rawBody === 'string' && (
            rawBody.includes("reading 'length'") ||
            rawBody.includes('<!DOCTYPE html') ||
            rawBody.includes('_not-found')
          ));
        
        if ((resp as any).data && typeof (resp as any).data.rawBody === 'string') {
          const rawBody = (resp as any).data.rawBody;
          try {
            const parsed = JSON.parse(rawBody);
            // Try to extract a better error message from the response
            if (parsed.error) {
              errorMessage = `❌ Error: ${parsed.error}`;
            } else if (parsed.message) {
              errorMessage = `❌ Error: ${parsed.message}`;
            }
          } catch (e) {
            // not JSON - use raw body
            if (rawBody && rawBody.length < 500) {
              errorMessage = `❌ Server error: ${rawBody}`;
            }
          }
        }

        if (!shouldOpenGoalEvenIfPushFailed) {
          setError(errorMessage);
          return;
        }

        setSuccessMessage('Objectif ouvert: liaison automatique du groupe indisponible pour ce goal');
        setTimeout(() => setSuccessMessage(''), 3500);
      }

      const goal = goals.find(g => g.id === goalId);
      const group = groups.find(g => g.id === groupId);

      setSuccessMessage(`✅ Groupe "${group?.name}" associé à l'objectif "${goal?.name}"`);
      setTimeout(() => setSuccessMessage(''), 3000);

      // Reset the UI
      setPushingContactIds([]);
      setPendingGroup(null);
      setSelectedObjective('');
      setActiveTab('GROUPS');

      // Open EchoParrot page after successful API push
      const baseUrl = 'https://app.echoparrot.com/dashboard/assistants/Goals/CreateEdit';
      const templateType = goal?.goal_template_type || 'DEMARCHAGE';
      const url = `${baseUrl}/${goalId}?templateType=${encodeURIComponent(templateType)}&goalName=${encodeURIComponent(goal?.name || '')}`;
      
      try {
        const cookiesOk = await ensureAuthCookies();
        if (!cookiesOk) {
          setError('Veuillez vous connecter a EchoParrot dans l\'extension');
          return;
        }

        setTimeout(async () => {
          const resp = await chrome.runtime.sendMessage({ action: 'openEchoParrotUrl', url });
          if (resp?.success) {
          } else {
            setError(`Could not open EchoParrot: ${resp?.error || 'Unknown error'}`);
            setTimeout(() => setError(''), 3000);
          }
        }, 400);
      } catch (err) {
        setError(`Could not open EchoParrot: ${String(err)}`);
        setTimeout(() => setError(''), 3000);
      }
    } catch (err) {
      setError(`❌ Error: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  // Fonctions de gestion des groupes
  const handleCreateLocalGroup = async () => {
    if (!newGroup.name) {
      setError(i18n.group.nameRequired());
      return;
    }
    const group = { ...newGroup, id: crypto.randomUUID() };
    const updatedGroups = [...groups, group];
    setGroups(updatedGroups);
    await chrome.storage.local.set({ groups: updatedGroups });
    setNewGroup({ name: '', color: '#bbdefb', objective: '' });
    // Keep the create form open so the user can click "Ajouter" afterwards
    setPendingGroup(group);
    // Show an in-popup success message with the created group name
    setSuccessMessage(`Groupe "${group.name}" créé`);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  

  // Fonctions de gestion des exceptions
  const handleAddWebsite = async () => {
    if (!domain.trim()) {
      setError(i18n.exceptions.domainRequired());
      return;
    }

    const normalizedUrl = `${protocol}${domain}${path}`.toLowerCase();

    if (blacklistedWebsites.includes(normalizedUrl)) {
      setError(i18n.exceptions.alreadyExists());
      return;
    }

    const updatedWebsites = [...blacklistedWebsites, normalizedUrl];
    setBlacklistedWebsites(updatedWebsites);
    await chrome.storage.local.set({ blacklistedWebsites: updatedWebsites });
    setDomain('');
    setPath('');
    setSuccessMessage(i18n.notifications.success());
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleRemoveWebsite = async (website: string) => {
    const updatedWebsites = blacklistedWebsites.filter(w => w !== website);
    setBlacklistedWebsites(updatedWebsites);
    await chrome.storage.local.set({ blacklistedWebsites: updatedWebsites });
    setSuccessMessage(i18n.notifications.success());
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Retourne le code pays ISO du numéro de téléphone (ex: 'FR', 'TN', 'US')
  const getPhoneCountryCode = (phone: string): string => {
    try {
      const defaultCountry = selectedCountry?.code as CountryCode | undefined;
      const phoneNumber = defaultCountry
        ? parsePhoneNumberFromString(phone, defaultCountry)
        : parsePhoneNumberFromString(phone);
      return phoneNumber?.country || '';
    } catch {
      return '';
    }
  };

  // Fonctions de formatage des numéros
  const formatPhoneNumber = (phone: string) => {
    // Attempt to format using selected country when available, otherwise try parsing without default
    try {
      const defaultCountry = selectedCountry?.code as CountryCode | undefined;
      const phoneNumber = defaultCountry
        ? parsePhoneNumberFromString(phone, defaultCountry)
        : parsePhoneNumberFromString(phone);
      if (!phoneNumber) return phone;
      return phoneNumber.formatInternational();
    } catch {
      return phone;
    }
  };

  // Plus de champ de test ici : la validation se fait directement
  // lors de la sauvegarde d'un contact.

  const handleSelectCountry = async (countryCode: string) => {
    const selected = countries.find(c => c.code === countryCode);
    if (!selected) return;

    setSelectedCountry(selected);

    await chrome.storage.local.set({
      defaultCountry: selected.code,
      defaultCountryName: selected.name,
      isCountryFormattingEnabled: true
    });

    setIsCountryFormattingEnabled(true);
  };

  // Fonctions de gestion des options
  const handleToggleChange = async (setting: string, value: boolean) => {
    switch (setting) {
      case 'click2call':
        setIsClick2CallEnabled(value);
        await chrome.storage.local.set({ isClick2CallEnabled: value });
        break;
      case 'numberOverlay':
        setIsNumberOverlayEnabled(value);
        await chrome.storage.local.set({ isNumberOverlayEnabled: value });
        break;
    }
    setSuccessMessage(i18n.notifications.success());
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleAddObjective = async () => {
    if (!newObjectiveId.trim() || !newObjectiveName.trim()) {
      setError(i18n.objectives.requiredFields());
      return;
    }

    const newGoal: Goal = {
      id: newObjectiveId,
      name: newObjectiveName,
    };

    setGoals(prev => [...prev, newGoal]);
    setSelectedObjective(newGoal.id);
    setNewObjectiveId('');
    setNewObjectiveName('');
    setShowAddObjectiveForm(false);
    
    await chrome.storage.local.set({ goals: [...goals, newGoal] });
    
    setSuccessMessage(i18n.notifications.success());
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Group editing and per-group contact add helpers removed (simpler UX)


const SettingsMenu = ({ 
  currentLanguage,
  changeLanguage,
  theme,
  toggleTheme 
}: {
  currentLanguage: string;
  changeLanguage: (lang: 'fr' | 'en' | 'ar' | 'es' | 'de') => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <div>
      
      <Tooltip title={i18n.t('SETTINGS')}>
        <IconButton
          onClick={handleClick}
          sx={{ 
            border: '1px solid',
           
            borderColor: 'var(--dark-border)',
            '&:hover': {
              backgroundColor: 'var(--dark-transparent)'
            }
          }}
        >
          <SettingsIcon sx={{ color: 'var(--dark-text)' }} />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{
          'aria-labelledby': 'basic-button',
        }}
      >
        <MenuItem onClick={() => { toggleTheme(); handleClose(); }}>
          <ListItemIcon>
            {theme === 'dark' ? (
              <DarkModeIcon fontSize="small" />
            ) : (
              <LightModeIcon fontSize="small" />
            )}
          </ListItemIcon>
          {theme === 'dark' ? i18n.buttons.lightMode() : i18n.buttons.darkMode()}
        </MenuItem>
        <MenuItem>
          <ListItemIcon>
            <TranslateIcon fontSize="small" />
          </ListItemIcon>
          <span style={{ marginRight: 10 }}>{i18n.t('LANGUAGE')}</span>
          <select
            value={currentLanguage}
            onChange={(e) => changeLanguage(e.target.value as 'fr' | 'en' | 'ar' | 'es' | 'de')}
            style={{
              border: '1px solid var(--dark-border)',
              borderRadius: 4,
              padding: '2px 5px',
              backgroundColor: 'var(--dark-primary)',
              color: 'var(--dark-text)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
        <option value="fr">Français</option>
        <option value="en">English</option>
        <option value="ar">العربية</option>
        <option value="es">Español</option>
        <option value="de">Allemand</option>
          </select>
        </MenuItem>

        <MenuItem onClick={(e) => { e.stopPropagation(); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 260 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14 }}>Formatage numéros</span>
              <span style={{ fontSize: 12, color: 'var(--dark-text)' }}>Activé</span>
            </div>

            <div>
              <select
                value={selectedCountry?.code || ''}
                onChange={async (ev) => {
                  ev.stopPropagation();
                  await handleSelectCountry(ev.target.value);
                }}
                style={{
                  width: '100%',
                  backgroundColor: 'rgba(55, 127, 199, 0.37)',
                  padding: '6px 10px',
                  fontSize: 13,
                  borderRadius: 4,
                  border: '1px solid var(--dark-border)',
                  color: 'var(--dark-text)'
                }}
                onClick={(ev) => ev.stopPropagation()}
              >
                <option value="" disabled>
                  {i18n.options.selectCountry()}
                </option>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name} ({country.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </MenuItem>
      </Menu>
    </div>
  );
};



  // Rendu des onglets
  const renderTabContent = () => {
    switch (activeTab) {
      case 'CONTACTS':
        return currentContact ? (
          <div className="max-w-800 m-auto">
            <h2>{i18n.contact.details()}</h2>
            <div className="card">
              <p><strong>{i18n.contact.name()}:</strong> {currentContact.name}</p>
              <p><strong>{i18n.contact.phone()}:</strong> {formatPhoneNumber(currentContact.phone)}</p>
<p>
  <strong>{i18n.contact.group()}:</strong> 
  {groups.find(g => g.id === currentContact.groupId)?.name || (
    <Chip 
      label={i18n.contact.ungrouped()}
      size="small"
      sx={{ 
        ml: 1,
        backgroundColor: 'var(--dark-transparent)',
        color: 'var(--dark-text)',
        border: '1px solid var(--dark-border)',
        fontFamily: 'Poppins, sans-serif'
      }}
    />
  )}
</p>
            </div>
            <button 
              onClick={() => setCurrentContact(null)}
              className="button button-light-blue"
            >
              {i18n.buttons.back()}
            </button>
          </div>
        ) : (
          <div className="max-w-900 m-auto">

            {/* ── Toolbar ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--dark-text)' }}>
                  {i18n.t('CONTACTS')}
                </span>
                <span style={{
                  background: 'var(--dark-primary)', color: '#fff',
                  borderRadius: 20, fontSize: 12, fontWeight: 600,
                  padding: '1px 10px', lineHeight: '20px'
                }}>{contacts.length}</span>
                {/* Compact mode toggle */}
                <button
                  onClick={() => setIsCompact(p => !p)}
                  title={isCompact ? 'Vue normale' : 'Vue compacte'}
                  style={{
                    background: isCompact ? 'rgba(35,150,140,0.2)' : 'var(--dark-card)',
                    border: `1.5px solid ${isCompact ? 'var(--dark-primary)' : 'var(--dark-border)'}`,
                    borderRadius: 6, padding: '3px 8px', cursor: 'pointer',
                    color: 'var(--dark-text)', fontSize: 14, lineHeight: 1,
                    transition: 'all 0.15s'
                  }}
                >{isCompact ? '▤' : '▦'}</button>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button onClick={toggleSelectAllContacts} className="button button-light-blue"
                  style={{ fontSize: 12, padding: '5px 12px', borderRadius: 6 }}>
                  {selectedContacts.length === contacts.length && contacts.length > 0 ? i18n.buttons.deselectAll() : i18n.buttons.selectAll()}
                </button>
                <button
                  onClick={() => { if (selectedContacts.length > 0) { setPendingGroup(null); setPushingContactIds(selectedContacts); setActiveTab('OBJECTIVES'); } }}
                  className="button button-light-blue"
                  style={{ fontSize: 12, padding: '5px 12px', borderRadius: 6, opacity: selectedContacts.length > 0 ? 1 : 0.4 }}
                  disabled={selectedContacts.length === 0}
                >
                  🎯 {i18n.objectives.pushToGoal()} {selectedContacts.length > 0 && `(${selectedContacts.length})`}
                </button>
                <button onClick={handlePushToGroup} className="button"
                  style={{ fontSize: 12, padding: '5px 12px', borderRadius: 6, background: 'rgba(76,175,80,0.25)', color: 'var(--dark-text)', opacity: selectedContacts.length > 0 ? 1 : 0.4 }}
                  disabled={selectedContacts.length === 0}
                >
                  👥 {i18n.objectives.pushToGroup()} {selectedContacts.length > 0 && `(${selectedContacts.length})`}
                </button>
              </div>
            </div>

            {/* ── Search & Sort bar ── */}
            {contacts.length > 0 && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                {/* Search input */}
                <div style={{ position: 'relative', flex: 1, minWidth: 140 }}>
                  <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 14, pointerEvents: 'none', color: 'var(--dark-placeholder)' }}>🔍</span>
                  <input
                    type="text"
                    placeholder="Rechercher nom ou numéro…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      paddingLeft: 30, paddingRight: searchQuery ? 28 : 10,
                      paddingTop: 6, paddingBottom: 6,
                      background: 'var(--dark-card)', border: '1.5px solid var(--dark-border)',
                      borderRadius: 8, color: 'var(--dark-text)', fontSize: 12, outline: 'none',
                    }}
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} style={{
                      position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dark-placeholder)', fontSize: 14, lineHeight: 1, padding: 0
                    }}>✕</button>
                  )}
                </div>

                {/* Status filter */}
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as 'ALL' | 'called' | 'failed' | 'skipped' | 'pending')}
                  style={{
                    padding: '6px 8px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                    background: 'var(--dark-card)', border: '1.5px solid var(--dark-border)',
                    color: 'var(--dark-text)', cursor: 'pointer', outline: 'none'
                  }}
                >
                  <option value="ALL">Tous statuts</option>
                  <option value="pending">⬜ Non appelé</option>
                  <option value="called">✅ Appelé</option>
                  <option value="failed">❌ Échoué</option>
                  <option value="skipped">⏭️ Ignoré</option>
                </select>

                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as 'date' | 'name' | 'status')}
                  style={{
                    padding: '6px 8px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                    background: 'var(--dark-card)', border: '1.5px solid var(--dark-border)',
                    color: 'var(--dark-text)', cursor: 'pointer', outline: 'none'
                  }}
                >
                  <option value="date">📅 Date</option>
                  <option value="name">🔤 Nom</option>
                  <option value="status">🎯 Statut</option>
                </select>
              </div>
            )}

            {/* ── Country filter bar ── */}
            {contacts.length > 0 && (() => {
              const hasMultiple = Object.keys(countryCounts).length > 1;
              if (!hasMultiple) return null;
              const countryNames = new Intl.DisplayNames([currentLanguage], { type: 'region' });
              return (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {/* All */}
                  <button
                    onClick={() => setCountryFilter('ALL')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 5,
                      padding: '4px 10px', borderRadius: 20, cursor: 'pointer', fontSize: 12, fontWeight: 600,
                      border: `1.5px solid ${countryFilter === 'ALL' ? 'var(--dark-primary)' : 'var(--dark-border)'}`,
                      background: countryFilter === 'ALL' ? 'rgba(35,150,140,0.18)' : 'var(--dark-card)',
                      color: 'var(--dark-text)', transition: 'all 0.15s'
                    }}
                  >
                    🌍 Tous ({contacts.length})
                  </button>
                  {/* One button per country */}
                  {Object.entries(countryCounts)
                    .sort((a, b) => b[1] - a[1])
                    .map(([cc, count]) => {
                      const isNone = cc === '__none__';
                      const active = countryFilter === cc;
                      return (
                        <button
                          key={cc}
                          onClick={() => setCountryFilter(cc)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            padding: '4px 10px', borderRadius: 20, cursor: 'pointer', fontSize: 12, fontWeight: 600,
                            border: `1.5px solid ${active ? 'var(--dark-primary)' : 'var(--dark-border)'}`,
                            background: active ? 'rgba(35,150,140,0.18)' : 'var(--dark-card)',
                            color: 'var(--dark-text)', transition: 'all 0.15s'
                          }}
                        >
                          {isNone ? '🏳️' : (
                            <img
                              src={`https://flagcdn.com/w20/${cc.toLowerCase()}.png`}
                              width="16" alt={cc}
                              style={{ borderRadius: 2, display: 'block' }}
                            />
                          )}
                          {isNone ? `Sans pays (${count})` : `${countryNames.of(cc) || cc} (${count})`}
                        </button>
                      );
                    })}
                </div>
              );
            })()}

            {/* ── Contact cards ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(() => {
                if (contacts.length === 0) return (
                  <div style={{
                    padding: '40px 20px', textAlign: 'center',
                    color: 'var(--dark-placeholder)', fontSize: 14,
                    border: '1px dashed var(--dark-border)', borderRadius: 10
                  }}>
                    📋 {i18n.contact.noContacts()}
                  </div>
                );
                const filtered = filteredContacts;
                if (filtered.length === 0) return (
                  <div style={{
                    padding: '30px 20px', textAlign: 'center',
                    color: 'var(--dark-placeholder)', fontSize: 13,
                    border: '1px dashed var(--dark-border)', borderRadius: 10
                  }}>
                    🔍 Aucun contact ne correspond à votre recherche.
                    <br />
                    <button onClick={() => { setSearchQuery(''); setStatusFilter('ALL'); setCountryFilter('ALL'); }}
                      style={{ marginTop: 10, background: 'none', border: '1px solid var(--dark-border)', borderRadius: 6, padding: '4px 12px', cursor: 'pointer', color: 'var(--dark-text)', fontSize: 12 }}>
                      Réinitialiser les filtres
                    </button>
                  </div>
                );
                return filtered.map(contact => {
                const displayName = sanitizeContactName(contact.name, contact.phone) || 'Inconnu';
                const initial = displayName.charAt(0).toUpperCase();
                const isSelected = selectedContacts.includes(contact.id);
                const isEditing = editingContactId === contact.id;
                const statusColor = contact.lastCallStatus === 'called' ? '#22c55e'
                  : contact.lastCallStatus === 'failed' ? '#ef4444'
                  : contact.lastCallStatus === 'skipped' ? '#94a3b8' : undefined;
                const statusBg = contact.lastCallStatus === 'called' ? 'rgba(34,197,94,0.12)'
                  : contact.lastCallStatus === 'failed' ? 'rgba(239,68,68,0.12)'
                  : contact.lastCallStatus === 'skipped' ? 'rgba(148,163,184,0.12)' : undefined;
                const statusLabel = contact.lastCallStatus === 'called' ? '✓ Appelé'
                  : contact.lastCallStatus === 'failed' ? '✗ Échoué'
                  : contact.lastCallStatus === 'skipped' ? '— Ignoré' : null;

                return (
                  <div key={contact.id} style={{
                    display: 'flex', alignItems: isCompact ? 'center' : 'flex-start', gap: isCompact ? 7 : 10,
                    padding: isCompact ? '5px 10px' : '10px 12px',
                    background: isSelected ? 'rgba(35,150,140,0.08)' : 'var(--dark-card)',
                    border: `1px solid ${isSelected ? 'var(--dark-primary)' : 'var(--dark-border)'}`,
                    borderLeft: `3px solid ${statusColor || 'var(--dark-border)'}`,
                    borderRadius: isCompact ? 7 : 10,
                    transition: 'all 0.18s ease',
                  }}>
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => setSelectedContacts(prev =>
                        e.target.checked ? [...prev, contact.id] : prev.filter(id => id !== contact.id)
                      )}
                      style={{ marginTop: isCompact ? 0 : 3, accentColor: 'var(--dark-primary)', flexShrink: 0, width: 13, height: 13 }}
                    />

                    {/* Avatar — hidden in compact mode */}
                    {!isEditing && !isCompact && (
                      <div style={{
                        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                        background: statusColor ? statusBg : 'rgba(35,150,140,0.18)',
                        border: `1.5px solid ${statusColor || 'var(--dark-primary)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 15, fontWeight: 700,
                        color: statusColor || 'var(--dark-primary)',
                      }}>{initial}</div>
                    )}

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <input type="text" value={editedContactName} autoFocus
                            onChange={e => setEditedContactName(e.target.value)}
                            className="input-field" placeholder="Nom" style={{ marginBottom: 0 }} />
                          <input type="text" value={editedContactPhone}
                            onChange={e => { setEditedContactPhone(e.target.value); setError(''); }}
                            className="input-field" placeholder="Numéro" style={{ marginBottom: 0 }} />
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => handleUpdateContact(contact.id)}
                              className="button button-secondary" style={{ padding: '4px 14px', fontSize: 12, borderRadius: 6, flex: 1 }}>
                              ✓ Enregistrer
                            </button>
                            <button onClick={() => setEditingContactId(null)}
                              className="button button-danger" style={{ padding: '4px 14px', fontSize: 12, borderRadius: 6 }}>
                              ✗
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div onClick={() => { setEditingContactId(contact.id); setEditedContactName(contact.name); setEditedContactPhone(contact.phone); }}
                          style={{ cursor: 'pointer', display: isCompact ? 'flex' : 'block', alignItems: 'center', gap: isCompact ? 10 : 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: isCompact ? 0 : 2 }}>
                            <span style={{ fontWeight: 600, fontSize: isCompact ? 12 : 14, color: 'var(--dark-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: isCompact ? 140 : 260 }}>
                              {displayName}
                            </span>
                            {statusLabel && (
                              <span style={{
                                fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 20,
                                background: statusBg, color: statusColor,
                                textTransform: 'uppercase', letterSpacing: '0.5px', flexShrink: 0
                              }}>{statusLabel}</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {(() => { const cc = getPhoneCountryCode(contact.phone); return cc ? (
                              <img
                                src={`https://flagcdn.com/w20/${cc.toLowerCase()}.png`}
                                width={isCompact ? 14 : 20}
                                alt={cc}
                                style={{ borderRadius: 2, flexShrink: 0, display: 'block' }}
                              />
                            ) : null; })()}
                            <span style={{ fontSize: isCompact ? 11 : 12, color: 'var(--dark-placeholder)', fontFamily: 'monospace', letterSpacing: '0.3px' }}>
                              {formatPhoneNumber(contact.phone)}
                            </span>
                            {contact.notes && (
                              <button onClick={e => { e.stopPropagation(); setExpandedNoteId(expandedNoteId === contact.id ? null : contact.id); }}
                                style={{
                                  background: 'rgba(255,193,7,0.12)', border: '1px solid rgba(255,193,7,0.3)',
                                  borderRadius: 5, padding: '1px 7px', fontSize: 10, cursor: 'pointer',
                                  color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 3, fontWeight: 600, flexShrink: 0
                                }}>
                                📝 {expandedNoteId === contact.id ? '▲' : '▼'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Expanded note */}
                      {expandedNoteId === contact.id && contact.notes && (
                        <div style={{
                          marginTop: 8, padding: '7px 10px',
                          background: 'rgba(255,193,7,0.07)', border: '1px solid rgba(255,193,7,0.2)',
                          borderRadius: 7, fontSize: 12, color: 'var(--dark-text)',
                          whiteSpace: 'pre-wrap', lineHeight: 1.5
                        }}>{contact.notes}</div>
                      )}
                    </div>

                    {/* Action buttons (right side) */}
                    {!isEditing && (
                      <div style={{ display: 'flex', gap: isCompact ? 3 : 5, flexShrink: 0, alignSelf: 'center' }}>
                        <button
                          onClick={() => { setEditingContactId(contact.id); setEditedContactName(contact.name); setEditedContactPhone(contact.phone); }}
                          title="Modifier"
                          style={{
                            background: 'rgba(35,150,140,0.15)', border: '1px solid rgba(35,150,140,0.3)',
                            borderRadius: 6, padding: isCompact ? '2px 5px' : '4px 8px', cursor: 'pointer', fontSize: isCompact ? 11 : 13, color: 'var(--dark-primary)'
                          }}>✏️</button>
                        <button
                          onClick={() => handleDeleteContact(contact.id)}
                          title="Supprimer"
                          style={{
                            background: 'rgba(244,67,54,0.1)', border: '1px solid rgba(244,67,54,0.25)',
                            borderRadius: 6, padding: isCompact ? '2px 5px' : '4px 8px', cursor: 'pointer', fontSize: isCompact ? 11 : 13, color: 'var(--dark-danger)'
                          }}>🗑️</button>
                      </div>
                    )}
                  </div>
                );
              });
              })()}
            </div>

            {contacts.length > 0 && (
              <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={handleExportCSV}
                  className="button"
                  style={{ fontSize: 12, padding: '7px 16px', borderRadius: 6, background: 'rgba(99,102,241,0.2)', color: 'var(--dark-text)' }}
                >
                  📥 Export CSV ({contacts.length})
                </button>
              </div>
            )}
          </div>
        );

      case 'OPTIONS':
        return (
          <div className="max-w-800 m-auto">
            <h2>{i18n.t('OPTIONS')}</h2>
            
            <div className="card mb-20">
              <h3>{i18n.options.features()}</h3>
              
              <div className="flex-between mb-15" style={{ paddingBottom: '15px', borderBottom: '1px solid #e0e0e0' }}>
                <div>
                  <h4 style={{ margin: '0 0 5px 0', textAlign: 'left' }}>{i18n.options.click2call()}</h4>
                  <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
                    {i18n.options.click2callDesc()}
                  </p>
                </div>
                <ToggleSwitch 
                  checked={isClick2CallEnabled}
                  onChange={(checked) => handleToggleChange('click2call', checked)}
                />
              </div>
              
              <div className="flex-between mb-15" style={{ paddingBottom: '15px', borderBottom: '1px solid #e0e0e0' }}>
                <div>
                  <h4 style={{ margin: '0 0 5px 0', textAlign: 'left' }}>{i18n.options.numberOverlay()}</h4>
                  <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
                    {i18n.options.numberOverlayDesc()}
                  </p>
                </div>
                <ToggleSwitch 
                  checked={isNumberOverlayEnabled}
                  onChange={(checked) => handleToggleChange('numberOverlay', checked)}
                />
              </div>
            </div>

            {/* Section de formatage des numéros déplacée dans le menu des paramètres (roue dentée) */}
          </div>
        );

      case 'EXCEPTIONS':
        return (
          <div className="max-w-800 m-auto">
            <h2>{i18n.t('EXCEPTIONS')}</h2>
            
            <div className="card mb-20">
              <h3>{i18n.exceptions.websites()}</h3>
              
              <div className="flex-gap mb-20" style={{ alignItems: 'center' }}>
                <select
                  value={protocol}
                  onChange={(e) => setProtocol(e.target.value)}
                  style={{ 
                    padding: '8px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    backgroundColor: 'white'
                  }}
                >
                  <option value="http://">http://</option>
                  <option value="https://">https://</option>
                </select>
                
                <input
                  type="text"
                  placeholder={i18n.exceptions.domainPlaceholder()}
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="input-field"
                  style={{ width: '65%' }}
                />
                <p>/*</p>
                
                <button 
                  onClick={handleAddWebsite}
                  className="button button-light-blue"
                >
                  {i18n.buttons.add()}
                </button>
              </div>
              
              <div className="contact-list">
                {blacklistedWebsites.length > 0 ? (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {blacklistedWebsites.map((website, index) => (
                      <li
                        key={index}
                        className="flex-between"
                        style={{
                          padding: '10px 15px',
                          borderBottom: '1px solid #eee'
                        }}
                      >
                        <span style={{ fontFamily: 'monospace' }}>{website}</span>
                        <button
                          onClick={() => handleRemoveWebsite(website)}
                          className="button button-transparent"
                          style={{ border: '1px solid var(--dark-border-red)' }}
                        >
                          {i18n.buttons.delete()}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div style={{ padding: '15px', textAlign: 'center', color: '#666' }}>
                    {i18n.exceptions.noWebsites()}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'GROUPS':
        return (
          <div className="max-w-900 m-auto">
            {/* Titre + Boutons d'action */}
            <div className="flex-between mb-20">
              <h2>{i18n.group.list()} ({groups.length})</h2>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => {
                    setShowGroupForm(true);
                    setShowAddToExistingGroupForm(false);
                  }}
                  className="button button-danger-hover"
                >
                  ➕ {i18n.buttons.createGroup()}
                </button>
                <button 
                  onClick={() => {
                    if (selectedContacts.length === 0) {
                      setError('Veuillez sélectionner au moins un contact');
                      return;
                    }
                    setShowAddToExistingGroupForm(true);
                    setShowGroupForm(false);
                    setSelectedGroupForAdd(null);
                  }}
                  className="button button-light-blue"
                  style={{ opacity: selectedContacts.length > 0 ? 1 : 0.5, cursor: selectedContacts.length > 0 ? 'pointer' : 'not-allowed' }}
                  disabled={selectedContacts.length === 0}
                >
                  ➕ {i18n.objectives.addToExistingGroup()}
                </button>
              </div>
            </div>

            {/* FORM CRÉER GROUPE (avec les contacts sélectionnés) */}
            {showGroupForm && (
              <div className="card mb-20">
                <h3>{i18n.group.createTitle()}</h3>
                {selectedContacts.length > 0 && (
                  <div style={{
                    backgroundColor: 'rgba(76,175,80,0.08)',
                    padding: '10px',
                    borderRadius: '5px',
                    marginBottom: '15px',
                    borderLeft: '4px solid var(--dark-secondary)',
                    fontSize: '13px',
                    color: 'var(--dark-text)'
                  }}>
                    ✓ {selectedContacts.length} contact(s) sélectionné(s) &mdash; Seront ajoutés à ce groupe
                  </div>
                )}
                <input
                  type="text"
                  placeholder={i18n.group.namePlaceholder()}
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({...newGroup, name: e.target.value})}
                  className="input-field mb-10"
                  style={{ marginRight: 20, marginLeft: -10  }}
                />
                <div className="flex-gap" style={{ justifyContent: 'flex-end' }}>
                  <button 
                    onClick={() => setShowGroupForm(false)}
                    className="button button-transparent"
                    style={{ marginTop:5 }}
                  >
                    {i18n.buttons.cancel()}
                  </button>
                  <button 
                    onClick={selectedContacts.length > 0 ? handleCreateGroupWithContacts : handleCreateLocalGroup}
                    className="button button-danger-hover"
                    style={{ marginTop:5 }}
                    disabled={!newGroup.name.trim()}
                  >
                    {i18n.buttons.create()}
                  </button>
                  {selectedContacts.length > 0 && (
                    <button
                      onClick={() => {
                        // Navigate to OBJECTIVES with pendingGroup context
                        setPushingContactIds(selectedContacts);
                        setActiveTab('OBJECTIVES');
                      }}
                      className="button button-primary"
                      style={{ marginTop:5, marginLeft: 8 }}
                    >
                      {i18n.group.addGroupToGoal()}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* FORM AJOUTER AUX GROUPE EXISTANT - compact dropdown like objectives */}
            {showAddToExistingGroupForm && (
              <div className="card mb-20" style={{ borderLeft: '4px solid #2196f3' }}>
                <h3 style={{ marginTop: 0, marginBottom: '15px' }}>
                  {selectedGroupForAdd && selectedGroupForAdd.name ? (
                    <>
                      {i18n.t('GROUPS')}: {selectedGroupForAdd.name}
                    </>
                  ) : (
                    <>➕ {i18n.objectives.addToExistingGroup()} ({selectedContacts.length})</>
                  )}
                </h3>

                {pushingContactIds.length >= 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '10px', alignItems: 'center' }}>
                    <select
                      value={selectedGroupForAdd?.id || ''}
                      onChange={(e) => {
                        const id = e.target.value;
                        const g = groups.find(gr => gr.id === id) || null;
                        setSelectedGroupForAdd(g);
                      }}
                      className="input-field"
                      style={{ padding: '8px' }}
                    >
                      <option value="">{i18n.group.selectGroup()}</option>
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => {
                        if (selectedGroupForAdd && selectedContacts.length > 0) {
                          handleAddClientsToGroup(selectedGroupForAdd.id, selectedContacts);
                        }
                      }}
                      className="button button-secondary"
                      disabled={!selectedGroupForAdd || selectedContacts.length === 0 || loading}
                    >
                      {i18n.group.addGroupToGoal()}
                    </button>

                    <button
                      onClick={handleCancelAddToExistingGroup}
                      className="button button-danger"
                    >
                      {i18n.buttons.cancel()}
                    </button>
                  </div>
                )}
                

              </div>
            )}

            <div style={{ marginTop: '20px' }} />
          </div>
        );

      case 'OBJECTIVES':
        return (
          <div className="max-w-800 m-auto">
            <div className="flex-between mb-20">
              <h2>{i18n.objectives.title()}</h2>
              <button
                onClick={() => setShowAddObjectiveForm(true)}
                className="button button-primary"
              >
                {i18n.buttons.add()}
              </button>
            </div>

            {(pushingContactIds.length > 0 || pendingGroup) && (
              <div className="card mb-20" style={{ borderLeft: '4px solid var(--dark-accent)', backgroundColor: 'var(--dark-transparent)' }}>
                {pendingGroup && (
                  <div style={{ marginBottom: 15, fontSize: 14, color: 'var(--dark-text)' }}>
                    {i18n.t('GROUPS')}: {pendingGroup.name}
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '10px', alignItems: 'center' }}>
                  <select
                    value={selectedObjective}
                    onChange={(e) => {
                      setSelectedObjective(e.target.value);
                    }}
                    className="input-field"
                    style={{ padding: '8px' }}
                  >
                    <option value="">{i18n.objectives.select()}</option>
                    {goals.map((goal) => (
                      <option key={goal.id} value={goal.id}>
                        {goal.goal_template_type
                          ? `${goal.name} - ${goal.goal_template_type}`
                          : goal.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      if (pendingGroup) {
                        handleAddGroupToGoal(selectedObjective, pendingGroup.id);
                      } else {
                        handlePushContactsToGoal(selectedObjective);
                      }
                    }}
                    className="button button-secondary"
                    disabled={!selectedObjective || loading}
                  >
                    {i18n.objectives.goToEchoParrot()}
                  </button>
                  <button
                    onClick={() => {
                      setPushingContactIds([]);
                      setPendingGroup(null);
                      setSelectedObjective('');
                    }}
                    className="button button-danger"
                  >
                    {i18n.buttons.cancel()}
                  </button>
                </div>
              </div>
            )}

            {showAddObjectiveForm && (
              <div className="card mb-20">
                <h3>{i18n.objectives.add()}</h3>
                <div className="objective-form-row">
                  <input
                    type="text"
                    placeholder={i18n.objectives.idPlaceholder()}
                    value={newObjectiveId}
                    onChange={(e) => setNewObjectiveId(e.target.value)}
                    className="input-field"
                    autoFocus
                  />
                  <input
                    type="text"
                    placeholder={i18n.objectives.namePlaceholder()}
                    value={newObjectiveName}
                    onChange={(e) => setNewObjectiveName(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="flex-gap" style={{ justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => {
                      setShowAddObjectiveForm(false);
                      setNewObjectiveId('');
                      setNewObjectiveName('');
                    }}
                    className="button button-transparent"
                  >
                    {i18n.buttons.cancel()}
                  </button>
                  <button
                    onClick={handleAddObjective}
                    className="button button-primary"
                    disabled={!newObjectiveId.trim() || !newObjectiveName.trim()}
                  >
                    {i18n.buttons.save()}
                  </button>
                </div>
              </div>
            )}

            {/* Secondary objectives card (list + extra select) removed per UX simplification request */}
          </div>
        );

      default:
        return null;
    }
  };

  const tabStyle = (tabName: Tab) =>
    `tab-button ${activeTab === tabName ? 'active' : ''}`;

  const countryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    contacts.forEach(c => {
      const cc = getPhoneCountryCode(c.phone);
      const key = cc || '__none__';
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [contacts, selectedCountry]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const statusOrder: Record<string, number> = { called: 0, failed: 1, skipped: 2, pending: 3 };
    return contacts
      .filter(contact => {
        if (countryFilter !== 'ALL') {
          const cc = getPhoneCountryCode(contact.phone) || '__none__';
          if (cc !== countryFilter) return false;
        }
        if (statusFilter !== 'ALL') {
          const s = contact.lastCallStatus || 'pending';
          if (s !== statusFilter) return false;
        }
        if (q) {
          const name = (contact.name || '').toLowerCase();
          const phone = (contact.phone || '').replace(/\s/g, '');
          if (!name.includes(q) && !phone.includes(q.replace(/\s/g, ''))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
        if (sortBy === 'status') {
          const sa = statusOrder[a.lastCallStatus || 'pending'] ?? 3;
          const sb = statusOrder[b.lastCallStatus || 'pending'] ?? 3;
          return sa - sb;
        }
        return (b.timestamp || '').localeCompare(a.timestamp || '');
      });
  }, [contacts, countryFilter, statusFilter, searchQuery, sortBy, selectedCountry]);

  const canAccessPopup = isLoggedIn;
  

return (
  <div
    className={`popup-container${isContactSaveWindow ? ' popup-container--wide' : ''}`}
    dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}
  >
    {/* Header avec logo et actions (toujours visible) */}
    {(view !== 'dialer' || canAccessPopup) &&   <img
    src={theme === 'dark' ? favicon : logo1}
    alt="Logo"
    className="main-logo"
  />}
    {view !== 'chooser' && (view !== 'dialer' || canAccessPopup) && (
      <span
        style={{
          position: 'absolute',
          left: 60,
          top: 18,
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.05em',
          padding: '3px 8px',
          borderRadius: 999,
          background: 'var(--dark-transparent)',
          border: '1px solid var(--dark-border)',
          color: 'var(--dark-placeholder)',
          zIndex: 101,
        }}
      >
        {view === 'youtube' ? i18n.t('YOUTUBE') : view === 'scraper' ? i18n.t('SCRAPER') : i18n.t('DIALER')}
      </span>
    )}
    <div className="header-container">
      
      
      <div className="header-actions">
        {isLoggedIn && (
          <Tooltip title={i18n.buttons.logout()}>
            <IconButton
              onClick={handleLogout}
              sx={{ 
                border: '1px solid',
                borderColor: 'var(--dark-border-red)',
                '&:hover': { backgroundColor: 'var(--dark-transparent)' }
              }}
            >
              <LogoutIcon sx={{ color: 'var(--dark-text)' }} />
            </IconButton>
          </Tooltip>
        )}
        
        <SettingsMenu 
          currentLanguage={currentLanguage}
          changeLanguage={changeLanguage}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        </div>
      </div>
    

    {view === 'chooser' && <FeatureChooser onSelect={setView} />}

    {view !== 'chooser' && (
      <button
        onClick={() => setView('chooser')}
        className="button button-transparent"
        style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}
      >
        <ArrowBackIcon fontSize="small" /> {i18n.buttons.back()}
      </button>
    )}

    {view === 'youtube' && <YoutubeTab currentLanguage={currentLanguage} />}

    {view === 'scraper' && <ScraperTab />}

    {view === 'dialer' && (
      !canAccessPopup ? (
        <div className="login-container">
          {/* Logo du login */}
          <img
    src={theme === 'dark' ? favicon : logo1}
    alt="Logo"
    className="login-logo"
  />
          <h2>{i18n.login.title()}</h2>
          <input
            type="email"
            placeholder={i18n.login.email()}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field input-field-large mb-10"
          />
          <input
            type="password"
            placeholder={i18n.login.password()}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field input-field-large mb-20"
          />

          <div>
            <button
              onClick={handleLogin}
              disabled={loading}
              className="button button-transparent"
              style={{ width: '100%', fontFamily:'Poppins' }}
            >
              {loading ? i18n.login.loading() : i18n.login.submit()}
            </button>
          </div>
          {error && <p style={{ color: 'var(--dark-danger)', marginTop: '10px' }}>{error}</p>}
        </div>
      ) : (
        <>
          <div className="tab-container">
            <div className="tab-buttons">
              <button
                onClick={() => setActiveTab('CONTACTS')}
                className={tabStyle('CONTACTS')}
              >
                {i18n.t('CONTACTS')}
              </button>
              <button
                onClick={() => setActiveTab('GROUPS')}
                className={tabStyle('GROUPS')}
              >
                {i18n.t('GROUPS')}
              </button>
              <button
                onClick={() => setActiveTab('OBJECTIVES')}
                className={tabStyle('OBJECTIVES')}
              >
                {i18n.t('OBJECTIVES')}
              </button>
              <button
                onClick={() => setActiveTab('OPTIONS')}
                className={tabStyle('OPTIONS')}
              >
                {i18n.t('OPTIONS')}
              </button>
              <button
                onClick={() => setActiveTab('EXCEPTIONS')}
                className={tabStyle('EXCEPTIONS')}
              >
                {i18n.t('EXCEPTIONS')}
              </button>
            </div>
          </div>

          {renderTabContent()}
        </>
      )
    )}

    {fileUrlWarning && (
      <div style={{
        background: '#fff3cd', color: '#856404', border: '1px solid #ffc107',
        borderRadius: 8, padding: '10px 14px', margin: '8px 0',
        fontSize: 12, display: 'flex', alignItems: 'flex-start', gap: 8
      }}>
        <span style={{ fontSize: 16, flexShrink: 0 }}>⚠️</span>
        <span>
          Cette page est ouverte en <strong>file://</strong>. Pour que les boutons EchoParrot s'affichent,
          va dans <strong>chrome://extensions</strong> → EchoParrot → <strong>Détails</strong> →
          active <strong>"Autoriser l'accès aux URL de fichier"</strong>, puis recharge la page.
        </span>
        <button
          onClick={() => setFileUrlWarning(false)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, marginLeft: 'auto', flexShrink: 0 }}
        >✕</button>
      </div>
    )}
    {error && (
      <div className="error-message">
        <span style={{ marginRight: '10px' }}>⚠️</span>
        {error}
      </div>
    )}
    {successMessage && (
      <div className="success-message">
        <span style={{ marginRight: '10px' }}>✓</span>
        {successMessage}
      </div>
    )}
  </div>
);
};

const ToggleSwitch: React.FC<{ checked: boolean; onChange: (checked: boolean) => void }> = ({ checked, onChange }) => (
  <label className="toggle-switch">
    <input 
      type="checkbox" 
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span className="toggle-slider"></span>
  </label>
);
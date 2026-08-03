import en from '../langues/en.json';
import fr from '../langues/fr.json';
import ar from '../langues/ar.json';
import es from '../langues/es.json';
import de from '../langues/de.json'


type Locale = 'en' | 'fr' | 'ar' | 'es' | 'de';

interface TranslationSchema {
  // Top-level strings
  CONTACTS: string;
  OPTIONS: string;
  EXCEPTIONS: string;
  GROUPS: string;
  OBJECTIVES: string;
  SETTINGS: string;
  LANGUAGE: string;
  YOUTUBE: string;
  SCRAPER: string;
  DIALER: string;

  // Nested objects
  login: {
    title: string;
    email: string;
    password: string;
    submit: string;
    loading?: string;
    error?: string;
  };
  contact: {
    name: string;
    phone: string;
    group: string;
    details: string;
    list: string;
    noContacts: string;
    nameRequired: string;
    ungrouped: string;
    selectAtLeastOne: string;
    noContactSelected: string;
    errorAddingToGroup: string;
    contactsAddedToGroup: string;
    invalidNumber: string;
  };
  buttons: {
    createGroup: string;
    selectAll: string;
    deselectAll: string;
    save: string;
    cancel: string;
    delete: string;
    add: string;
    send: string;
    logout: string;
    back: string;
    edit: string;
    remove: string;
    create: string;
    addObjective: string;
    lightMode: string;
    darkMode: string;
  };
  group: {
    createTitle: string;
    namePlaceholder: string;
    nameRequired: string;
    confirmDelete: string;
    notFound: string;
    selectGroup: string;
    contactsCount: string;
    addContact: string;
    contactName: string;
    contactPhone: string;
    list: string;
    addGroupToGoal: string;
    serverError: string;
    noGroupSelected: string;
  };
  notifications: {
    success: string;
    error: string;
    languageChanged: string;
    groupCreated: string;
    groupAddedToGoal: string;
  };
  exceptions: {
    websites: string;
    domainPlaceholder: string;
    domainRequired: string;
    alreadyExists: string;
    noWebsites: string;
  };
  options: {
    features: string;
    click2call: string;
    click2callDesc: string;
    numberOverlay: string;
    numberOverlayDesc: string;
    powerDialer: string;
    powerDialerDesc: string;
    numberFormatting: string;
    enableFormatting: string;
    selectCountry: string;
    searchCountry: string;
    selected: string;
    enabled: string;
  };
  objectives: {
    title: string;
    select: string;
    loading: string;
    add: string;
    idPlaceholder: string;
    namePlaceholder: string;
    requiredFields: string;
    addObjective: string;
    currentObjectives: string;
    noObjectives?: string;
    pushToGoal: string;
    pushToGroup: string;
    addContactToGoal: string;
    selectGoal: string;
    goToEchoParrot: string;
    addToExistingGroup: string;
    goalNotFound: string;
    errorPushingToGoal: string;
    noGoalSelected: string;
  };
  youtube: {
    noVideoTitle: string;
    noVideoBody: string;
    extract: string;
    extracting: string;
    connectError: string;
    infoTab: string;
    transcriptTab: string;
    summaryTab: string;
    noSummary: string;
    metaTitle: string;
    metaChannel: string;
    metaViews: string;
    metaDuration: string;
    metaUploaded: string;
    transcriptLines: string;
    copyAll: string;
    copied: string;
    searchPlaceholder: string;
    noTranscript: string;
    noResults: string;
    translatingTranscript: string;
  };
  chooser: {
    title: string;
    detected: string;
    videoTitle: string;
    videoDesc: string;
    websiteTitle: string;
    websiteDesc: string;
    dialerTitle: string;
    dialerDesc: string;
  };
  scraper: {
    urlPlaceholder: string;
    discover: string;
    discovering: string;
    scrapeSelected: string;
    scrapeAll: string;
    scraping: string;
    exportZip: string;
    sendToRag: string;
    sentToRag: string;
    viewText: string;
    retry: string;
    noPages: string;
    apiUnreachable: string;
    pagesDiscovered: string;
    heroTitle: string;
    heroSubtitle: string;
    discoveredPagesTitle: string;
    allStatuses: string;
    statusSuccess: string;
    statusError: string;
    statusPending: string;
    statusCrawling: string;
    searchPlaceholder: string;
    startingCrawl: string;
    selectedCount: string;
    showingRange: string;
    noMatchFilters: string;
    pageOf: string;
    justNow: string;
    secondsAgo: string;
    minutesAgo: string;
    hoursAgo: string;
    copyUrl: string;
    openPage: string;
    colStatus: string;
    colUrl: string;
    colDepth: string;
    colLastCrawled: string;
    colActions: string;
  };
}

const translations: Record<Locale, TranslationSchema> = {
  en: en as TranslationSchema,
  fr: fr as TranslationSchema,
  ar: ar as TranslationSchema,
  es: es as TranslationSchema,
  de: de as TranslationSchema
};

class I18n {
  private currentLocale: Locale = 'fr';

  // Main translation method
  public t<K extends keyof TranslationSchema>(key: K): TranslationSchema[K] {
    return translations[this.currentLocale][key];
  }

  // Helper methods for nested objects
  public get login() {
    return {
      title: (): string => this.t('login').title,
      email: (): string => this.t('login').email,
      password: (): string => this.t('login').password,
      submit: (): string => this.t('login').submit,
      loading: (): string => this.t('login').loading || 'Loading...',
      error: (): string => this.t('login').error || 'Error'
    };
  }

  public get contact() {
    return {
      name: (): string => this.t('contact').name,
      phone: (): string => this.t('contact').phone,
      group: (): string => this.t('contact').group,
      details: (): string => this.t('contact').details,
      list: (): string => this.t('contact').list,
      noContacts: (): string => this.t('contact').noContacts,
      nameRequired: (): string => this.t('contact').nameRequired,
      ungrouped: (): string => this.t('contact').ungrouped,
      selectAtLeastOne: (): string => this.t('contact').selectAtLeastOne,
      noContactSelected: (): string => this.t('contact').noContactSelected,
      errorAddingToGroup: (): string => this.t('contact').errorAddingToGroup,
      contactsAddedToGroup: (count: number): string => 
        this.t('contact').contactsAddedToGroup.replace('{count}', count.toString()),
      invalidNumber: (country: string): string => 
        this.t('contact').invalidNumber.replace('{country}', country)
    };
  }

  public get buttons() {
    return {
      createGroup: (): string => this.t('buttons').createGroup,
      selectAll: (): string => this.t('buttons').selectAll,
      deselectAll: (): string => this.t('buttons').deselectAll,
      save: (): string => this.t('buttons').save,
      cancel: (): string => this.t('buttons').cancel,
      delete: (): string => this.t('buttons').delete,
      add: (): string => this.t('buttons').add,
      send: (): string => this.t('buttons').send,
      logout: (): string => this.t('buttons').logout,
      back: (): string => this.t('buttons').back,
      edit: (): string => this.t('buttons').edit,
      remove: (): string => this.t('buttons').remove,
      create: (): string => this.t('buttons').create,
      addObjective: (): string => this.t('buttons').addObjective,
      lightMode: (): string => this.t('buttons').lightMode,
      darkMode: (): string => this.t('buttons').darkMode
    };
  }

  public get group() {
    return {
      createTitle: (): string => this.t('group').createTitle,
      namePlaceholder: (): string => this.t('group').namePlaceholder,
      nameRequired: (): string => this.t('group').nameRequired,
      confirmDelete: (): string => this.t('group').confirmDelete,
      notFound: (): string => this.t('group').notFound,
      selectGroup: (): string => this.t('group').selectGroup,
      contactsCount: (count: number): string => 
        this.t('group').contactsCount.replace('{count}', count.toString()),
      addContact: (): string => this.t('group').addContact,
      contactName: (): string => this.t('group').contactName,
      contactPhone: (): string => this.t('group').contactPhone,
      list: (): string => this.t('group').list,
      addGroupToGoal: (): string => this.t('group').addGroupToGoal,
      serverError: (): string => this.t('group').serverError,
      noGroupSelected: (): string => this.t('group').noGroupSelected
    };
  }

  public get notifications() {
    return {
      success: (): string => this.t('notifications').success,
      error: (): string => this.t('notifications').error,
      languageChanged: (): string => this.t('notifications').languageChanged,
      groupCreated: (count: number): string => 
        this.t('notifications').groupCreated.replace('{count}', count.toString()),
      groupAddedToGoal: (): string => this.t('notifications').groupAddedToGoal
    };
  }

  public get exceptions() {
    return {
      websites: (): string => this.t('exceptions').websites,
      domainPlaceholder: (): string => this.t('exceptions').domainPlaceholder,
      domainRequired: (): string => this.t('exceptions').domainRequired,
      alreadyExists: (): string => this.t('exceptions').alreadyExists,
      noWebsites: (): string => this.t('exceptions').noWebsites
    };
  }

  public get options() {
    return {
      features: (): string => this.t('options').features,
      click2call: (): string => this.t('options').click2call,
      click2callDesc: (): string => this.t('options').click2callDesc,
      numberOverlay: (): string => this.t('options').numberOverlay,
      numberOverlayDesc: (): string => this.t('options').numberOverlayDesc,
      powerDialer: (): string => this.t('options').powerDialer,
      powerDialerDesc: (): string => this.t('options').powerDialerDesc,
      numberFormatting: (): string => this.t('options').numberFormatting,
      enableFormatting: (): string => this.t('options').enableFormatting,
      selectCountry: (): string => this.t('options').selectCountry,
      searchCountry: (): string => this.t('options').searchCountry,
      selected: (): string => this.t('options').selected,
      enabled: (): string => this.t('options').enabled
    };
  }

  public get objectives() {
    return {
      title: (): string => this.t('objectives').title,
      select: (): string => this.t('objectives').select,
      loading: (): string => this.t('objectives').loading,
      add: (): string => this.t('objectives').add,
      idPlaceholder: (): string => this.t('objectives').idPlaceholder,
      namePlaceholder: (): string => this.t('objectives').namePlaceholder,
      requiredFields: (): string => this.t('objectives').requiredFields,
      addObjective: (): string => this.t('objectives').addObjective,
      currentObjectives: (): string => this.t('objectives').currentObjectives,
      noObjectives: (): string => this.t('objectives').noObjectives || 'No objectives available',
      pushToGoal: (): string => this.t('objectives').pushToGoal,
      pushToGroup: (): string => this.t('objectives').pushToGroup,
      addContactToGoal: (): string => this.t('objectives').addContactToGoal,
      selectGoal: (): string => this.t('objectives').selectGoal,
      goToEchoParrot: (): string => this.t('objectives').goToEchoParrot,
      addToExistingGroup: (): string => this.t('objectives').addToExistingGroup,
      goalNotFound: (): string => this.t('objectives').goalNotFound,
      errorPushingToGoal: (): string => this.t('objectives').errorPushingToGoal,
      noGoalSelected: (): string => this.t('objectives').noGoalSelected
    };
  }

  public get youtube() {
    return {
      noVideoTitle: (): string => this.t('youtube').noVideoTitle,
      noVideoBody: (): string => this.t('youtube').noVideoBody,
      extract: (): string => this.t('youtube').extract,
      extracting: (): string => this.t('youtube').extracting,
      connectError: (): string => this.t('youtube').connectError,
      infoTab: (): string => this.t('youtube').infoTab,
      transcriptTab: (): string => this.t('youtube').transcriptTab,
      summaryTab: (): string => this.t('youtube').summaryTab,
      noSummary: (): string => this.t('youtube').noSummary,
      metaTitle: (): string => this.t('youtube').metaTitle,
      metaChannel: (): string => this.t('youtube').metaChannel,
      metaViews: (): string => this.t('youtube').metaViews,
      metaDuration: (): string => this.t('youtube').metaDuration,
      metaUploaded: (): string => this.t('youtube').metaUploaded,
      transcriptLines: (n: number): string => this.t('youtube').transcriptLines.replace('{n}', n.toString()),
      copyAll: (): string => this.t('youtube').copyAll,
      copied: (): string => this.t('youtube').copied,
      searchPlaceholder: (): string => this.t('youtube').searchPlaceholder,
      noTranscript: (): string => this.t('youtube').noTranscript,
      noResults: (): string => this.t('youtube').noResults,
      translatingTranscript: (): string => this.t('youtube').translatingTranscript
    };
  }

  public get chooser() {
    return {
      title: (): string => this.t('chooser').title,
      detected: (): string => this.t('chooser').detected,
      videoTitle: (): string => this.t('chooser').videoTitle,
      videoDesc: (): string => this.t('chooser').videoDesc,
      websiteTitle: (): string => this.t('chooser').websiteTitle,
      websiteDesc: (): string => this.t('chooser').websiteDesc,
      dialerTitle: (): string => this.t('chooser').dialerTitle,
      dialerDesc: (): string => this.t('chooser').dialerDesc
    };
  }

  public get scraper() {
    return {
      urlPlaceholder: (): string => this.t('scraper').urlPlaceholder,
      discover: (): string => this.t('scraper').discover,
      discovering: (): string => this.t('scraper').discovering,
      scrapeSelected: (): string => this.t('scraper').scrapeSelected,
      scrapeAll: (): string => this.t('scraper').scrapeAll,
      scraping: (): string => this.t('scraper').scraping,
      exportZip: (): string => this.t('scraper').exportZip,
      sendToRag: (): string => this.t('scraper').sendToRag,
      sentToRag: (): string => this.t('scraper').sentToRag,
      viewText: (): string => this.t('scraper').viewText,
      retry: (): string => this.t('scraper').retry,
      noPages: (): string => this.t('scraper').noPages,
      apiUnreachable: (): string => this.t('scraper').apiUnreachable,
      pagesDiscovered: (n: number): string => this.t('scraper').pagesDiscovered.replace('{n}', n.toString()),
      heroTitle: (): string => this.t('scraper').heroTitle,
      heroSubtitle: (): string => this.t('scraper').heroSubtitle,
      discoveredPagesTitle: (): string => this.t('scraper').discoveredPagesTitle,
      allStatuses: (): string => this.t('scraper').allStatuses,
      statusSuccess: (): string => this.t('scraper').statusSuccess,
      statusError: (): string => this.t('scraper').statusError,
      statusPending: (): string => this.t('scraper').statusPending,
      statusCrawling: (): string => this.t('scraper').statusCrawling,
      searchPlaceholder: (): string => this.t('scraper').searchPlaceholder,
      startingCrawl: (): string => this.t('scraper').startingCrawl,
      selectedCount: (n: number): string => this.t('scraper').selectedCount.replace('{n}', n.toString()),
      showingRange: (from: number, to: number, total: number): string =>
        this.t('scraper').showingRange.replace('{from}', from.toString()).replace('{to}', to.toString()).replace('{total}', total.toString()),
      noMatchFilters: (): string => this.t('scraper').noMatchFilters,
      pageOf: (current: number, total: number): string =>
        this.t('scraper').pageOf.replace('{current}', current.toString()).replace('{total}', total.toString()),
      justNow: (): string => this.t('scraper').justNow,
      secondsAgo: (n: number): string => this.t('scraper').secondsAgo.replace('{n}', n.toString()),
      minutesAgo: (n: number): string => this.t('scraper').minutesAgo.replace('{n}', n.toString()),
      hoursAgo: (n: number): string => this.t('scraper').hoursAgo.replace('{n}', n.toString()),
      copyUrl: (): string => this.t('scraper').copyUrl,
      openPage: (): string => this.t('scraper').openPage,
      colStatus: (): string => this.t('scraper').colStatus,
      colUrl: (): string => this.t('scraper').colUrl,
      colDepth: (): string => this.t('scraper').colDepth,
      colLastCrawled: (): string => this.t('scraper').colLastCrawled,
      colActions: (): string => this.t('scraper').colActions
    };
  }

  // Locale management
  public setLocale(locale: Locale): void {
    this.currentLocale = locale;
    chrome.storage.local.set({ language: locale });
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }

  public getLocale(): Locale {
    return this.currentLocale;
  }

  public async init(): Promise<void> {
    try {
      const result = await chrome.storage.local.get('language');
      if (result.language) {
        this.currentLocale = result.language as Locale;
      } else {
        const browserLang = navigator.language.split('-')[0] as Locale;
        this.currentLocale = ['en', 'fr', 'ar'].includes(browserLang) ? browserLang : 'en';
      }
      
      document.documentElement.lang = this.currentLocale;
      document.documentElement.dir = this.currentLocale === 'ar' ? 'rtl' : 'ltr';
    } catch (error) {
      console.error('Error initializing i18n:', error);
      this.currentLocale = 'en';
    }
  }
}

// Export singleton instance
export const i18n = new I18n();

// Initialize
i18n.init();
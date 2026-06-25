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
  dialer: {
    title: string;
    placeholder: string;
    call: string;
    clear: string;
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
  theme: {
    light: string;
    dark: string;
    toggle: string;
    current?: string;
  };
  powerDialer: {
    title: string;
    contactList?: string;
    selectAll?: string;
    deselectAll?: string;
    callSelected?: string;
    addToGoal?: string;
    selectGoal?: string;
    selectGroup?: string;
    callList?: string;
  };
  status: {
    loading: string;
    saving: string;
    saved: string;
    failed: string;
    deleted: string;
  };
  validation?: {
    required?: string;
    invalidEmail?: string;
    invalidPhone?: string;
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

  public get dialer() {
    return {
      title: (): string => this.t('dialer').title,
      placeholder: (): string => this.t('dialer').placeholder,
      call: (): string => this.t('dialer').call,
      clear: (): string => this.t('dialer').clear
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

  public get theme() {
    return {
      light: (): string => this.t('theme').light,
      dark: (): string => this.t('theme').dark,
      toggle: (): string => this.t('theme').toggle,
      current: (): string => this.t('theme').current || 'Current theme'
    };
  }

  public get powerDialer() {
    return {
      title: (): string => this.t('powerDialer').title,
      contactList: (): string => this.t('powerDialer').contactList || 'Contact list',
      selectAll: (): string => this.t('powerDialer').selectAll || 'Select all',
      deselectAll: (): string => this.t('powerDialer').deselectAll || 'Deselect all',
      callSelected: (): string => this.t('powerDialer').callSelected || 'Call selected',
      addToGoal: (): string => this.t('powerDialer').addToGoal || 'Add to goal',
      selectGoal: (): string => this.t('powerDialer').selectGoal || 'Select a goal',
      selectGroup: (): string => this.t('powerDialer').selectGroup || 'Select a group',
      callList: (): string => this.t('powerDialer').callList || 'Call list'
    };
  }

  public get status() {
    return {
      loading: (): string => this.t('status').loading,
      saving: (): string => this.t('status').saving,
      saved: (): string => this.t('status').saved,
      failed: (): string => this.t('status').failed,
      deleted: (): string => this.t('status').deleted
    };
  }

  public get validation() {
    const val = this.t('validation');
    return {
      required: (): string => val?.required || 'This field is required',
      invalidEmail: (): string => val?.invalidEmail || 'Invalid email',
      invalidPhone: (): string => val?.invalidPhone || 'Invalid phone number'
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
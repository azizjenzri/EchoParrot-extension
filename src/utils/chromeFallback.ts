type StorageValue = Record<string, unknown>;
type StorageCallback = (items: StorageValue) => void;
type MessageListener = (message: unknown, sender?: unknown, sendResponse?: (response?: unknown) => void) => void;

const STORAGE_KEY = 'echoparrot.dev.chrome.storage';

const readStorage = (): StorageValue => {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as StorageValue;
  } catch {
    return {};
  }
};

const writeStorage = (value: StorageValue) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
};

const resolveStorageGet = (keys?: string | string[] | StorageValue | null): StorageValue => {
  const stored = readStorage();

  if (!keys) return stored;

  if (typeof keys === 'string') {
    return { [keys]: stored[keys] };
  }

  if (Array.isArray(keys)) {
    return keys.reduce<StorageValue>((result, key) => {
      result[key] = stored[key];
      return result;
    }, {});
  }

  return Object.keys(keys).reduce<StorageValue>((result, key) => {
    result[key] = stored[key] ?? keys[key];
    return result;
  }, {});
};

export const installChromeFallback = () => {
  if ('chrome' in globalThis && (globalThis as any).chrome?.storage?.local) {
    return;
  }

  const listeners = new Set<MessageListener>();

  (globalThis as any).chrome = {
    storage: {
      local: {
        get(keys?: string | string[] | StorageValue | null, callback?: StorageCallback) {
          const result = resolveStorageGet(keys);
          callback?.(result);
          return Promise.resolve(result);
        },
        set(items: StorageValue, callback?: () => void) {
          writeStorage({ ...readStorage(), ...items });
          callback?.();
          return Promise.resolve();
        },
        remove(keys: string | string[], callback?: () => void) {
          const stored = readStorage();
          for (const key of Array.isArray(keys) ? keys : [keys]) {
            delete stored[key];
          }
          writeStorage(stored);
          callback?.();
          return Promise.resolve();
        }
      },
      onChanged: {
        addListener() {},
        removeListener() {}
      }
    },
    cookies: {
      get(_details: unknown, callback?: (cookie: null) => void) {
        callback?.(null);
        return Promise.resolve(null);
      },
      set(details: unknown, callback?: (cookie: unknown) => void) {
        callback?.(details);
        return Promise.resolve(details);
      },
      remove(_details: unknown, callback?: () => void) {
        callback?.();
        return Promise.resolve();
      },
      onChanged: {
        addListener() {},
        removeListener() {}
      }
    },
    runtime: {
      lastError: null,
      getURL(path: string) {
        return `/${path.replace(/^\/+/, '')}`;
      },
      sendMessage(message: unknown, callback?: (response: unknown) => void) {
        let response: unknown = { success: false, error: 'Chrome runtime is unavailable in Vite dev mode', message };
        listeners.forEach(listener => listener(message, undefined, value => {
          response = value;
        }));
        callback?.(response);
        return Promise.resolve(response);
      },
      onMessage: {
        addListener(listener: MessageListener) {
          listeners.add(listener);
        },
        removeListener(listener: MessageListener) {
          listeners.delete(listener);
        }
      }
    }
  };
};

installChromeFallback();

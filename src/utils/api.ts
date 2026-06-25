import type {
  LoginParams,
  ApiResponse,
  Goal
} from '../types/types';

const API_BASE = import.meta.env.DEV ? '/api' : 'https://app.echoparrot.com/api';
const API_COOKIE_URL = 'https://app.echoparrot.com/';

/* ============================================================
   AUTH SERVICE
   ============================================================ */

export const authService = {
  async login(credentials: LoginParams): Promise<ApiResponse<{ token: string }>> {
    try {
      const response = await fetch(`${API_BASE}/auth/login_service`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(credentials)
      });
      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data?.message || 'Login failed',
          status: response.status
        };
      }

      const tokenPayload = data?.tokens || data?.data?.tokens || data || {};
      const accessToken = tokenPayload.accessToken || tokenPayload.access_token || tokenPayload.token || null;
      const refreshToken = tokenPayload.refreshToken || tokenPayload.refresh_token || null;
      const idToken = tokenPayload.idToken || tokenPayload.id_token || null;

      if (!accessToken) {
        return {
          success: false,
          error: 'Missing access token'
        };
      }

      // Store tokens locally
      await chrome.storage.local.set({
        accessToken,
        refreshToken: refreshToken || null,
        idToken: idToken || null,
        token: accessToken
      });

      // Set auth cookies
      await chrome.cookies.set({
        url: API_COOKIE_URL,
        name: 'plugin_access_token',
        value: accessToken,
        path: '/',
        secure: true,
        sameSite: 'no_restriction'
      });

      if (refreshToken) {
        await chrome.cookies.set({
          url: API_COOKIE_URL,
          name: 'plugin_refresh_token',
          value: refreshToken,
          path: '/',
          secure: true,
          sameSite: 'no_restriction'
        });
      }
      // Set id token cookie if provided (API documentation requires plugin_id_token)
      if (idToken) {
        await chrome.cookies.set({
          url: API_COOKIE_URL,
          name: 'plugin_id_token',
          value: idToken,
          path: '/',
          secure: true,
          sameSite: 'no_restriction'
        });
      }

      return { success: true, data: { token: accessToken } };

    } catch (error) {
      return { success: false, error: 'Network error: ' + String(error) };
    }
  }
};

/* ============================================================
   GROUP SERVICE
   ============================================================ */

export const groupService = {
  async getGroups(): Promise<ApiResponse<{ groups: any[] }>> {
    try {
      const response = await fetch(`${API_BASE}/ep_group/get_groups`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });
      const text = await response.text();
      if (!response.ok) {
        return { success: false, error: text, status: response.status };
      }

      const data = JSON.parse(text);
      // Minimal log: group retrieval only
      try {
        console.log('[EchoParrot] Groups chargés :', Array.isArray(data?.groups) ? data.groups : data);
      } catch (e) {
        console.log('[EchoParrot] Groups chargés :', data);
      }

      return { success: true, data };

    } catch (error) {
      console.error('❌ [GROUP] Network error:', error);
      return { success: false, error: 'Network error: ' + String(error) };
    }
  },

  async getGroup(groupId: string): Promise<ApiResponse<{ group: any }>> {
    try {
      const response = await fetch(`${API_BASE}/ep_group/get_group?group_id=${groupId}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });
      const text = await response.text();
      if (!response.ok) {
        return { success: false, error: text, status: response.status };
      }

      const data = JSON.parse(text);
      return { success: true, data };

    } catch (error) {
      console.error('❌ [GROUP] Network error:', error);
      return { success: false, error: 'Network error: ' + String(error) };
    }
  },

  async createGroup(groupName: string, numbers: any[]): Promise<any> {
    try {
      const response = await fetch(`${API_BASE}/ep_group/create_ep_group`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          group_name: groupName,
          numbers: numbers
        })
      });

      const text = await response.text();
      if (!response.ok) {
        return { success: false, error: text, status: response.status };
      }

      const data = JSON.parse(text);
      return { success: true, data };
    } catch (error) {
      console.error('❌ [GROUP] createGroup network error:', error);
      return { success: false, error: 'Network error: ' + String(error) };
    }
  },

  async addClientsToExistingGroup(groupId: string, numbers: any[]): Promise<any> {
    try {
      // Ensure auth cookies exist
      try {
        const storage = (await chrome.storage.local.get(['accessToken', 'refreshToken'])) as {
          accessToken?: string;
          refreshToken?: string;
        };

        if (storage?.accessToken) {
          await chrome.cookies.set({
            url: API_COOKIE_URL,
            name: 'plugin_access_token',
            value: storage.accessToken,
            path: '/',
            secure: true,
            sameSite: 'no_restriction'
          }).catch(() => null);
        }

        if (storage?.refreshToken) {
          await chrome.cookies.set({
            url: API_COOKIE_URL,
            name: 'plugin_refresh_token',
            value: storage.refreshToken,
            path: '/',
            secure: true,
            sameSite: 'no_restriction'
          }).catch(() => null);
        }
      } catch (e) {
        console.debug('[EchoParrot] Could not ensure cookies before addClientsToExistingGroup', e);
      }

      const payload = { group_id: groupId, numbers };
      console.debug('[EchoParrot] addClientsToExistingGroup - payload:', payload);

      const response = await fetch(`${API_BASE}/ep_group/add_clients_to_existing_group`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const text = await response.text();

      if (!response.ok) {
        const parsed = (() => {
          try { return JSON.parse(text); } catch (e) { return null; }
        })();
        return { success: false, error: parsed?.error || parsed?.message || text || 'Failed', status: response.status, data: { rawBody: text, parsed } } as any;
      }

      const data = JSON.parse(text);
      return { success: true, data: { ...data, rawBody: text } } as any;
    } catch (error) {
      console.error('❌ [GROUP] addClientsToExistingGroup network error:', error);
      return { success: false, error: 'Network error: ' + String(error) };
    }
  }
};

/* ============================================================
   GOAL SERVICE
   ============================================================ */

export const goalService = {
  async getGoals(): Promise<ApiResponse<{ goals: Goal[] }>> {
    try {
      const response = await fetch(`${API_BASE}/goals/get_goals`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });

      const text = await response.text();

      if (!response.ok) {
        return {
          success: false,
          error: text,
          status: response.status
        };
      }

      const data = JSON.parse(text);
      return { success: true, data };

    } catch (error) {
      return { success: false, error: 'Network error: ' + String(error) };
    }
  },

  async getGoal(goalId: string): Promise<ApiResponse<{ goal: Goal }>> {
    try {
      const response = await fetch(`${API_BASE}/goals/get_goal?goal_id=${goalId}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });

      const text = await response.text();

      if (!response.ok) {
        return {
          success: false,
          error: text,
          status: response.status
        };
      }

      const data = JSON.parse(text);
      return { success: true, data };

    } catch (error) {
      return { success: false, error: 'Network error: ' + String(error) };
    }
  },

  async addClientsToGoal(
    goalId: string,
    clients: Array<{ phone: string; name: string; country?: string; id?: string }>
  ): Promise<ApiResponse<{ success: boolean }>> {
    try {
      const payloadClients = {
        goal_id: goalId,
        clients
      };

      const payloadNumbers = {
        goal_id: goalId,
        numbers: clients.map((c) => ({ phone: c.phone, name: c.name, country: c.country }))
      };

      const attempts = [
        { endpoint: `${API_BASE}/clients/add_clients_to_goal`, payload: payloadClients, label: 'clients/add_clients_to_goal + clients' },
        { endpoint: `${API_BASE}/clients/add_clients_to_goal`, payload: payloadNumbers, label: 'clients/add_clients_to_goal + numbers' },
        { endpoint: `${API_BASE}/goals/add_clients_to_goal`, payload: payloadClients, label: 'goals/add_clients_to_goal + clients' },
        { endpoint: `${API_BASE}/goals/add_clients_to_goal`, payload: payloadNumbers, label: 'goals/add_clients_to_goal + numbers' }
      ];

      let lastFailure: any = null;

      for (const attempt of attempts) {
        try {
          console.debug('[EchoParrot] addClientsToGoal - attempt:', attempt.label, attempt.payload);

          const response = await fetch(attempt.endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(attempt.payload)
          });

          const text = await response.text();
          const parsed = (() => {
            try { return JSON.parse(text); } catch { return null; }
          })();

          if (response.ok) {
            const data = parsed ?? { rawBody: text };
            return { success: true, data: { ...data, rawBody: text, endpoint: attempt.endpoint, payloadType: attempt.label } } as any;
          }

          lastFailure = {
            success: false,
            error: parsed?.error || parsed?.message || text || 'Failed to add clients to goal',
            status: response.status || 400,
            data: { rawBody: text, parsed, endpoint: attempt.endpoint, payloadType: attempt.label }
          };

          console.warn('[EchoParrot] addClientsToGoal - attempt failed:', lastFailure);
        } catch (err) {
          lastFailure = {
            success: false,
            error: 'Network error: ' + String(err),
            data: { endpoint: attempt.endpoint, payloadType: attempt.label }
          };
        }
      }

      return lastFailure || { success: false, error: 'Failed to add clients to goal' } as any;

    } catch (error) {
      return { success: false, error: 'Network error: ' + String(error) };
    }
  },

  async addGroupToGoal(
    goalId: string,
    groupId: string
  ): Promise<ApiResponse<{ success: boolean }>> {
    try {
      const attempts = [
        {
          endpoint: `${API_BASE}/ep_group/add_group_to_goal`,
          payload: { goal_id: goalId, group_id: groupId },
          label: 'ep_group/add_group_to_goal + goal_id/group_id'
        },
        {
          endpoint: `${API_BASE}/ep_group/add_group_to_goal`,
          payload: { goalId, groupId },
          label: 'ep_group/add_group_to_goal + goalId/groupId'
        },
        {
          endpoint: `${API_BASE}/ep_group/add_group_to_goal`,
          payload: { goal_id: goalId, group_ids: [groupId] },
          label: 'ep_group/add_group_to_goal + group_ids[]'
        },
        {
          endpoint: `${API_BASE}/goals/add_group_to_goal`,
          payload: { goal_id: goalId, group_id: groupId },
          label: 'goals/add_group_to_goal + goal_id/group_id'
        }
      ];

      let lastFailure: any = null;

      for (const attempt of attempts) {
        try {
          const response = await fetch(attempt.endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(attempt.payload)
          });

          const text = await response.text();
          const parsed = (() => {
            try { return text ? JSON.parse(text) : null; } catch { return null; }
          })();

          if (response.ok) {
            return {
              success: true,
              data: {
                ...(parsed ?? {}),
                rawBody: text,
                endpoint: attempt.endpoint,
                payloadType: attempt.label
              }
            } as any;
          }

          lastFailure = {
            success: false,
            error: parsed?.error || parsed?.message || text || 'Failed to add group to goal',
            status: response.status || 400,
            data: {
              rawBody: text,
              parsed,
              endpoint: attempt.endpoint,
              payloadType: attempt.label
            }
          } as any;
        } catch (err) {
          lastFailure = {
            success: false,
            error: 'Network error: ' + String(err),
            data: {
              endpoint: attempt.endpoint,
              payloadType: attempt.label
            }
          } as any;
        }
      }

      return lastFailure || { success: false, error: 'Failed to add group to goal' } as any;

    } catch (error) {
      console.error('[EchoParrot] ❌ addGroupToGoal - Exception:', error);
      return { success: false, error: 'Network error: ' + String(error) };
    }
  }
};

/* ============================================================
   RAG SERVICE
   ============================================================ */

export const ragService = {
  async saveContentToPlatform(payload: {
    name: string;
    file: string;
    file_type: string;
    rag_type: string;
    file_content_text: string;
  }): Promise<ApiResponse<any>> {
    try {
      const name = String(payload?.name ?? '').trim();
      const file = String(payload?.file ?? '').trim();
      const fileType = String(payload?.file_type ?? '').trim();
      const ragType = String(payload?.rag_type ?? '').trim();
      const fileContentText = String(payload?.file_content_text ?? '');

      if (!name || !file || !fileType || !ragType || !fileContentText.trim()) {
        return {
          success: false,
          error: 'Missing required RAG payload fields'
        } as any;
      }

      const storage = await chrome.storage.local.get(['accessToken', 'token', 'refreshToken', 'jwtToken']);
      let accessToken = storage?.accessToken || storage?.token || storage?.jwtToken || null;
      const refreshToken = storage?.refreshToken || null;

      if (!accessToken) {
        try {
          const cookiesApi = (chrome as any).cookies;
          const [pluginAccessCookie, jwtCookie] = await Promise.all([
            cookiesApi?.get
              ? cookiesApi.get({ url: API_COOKIE_URL, name: 'plugin_access_token' }).catch(() => null)
              : Promise.resolve(null),
            cookiesApi?.get
              ? cookiesApi.get({ url: API_COOKIE_URL, name: 'jwt' }).catch(() => null)
              : Promise.resolve(null)
          ]);
          accessToken = pluginAccessCookie?.value || jwtCookie?.value || null;
        } catch {
          accessToken = accessToken || null;
        }
      }

      if (!accessToken && !refreshToken) {
        return { success: false, error: 'Missing access/refresh token' } as any;
      }

      try {
        if (accessToken) {
          await chrome.cookies.set({
            url: API_COOKIE_URL,
            name: 'plugin_access_token',
            value: accessToken,
            path: '/',
            secure: true,
            sameSite: 'no_restriction'
          }).catch(() => null);
        }

        if (refreshToken) {
          await chrome.cookies.set({
            url: API_COOKIE_URL,
            name: 'plugin_refresh_token',
            value: refreshToken,
            path: '/',
            secure: true,
            sameSite: 'no_restriction'
          }).catch(() => null);
        }
      } catch (e) {
        console.debug('[EchoParrot] Could not ensure cookies before saveContentToPlatform', e);
      }

      const body = {
        name,
        file,
        file_type: fileType,
        rag_type: ragType,
        file_content_text: fileContentText
      };

      const endpointCandidates = [
        `${API_BASE}/rag/save-content-to-platform`
      ];

      let lastFailure: any = null;
      for (const endpoint of endpointCandidates) {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {})
            },
            credentials: 'include',
            body: JSON.stringify(body)
          });

          const text = await response.text();
          const data = (() => {
            try { return text ? JSON.parse(text) : null; } catch { return null; }
          })();

          if (response.ok) {
            return {
              success: true,
              status: response.status,
              data: data ?? { rawBody: text, endpoint }
            } as any;
          }

          lastFailure = {
            success: false,
            status: response.status,
            error: data?.message || data?.error || text || 'RAG API error',
            data: {
              rawBody: text,
              parsed: data,
              endpoint
            }
          } as any;
        } catch (error) {
          lastFailure = {
            success: false,
            error: 'Network error: ' + String(error),
            data: { endpoint }
          } as any;
        }
      }

      return lastFailure || { success: false, error: 'RAG API error' } as any;
    } catch (error) {
      return { success: false, error: 'Network error: ' + String(error) } as any;
    }
  }
};

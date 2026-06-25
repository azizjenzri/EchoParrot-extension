export interface LoginParams {
  email: string;
  password: string;
}

export interface GroupCreationParams {
  group_name: string;
  numbers: Array<{
    name: string;
    phone: string;
  }>;
}

export interface Country {
  code: string;
  name: string;
}
export interface Contact {
  id: string;
  name: string;
  phone: string;
  timestamp: string;
  groupId?: string;
  // CRM ou source d'où provient le contact (google_contacts, odoo, hubspot, ...)
  crm?: string;
  // URL exacte de la page au moment de la création du contact
  sourceUrl?: string;
  // Notes ajoutées pendant les appels via le dialer
  notes?: string;
  // Dernier statut d'appel (called, failed, skipped, pending)
  lastCallStatus?: string;
  // Date du dernier appel
  lastCalledAt?: string;
}

export interface Group {
  id: string;
  name: string;
  color: string;
  objective?: string;
  apiId?: string; // ID du groupe dans l'API
  
}


export interface CallStartResponse {
  callId?: string;
  // autres champs retournés par l'API
}

export interface Goal {
  id: string;
  name: string;
  description?: string;
  goal_template_type?: string;
  created_at?: string;
  updated_at?: string;
}
export interface CallParams {
  goal_id: string;  // Notez le underscore (_) au lieu du camelCase
  numbers: Array<{
    phone: string;
    name?: string;
  }>;
}


export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  status?: number;
};





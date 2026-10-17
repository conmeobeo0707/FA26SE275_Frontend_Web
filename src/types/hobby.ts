export interface Hobby {
  id: string;
  name: string;
  description?: string;
  active: boolean;
}

export interface SaveHobbyRequest {
  name: string;
  description?: string;
}

export interface UpdateHobbyActiveRequest {
  active: boolean;
}

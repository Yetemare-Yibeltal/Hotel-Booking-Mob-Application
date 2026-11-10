// The user attached to a request after the access token is verified.
export interface AuthUser {
  id: string;
  roles: string[];
}

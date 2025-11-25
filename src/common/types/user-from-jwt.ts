/**
 * Interface untuk User yang didapat dari JWT Token
 * Digunakan di decorator @GetUser()
 */
export interface UserFromJwt {
  id: number;
  email: string;
  role: string;
  name: string;
}

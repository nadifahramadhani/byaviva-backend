export class CreateUserDto {
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role?: string;
  provider?: string;
  providerId?: string;
}

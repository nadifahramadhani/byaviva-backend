import { IsInt, IsNotEmpty } from 'class-validator';

export class CreateFolderDto {
  @IsNotEmpty()
  @IsInt()
  bookingId: number;
}

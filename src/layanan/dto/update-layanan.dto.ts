import { PartialType } from '@nestjs/mapped-types';
import { CreateLayananDto } from './create-layanan.dto';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
export class UpdateLayananDto extends PartialType(CreateLayananDto) {}

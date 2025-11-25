import { PartialType } from '@nestjs/mapped-types';
import { CreateAboutUsDto } from './create-about-us.dto';

// Semua properti bersifat opsional untuk update
export class UpdateAboutUsDto extends PartialType(CreateAboutUsDto) {}

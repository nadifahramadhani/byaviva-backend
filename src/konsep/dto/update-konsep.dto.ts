import { PartialType } from '@nestjs/mapped-types';
import { CreateKonsepDto } from './create-konsep.dto';

export class UpdateKonsepDto extends PartialType(CreateKonsepDto) {}

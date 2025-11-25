import { PartialType } from '@nestjs/mapped-types';
import { CreatePortfolioDto } from './create-portfolio.dto';

// PartialType membuat semua properti dari CreatePortfolioDto menjadi opsional
export class UpdatePortfolioDto extends PartialType(CreatePortfolioDto) {}

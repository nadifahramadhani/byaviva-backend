import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  Put,
  UseGuards,
} from '@nestjs/common';
import { PortofolioService } from './portofolio.service';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { Portfolio } from '@prisma/client';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('api/portofolio')
export class PortofolioController {
  constructor(private readonly portofolioService: PortofolioService) {}

  // GET all (public)
  @Get()
  async findAll(): Promise<Portfolio[]> {
    return this.portofolioService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<Portfolio> {
    return this.portofolioService.findOne(id);
  }

  // CREATE (no guard applied)
  @Post('/create')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreatePortfolioDto): Promise<Portfolio> {
    return this.portofolioService.create(dto);
  }

  // UPDATE (no guard applied)
  @Put('/update/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePortfolioDto,
  ): Promise<Portfolio> {
    return this.portofolioService.update(id, dto);
  }

  // DELETE (no guard applied)
  @Delete('/delete/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id', ParseIntPipe) id: number) {
    await this.portofolioService.remove(id);
    return { success: true, message: 'Portfolio deleted successfully' };
  }
}

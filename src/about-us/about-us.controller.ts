import {
  Controller,
  Get,
  Post,
  Body,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  Put,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { AboutUsService } from './about-us.service';
import { CreateAboutUsDto } from './dto/create-about-us.dto';
import { UpdateAboutUsDto } from './dto/update-about-us.dto';
import { AboutUs } from '@prisma/client';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('api/about_us') // Prefix 'api/about-us'
export class AboutUsController {
  constructor(private readonly aboutUsService: AboutUsService) {}

  // READ: Dapat diakses publik
  @Get()
  async findOne(): Promise<AboutUs> {
    return this.aboutUsService.findOne();
  }

  // CREATE: Admin Only (Untuk inisiasi data pertama)
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @Post('/create')
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateAboutUsDto): Promise<AboutUs> {
    return this.aboutUsService.create(dto);
  }

  // UPDATE: Admin Only (Menggunakan Put)
  @Put('/update/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAboutUsDto,
  ): Promise<AboutUs> {
    return this.aboutUsService.update(id, dto);
  }

  // DELETE: Admin Only
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @Delete('/delete/:id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.aboutUsService.remove(id);
    return { success: true, message: 'Data About Us berhasil dihapus' };
  }
}

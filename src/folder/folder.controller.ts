import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { FolderService } from './folder.service';
import { CreateFolderDto } from './dto/create-folder.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { GetUser } from 'src/common/decorator/get-user.decorator';
import type { UserFromJwt } from 'src/common/types/user-from-jwt';

@Controller('api/folders')
export class FolderController {
  constructor(private readonly folderService: FolderService) {}

  // =================================================================
  // 1. ADMIN FEATURES
  // =================================================================

  // Create Folder Manual (Admin Only)
  // Dipakai jika otomatisasi gagal atau Admin ingin buat folder duluan
  @Post('create')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async createManual(@Body() dto: CreateFolderDto) {
    return this.folderService.createManual(dto);
  }

  @Post('create-subfolder')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async createSubFolder(@Body() body: { parentId: number; nama: string }) {
    // Validasi sederhana
    if (!body.parentId || !body.nama) {
      throw new BadRequestException('Parent ID dan Nama Folder wajib diisi');
    }
    return this.folderService.createSubFolder(body.parentId, body.nama);
  }

  // Get All Root Folders (Admin Management)
  // Untuk melihat daftar folder yang ada di sistem
  @Get()
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async findAll() {
    return this.folderService.findAll();
  }

  // =================================================================
  // 2. USER FEATURES (CLIENT)
  // =================================================================

  // Get My Folders (Gallery Client)
  // Endpoint ini yang dipanggil Flutter/Web User untuk halaman "My Gallery"
  @Get('my-folders')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user']))
  async getMyFolders(@GetUser() user: UserFromJwt) {
    // Ambil ID user dari Token JWT
    return this.folderService.findAllByUser(user.id);
  }

  // =================================================================
  // 3. SHARED FEATURES (DETAIL)
  // =================================================================

  // GET DETAIL FOLDER
  @Get(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserFromJwt, // Ambil data user dari Token
  ) {
    // Oper userId dan role ke service untuk validasi kepemilikan
    return this.folderService.findOne(id, user.id, user.role);
  }
}

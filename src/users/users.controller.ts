import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ValidationService } from 'src/common/validation.service';
import { CreateUserValidation, UpdateUserValidation } from './users.validation';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('/api/users')
@UseGuards(new RolesGuard(['admin']))
export class UsersController {
  constructor(
    private usersService: UsersService,
    private validation: ValidationService,
  ) {}

  @Post()
  async create(@Body() body: CreateUserDto) {
    const request = this.validation.validate(CreateUserValidation, body);
    return this.usersService.create(request);
  }

  @Get()
  async findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(Number(id));
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: UpdateUserDto) {
    const request = this.validation.validate(UpdateUserValidation, body);
    return this.usersService.update(Number(id), request);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.usersService.remove(Number(id));
  }
}

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UsePipes,
  ValidationPipe,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { Roles } from '../decorator/roles.decorator.js';
import { Role } from '../enums/role.emun.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { RolesGuards } from '../guards/role.guard.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guards.js';

@ApiTags('Endpoints Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Creando usuario' })
  // @UseGuards(JwtAuthGuard, RolesGuards)
  // @ApiBearerAuth('JWT')
  // @Roles(Role.Dev)
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @ApiOperation({ summary: 'Listando todos los usuarios' })
  // @UseGuards(JwtAuthGuard, RolesGuards)
  // @ApiBearerAuth('JWT')
  // @Roles(Role.Dev)
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @ApiOperation({ summary: 'Buscando por Email' })
  // @UseGuards(JwtAuthGuard, RolesGuards)
  // @ApiBearerAuth('JWT')
  // @Roles(Role.Dev)
  @UsePipes(new ValidationPipe({ transform: true }))
  @Get(':email')
  async getUser(@Param('email') email: string) {
    const usuario = await this.usersService.findOneByEmail(email);

    if (!usuario)
      throw new NotFoundException(
        `Mensaje: El correo "${email}" no está registrado en la base de datos`,
      );

    return usuario;
  }

  @ApiOperation({ summary: 'Actualizar usuario' })
  // @UseGuards(JwtAuthGuard, RolesGuards)
  // @ApiBearerAuth('JWT')
  // @Roles(Role.Dev)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @ApiOperation({ summary: 'Eliminar usuario' })
  // @UseGuards(JwtAuthGuard, RolesGuards)
  // @ApiBearerAuth('JWT')
  // @Roles(Role.Dev)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}

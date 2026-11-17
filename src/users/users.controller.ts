import { Controller, Get, Post, Body, Patch, Param, Delete, UsePipes, ValidationPipe, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Crear Usuario' })
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @ApiOperation({ summary: 'Listar todos los usuarios' })
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @ApiOperation({ summary: 'Buscando por Email' })
  @UsePipes(new ValidationPipe({ transform: true }))
  @Get(':email')
  async getUser(@Param('email') email: string) {
    const usuario = await this.usersService.findOneByEMAIL(email);

    if (!usuario)
      throw new NotFoundException(
        `Mensaje: El correo "${email}" no está registrado en la base de datos`,
      );

    return usuario;
  }

  @ApiOperation({ summary: 'Actualizar usuario por (id)' })
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @ApiOperation({ summary: 'Eliminar usuario por (id)' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';

import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validationUser(email: string, password: string) {
    const user = await this.userService.findOneByEMAIL(email);

    if (!user) {
      throw new UnauthorizedException(
        'El correo ingresado no existe, intente nuevamente.',
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException(
        'Contraseña incorrecta, vuelva a intentarlo.',
      );
    }

    return user;
  }

  async signIn(email: string, password: string) {
    const user = await this.validationUser(email, password);

    const payload = { sub: user.user_id, email: user.email };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        username: user.username,
        email: user.email,
        phone: user.phone,
        id: user.id,
        role: user.role,
      },
    };
  }
}

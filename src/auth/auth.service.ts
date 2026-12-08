import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validationUser(email: string, pass: string) {
    const user = await this.userService.findOneByEmail(email);

    if (!user) {
      throw new UnauthorizedException(
        'El correo ingresado no existe, intente nuevamente.',
      );
    }

    const isMatch = await bcrypt.compare(pass, user.pass);
    if (!isMatch) {
      throw new UnauthorizedException(
        'Contraseña incorrecta, vuelva a intentarlo.',
      );
    }

    return user;
  }

  async signIn(email: string, pass: string) {
    const user = await this.validationUser(email, pass);

    const payload = { sub: user.user_id, email: user.email };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        username: user.username,
        email: user.email,
        phone: user.phone,
        user_id: user.user_id,
        role: user.role,
      },
    };
  }
}
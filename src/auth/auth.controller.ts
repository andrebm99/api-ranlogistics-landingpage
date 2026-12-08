import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { SignInDto } from './dto/signin.dto.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService){}

    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Iniciar Sesión'})
    @Post('login')
    signIn(@Body() signInDto: SignInDto ) {
        return this.authService.signIn(signInDto.email, signInDto.pass); 
    }
}
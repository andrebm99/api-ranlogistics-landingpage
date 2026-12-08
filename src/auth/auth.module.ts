import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { AuthController } from './auth.controller.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET'); 
        if(!secret){
          throw new Error('JWT_SECRET no está definido en el .env'); 
        }
        const expiresIn = config.get<string>('JWT_EXPIRES') || '1d'; 
        // Comprobar si está injectandose el jwt
        // console.log('JWT_SECRET signing: ', secret); 
        return {
          secret,
          signOptions: { expiresIn: expiresIn as any},
        };
        
      },
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService, JwtModule, PassportModule],  
})
export class AuthModule {}
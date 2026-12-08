import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, ExtractJwt } from "passport-jwt";
import { UsersService } from "../users/users.service.js";


@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy){

    constructor(
            private configService: ConfigService,
            private userService: UsersService

        ){
        const secret = configService.get<string>('JWT_SECRET'); 

        if(!secret) {
            throw new Error('JWT_SECRET no está definido');
        }

        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: secret!,
        })
    }

    async validate(payload: { sub: string; email?: string }){

        const user = await this.userService.findOneById(payload.sub);
        
        if(!user){
            throw new UnauthorizedException('Usuario no encontrado');
        }
        return {
            userId: user.user_id,
            email: user.email,
            role: user.role,
        }

    }
}
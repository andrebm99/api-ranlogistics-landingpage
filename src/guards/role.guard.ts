import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorator/roles.decorator.js";
import { Role } from "../enums/role.emun.js";


@Injectable()
export class RolesGuards implements CanActivate{

    constructor(private reflector : Reflector){}

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if(!requiredRoles || requiredRoles.length === 0){
            return true;
        }

        const { user } = context.switchToHttp().getRequest();
        if(!user) return false;
        
        return requiredRoles.includes(user.role); 
    }

}
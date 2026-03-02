import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './util.guard';
import { APP_ROLES } from '../constant/models';


@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<APP_ROLES[]>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );

        // If no @Roles decorator → allow
        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest();
        const user = request['userInfo'];
        if (!user || !user.role_id) {
            throw new ForbiddenException('Unauthorized Permission denied');
        }

        if (!requiredRoles.includes(user.role_id)) {
            throw new ForbiddenException(`Sorry ${user.user_name}, Permission denied`);
        }

        return true;
    }
}

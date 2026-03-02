import {
    Injectable,
    CanActivate,
    ExecutionContext,
    UnauthorizedException,
    Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ALLOW_ALL_KEY } from './util.guard';
@Injectable()
export class AuthGuard implements CanActivate {
    private readonly logger = new Logger(AuthGuard.name);

    constructor(
        private reflector: Reflector,
        private jwtService: JwtService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<Request>();

        // 🔓 1. Check @AllowAll
        const allowAll = this.reflector.getAllAndOverride<boolean>(
            ALLOW_ALL_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (allowAll) {
            return true;
        }

        // 🔐 2. Extract JWT
        const token = this.extractTokenFromHeader(request);
        if (!token) {
            throw new UnauthorizedException('Missing auth token');
        }

        try {
            const payload = await this.jwtService.verifyAsync(token);

            // Attach user info to request
            request['userInfo'] = payload;

            return true;
        } catch (err) {
            this.logger.error('JWT verification failed', err);
            throw new UnauthorizedException('Invalid or expired token');
        }
    }

    private extractTokenFromHeader(request: Request): string | null {
        const authHeader = request.headers['authorization'];
        if (!authHeader) return null;

        const [type, token] = authHeader.split(' ');
        return type === 'Bearer' ? token : null;
    }
}

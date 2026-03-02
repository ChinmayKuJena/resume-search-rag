import { ExecutionContext, createParamDecorator } from '@nestjs/common';

/**
 * Custom decorator to retrieve the current user info from request.
 * Usage: @CurrentUser() user: IUserInfo
 */
export const CurrentUser = createParamDecorator(
    (data: string, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        if (request['userInfo']) {
            return request['userInfo'];
        }
        return null;
    },
);

export default CurrentUser;
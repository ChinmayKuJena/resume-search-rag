import { BadRequestException, Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { UsersModuleService } from '../services/users-module.service';
import { APP_ROLES, APP_TYPES } from 'src/core/constant/models';
import { AllowAll, Roles } from 'src/core/guard/util.guard';
import CurrentUser from 'src/core/helpers/current-user.decorator';

@Controller('admin')
export class AdminModuleController {
  constructor(private readonly usersModuleService: UsersModuleService) { }

  @Post('auth/login')
  @AllowAll()
  async login(@Body() payload: any): Promise<any> {
    return this.usersModuleService.login({ ...payload, type: APP_TYPES.ADMIN_PANEL });
  }

  @Patch('update/:user_id')
  @Roles(APP_ROLES.ADMIN)
  async updateUsers(
    @Body() body: any,
    @Param('user_id') userId: string,
    @CurrentUser() userInfo: any
  ): Promise<any> {
    const { payload } = body;
    return this.usersModuleService.manageUsers({ ...payload, user_id: userId }, userInfo);
  }
}

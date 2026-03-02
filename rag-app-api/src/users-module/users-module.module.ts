import { Module } from '@nestjs/common';
import { UsersModuleService } from './services/users-module.service';
import { UsersModuleController } from './controllers/users-module.controller';
import { AdminModuleController } from './controllers/admin-module.controller';

@Module({
  controllers: [UsersModuleController, AdminModuleController],
  providers: [UsersModuleService],
})
export class UsersModuleModule { }

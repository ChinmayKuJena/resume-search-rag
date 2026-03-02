import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { __ENTITIES } from './core/entities/all-entities';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { GlobalExceptionFilter } from './core/filters/global-exception.filter';
import { AuthGuard } from './core/guard/auth.guard';
import { UsersModuleModule } from './users-module/users-module.module';
import { MulterModule } from '@nestjs/platform-express';
import { JwtModule } from '@nestjs/jwt';
import { __AUTH_CONFIG } from './core/constant/models';
import { CoreModule } from './core/core.module';
import { ResumesModule } from './resumes/resumes.module';
import { RolesGuard } from './core/guard/roles.guard';
import { UploadModule } from './upload/upload.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'chiku09@',
      database: process.env.DB_NAME || 'rag_resume',
      entities: __ENTITIES,
      synchronize: false,
      logging: 'all'
    }),
    MulterModule.register({
      dest: './uploads',
    }),
    JwtModule.register({
      global: true,
      secret: __AUTH_CONFIG.secret,
      signOptions: {
        expiresIn: __AUTH_CONFIG.token_expire
      }
    }),
    CoreModule,
    UsersModuleModule,
    ResumesModule,
    UploadModule
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule { }

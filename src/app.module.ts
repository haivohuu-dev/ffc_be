import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from './common/config/config.module';
import { DatabaseModule } from './modules/database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AiModule } from './modules/ai/ai.module';
import { StorageModule } from './modules/storage/storage.module';
import { MailModule } from './modules/mail/mail.module';

@Module({
  imports: [ConfigModule, DatabaseModule, AuthModule, UsersModule, AiModule, StorageModule, MailModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

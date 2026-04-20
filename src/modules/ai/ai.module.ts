import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { GeminiAiService } from './gemini-ai.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  controllers: [AiController],
  providers: [GeminiAiService],
})
export class AiModule {}

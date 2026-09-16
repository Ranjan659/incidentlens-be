import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config:Record<string, unknown>)=>{
        const parsed = envSchema.safeParse(config);
        if(!parsed.success){
          console.error('❌ Invalid environment variables:');
          console.error(parsed.error.flatten().fieldErrors);
          throw new Error('Environment validation failed. Check your .env file.');
        }
        return parsed.data;
      }
    })
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

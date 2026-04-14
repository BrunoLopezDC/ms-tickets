import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Escuchando en el 3003 para los Tickets
  await app.listen(process.env.PORT ?? 3003);
}
bootstrap();
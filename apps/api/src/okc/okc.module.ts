import { Global, Module } from '@nestjs/common';
import { OkcController } from './okc.controller';
import { OkcService } from './okc.service';

@Global()
@Module({
  controllers: [OkcController],
  providers: [OkcService],
  exports: [OkcService],
})
export class OkcModule {}

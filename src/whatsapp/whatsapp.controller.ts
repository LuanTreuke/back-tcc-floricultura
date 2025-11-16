import { Controller, Post, Body, Get } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get('status')
  status() {
    return this.whatsappService.getStatus();
  }

  @Get('qr')
  qr() {
    return { qr: this.whatsappService.getQr() };
  }

  @Post('send-confirm')
  async sendConfirm(@Body('phone') phone: string, @Body('message') message?: string) {
    const res: any = await this.whatsappService.sendConfirmation(phone, message);
    // res can be either a whatsapp-web.js Message (with .id._serialized)
    // or a simple { ok: boolean } when using HTTP forwarding. Handle both.
    if (res && res.id) {
      return { ok: true, id: res.id._serialized || res.id };
    }
    if (res && typeof res.ok !== 'undefined') {
      return res;
    }
    return { ok: false };
  }
}

import { Injectable, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import axios from 'axios';
import { Client, LocalAuth, Message } from 'whatsapp-web.js';
import { VerificacaoService } from '../verificacao/verificacao.service';

/**
 * WhatsappService
 * - Provides two sending modes:
 *   1) HTTP forwarding to WHATSAPP_API_URL (if configured)
 *   2) Direct send via whatsapp-web.js client
 *
 * Also exposes helpers used by the controller: getStatus, getQr, sendConfirmation
 */
@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private apiUrl = process.env.WHATSAPP_API_URL || '';
  private apiToken = process.env.WHATSAPP_API_TOKEN || '';

  private client: Client | null = null;
  private ready = false;
  private lastQr: string | null = null;

  constructor(private readonly verificacaoService?: VerificacaoService) {
    // initialize whatsapp-web.js client if available
    try {
      this.client = new Client({
        authStrategy: new LocalAuth({ clientId: 'meu-bot' }),
        puppeteer: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      });

      this.client.on('qr', (qr) => {
        this.lastQr = qr;
        this.logger.log('WhatsappService: received QR');
      });

      this.client.on('ready', () => {
        this.ready = true;
        this.logger.log('WhatsappService: client ready');
      });

      this.client.on('auth_failure', (msg) => {
        this.logger.error('WhatsappService: auth failure ' + msg);
      });

      this.client.on('message', async (message: Message) => {
        try {
          if (!message || !message.body) return;
          const body = message.body.trim();
          const m = body.match(/\b(\d{6})\b/);
          if (m && m[1]) {
            const token = m[1];
            const from = message.from;
            this.logger.log('WhatsappService: received possible token ' + token + ' from ' + from);
            if (this.verificacaoService) {
              try {
                const res = await this.verificacaoService.consumeToken(token, from);
                this.logger.log('WhatsappService: token consumed result ' + JSON.stringify(res));
                await this.client!.sendMessage(from, '🌸 Seu telefone foi verificado com sucesso! retorne ao site para concluir o cadastro 🌸');
              } catch (e) {
                this.logger.warn('WhatsappService: token consume failed ' + (e && (e as any).message ? (e as any).message : e));
              }
            }
          }
        } catch (err) {
          this.logger.error('WhatsappService: error processing incoming message ' + err);
        }
      });

      this.client.initialize().catch((err) => {
        this.logger.error('WhatsappService: failed to initialize client ' + (err && (err as any).message ? (err as any).message : err));
      });
    } catch (err) {
      this.logger.warn('WhatsappService: whatsapp-web.js not available or failed to initialize: ' + err);
      this.client = null;
    }
  }

  getStatus() {
    return { ready: this.ready, hasHttpForward: !!this.apiUrl };
  }

  getQr() {
    return this.lastQr;
  }

  private formatToJid(phone: string) {
    if (!phone) throw new BadRequestException('phone is required');
    if (phone.includes('@')) return phone;
    const digits = phone.replace(/\D+/g, '');
    if (digits.length < 8) throw new BadRequestException('phone number too short');
    return `${digits}@c.us`;
  }

  /**
   * sendMessage: prefer HTTP forward if WHATSAPP_API_URL is configured
   * otherwise try to send via whatsapp-web.js client
   */
  async sendMessage(to: string, message: string): Promise<boolean> {
    if (!to) {
      this.logger.warn('sendMessage called without destination phone');
      return false;
    }

    if (this.apiUrl) {
      try {
        const payload = { to, message };
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (this.apiToken) headers['Authorization'] = `Bearer ${this.apiToken}`;
        const res = await axios.post(this.apiUrl, payload, { headers, timeout: 10000 });
        this.logger.log(`Whatsapp send to=${to} status=${res.status}`);
        return res.status >= 200 && res.status < 300;
      } catch (err) {
        this.logger.error('Failed sending whatsapp message via HTTP forward: ' + err);
        return false;
      }
    }

    // fallback to whatsapp-web.js client
    if (this.client && this.ready) {
      try {
        const jid = this.formatToJid(to);
        await this.client.sendMessage(jid, message);
        return true;
      } catch (err) {
        this.logger.error('Failed sending whatsapp message via client: ' + err);
        return false;
      }
    }

    this.logger.warn('No whatsapp delivery method available (no HTTP forward and client not ready)');
    return false;
  }

  /**
   * sendConfirmation: controller-level helper used to send a confirmation and return the raw client response when possible
   */
  async sendConfirmation(phone: string, message?: string) {
    const text = message || 'Recebemos o seu pedido!';

    // if HTTP forward is configured, use it and return a simple ok
    if (this.apiUrl) {
      const ok = await this.sendMessage(phone, text);
      return { ok };
    }

    if (!this.client) throw new InternalServerErrorException('Whatsapp client not initialized');
    const jid = this.formatToJid(phone);
    try {
      const res = await this.client.sendMessage(jid, text);
      return res;
    } catch (err) {
      this.logger.error('WhatsappService: sendConfirmation error ' + err);
      throw new InternalServerErrorException('Falha ao enviar mensagem via Whatsapp: ' + (err && (err as any).message ? (err as any).message : String(err)));
    }
  }
}

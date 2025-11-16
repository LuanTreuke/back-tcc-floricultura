const { Client, LocalAuth } = require('whatsapp-web.js');

const client = new Client({
  authStrategy: new LocalAuth({ clientId: "meu-bot" }), // pasta de sessão: .wwebjs_auth/meu-bot
  puppeteer: { headless: false } // no início prefira false para ver o navegador
});

client.on('qr', qr => {
  console.log('QR CODE recebido - escaneie no WhatsApp Business app');
  // opcional: exibrir com qrcode-terminal
  //const qrcode = require('qrcode-terminal'); qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
  console.log('CLIENTE PRONTO');
  // envia mensagem de teste (substitua pelo número desejado, inclua @c.us)
  try {
    const to = '554288338339@c.us';
    const res = await client.sendMessage(to, 'bot conectado!');
    console.log('Mensagem de teste enviada, id:', res && res.id ? res.id._serialized : res);
  } catch (err) {
    console.error('Falha ao enviar mensagem de teste:', err && err.message ? err.message : err);
  }

  try {
    const sent = await client.sendMessage(to, 'Teste diagnóstico — ignorar');
    console.log('sendMessage response id:', sent && sent.id ? sent.id._serialized : sent);

    const recent = await chat.fetchMessages({ limit: 5 });
    console.log('Últimas mensagens do chat (resumo):');
    recent.forEach(m => console.log(m.id._serialized, m.from, m.to, m.body));
  } catch (err) {
    console.error('Erro ao enviar/inspecionar:', err && err.message ? err.message : err);
  }
});

client.initialize();
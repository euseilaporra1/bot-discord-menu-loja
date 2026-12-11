/**
 * ============================================================
 *  BOT DISCORD — MENU + LOJA DE PONTOS
 * ============================================================
 *  O que ele faz:
 *  • /menu        → posta o MENU do bot com botões:
 *                   [ Link Server Pv ] [ Link Saint Hub ]
 *                   [ 🛒 Loja ] [ ⭐ Meus Pontos ] [ 🏆 Ranking ]
 *  • /loja        → loja onde dá pra comprar CARGOS com pontos
 *  • /ver         → ver seus pontos (ou os de outra pessoa)
 *  • /ranking     → top 10 de pontos do servidor
 *  • /anuncio     → (só admin) posta um ANÚNCIO em embed num
 *                   canal: /anuncio titulo:"..." texto:"..."
 *                   [canal:#canal] [cor:azul] [imagem:URL]
 *                   Sem canal, usa o canal padrão de anúncios
 *                   (definido em /configurar canal-anuncios)
 *                   ou o canal onde o comando foi usado.
 *  • /configurar  → (só admin) trocar os links dos botões,
 *                   adicionar/remover cargos da loja e definir
 *                   o canal padrão de anúncios, SEM precisar
 *                   mexer no código
 *  • /dar-pontos e /remover-pontos → (só admin) ajustar pontos
 *
 *  PONTOS: cada mensagem enviada nos chats do servidor vale
 *  pontos (padrão: 1 ponto, com espera de 60s entre um ganho
 *  e outro — isso evita farm por spam). Tudo fica salvo no
 *  arquivo dados.json, que o bot cria sozinho.
 *
 * ------------------------------------------------------------
 *  PASSO A PASSO PARA LIGAR O BOT
 * ------------------------------------------------------------
 *  1) Instale o Node.js (versão 18 ou maior): nodejs.org
 *  2) Coloque ESTE arquivo na mesma pasta do package.json
 *     que veio junto e, nessa pasta, rode no terminal:
 *        npm install
 *     (o package.json já traz o discord.js v14 e o comando
 *      de início "npm start" usado pelas hospedagens)
 *  3) Crie o bot em: discord.com/developers/applications
 *     • New Application → dê um nome → menu "Bot" → Reset
 *       Token → copie o TOKEN (é a senha do bot:
 *       NUNCA compartilhe esse token com ninguém!)
 *     • No menu "Bot", ligue as opções:
 *         SERVER MEMBERS INTENT
 *         MESSAGE CONTENT INTENT
 *  4) Convide o bot pro seu servidor: menu "OAuth2" →
 *     "URL Generator" → marque [bot] e [applications.commands]
 *     → nas permissões marque: View Channel, Send Messages,
 *       Embed Links, Read Message History, Manage Roles
 *     → abra o link gerado e escolha seu servidor.
 *     IMPORTANTE: no seu servidor, arraste o cargo do BOT
 *     para ACIMA dos cargos que ele vende na loja
 *     (Config. do servidor → Cargos), senão ele não consegue
 *     entregar o cargo comprado.
 *  5) Coloque o token: crie na mesma pasta um arquivo
 *     chamado  .env  com esta linha dentro:
 *        TOKEN_BOT=cole_seu_token_aqui
 *     Use o arquivo .env.example que veio junto como modelo.
 *     NUNCA cole o token dentro do código nem compartilhe.
 *  6) Ligue o bot no seu PC:
 *        npm start
 *     (é o mesmo que: node bot-discord-menu-loja.js)
 *  7) No Discord, rode /configurar para trocar os links,
 *     montar a loja e definir o canal de anúncios, rode
 *     /menu no canal onde quer o menu fixo e use /anuncio
 *     para postar anúncios.
 *
 * ------------------------------------------------------------
 *  HOSPEDAGEM GRÁTIS 24H (bot online com o PC desligado)
 * ------------------------------------------------------------
 *  Este bot já está pronto pra hospedar: ele lê o token da
 *  variável de ambiente TOKEN_BOT e usa o "npm start" do
 *  package.json. O passo a passo completo está no arquivo
 *  GUIA-HOSPEDAGEM.md que veio junto (Railway).
 *  Resumo: suba esta pasta (bot + package.json) pro Railway,
 *  crie a variável TOKEN_BOT nas configurações do serviço
 *  com o seu token (só lá, nunca no código) e dê Deploy.
 *  Se a hospedagem der uma porta (variável PORT), o bot abre
 *  uma paginazinha "online" sozinho pra ela não desligar
 *  o serviço — você não precisa fazer nada.
 *  AVISO: em hospedagem grátis sem disco fixo, os arquivos
 *  dados.json e config.json podem ZERAR a cada novo deploy.
 *  Veja a seção "Sobre os pontos e a configuração" do guia.
 * ============================================================
 */

'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require('discord.js');

// ---------- TOKEN (senha do bot) ----------
// Lê do arquivo .env se existir; senão, da variável TOKEN abaixo.
function lerTokenDoEnv() {
  try {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
      const linha = fs.readFileSync(envPath, 'utf8')
        .split('\n').find((l) => l.trim().startsWith('TOKEN_BOT='));
      if (linha) return linha.split('=').slice(1).join('=').trim();
    }
  } catch { /* ignora e tenta o próximo jeito */ }
  return '';
}
const TOKEN = process.env.TOKEN_BOT || lerTokenDoEnv() || '';
// ^ Se preferir, cole o token entre as aspas acima — mas NUNCA
//   compartilhe o arquivo depois de colar o token nele.

// ============================================================
//  CONFIGURAÇÃO — dá pra editar aqui OU com /configurar
//  dentro do Discord (o comando salva neste mesmo arquivo
//  config.json, que o bot cria na primeira vez que ligar)
// ============================================================
const ARQ_CONFIG = path.join(__dirname, 'config.json');
const ARQ_DADOS = path.join(__dirname, 'dados.json');

const CONFIG_PADRAO = {
  // Links dos botões do menu — TROQUE pelos seus links reais:
  linkServerPv: 'https://example.com/trocar-link-server-pv',
  linkSaintHub: 'https://example.com/trocar-link-saint-hub',
  // Textos do menu:
  tituloMenu: '🎮 Menu Principal',
  descricaoMenu:
    'Use os botões abaixo para acessar nossos links e a loja!\n\n' +
    '💬 Envie mensagens nos chats para ganhar **pontos**.\n' +
    '🛒 Troque seus pontos por **cargos** na loja com `/loja`.\n' +
    '⭐ Veja seu saldo a qualquer hora com `/ver`.',
  cor: '#5865F2',
  // Sistema de pontos:
  pontosPorMensagem: 1,   // quantos pontos vale cada mensagem
  cooldownSegundos: 60,   // espera mínima entre um ganho e outro
  // Canal padrão dos anúncios: usado pelo /anuncio quando a
  // opção "canal" não é preenchida. Vazio = canal atual.
  // Jeito fácil: /configurar canal-anuncios no Discord.
  canalAnunciosId: '',
  // Loja: cargos à venda. "cargoId" é o ID do cargo no Discord.
  // Jeito fácil: use /configurar loja-adicionar-cargo no Discord
  // e escolha o cargo da lista — o ID é preenchido sozinho.
  loja: [
    { nome: 'VIP', cargoId: '', preco: 100 },
    { nome: 'Lendário', cargoId: '', preco: 500 },
  ],
};

function carregarJSON(arquivo, padrao) {
  try {
    if (fs.existsSync(arquivo)) {
      return { ...padrao, ...JSON.parse(fs.readFileSync(arquivo, 'utf8')) };
    }
  } catch (e) {
    console.error(`⚠️ Erro lendo ${path.basename(arquivo)}:`, e.message);
  }
  return JSON.parse(JSON.stringify(padrao));
}
function salvarJSON(arquivo, conteudo) {
  try {
    fs.writeFileSync(arquivo, JSON.stringify(conteudo, null, 2), 'utf8');
  } catch (e) {
    console.error(`⚠️ Erro salvando ${path.basename(arquivo)}:`, e.message);
  }
}

let config = carregarJSON(ARQ_CONFIG, CONFIG_PADRAO);
if (!fs.existsSync(ARQ_CONFIG)) salvarJSON(ARQ_CONFIG, config);

// dados.json = { usuarios: { "idDoUsuario": { pontos, mensagens, compras: [] } } }
let dados = carregarJSON(ARQ_DADOS, { usuarios: {} });
if (!dados.usuarios) dados.usuarios = {};
const salvarDados = () => salvarJSON(ARQ_DADOS, dados);
const salvarConfig = () => salvarJSON(ARQ_CONFIG, config);

function pegarUsuario(id) {
  if (!dados.usuarios[id]) {
    dados.usuarios[id] = { pontos: 0, mensagens: 0, compras: [] };
  }
  return dados.usuarios[id];
}
function linkValido(link) {
  return typeof link === 'string' && /^https:\/\/.+/i.test(link.trim());
}

// ============================================================
//  MONTAGEM DAS TELAS (menu, loja, pontos, ranking)
// ============================================================
function embedMenu() {
  return new EmbedBuilder()
    .setTitle(config.tituloMenu)
    .setDescription(config.descricaoMenu)
    .setColor(config.cor || '#5865F2')
    .setFooter({ text: 'Envie mensagens, junte pontos e troque por cargos na loja!' });
}

function botoesMenu() {
  const linhaLinks = new ActionRowBuilder();
  // Botões de LINK só funcionam com link https:// válido.
  if (linkValido(config.linkServerPv)) {
    linhaLinks.addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel('🔗 Server Pv')
        .setURL(config.linkServerPv.trim())
    );
  }
  if (linkValido(config.linkSaintHub)) {
    linhaLinks.addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel('🔗 Saint Hub')
        .setURL(config.linkSaintHub.trim())
    );
  }
  const linhaAcoes = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('menu_loja')
      .setStyle(ButtonStyle.Success)
      .setLabel('🛒 Loja'),
    new ButtonBuilder()
      .setCustomId('menu_pontos')
      .setStyle(ButtonStyle.Primary)
      .setLabel('⭐ Meus Pontos'),
    new ButtonBuilder()
      .setCustomId('menu_ranking')
      .setStyle(ButtonStyle.Secondary)
      .setLabel('🏆 Ranking')
  );
  const linhas = [];
  if (linhaLinks.components.length > 0) linhas.push(linhaLinks);
  linhas.push(linhaAcoes);
  return linhas;
}

function embedLoja(saldo) {
  const embed = new EmbedBuilder()
    .setTitle('🛒 Loja de Cargos')
    .setColor(config.cor || '#5865F2')
    .setFooter({ text: 'Escolha um item no menu abaixo para comprar na hora.' });
  if (typeof saldo === 'number') {
    embed.setDescription(`Seu saldo: **${saldo} pontos** ⭐`);
  }
  if (!config.loja || config.loja.length === 0) {
    embed.addFields({ name: 'Loja vazia', value: 'Nenhum cargo à venda ainda. Um admin pode adicionar com `/configurar loja-adicionar-cargo`.' });
    return { embed, menu: null };
  }
  config.loja.forEach((item, i) => {
    const status = item.cargoId ? '' : ' *(cargo ainda não ligado — avise um admin)*';
    embed.addFields({
      name: `${i + 1}. ${item.nome} — ${item.preco} pontos`,
      value: `Cargo entregue na hora após a compra.${status}`,
    });
  });
  const menu = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('loja_comprar')
      .setPlaceholder('Escolha um cargo para comprar...')
      .addOptions(
        config.loja.map((item, i) => ({
          label: `${item.nome} — ${item.preco} pontos`,
          value: String(i),
        }))
      )
  );
  return { embed, menu };
}

function embedPontos(usuarioDiscord, registro) {
  const compras = registro.compras && registro.compras.length > 0
    ? registro.compras.join(', ')
    : 'nenhuma ainda — dá uma olhada na `/loja`!';
  return new EmbedBuilder()
    .setTitle(`⭐ Pontos de ${usuarioDiscord.username}`)
    .setColor(config.cor || '#5865F2')
    .setThumbnail(usuarioDiscord.displayAvatarURL())
    .addFields(
      { name: 'Saldo atual', value: `**${registro.pontos} pontos**`, inline: true },
      { name: 'Mensagens premiadas', value: `${registro.mensagens}`, inline: true },
      { name: 'Compras na loja', value: compras }
    );
}

function embedRanking(guild) {
  const lista = Object.entries(dados.usuarios)
    .map(([id, u]) => ({ id, pontos: u.pontos || 0 }))
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 10);
  const medalhas = ['🥇', '🥈', '🥉'];
  const texto = lista.length === 0
    ? 'Ninguém ganhou pontos ainda. Envie uma mensagem em qualquer chat!'
    : lista.map((u, i) => {
        const membro = guild.members.cache.get(u.id);
        const nome = membro ? membro.user.username : 'usuário';
        return `${medalhas[i] || `**${i + 1}.**`} ${nome} — **${u.pontos} pontos**`;
      }).join('\n');
  return new EmbedBuilder()
    .setTitle('🏆 Ranking de Pontos')
    .setDescription(texto)
    .setColor(config.cor || '#5865F2');
}

// Cores prontas do /anuncio (valor da opção -> cor do embed)
const CORES_ANUNCIO = {
  padrao: null, // usa a cor configurada do bot (config.cor)
  azul: '#5865F2',
  verde: '#57F287',
  vermelho: '#ED4245',
  amarelo: '#FEE75C',
  roxo: '#9B59B6',
  laranja: '#E67E22',
  rosa: '#EB459E',
};

function imagemValida(url) {
  if (!url) return false;
  try {
    const u = new URL(String(url).trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch { return false; }
}

function embedAnuncio({ titulo, texto, cor, imagem, autor, botUser }) {
  const corFinal = (cor && CORES_ANUNCIO[cor]) || config.cor || '#5865F2';
  const embed = new EmbedBuilder()
    .setTitle(titulo)
    .setDescription(texto)
    .setColor(corFinal)
    .setTimestamp()
    .setFooter({
      text: autor ? `Anúncio de ${autor.username}` : 'Anúncio',
      iconURL: autor ? autor.displayAvatarURL() : undefined,
    });
  if (botUser) {
    embed.setAuthor({
      name: botUser.username,
      iconURL: botUser.displayAvatarURL(),
    });
  }
  if (imagemValida(imagem)) embed.setImage(String(imagem).trim());
  return embed;
}

// ============================================================
//  COMANDOS DE BARRA ( / )
// ============================================================
const comandos = [
  new SlashCommandBuilder()
    .setName('menu')
    .setDescription('Posta o menu do bot com os botões de links e loja (admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName('loja')
    .setDescription('Abre a loja: compre cargos com seus pontos'),

  new SlashCommandBuilder()
    .setName('ver')
    .setDescription('Vê seus pontos (ou os pontos de outra pessoa)')
    .addUserOption((o) =>
      o.setName('usuario').setDescription('De quem ver os pontos (vazio = você)').setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName('anuncio')
    .setDescription('Posta um anúncio em embed em um canal (só admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o.setName('titulo').setDescription('Título do anúncio').setRequired(true).setMaxLength(256))
    .addStringOption((o) =>
      o.setName('texto').setDescription('Texto principal do anúncio').setRequired(true).setMaxLength(4000))
    .addChannelOption((o) =>
      o.setName('canal').setDescription('Canal onde anunciar (vazio = canal padrão ou canal atual)').setRequired(false)
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))
    .addStringOption((o) =>
      o.setName('cor').setDescription('Cor do anúncio (vazio = cor padrão do bot)').setRequired(false)
        .addChoices(
          { name: 'Padrão do bot', value: 'padrao' },
          { name: 'Azul', value: 'azul' },
          { name: 'Verde', value: 'verde' },
          { name: 'Vermelho', value: 'vermelho' },
          { name: 'Amarelo', value: 'amarelo' },
          { name: 'Roxo', value: 'roxo' },
          { name: 'Laranja', value: 'laranja' },
          { name: 'Rosa', value: 'rosa' }
        ))
    .addStringOption((o) =>
      o.setName('imagem').setDescription('URL de uma imagem para o anúncio (https://...)').setRequired(false)),

  new SlashCommandBuilder()
    .setName('ranking')
    .setDescription('Mostra o top 10 de pontos do servidor'),

  new SlashCommandBuilder()
    .setName('configurar')
    .setDescription('Configurações do bot (só admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s.setName('ver')
        .setDescription('Mostra a configuração atual (links e loja)'))
    .addSubcommand((s) =>
      s.setName('link-server-pv')
        .setDescription('Troca o link do botão Server Pv do menu')
        .addStringOption((o) =>
          o.setName('link').setDescription('Novo link (precisa começar com https://)').setRequired(true)))
    .addSubcommand((s) =>
      s.setName('link-saint-hub')
        .setDescription('Troca o link do botão Saint Hub do menu')
        .addStringOption((o) =>
          o.setName('link').setDescription('Novo link (precisa começar com https://)').setRequired(true)))
    .addSubcommand((s) =>
      s.setName('loja-adicionar-cargo')
        .setDescription('Coloca um cargo à venda na loja')
        .addRoleOption((o) =>
          o.setName('cargo').setDescription('Cargo que o comprador vai receber').setRequired(true))
        .addIntegerOption((o) =>
          o.setName('preco').setDescription('Preço em pontos').setRequired(true).setMinValue(1))
        .addStringOption((o) =>
          o.setName('nome').setDescription('Nome na loja (vazio = nome do cargo)').setRequired(false)))
    .addSubcommand((s) =>
      s.setName('loja-remover-cargo')
        .setDescription('Tira um cargo da loja')
        .addStringOption((o) =>
          o.setName('nome').setDescription('Nome do item na loja, igual aparece no /loja').setRequired(true)))
    .addSubcommand((s) =>
      s.setName('canal-anuncios')
        .setDescription('Define o canal padrão dos anúncios do /anuncio')
        .addChannelOption((o) =>
          o.setName('canal').setDescription('Canal padrão de anúncios').setRequired(true)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))),

  new SlashCommandBuilder()
    .setName('dar-pontos')
    .setDescription('Dá pontos para um usuário (só admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((o) =>
      o.setName('usuario').setDescription('Quem vai receber').setRequired(true))
    .addIntegerOption((o) =>
      o.setName('quantidade').setDescription('Quantos pontos').setRequired(true).setMinValue(1)),

  new SlashCommandBuilder()
    .setName('remover-pontos')
    .setDescription('Tira pontos de um usuário (só admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((o) =>
      o.setName('usuario').setDescription('De quem tirar').setRequired(true))
    .addIntegerOption((o) =>
      o.setName('quantidade').setDescription('Quantos pontos').setRequired(true).setMinValue(1)),
];

// ============================================================
//  O BOT
// ============================================================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once('ready', async () => {
  console.log(`✅ Bot ligado como ${client.user.tag}`);
  try {
    await client.application.commands.set(comandos.map((c) => c.toJSON()));
    console.log('✅ Comandos registrados: /menu /loja /ver /ranking /anuncio /configurar /dar-pontos /remover-pontos');
  } catch (e) {
    console.error('⚠️ Não consegui registrar os comandos:', e.message);
  }
  console.log('💡 Rode /menu no canal que você quer deixar o menu fixo.');
});

// ---------- PONTOS POR MENSAGEM ----------
const ultimoGanho = new Map(); // id do usuário -> quando ganhou por último

client.on('messageCreate', (message) => {
  if (message.author.bot) return;          // bot não ganha ponto
  if (!message.guild) return;              // DM não conta
  if (!message.content || message.content.trim().length < 2) return;

  const agora = Date.now();
  const esperaMs = Math.max(0, Number(config.cooldownSegundos) || 0) * 1000;
  const ultimo = ultimoGanho.get(message.author.id) || 0;
  if (agora - ultimo < esperaMs) return;   // anti-spam / anti-farm

  ultimoGanho.set(message.author.id, agora);
  const registro = pegarUsuario(message.author.id);
  registro.pontos += Math.max(1, Number(config.pontosPorMensagem) || 1);
  registro.mensagens += 1;
  salvarDados();
});

// ---------- COMPRA NA LOJA ----------
async function comprarItem(interaction, indice) {
  const item = (config.loja || [])[indice];
  if (!item) {
    return interaction.reply({ content: '❌ Esse item não existe mais na loja.', ephemeral: true });
  }
  const registro = pegarUsuario(interaction.user.id);
  if (registro.pontos < item.preco) {
    return interaction.reply({
      content: `❌ Pontos insuficientes! **${item.nome}** custa **${item.preco} pontos** e você tem **${registro.pontos}**. Continue enviando mensagens nos chats para juntar mais!`,
      ephemeral: true,
    });
  }
  if (!item.cargoId) {
    return interaction.reply({
      content: '⚠️ Esse item ainda não foi ligado a um cargo de verdade. Um admin precisa configurá-lo com `/configurar loja-adicionar-cargo`. Nenhum ponto foi gasto.',
      ephemeral: true,
    });
  }
  const cargo = interaction.guild.roles.cache.get(item.cargoId);
  if (!cargo) {
    return interaction.reply({
      content: '⚠️ O cargo desse item não existe mais no servidor. Avise um admin. Nenhum ponto foi gasto.',
      ephemeral: true,
    });
  }
  const membro = interaction.member;
  if (membro.roles.cache.has(cargo.id)) {
    return interaction.reply({
      content: `ℹ️ Você já tem o cargo **${cargo.name}**! Nenhum ponto foi gasto.`,
      ephemeral: true,
    });
  }
  try {
    await membro.roles.add(cargo);
  } catch {
    return interaction.reply({
      content: '⚠️ Não consegui entregar o cargo. O cargo do BOT precisa estar ACIMA desse cargo na lista (Config. do servidor → Cargos) e o bot precisa da permissão Gerenciar Cargos. Nenhum ponto foi gasto.',
      ephemeral: true,
    });
  }
  registro.pontos -= item.preco;
  registro.compras.push(item.nome);
  salvarDados();
  return interaction.reply({
    content: `🎉 Compra feita! Você comprou **${item.nome}** por **${item.preco} pontos** e já recebeu o cargo ${cargo}. Saldo restante: **${registro.pontos} pontos**.`,
    ephemeral: true,
  });
}

// ---------- INTERAÇÕES (comandos, botões e menu da loja) ----------
client.on('interactionCreate', async (interaction) => {
  try {
    // Botões do menu
    if (interaction.isButton()) {
      if (interaction.customId === 'menu_loja') {
        const registro = pegarUsuario(interaction.user.id);
        const { embed, menu } = embedLoja(registro.pontos);
        return interaction.reply({ embeds: [embed], components: menu ? [menu] : [], ephemeral: true });
      }
      if (interaction.customId === 'menu_pontos') {
        const registro = pegarUsuario(interaction.user.id);
        return interaction.reply({ embeds: [embedPontos(interaction.user, registro)], ephemeral: true });
      }
      if (interaction.customId === 'menu_ranking') {
        return interaction.reply({ embeds: [embedRanking(interaction.guild)], ephemeral: true });
      }
      return;
    }

    // Seleção de item na loja = compra
    if (interaction.isStringSelectMenu() && interaction.customId === 'loja_comprar') {
      return comprarItem(interaction, Number(interaction.values[0]));
    }

    if (!interaction.isChatInputCommand()) return;

    // ----- /menu -----
    if (interaction.commandName === 'menu') {
      await interaction.reply({ embeds: [embedMenu()], components: botoesMenu() });
      return;
    }

    // ----- /loja -----
    if (interaction.commandName === 'loja') {
      const registro = pegarUsuario(interaction.user.id);
      const { embed, menu } = embedLoja(registro.pontos);
      return interaction.reply({ embeds: [embed], components: menu ? [menu] : [], ephemeral: true });
    }

    // ----- /ver -----
    if (interaction.commandName === 'ver') {
      const alvo = interaction.options.getUser('usuario') || interaction.user;
      const registro = pegarUsuario(alvo.id);
      return interaction.reply({ embeds: [embedPontos(alvo, registro)], ephemeral: alvo.id !== interaction.user.id ? false : true });
    }

    // ----- /anuncio -----
    if (interaction.commandName === 'anuncio') {
      const titulo = interaction.options.getString('titulo').trim();
      const texto = interaction.options.getString('texto').trim();
      const canalOpcao = interaction.options.getChannel('canal');
      const cor = interaction.options.getString('cor') || 'padrao';
      const imagem = interaction.options.getString('imagem');

      if (!titulo || !texto) {
        return interaction.reply({ content: '❌ Título e texto são obrigatórios.', ephemeral: true });
      }
      if (imagem && !imagemValida(imagem)) {
        return interaction.reply({
          content: '❌ Imagem inválida! Use uma URL completa começando com `https://` (ou remova a opção imagem). Nenhum anúncio foi postado.',
          ephemeral: true,
        });
      }

      // Canal: opção do comando > canal padrão configurado > canal atual
      let canalDestino = canalOpcao || null;
      if (!canalDestino && config.canalAnunciosId) {
        canalDestino = interaction.guild.channels.cache.get(config.canalAnunciosId) || null;
      }
      if (!canalDestino) canalDestino = interaction.channel;

      if (!canalDestino || typeof canalDestino.send !== 'function' || !canalDestino.isTextBased()) {
        return interaction.reply({
          content: '❌ Não achei um canal de texto válido para anunciar. Escolha um canal na opção `canal` do comando.',
          ephemeral: true,
        });
      }

      const perms = canalDestino.permissionsFor
        ? canalDestino.permissionsFor(interaction.guild.members.me)
        : null;
      if (perms && (!perms.has(PermissionFlagsBits.SendMessages) || !perms.has(PermissionFlagsBits.EmbedLinks))) {
        return interaction.reply({
          content: `❌ Não tenho permissão para enviar mensagens/incorporações em ${canalDestino}. Libere "Enviar Mensagens" e "Inserir Links" para o cargo do bot nesse canal.`,
          ephemeral: true,
        });
      }

      const embed = embedAnuncio({
        titulo, texto, cor, imagem,
        autor: interaction.user,
        botUser: client.user,
      });
      let postado;
      try {
        postado = await canalDestino.send({ embeds: [embed] });
      } catch {
        return interaction.reply({
          content: `❌ Não consegui postar em ${canalDestino}. Confira as permissões do bot nesse canal e tente de novo.`,
          ephemeral: true,
        });
      }
      return interaction.reply({
        content: `✅ Anúncio **"${titulo}"** postado em ${canalDestino}! Ver: ${postado.url}`,
        ephemeral: true,
      });
    }

    // ----- /ranking -----
    if (interaction.commandName === 'ranking') {
      return interaction.reply({ embeds: [embedRanking(interaction.guild)] });
    }

    // ----- /dar-pontos e /remover-pontos -----
    if (interaction.commandName === 'dar-pontos' || interaction.commandName === 'remover-pontos') {
      const alvo = interaction.options.getUser('usuario');
      const qtd = interaction.options.getInteger('quantidade');
      const registro = pegarUsuario(alvo.id);
      if (interaction.commandName === 'dar-pontos') {
        registro.pontos += qtd;
        salvarDados();
        return interaction.reply(`✅ Dei **${qtd} pontos** para ${alvo}. Saldo dele agora: **${registro.pontos} pontos**.`);
      }
      registro.pontos = Math.max(0, registro.pontos - qtd);
      salvarDados();
      return interaction.reply(`✅ Tirei **${qtd} pontos** de ${alvo}. Saldo dele agora: **${registro.pontos} pontos**.`);
    }

    // ----- /configurar -----
    if (interaction.commandName === 'configurar') {
      const sub = interaction.options.getSubcommand();

      if (sub === 'ver') {
        const itensLoja = (config.loja || []).length === 0
          ? 'nenhum'
          : config.loja.map((i) => `${i.nome} (${i.preco} pts)`).join(', ');
        const canalAnunciosTxt = config.canalAnunciosId
          ? `<#${config.canalAnunciosId}>`
          : 'nenhum (o /anuncio usa o canal atual)';
        return interaction.reply({
          content:
            `⚙️ **Configuração atual**\n` +
            `• Link Server Pv: ${config.linkServerPv}\n` +
            `• Link Saint Hub: ${config.linkSaintHub}\n` +
            `• Pontos por mensagem: ${config.pontosPorMensagem} (espera de ${config.cooldownSegundos}s)\n` +
            `• Canal padrão de anúncios: ${canalAnunciosTxt}\n` +
            `• Itens na loja: ${itensLoja}`,
          ephemeral: true,
        });
      }

      if (sub === 'link-server-pv' || sub === 'link-saint-hub') {
        const link = interaction.options.getString('link').trim();
        if (!linkValido(link)) {
          return interaction.reply({ content: '❌ Link inválido! Ele precisa começar com `https://`', ephemeral: true });
        }
        if (sub === 'link-server-pv') config.linkServerPv = link;
        else config.linkSaintHub = link;
        salvarConfig();
        return interaction.reply({
          content: `✅ Link atualizado para: ${link}\n💡 Se o menu já estiver postado, rode \`/menu\` de novo no canal para atualizar os botões.`,
          ephemeral: true,
        });
      }

      if (sub === 'loja-adicionar-cargo') {
        const cargo = interaction.options.getRole('cargo');
        const preco = interaction.options.getInteger('preco');
        const nome = interaction.options.getString('nome') || cargo.name;
        config.loja = (config.loja || []).filter((i) => i.cargoId !== cargo.id);
        config.loja.push({ nome, cargoId: cargo.id, preco });
        salvarConfig();
        return interaction.reply({
          content: `✅ **${nome}** entrou na loja por **${preco} pontos** (cargo: ${cargo}).`,
          ephemeral: true,
        });
      }

      if (sub === 'canal-anuncios') {
        const canal = interaction.options.getChannel('canal');
        if (!canal || typeof canal.send !== 'function') {
          return interaction.reply({ content: '❌ Escolha um canal de texto válido.', ephemeral: true });
        }
        config.canalAnunciosId = canal.id;
        salvarConfig();
        return interaction.reply({
          content: `✅ Canal padrão de anúncios definido para ${canal}. Agora o \`/anuncio\` sem a opção canal vai postar lá.`,
          ephemeral: true,
        });
      }

      if (sub === 'loja-remover-cargo') {
        const nome = interaction.options.getString('nome');
        const antes = (config.loja || []).length;
        config.loja = (config.loja || []).filter(
          (i) => i.nome.toLowerCase() !== nome.toLowerCase()
        );
        salvarConfig();
        if (config.loja.length === antes) {
          return interaction.reply({ content: `❌ Não achei nenhum item chamado **${nome}** na loja. Veja os nomes com \`/configurar ver\`.`, ephemeral: true });
        }
        return interaction.reply({ content: `✅ **${nome}** foi removido da loja.`, ephemeral: true });
      }
    }
  } catch (e) {
    console.error('Erro numa interação:', e);
    const aviso = { content: '❌ Deu um erro aqui. Tente de novo em alguns segundos.', ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      interaction.followUp(aviso).catch(() => {});
    } else if (interaction.isRepliable()) {
      interaction.reply(aviso).catch(() => {});
    }
  }
});

// ---------- KEEP-ALIVE (só na hospedagem) ----------
// Algumas hospedagens grátis (Render e parecidas) exigem que
// o serviço abra uma porta HTTP, senão elas desligam o bot.
// Se existir a variável PORT, abrimos uma paginazinha simples
// dizendo que o bot está online. No seu PC (sem PORT) nada
// muda: nenhum servidor é aberto.
if (process.env.PORT) {
  const porta = Number(process.env.PORT) || 3000;
  http
    .createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bot Discord online ✅');
    })
    .listen(porta, () => console.log(`🌐 Keep-alive ouvindo na porta ${porta}`));
}

// ---------- LIGAR ----------
if (!TOKEN) {
  console.error('❌ TOKEN não encontrado!');
  console.error('   No PC: crie um arquivo .env na mesma pasta deste bot com a linha:');
  console.error('   TOKEN_BOT=MTU4MDc2MjI0NjA5MzQ3NTg1Mw.Goc6us.ZRaO7J40p7aoCvyyHlltxc9RcYxcaOYFIvGToY');
  console.error('   Na hospedagem: crie a variável de ambiente TOKEN_BOT nas');
  console.error('   configurações do serviço (veja o GUIA-HOSPEDAGEM.md).');
  console.error('   O token fica em discord.com/developers/applications → seu app → Bot.');
  process.exit(1);
}
client.login(TOKEN).catch((e) => {
  console.error('❌ Não consegui ligar o bot. Confira se o token está certo. Detalhe:', e.message);
  process.exit(1);
});

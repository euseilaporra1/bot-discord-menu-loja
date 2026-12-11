# Guia de Hospedagem Grátis — Bot Discord 24h

Com este guia seu bot fica online 24 horas, mesmo com seu PC desligado.
Você **não** precisa deixar o PC ligado nem o PowerShell aberto.

## Arquivos que você tem

Na mesma pasta precisam estar juntos:

- `bot-discord-menu-loja.js` — o código do bot
- `package.json` — diz pra hospedagem como instalar e ligar o bot (`npm start`)
- `.env.example` — modelo do arquivo de token (só pra rodar no PC)
- Este guia: `GUIA-HOSPEDAGEM.md`

Na hospedagem você **não** sobe o arquivo `.env`. O token vai numa
configuração chamada **variável de ambiente**, direto no site da hospedagem.

---

## Antes de hospedar: confira no Discord

Entre em discord.com/developers/applications, abra seu aplicativo:

1. Aba **Bot**:
   - **Public Bot**: DESLIGADO (assim o bot fica privado, só você adiciona)
   - **Requires OAuth2 Code Grant**: DESLIGADO (se ficar ligado dá o erro
     "Integration requires code grant")
   - Ligue **Server Members Intent** e **Message Content Intent**
2. O bot já precisa estar adicionado no seu servidor (link de convite
   com os escopos `bot` + `applications.commands`).
3. No seu servidor, em Configurações → Cargos, o cargo do bot precisa
   ficar **acima** dos cargos vendidos na loja, senão ele não entrega.

> ⚠️ **Segurança:** o token é a senha do bot. Nunca cole o token no
> código, nunca mande em chat, print ou vídeo. Se ele vazar, volte na
> aba Bot e clique em **Reset Token** pra gerar um novo.

---

## Passo a passo no Railway (recomendado)

O Railway tem plano grátis com crédito inicial e roda bot de Discord
como um serviço comum, sem precisar de site. Planos e limites podem
mudar — confira na hora de criar a conta.

1. Crie uma conta em **railway.app** (dá pra entrar com GitHub).
2. Clique em **New Project** → **Deploy from GitHub repo** se você
   subiu a pasta pro GitHub, **ou** use **Empty Project** e depois
   adicione o código conforme o Railway indicar.
   - Jeito mais simples pra iniciante: crie um repositório no GitHub,
     suba **só** `bot-discord-menu-loja.js` e `package.json`
     (NÃO suba o `.env` — o arquivo `.gitignore` que veio junto já
     bloqueia ele), e conecte esse repositório no Railway.
3. Dentro do projeto, clique no serviço criado → aba **Variables**.
4. Adicione a variável:
   - Nome: `TOKEN_BOT`
   - Valor: cole seu token (aquele do Portal do Discord)
   - Salve. Só aqui — nunca no código.
5. Na aba **Settings** do serviço, confira:
   - **Start Command**: `npm start` (se ficar vazio, o Railway usa
     o `package.json` sozinho, também funciona)
6. Clique em **Deploy** (ou aguarde o deploy automático).
7. Abra a aba **Deployments / Logs**. Quando aparecer
   `✅ Bot ligado como ...` nos logs, ele está online.
8. Teste no Discord: `/menu`, `/ver`, `/loja` e `/anuncio`.

Pra atualizar no futuro: suba a versão nova pro GitHub (ou faça novo
deploy) e o Railway reinicia o bot sozinho. Depois de reiniciar,
rode `/menu` de novo se quiser postar um menu novo.

### Se o Railway pedir cartão ou acabar o crédito grátis

Outras opções com a mesma lógica (subir os 2 arquivos + variável
`TOKEN_BOT` + comando `npm start`):

- **Render** — crie um *Background Worker* (não Web Service) se
  estiver disponível no seu plano. Este bot já abre uma porta
  HTTP sozinho quando a hospedagem define a variável `PORT`,
  então também funciona como Web Service.
- Qualquer outra hospedagem de Node.js serve, desde que rode
  `npm start` e permita variável de ambiente.

---

## Sobre os pontos e a configuração (importante)

O bot salva os pontos em `dados.json` e as configurações do
`/configurar` (links, cargos da loja, canal de anúncios) em
`config.json`, na mesma pasta do bot.

Em hospedagem grátis **sem disco fixo**, esses arquivos podem
**zerar a cada novo deploy ou reinício**: os pontos somem e você
precisa rodar `/configurar` de novo.

Como evitar a surpresa:

- **Railway com Volume:** no serviço, adicione um *Volume* e monte
  ele na pasta do app, se seu plano permitir. Com volume, os
  arquivos continuam salvos entre deploys.
- **Sem volume:** aceite que pode zerar. Antes de fazer um deploy
  novo, anote os links e a loja com `/configurar ver` pra
  reconfigurar rápido depois.
- Rodando no seu PC isso não acontece: os arquivos ficam na pasta.

## Rodar no PC (pra testar)

```powershell
npm install
$env:TOKEN_BOT="COLOCA_SEU_TOKEN_AQUI"
node bot-discord-menu-loja.js
```

Ou crie o arquivo `.env` a partir do `.env.example` e rode só
`npm start`. Feche a janela = bot desliga. Por isso a hospedagem
é melhor pra deixar 24h.

## Se der erro

- **TOKEN não encontrado nos logs:** a variável `TOKEN_BOT` não foi
  criada na hospedagem, ou o nome está com espaço/erro de digitação.
- **Não consegui ligar o bot / token inválido:** confira o token
  no Portal do Discord; se ele foi compartilhado alguma vez,
  faça **Reset Token** e atualize a variável na hospedagem.
- **Comandos `/` não aparecem:** o bot está offline (veja os logs)
  ou você não reiniciou/deu deploy depois da última atualização.
- **Bot não entrega o cargo da loja:** cargo do bot abaixo do cargo
  vendido ou sem permissão Gerenciar Cargos — arraste pra cima.
- **Bot offline depois de um tempo:** plano grátis pode ter limite
  de horas/crédito. Veja o uso no painel da hospedagem.

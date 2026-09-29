# Relatório Técnico: Impacto da Migração do Novo Site no Aplicativo Cultura FM 104,3

> **Data da Análise:** Março de 2026  
> **Site Atual:** `https://culturadepicos.com.br` (WordPress / PHP)  
> **Novo Site (Prévia):** `https://portal.sistemakfmidia.com.br/radio/culturadepicoscombr` (Next.js / Sistema KF Mídia)  
> **Status:** Análise Preventiva — Nenhuma alteração de código realizada.

---

## 1. Resumo Executivo: Vai ter impacto?

**SIM, O IMPACTO SERÁ CRÍTICO.**  
Se o novo site for colocado no ar no domínio `culturadepicos.com.br` sem adaptações no aplicativo, **a aba de Notícias deixará de funcionar imediatamente** e o **recurso de exibição da música/programa "No Ar" ficará permanentemente congelado no texto padrão**. O áudio ao vivo continuará tocando inicialmente, mas com **alto risco de interrupção futura** se o servidor legado for desligado pela KF Mídia.

### O motivo da quebra:
O site antigo rodava sobre a plataforma **WordPress (PHP)**. O aplicativo foi programado para se comunicar diretamente com APIs nativas do WordPress (`wp-json`) e um script PHP personalizado (`getpgm.php`).

O novo site **não é WordPress**. Trata-se de uma aplicação moderna desenvolvida em **Next.js (React)** hospedada na infraestrutura do **Sistema KF Mídia**, integrada a um novo servidor de áudio baseado em **AzuraCast**. Com a migração do DNS, todos os endpoints do WordPress e scripts PHP antigos deixarão de existir no servidor.

---

## 2. Quadro Comparativo: O que o App usa vs. O que o Novo Site oferece

| Funcionalidade no App | Como o App funciona hoje (Site Antigo) | Como funciona no Novo Site (KF Mídia) | Status após a Migração |
| :--- | :--- | :--- | :---: |
| **Notícias (Lista / Feed)** | `GET /wp-json/wp/v2/posts?_embed&per_page=10` (WordPress REST API) | Não existe `/wp-json`. As notícias vêm integradas ao Next.js em formato próprio da KF Mídia. | 🔴 **QUEBRA TOTAL** (Tela de erro permanente) |
| **Metadados "No Ar"** | `GET /getpgm.php` (Retorna JSON com `artista_ar` e `musica_ar`) | Não existe `getpgm.php`. Novo endpoint via AzuraCast REST API. | 🔴 **QUEBRA TOTAL** (Congela no fallback estático) |
| **Visualização da Notícia** | Abre `selectedNews.link` em `WebView` e oculta classes do **Elementor** via CSS injetado. | Novo layout não usa Elementor. É gerado em Tailwind/Next.js com cabeçalho `#topo` e player web. | 🟡 **QUEBRA VISUAL** (Cabeçalho, player duplo e rodapé aparecem dentro do app) |
| **Streaming de Áudio** | `https://str02.kfmidia.com.br:6672/stream` (Servidor legador Icecast) | `https://streaming.sistemakfmidia.com.br/listen/culturadepicoscombr/radio.mp3` (AzuraCast 192kbps) | 🟡 **ALTO RISCO** (Funciona temporariamente, mas servidor antigo pode ser desligado) |
| **Capa na Tela de Bloqueio** | `https://culturadepicos.com.br/wp-content/uploads/2023/11/logo.png` | Pasta `/wp-content/uploads/` será desativada com a saída do WordPress. | 🟡 **MÉDIO** (Imagem de capa da notificação vai quebrar - 404) |
| **Contatos e Redes Sociais** | WhatsApp, Telefone, E-mail, Endereço e Redes Sociais | Telefones, WhatsApp, Endereço e Instagram permanecem idênticos. | 🟢 **COMPATÍVEL** (Sem alterações necessárias) |
| **Política de Privacidade** | Texto embutido nativamente no app e link externo no `config.json`. | Nova página criada em `/radio/culturadepicoscombr/politica-de-privacidade`. | 🟢 **COMPATÍVEL** (Responderá no mesmo domínio) |

---

## 3. Análise Minuciosa dos Pontos de Impacto

### 🔴 3.1. Notícias: Quebra Total da Aba (Crítico)
* **O que acontece no código atual (`App.js:209`):**
  ```javascript
  const response = await fetch(config.news_api_url); // https://culturadepicos.com.br/wp-json/wp/v2/posts?_embed&per_page=10
  const data = await response.json();
  ```
* **O que acontecerá após a migração:**
  O novo site KF Mídia não possui WordPress. Toda URL inexistente retorna o `index.html` do Next.js com código 200/404. Quando o aplicativo tentar converter a resposta HTML com `response.json()`, o motor do React Native disparará um erro fatal de sintaxe:  
  `JSON Parse error: Unexpected character: <`
* **Resultado para o usuário:**
  A aba de notícias ficará indisponível, exibindo permanentemente:  
  *"Não foi possível carregar as notícias. [Tentar Novamente]"*.
* **Mudança na estrutura de dados:**
  O app atual espera:
  * `item.id` (número inteiro)
  * `item.title.rendered`
  * `item._embedded['wp:featuredmedia'][0].source_url`
  * `item.date` e `item.link`
  
  O novo sistema KF Mídia armazena notícias com esta nova estrutura:
  ```json
  {
    "id": "local-fd2030e0-f374-4923-a2be-ada593ab76ca",
    "sufixo": "loc15892",
    "origem": "local",
    "titulo": "Polícia Rodoviária Federal registra zero mortes...",
    "resumo": "A Polícia Rodoviária Federal divulgou o balanço...",
    "imagem_url": "https://files.arquivoskfmidia.com.br/.../e3ceeb10.jpg",
    "tag": "Geral",
    "data": "2026-02-25T16:10:22+00:00"
  }
  ```

---

### 🔴 3.2. Metadados "No Ar" / Programa e Música (Crítico)
* **O que acontece no código atual (`App.js:175`):**
  O app executa a cada 15 segundos:
  ```javascript
  const response = await fetch(config.metadata_api_url); // https://culturadepicos.com.br/getpgm.php
  const data = await response.json();
  // busca data.artista_ar e data.musica_ar
  ```
* **O que acontecerá após a migração:**
  O arquivo PHP `getpgm.php` não existirá mais no novo servidor Next.js. A requisição falhará e o app cairá sempre no bloco `catch`, congelando os textos em:  
  * Título: `"Rádio Cultura de Picos"`  
  * Subtítulo: `"104,3 FM - Ao Vivo"`  
  O ouvinte nunca mais verá a música ou o locutor ao vivo que estão tocando.
* **A boa notícia (Nova API descoberta):**
  A KF Mídia implementou uma nova central **AzuraCast** que fornece uma API REST aberta em tempo real:
  * **Novo Endpoint:** `https://streaming.sistemakfmidia.com.br/api/nowplaying/culturadepicoscombr`
  * **Dados retornados:**
    * `now_playing.song.title` (Nome da música)
    * `now_playing.song.artist` (Nome do artista)
    * `now_playing.song.art` (Capa oficial do álbum em alta resolução!)
    * `live.is_live` (Indicador se há transmissão ao vivo ou playlist)
    * `live.streamer_name` (Nome do locutor ao vivo no ar)
    * `listeners.current` (Quantidade de ouvintes conectados simultâneos)

---

### 🟡 3.3. Streaming de Áudio: Risco de Desligamento do Legado (Alto Risco)
* **Ouvindo a Rádio hoje:**
  O app conecta no endereço: `https://str02.kfmidia.com.br:6672/stream`.
* **No Novo Portal:**
  O novo site utiliza o canal de streaming da nova infraestrutura AzuraCast da KF Mídia:
  * **Nova URL oficial:** `https://streaming.sistemakfmidia.com.br/listen/culturadepicoscombr/radio.mp3`
  * **Qualidade:** 192 kbps MP3 (áudio de excelente definição).
* **Impacto:**
  Embora o servidor na porta `6672` ainda esteja emitindo som durante a fase de testes, as empresas de streaming costumam desativar a porta antiga após a conclusão da migração do site. Se essa porta for desligada, o aplicativo parará de emitir som se ainda estiver apontando para a URL antiga.

---

### 🟡 3.4. Modal de Visualização da Notícia / WebView (Quebra Visual e de Experiência)
* **Como o app abre a notícia (`App.js:351`):**
  O app abre a URL da matéria em um componente `WebView` e injeta JavaScript para ocultar elementos do tema WordPress antigo:
  ```javascript
  const hideSelectors = [
    'header', 'nav', '.elementor-location-header', '.elementor-location-footer',
    '#logotopo', '#no-ar', '#voltarnews', '.elementor-widget-theme-post-navigation',
    '.elementor-section:has(.elementor-image-carousel)'
  ];
  ```
* **O que acontece no novo site:**
  O novo portal não possui nenhuma classe Elementor. Sua estrutura é:
  * `<header id="topo">` (Contém o menu do portal e um **player de áudio web**)
  * `<section id="noticias">`
  * `<footer class="relative overflow-hidden...">`
* **Consequências:**
  1. O leitor dentro do app exibirá o cabeçalho completo do portal da rádio e o rodapé longo com links de parceiros.
  2. **Conflito de Som:** Como a barra do topo do novo site contém um botão "Ouvir ao vivo", se o usuário tocar nele enquanto já está ouvindo o rádio no app, dois streams tocarão ao mesmo tempo, gerando eco e ruído.

---

### 🟡 3.5. Capa na Notificação Android (LockScreen Artwork)
* **Código atual (`App.js:117`):**
  ```javascript
  artworkUrl: 'https://culturadepicos.com.br/wp-content/uploads/2023/11/logo.png'
  ```
* **Impacto:**
  Como o diretório `/wp-content/uploads/` será eliminado com a saída do WordPress, essa imagem retornará erro 404 e a notificação do sistema no Android poderá ficar sem o logotipo da emissora.
* **Novo local da logo no novo site:**
  `https://files.arquivoskfmidia.com.br/streaming/logos/d744ac6d-eb59-435c-ace6-d00a792fafaa/principal.png`

---

## 4. Oportunidades: Novos Recursos do Site que Podem ser Trazidos ao App

O novo portal da KF Mídia traz ferramentas modernas que o site antigo não tinha, e que poderiam transformar o aplicativo da Cultura FM em uma plataforma ainda mais completa:

1. **Grade de Programação ao Vivo Completa:**
   O novo portal possui os horários e locutores oficiais mapeados (ex: *Manhã da Cultura* com Paulo Holanda das 08h às 10h, *Experiência de Deus* com Pe. Reginaldo Manzotti às 10h, *Clube do Ouvinte* com Antônio Sérgio às 11h). Isso pode virar uma nova aba ou tela de "Programação" no app.
2. **Capas dos Álbuns em Tempo Real:**
   A API do AzuraCast fornece o link direto da arte da música que está tocando (`song.art`). Podemos exibir a capa do CD/música no centro do player em vez de apenas a logo fixa.
3. **Módulo de Promoções:**
   O novo site já inclui promoções ativas integradas diretamente ao WhatsApp (ex: Clube do Ouvinte no WhatsApp `(89) 99405-3359`).
4. **Player de Transmissão de Vídeo / TV ao Vivo:**
   O novo site já vem preparado na estrutura para transmissões de vídeo ao vivo (`stream_video_url` / HLS / YouTube). Se a emissora fizer lives de estúdio com câmera, o app poderá exibir o vídeo ao vivo com 1 toque.

---

## 5. Plano de Ação Recomendado (Como Corrigir e Quando Agir)

### Passo 1: Não Alterar o App em Produção Imediatamente
Como o novo site **ainda não foi apontado para o domínio oficial**, qualquer alteração apontando para URLs definitivas quebraria o app antes da hora. 

### Passo 2: Duas Estratégias de Atualização Possíveis

#### Opção A (Recomendada: Atualização Nativa do App na Play Store)
Atualizar o código-fonte do aplicativo com suporte aos novos padrões:
1. **Áudio:** Configurar a URL padrão para a nova porta AzuraCast (`https://streaming.sistemakfmidia.com.br/listen/culturadepicoscombr/radio.mp3`).
2. **Metadados:** Atualizar `fetchMetadata` para ler o JSON nativo do AzuraCast (`/api/nowplaying/culturadepicoscombr`).
3. **Notícias:** Implementar o leitor compatível com a lista de notícias da KF Mídia e ajustar o injetor da `WebView` para ocultar o cabeçalho `#topo` e o rodapé do novo portal.
4. **Artwork:** Atualizar o link da imagem da lockscreen para a nova CDN da KF Mídia.
5. **Publicação:** Subir a nova versão (v1.0.1 ou v1.1.0) na Google Play Store.

#### Opção B (Estratégia Híbrida / Remota via GitHub Config)
O app já possui em seu código um leitor de configuração remota:
`REMOTE_CONFIG_URL = 'https://raw.githubusercontent.com/reytek/cultura-fm-config/main/config.json'`
* **Para o Áudio:** Basta mudar o `stream_url` no JSON remoto assim que o novo site entrar no ar, e todos os apps instalados passam a tocar o novo stream sem precisar de atualização da Play Store!
* **Para as Notícias:** Como o formato do JSON mudou (não é apenas a URL que mudou, os campos internos mudaram de WordPress para KF Mídia), seria necessário criar um pequeno adapter / proxy serverless (gratuito no Cloudflare Workers ou Vercel) que leia as notícias da KF Mídia e responda no formato antigo que o app já entende. Com isso, nem seria necessário que os ouvintes atualizassem o app pela loja!

---

## 6. Grau de Dificuldade de Implementação das Correções

O grau de dificuldade geral para adaptar o aplicativo ao novo formato do site é **MÉDIO (MODERADO)**.

Não será necessário reconstruir o aplicativo nem recriar telas do zero. A interface gráfica, os gradientes, a navegação entre abas, a integração de áudio com o Expo-Audio e a reprodução em segundo plano continuam exatamente as mesmas. O trabalho técnico consiste na **substituição dos conectores de dados (camada de APIs e tratamento de respostas)**.

### Detalhamento Módulo por Módulo:

| Módulo / Tarefa | Complexidade | Tempo Estimado | Risco Técnico | Descrição da Mudança |
| :--- | :---: | :---: | :---: | :--- |
| **1. Áudio ao Vivo (Streaming)** | 🟢 **Muito Baixo** | ~15 a 30 min | Mínimo | Trocar a URL do stream para o endereço AzuraCast da KF Mídia (`https://streaming.sistemakfmidia.com.br/listen/culturadepicoscombr/radio.mp3`). |
| **2. Metadados "No Ar" (Música/Locutor)** | 🟢 **Baixo** | ~1 a 2 horas | Baixo | Substituir o `fetch` do antigo `getpgm.php` pela nova API REST do AzuraCast (`/api/nowplaying/culturadepicoscombr`). O formato JSON retornado é padronizado e mais fácil de manipular. |
| **3. Leitor da Notícia (WebView)** | 🟢 **Baixo** | ~1 hora | Baixo | Atualizar os seletores do script injetado na `WebView` para ocultar o cabeçalho `#topo` e o rodapé da KF Mídia, impedindo conflito de áudio duplo e limpando a tela de leitura. |
| **4. Capa da Notificação (Lockscreen)** | 🟢 **Muito Baixo** | ~15 min | Mínimo | Atualizar o link da imagem da notificação para a nova logo na CDN da KF Mídia ou empacotar asset local. |
| **5. Feed de Notícias (Captura e Listagem)** | 🟡 **Médio** | ~4 a 6 horas | Médio | Como a KF Mídia não possui endpoint público oficial `/api/noticias` aberto em formato REST tradicional, é necessário ajustar a captura dos dados (lendo o payload de notícias do novo portal ou criando um mini-adaptador). |
| **6. Testes Integrados e Geração de Build** | 🟡 **Baixo a Médio** | ~2 a 3 horas | Baixo | Testar no emulador e em aparelho físico Android, validar áudio em background com tela bloqueada, gerar novo pacote AAB/APK para publicação na Google Play. |
| **TOTAL ESTIMADO** | 🟡 **MÉDIO** | **~1 a 2 dias úteis** | **Controlado** | **Transição planejada sem impacto nos usuários.** |

---

## 7. O que no Novo Site pode causar falhas no Aplicativo caso seja alterado?

Diferente do site antigo (onde o WordPress ficava sob controle direto e podia ter plugins e códigos PHP instalados), o novo site é uma plataforma **SaaS proprietária da empresa KF Mídia**. 

Abaixo estão os pontos do novo site que, se forem modificados pela KF Mídia ou pela equipe da rádio no futuro, podem gerar instabilidade ou quebra no aplicativo:

### ⚠️ 7.1. Mudança na Estrutura Interna das Notícias (Risco Mais Alto)
* **O que pode acontecer:** Como o portal da KF Mídia não oferece uma API de notícias documentada publicamente com versionamento formal (como um `/v1/noticias`), o app consome as notícias a partir da estrutura de dados fornecida pelo Next.js (`imagem_url`, `titulo`, `sufixo`, `tag`).
* **Se o site mudar:** Se os programadores da KF Mídia atualizarem o portal e renomearem campos internos (por exemplo, trocar `imagem_url` para `capa`, ou alterar a rota de `/noticia/slug-sufixo` para `/post/id`), o aplicativo deixará de carregar as fotos ou não conseguirá abrir o link da matéria completa.

### ⚠️ 7.2. Alterações no Layout HTML / CSS do Portal (Risco Médio para Leitor de Matérias)
* **O que pode acontecer:** O app abre a matéria dentro do WebView e injeta um comando JavaScript que esconde o menu superior através do identificador `#topo` e da tag `footer`.
* **Se o site mudar:** Se a KF Mídia fizer um redesign e mudar o ID do menu de `#topo` para `#menu-principal` ou `#site-header`, o cabeçalho do portal voltará a ser exibido dentro do app, trazendo de volta o player web duplo e o menu de navegação.

### ⚠️ 7.3. Alteração do "Shortcode" ou Configuração da Estação no AzuraCast (Risco Médio)
* **O que pode acontecer:** Tanto o streaming de áudio quanto os metadados em tempo real dependem do identificador da rádio no servidor: `culturadepicoscombr` (Estação ID 14).
* **Se o site mudar:** Se a emissora solicitar alguma alteração de plano, migração de servidor de streaming ou mudança no nome interno da emissora dentro do painel da KF Mídia, a URL do stream e o link da API de NowPlaying mudarão, fazendo o áudio ou os nomes de músicas pararem de carregar até serem reconfigurados.

### ⚠️ 7.4. Ativação de Proteções Antibot / WAF (Cloudflare ou Captcha) no Portal
* **O que pode acontecer:** Se a KF Mídia colocar regras agressivas de proteção contra robôs (como Cloudflare com verificação "Checking your browser" ou bloqueio de requisições de apps mobile sem cabeçalho específico), o aplicativo pode ser bloqueado ao tentar buscar a lista de notícias.

### ⚠️ 7.5. Remoção ou Expiração de Imagens na CDN da KF Mídia
* **O que pode acontecer:** As imagens das notícias e a logo principal estão salvas no domínio `files.arquivoskfmidia.com.br`. Se esse bucket de arquivos for reorganizado ou se URLs antigas forem limpas, matérias antigas podem ficar com a imagem quebrada no aplicativo.

---

## 8. Como Blindar o Aplicativo Contra Falhas Futuras (Estratégia de Resiliência)

Para garantir que o aplicativo **nunca mais fique refém de mudanças no site**, recomendamos adotar as seguintes práticas de engenharia durante a correção:

### 🛡️ Blindagem 1: Ativação Plena do `config.json` Dinâmico no GitHub
O aplicativo já possui a lógica de buscar sua configuração em:  
`https://raw.githubusercontent.com/reytek/cultura-fm-config/main/config.json`
* **Benefício:** Se a KF Mídia mudar a porta do stream, a URL da API ou o link do WhatsApp amanhã, você só precisa alterar um texto no GitHub. Todos os aplicativos instalados nos celulares dos ouvintes se atualizam instantaneamente, sem precisar gerar um novo aplicativo nem esperar aprovação da Google Play Store!

### 🛡️ Blindagem 2: Uso de um "API Adapter" Serverless Gratuito (Altamente Recomendado para Notícias)
Em vez de fazer o aplicativo ler diretamente o portal da KF Mídia, podemos criar uma função serverless gratuita (ex: Cloudflare Workers ou Vercel Serverless):
* O Worker consulta o portal da KF Mídia, extrai as notícias e entrega um JSON limpo, padronizado e imutável para o app.
* **Se a KF Mídia mudar o site:** O aplicativo dos ouvintes nem percebe. Basta ajustar 2 linhas de código no Worker em 5 minutos e o aplicativo continua funcionando 100% perfeito.

### 🛡️ Blindagem 3: Programação Defensiva com Fallbacks Visuais
No código do aplicativo, implementar tolerância a falhas:
* Se uma notícia vier sem imagem ou com link quebrado, o app exibe automaticamente a logo padrão da Cultura FM em vez de deixar um quadrado preto ou quebrar a tela.
* Se a busca de notícias falhar por qualquer instabilidade na internet da KF Mídia, o player de rádio continua tocando normalmente e o app informa o usuário de forma amigável, sem travar o aplicativo.
* Na `WebView`, injetar seletores genéricos em cascata (`header, #topo, [class*="header"], footer, [class*="footer"]`) para garantir que mesmo se as classes mudarem, o visual continue limpo.

---

## 9. Conclusão e Próximos Passos

* O grau de dificuldade para implementar as correções é **moderado** e acessível (~1 a 2 dias úteis de trabalho focado).
* Os maiores pontos de atenção futura residem na **aba de notícias** e na **WebView**, por se tratarem de um portal SaaS de terceiros sem documentação pública de API.
* Com a estratégia de **blindagem via configuração remota e programação defensiva**, é perfeitamente viável deixar o aplicativo da Cultura FM 104,3 imune a imprevistos e preparado para os próximos anos.

Nenhuma alteração de código foi realizada ainda, mantendo o projeto estável até a definição da data de migração do domínio oficial.

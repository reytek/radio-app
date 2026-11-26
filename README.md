# 📻 Rádio Cultura de Picos 104,3 FM — Aplicativo Mobile

Aplicativo oficial da **Rádio Cultura de Picos FM 104,3 MHz** (Picos - PI), desenvolvido em **React Native** com **Expo SDK 54**, projetado para transmissão de áudio ao vivo de alta performance em segundo plano (*background playback*) e integração com portal de notícias e redes sociais.

---

## 📱 Funcionalidades

- **Streaming de Áudio ao Vivo:** Reprodução contínua da rádio via stream oficial (MP3/Icecast/AzuraCast da KF Mídia).
- **Reprodução em Segundo Plano (Foreground Service / Media Session):** O áudio continua tocando com a tela bloqueada ou enquanto outros aplicativos estão em uso, com controles integrados de reprodução e metadados no painel de notificações do sistema.
- **Metadados em Tempo Real:** Identificação dinâmica do programa no ar, locutor da grade horária e sincronização com a API de músicas da rádio (AzuraCast / KF Mídia).
- **Portal de Notícias:** Feed atualizado das principais matérias da região de Picos e do Piauí com leitura integrada (WebView) e compartilhamento nativo.
- **Compartilhamento Fácil:**
  - Compartilhamento de matérias individuais.
  - Compartilhamento direto do aplicativo para WhatsApp, Telegram e redes sociais com link da Google Play Store.
- **Canais de Contato:** Acesso direto via um clique ao WhatsApp, Telefone, E-mail oficial, redes sociais e Política de Privacidade.
- **Configuração Dinâmica Remota:** Fallback inteligente com `config.json` local e atualização transparente via GitHub sem necessidade de recompilação do app para troca de streams ou endpoints.

---

## 🛠️ Tecnologias Utilizadas

- **Framework:** [React Native](https://reactnative.dev/) (v0.81.5)
- **Plataforma:** [Expo](https://expo.dev/) (SDK 54)
- **Áudio & Background:** `expo-audio` com suporte nativo a `MediaSessionService` e `FOREGROUND_SERVICE_MEDIA_PLAYBACK`
- **Componentes & UI:** `@expo/vector-icons`, `expo-linear-gradient`, `react-native-webview`, `expo-status-bar`
- **Armazenamento & Build:** `@react-native-async-storage/async-storage`, EAS Build (Expo Application Services)

---

## 🚀 Como Executar o Projeto Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão LTS recomendada)
- Gerenciador de pacotes `npm` ou `yarn`
- Aplicativo **Expo Go** (para testes no dispositivo) ou emulador Android/iOS

### Instalação

1. Clone o repositório:
```bash
git clone https://github.com/reytek/radio-app.git
cd radio-app
```

2. Instale as dependências:
```bash
npm install
```

3. Inicie o servidor de desenvolvimento:
```bash
npm start
```
> Para iniciar com o loader seguro compatível com o ambiente local:
> ```bash
> npm run dev
> ```

---

## 📦 Compilação e Builds (EAS Build)

O projeto está configurado para compilações na nuvem através do **EAS (Expo Application Services)**:

### 1. Build de Teste (APK direto)
Gera um instalável `.apk` pronto para distribuição manual e testes em qualquer aparelho Android:
```bash
npx eas build -p android --profile preview
```

### 2. Build de Produção para Google Play (.aab)
Gera o pacote oficial **Android App Bundle (.aab)** assinado para publicação na Google Play Store:
```bash
npx eas build -p android --profile production
```

---

## 🛡️ Conformidade Google Play Store

O projeto foi totalmente adaptado de acordo com as diretrizes das políticas do Google Play para 2025/2026:
- **Foreground Service:** Declarado estritamente como `Media Playback` (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`).
- **Permissões Bloqueadas:** Permissões desnecessárias como `android.permission.RECORD_AUDIO` foram expressamente bloqueadas no `app.json`.
- **Privacidade & Segurança de Dados:** Acesso público e direto à Política de Privacidade no app e link externo verificado em [culturadepicos.com.br/politica-de-privacidade](https://www.culturadepicos.com.br/politica-de-privacidade).

---

## 📻 Informações da Emissora

- **Razão Social / Emissora:** Rádio Educativa de Picos — Cultura FM 104,3 MHz
- **Localização:** Rua Padre Madeira, 380 A - Centro, Picos - PI, CEP 64.600-018
- **Site Oficial:** [culturadepicos.com.br](https://www.culturadepicos.com.br)
- **E-mails de Contato:** gestaoculturafm@gmail.com | financeiro@culturadepicos.com.br
- **Telefone / WhatsApp:** (89) 3422-9393 | (89) 9 9983-0304

---

## 📄 Licença

Propriedade intelectual de **Rádio Cultura de Picos FM 104,3 MHz**. Todos os direitos reservados.

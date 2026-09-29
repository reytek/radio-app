# 📋 Sugestões Estratégicas: Suporte, Garantia e Infraestrutura do App (Rádio Cultura FM 104,3)

Este documento apresenta a análise técnica e as opções contratuais e arquiteturais para proteger o desenvolvedor e estabelecer regras transparentes com a rádio em relação a **mudanças de links de streaming**, **alterações no site de notícias** e **suporte técnico**.

---

## 🔍 1. Diagnóstico Técnico do Aplicativo

O aplicativo da rádio consome dois serviços externos essenciais fornecidos pela própria emissora:

1. **Streaming de Áudio ao Vivo:**  
   - Conecta-se a um servidor Shoutcast/Icecast/AzuraCast (atualmente operado pelo sistema da **KF Mídia**).
   - **Risco:** Se a rádio ou a KF Mídia mudarem de servidor, alterarem portas, URLs de transmissão (`/radio.mp3` ou `/stream`) ou certificados SSL, o áudio para de tocar no aplicativo.

2. **Portal de Notícias e Informações do Site:**  
   - Conecta-se ao site da rádio (atualmente migrando para a plataforma **KF Mídia**) para carregar notícias, capas, fotos e metadados.
   - **Risco:** O aplicativo não gera notícias por conta própria; ele apenas "lê" o que está no site. Se a KF Mídia alterar a estrutura das páginas, mudar os links, trocar o formato das notícias ou modificar a plataforma, o aplicativo não conseguirá mais encontrar as informações.

---

## ⚖️ 2. O Problema da "Garantia Total Gratuita"

Se o orçamento mencionar apenas que *"as correções de problemas são gratuitas e sem mensalidade"*, a emissora poderá interpretar que qualquer falha decorrente de alterações feitas pela KF Mídia no site ou no streaming deve ser corrigida gratuitamente pelo desenvolvedor.

**Importante esclarecer para a rádio de forma simples e transparente:**
> Como o aplicativo busca as informações diretamente do site e do servidor da emissora, qualquer mudança feita pela empresa do site (KF Mídia) nos links, formatos ou servidores pode interromper a exibição no aplicativo.  
> **Isso NÃO é um defeito ou bug no aplicativo em si**, mas sim uma alteração externa de terceiros. Portanto, adaptações desse tipo não podem estar inclusas no suporte gratuito/vitalício e devem ser orçadas como serviço avulso de manutenção.

Cada alteração direta no código nativo exige:
- Modificar o código-fonte React Native.
- Gerar uma nova compilação de produção (**EAS Build / .aab**).
- Fazer upload da nova versão no **Google Play Console**.
- Aguardar o prazo de revisão e aprovação do Google (que pode levar de 1 a 3 dias úteis).

---

## 💡 3. Sugestões de Cláusulas para o Orçamento

### Opção A: Separação Clara entre "Bug Nativo" e "Mudança de Infraestrutura de Terceiros" *(Recomendada)*
Define no contrato o que é responsabilidade do desenvolvedor e o que é serviço avulso.

* **O que é Coberto Gratuitamente (Garantia do App):**
  - Falhas no código entregue (ex.: app fechando sozinho, botão que não responde, bugs no player nativo, falhas no modo segundo plano).
* **O que NÃO é Coberto pelo Suporte Gratuito (Cobrado como Atualização Avulsa):**
  - Alterações feitas pela empresa fornecedora do site ou streaming (**KF Mídia**), tais como troca de links, portas de transmissão, novos formatos de notícias ou mudanças de plataforma.
  - Mudanças de logotipo, redes sociais ou números de telefone solicitadas pela rádio.
  - **Condição:** Cobrança de taxa técnica avulsa por atualização/publicação (ex.: *R$ 150 a R$ 250* por ocorrência/versão).

---

### Opção B: Proposta com Pacote de Manutenção Sob Demanda
Manter o valor de **R$ 1.000,00 (único)** para o desenvolvimento inicial e deixar registrado valores tabelados para serviços futuros:

| Tipo de Serviço | Condição | Valor Estimado |
| :--- | :--- | :--- |
| **Correção de Bugs Nativos do App** | Incluso na entrega | **R$ 0,00** |
| **Atualização de Links (Streaming / Telefones / Redes)** | Avulso (por ocorrência) | **R$ 150,00 - R$ 200,00** |
| **Adaptação por Troca de Site / Mudança no Sistema KF Mídia** | Avulso (por ocorrência) | **R$ 250,00 - R$ 350,00** |
| **Novas Telas / Recursos Inéditos** | Orçamento prévio | **Sob Consulta** |

---

## 🛠️ 4. Solução Técnica Inteligente: Configuração Remota Dinâmica *(JSON Online)*

Para evitar ter que recompilar o aplicativo e reenviar para a Google Play Store sempre que a rádio mudar um link simples, aplicamos uma solução técnica:

1. O app consulta um arquivo leve de configuração online no repositório GitHub da rádio (`cultura-fm-config`).
2. Se a rádio trocar um link simples de streaming ou telefone, você apenas edita esse arquivo online. O aplicativo de todos os usuários é atualizado instantaneamente, sem precisar gerar build `.aab` nem aguardar aprovação do Google!

---

## 📝 5. Modelo de Redação Sugerido para a Seção 4 do PDF

> ### 4. Garantia, Suporte e Dependência de Sistemas Terceiros (KF Mídia / Streaming)
>
> **4.1. Suporte Técnico e Correção de Bugs Nativos (Incluso):**  
> Fica assegurada a assistência técnica gratuita para resolução de quaisquer falhas de desenvolvimento, bugs nativos, travamentos ou incompatibilidades decorrentes do código-fonte entregue do aplicativo.
>
> **4.2. Dependência e Alterações em Sistemas Terceiros (KF Mídia / Provedores Externos):**  
> O aplicativo funciona como receptor das informações providas pelos sistemas externos contratados pela emissora (especificamente o servidor de streaming de áudio e o portal de notícias operados pela **KF Mídia**).  
> *Esclarecimento:* Caso a empresa terceirizada (KF Mídia) ou a própria emissora realize alterações técnicas de links, portas de transmissão, mudanças estruturais no formato das notícias, certificados ou migrações de plataforma que afetem a exibição no aplicativo, **tais ocorrências não configuram defeito ou vício no código do aplicativo**. Por essa razão, adaptações e reconfigurações decorrentes de alterações em sistemas de terceiros **não estão cobertas pelo suporte gratuito**, sendo orçadas e executadas à parte mediante taxa avulsa de manutenção sob demanda.
>
> **4.3. Isenção de Mensalidades de Manutenção de Software:**  
> A emissora **não terá nenhuma cobrança mensal recorrente** pelo uso do aplicativo desenvolvido. Custos de hospedagem externa, domínio e servidores de streaming pertencem exclusivamente à relação da emissora com seus respectivos fornecedores terceirizados.

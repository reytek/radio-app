import sys
import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas to dynamically compute total pages and draw custom headers/footers
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#333333"))
            self.drawString(54, 750, "GUIA DE ADEQUAÇÃO GOOGLE PLAY STORE - RÁDIO CULTURA DE PICOS")
            
            self.setStrokeColor(colors.HexColor("#E0E0E0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

        # Footer (all pages)
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#666666"))
        self.drawString(54, 36, "Rádio Cultura FM 104,3 MHz — Documento Técnico de Conformidade")
        
        page_str = f"Página {self._pageNumber} de {page_count}"
        self.drawRightString(558, 36, page_str)
        
        self.setStrokeColor(colors.HexColor("#E0E0E0"))
        self.setLineWidth(0.5)
        self.line(54, 48, 558, 48)
        
        self.restoreState()


def create_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    # Custom Palette
    COLOR_PRIMARY = colors.HexColor("#D87D00")   # Amarelo/Laranja elegante
    COLOR_SECONDARY = colors.HexColor("#1A1A1A") # Escuro elegante
    COLOR_ACCENT = colors.HexColor("#E65100")    # Laranja destaque
    COLOR_TEXT = colors.HexColor("#2C2C2C")      # Texto suave
    COLOR_BG_LIGHT = colors.HexColor("#F9F9FB")  # Fundo de tabelas/cards
    COLOR_BORDER = colors.HexColor("#E2E8F0")

    # Custom Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.white,
        alignment=0,
        spaceAfter=6
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#FFE0B2"),
        alignment=0,
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=COLOR_SECONDARY,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=COLOR_PRIMARY,
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14,
        textColor=COLOR_TEXT,
        spaceAfter=6
    )

    bullet_style = ParagraphStyle(
        'Bullet_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14,
        textColor=COLOR_TEXT,
        leftIndent=15,
        spaceAfter=4
    )

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1A237E"),
        backColor=colors.HexColor("#F0F4F8"),
        borderColor=colors.HexColor("#C5CAE9"),
        borderWidth=0.5,
        borderPadding=6,
        spaceBefore=4,
        spaceAfter=6
    )

    alert_style = ParagraphStyle(
        'Alert_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#B71C1C"),
        backColor=colors.HexColor("#FFEBEE"),
        borderColor=colors.HexColor("#FFCDD2"),
        borderWidth=1,
        borderPadding=8,
        spaceBefore=6,
        spaceAfter=8
    )

    story = []

    # BANNER DE CABEÇALHO DA CAPA
    header_data = [
        [
            Paragraph("GUIA DE ADEQUAÇÃO GOOGLE PLAY STORE", title_style),
        ],
        [
            Paragraph("Passo a Passo Prático para Publicar o App <b>Rádio Cultura de Picos</b> Sem Riscos de Rejeição ou Banimento", subtitle_style)
        ]
    ]
    header_table = Table(header_data, colWidths=[504])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), COLOR_SECONDARY),
        ('PADDING', (0,0), (-1,-1), 16),
        ('BOTTOMPADDING', (0,1), (-1,1), 18),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LINEBELOW', (0,-1), (-1,-1), 3, COLOR_PRIMARY)
    ]))
    story.append(header_table)
    story.append(Spacer(1, 14))

    # FICHA DE METADADOS
    meta_data = [
        [Paragraph("<b>Aplicativo:</b> Cultura de Picos", body_style), Paragraph("<b>Versão Expo:</b> SDK 54", body_style)],
        [Paragraph("<b>Package ID:</b> com.culturadepicos.app", body_style), Paragraph("<b>Tipo:</b> Áudio Streaming / Notícias", body_style)],
        [Paragraph("<b>Status:</b> Pronto para Adequação", body_style), Paragraph("<b>Data:</b> Fevereiro / 2026", body_style)]
    ]
    meta_table = Table(meta_data, colWidths=[252, 252])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), COLOR_BG_LIGHT),
        ('BOX', (0,0), (-1,-1), 0.5, COLOR_BORDER),
        ('INNERGRID', (0,0), (-1,-1), 0.5, COLOR_BORDER),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    # INTRODUÇÃO
    story.append(Paragraph("1. Resumo Executivo & Diagnóstico", h1_style))
    story.append(Paragraph(
        "Este documento foi elaborado após análise minuciosa do código-fonte do aplicativo <b>Cultura de Picos</b> em React Native / Expo. "
        "O aplicativo apresenta excelente arquitetura nativa com player de áudio dedicado e navegação estruturada. No entanto, o envio à Google Play Store "
        "exige o cumprimento rigoroso de diretrizes de <b>Serviços em Primeiro Plano (Foreground Services)</b>, <b>Política de Privacidade</b> e "
        "<b>Segurança dos Dados</b> introduzidas pelo Google para os anos de 2025 e 2026.",
        body_style
    ))

    # PASSO A PASSO
    story.append(Paragraph("2. Passo a Passo de Adequação", h1_style))

    # PASSO 1
    story.append(Paragraph("PASSO 1: Incluir a Política de Privacidade no Código do App", h2_style))
    story.append(Paragraph(
        "O Google rejeita apps que não possuem um acesso fácil à Política de Privacidade diretamente dentro da interface do usuário. "
        "Recomendamos adicionar um botão na aba <b>CONTATO</b> do app.",
        body_style
    ))
    story.append(Paragraph("<b>Ação prática no arquivo App.js:</b> Adicionar o seguinte componente de clique na tela de Contato:", body_style))
    code_privacy = (
        "&lt;TouchableOpacity style={styles.contactItem} onPress={() =&gt; Linking.openURL('https://culturadepicos.com.br/politica-de-privacidade')}&gt;<br/>"
        "  &lt;Ionicons name=\"shield-checkmark\" size={24} color={COLORS.primary} /&gt;<br/>"
        "  &lt;View style={styles.contactTextContent}&gt;<br/>"
        "    &lt;Text style={styles.contactLabel}&gt;Privacidade&lt;/Text&gt;<br/>"
        "    &lt;Text style={styles.contactValue}&gt;Política de Privacidade&lt;/Text&gt;<br/>"
        "  &lt;/View&gt;<br/>"
        "&lt;/TouchableOpacity&gt;"
    )
    story.append(Paragraph(code_privacy, code_style))

    # PASSO 2
    story.append(Paragraph("PASSO 2: Publicar a Política de Privacidade na Web", h2_style))
    story.append(Paragraph(
        "Você precisará de um link público HTTP/HTTPS ativo para colar no formulário do Google Play Console. "
        "Pode ser publicado diretamente no WordPress do site oficial (ex: <i>culturadepicos.com.br/politica-de-privacidade</i>).",
        body_style
    ))
    story.append(Paragraph("<b>O que a página deve conter resumidamente:</b>", body_style))
    story.append(Paragraph("• Esclarecimento de que o app reproduz áudio de rádio ao vivo.", bullet_style))
    story.append(Paragraph("• Informação de que o app não solicita dados cadastrais nem senhas dos usuários.", bullet_style))
    story.append(Paragraph("• Informação de que são transmitidos apenas dados técnicos de conexões de internet (IP) necessários para a transmissão do áudio e leitura de notícias.", bullet_style))

    # PASSO 3
    story.append(Paragraph("PASSO 3: Configurar a Permissão de Áudio em 2º Plano no Play Console", h2_style))
    story.append(Paragraph(
        "Como o app continua tocando a rádio quando o usuário sai do app, o seu <code>app.json</code> já contém a habilitação de background audio. "
        "O Google Play exige que você declare isso formalmente no painel.",
        body_style
    ))
    story.append(Paragraph("<b>Passos no Google Play Console:</b>", body_style))
    story.append(Paragraph("1. Vá em <b>Conteúdo do App</b> &gt; <b>Serviços em primeiro plano (Foreground Services)</b>.", bullet_style))
    story.append(Paragraph("2. Marque a opção <b>Media Playback (Reprodução de Mídia)</b>.", bullet_style))
    story.append(Paragraph("3. No campo de justificativa, digite: <i>'O aplicativo transmite a rádio ao vivo de forma contínua em segundo plano, acionada expressamente pelo usuário através do botão Play.'</i>", bullet_style))
    story.append(Paragraph("4. <b>VÍDEO DEMONSTRATIVO OBRIGATÓRIO:</b> Grave um vídeo curto (30 seg) no celular mostrando você clicando em Play, indo para a tela inicial do celular, e mostrando a notificação com os controles de áudio funcionando. Suba no YouTube como 'Não Listado' e cole o link no formulário.", bullet_style))
    
    story.append(Paragraph(
        "<b>ATENÇÃO:</b> A ausência deste vídeo demonstrativo é a causa número 1 de rejeição de apps de rádio no Google Play!",
        alert_style
    ))

    # PASSO 4
    story.append(Paragraph("PASSO 4: Preencher a Segurança dos Dados (Data Safety)", h2_style))
    story.append(Paragraph(
        "No menu <b>Conteúdo do App</b> &gt; <b>Segurança dos dados</b>:",
        body_style
    ))
    story.append(Paragraph("• Responda que o aplicativo <b>NÃO coleta nem compartilha dados pessoais</b> do usuário.", bullet_style))
    story.append(Paragraph("• Declare que dados de conexão (Endereço IP/User-Agent) são processados efemeramente para fins funcionais de streaming e navegação nas notícias.", bullet_style))

    # PASSO 5
    story.append(Paragraph("PASSO 5: Autorização de Marca e Propriedade Intelectual (PI)", h2_style))
    story.append(Paragraph(
        "Se a conta de desenvolvedor do Google Play não estiver no nome da própria empresa/rádio (ex: conta pessoal de desenvolvedor):",
        body_style
    ))
    story.append(Paragraph("• O robô do Google pode emitir um aviso de Usurpação de Identidade (Impersonation).", bullet_style))
    story.append(Paragraph("• <b>Solução simples:</b> Providencie uma declaração da rádio autorizando o desenvolvedor a publicar o aplicativo oficial da emissora 'Rádio Cultura de Picos FM 104,3'. Envie essa autorização no formulário de Suporte ao Desenvolvedor se o Google solicitar.", bullet_style))

    # PASSO 6
    story.append(Paragraph("PASSO 6: Público-Alvo e Classificação Indicativa (IARC)", h2_style))
    story.append(Paragraph("• Ao preencher o questionário IARC, selecione o público de <b>12 ou 14 anos ou mais</b> (devido às notícias jornalísticas do portal).", bullet_style))
    story.append(Paragraph("• <b>NÃO marque</b> 'Crianças menores de 13 anos' como público primário, pois isso ativará exigências extremamente rígidas do Programa para Famílias.", bullet_style))

    # PASSO 7
    story.append(Paragraph("PASSO 7: Gerar o Pacote de Produção (.aab) e Fazer o Upload", h2_style))
    story.append(Paragraph(
        "O Google Play não aceita mais arquivos `.apk` simples para publicação inicial. É necessário gerar um **Android App Bundle (.aab)**.",
        body_style
    ))
    story.append(Paragraph("Execute o comando de build no terminal da pasta do projeto:", body_style))
    story.append(Paragraph("npx eas build -p android --profile production", code_style))
    story.append(Paragraph("Após a conclusão da compilação pelo EAS, baixe o arquivo `.aab` gerado e faça o upload na faixa de **Produção** ou **Teste Fechado** no Play Console.", body_style))

    # PASSO 8
    story.append(Paragraph("PASSO 8: Teste Fechado de 14 Dias (Se conta Pessoal)", h2_style))
    story.append(Paragraph(
        "Se a sua conta de desenvolvedor foi criada depois de novembro de 2023 como Pessoa Física, o Google exige que você convide <b>12 testadores</b> "
        "para manterem o aplicativo instalado por <b>14 dias ininterruptos</b> na faixa de Teste Fechado antes que o botão de lançamento para Produção seja liberado.",
        body_style
    ))

    # CHECKLIST FINAL
    story.append(Spacer(1, 10))
    story.append(Paragraph("3. Resumo da Sequência Recomendada", h1_style))
    
    checklist_data = [
        [Paragraph("<b>Etapa</b>", body_style), Paragraph("<b>Ação</b>", body_style), Paragraph("<b>Local</b>", body_style)],
        [Paragraph("1", body_style), Paragraph("Adicionar link de privacidade na tela Contato", body_style), Paragraph("App.js", body_style)],
        [Paragraph("2", body_style), Paragraph("Subir página de Política de Privacidade na Web", body_style), Paragraph("Site da Rádio", body_style)],
        [Paragraph("3", body_style), Paragraph("Grave o vídeo curto de 30s da rádio tocando", body_style), Paragraph("YouTube (Não listado)", body_style)],
        [Paragraph("4", body_style), Paragraph("Gerar a build de produção (.aab)", body_style), Paragraph("EAS / Terminal", body_style)],
        [Paragraph("5", body_style), Paragraph("Preencher Formulários (Media Playback, Data Safety, IARC)", body_style), Paragraph("Google Play Console", body_style)],
        [Paragraph("6", body_style), Paragraph("Enviar para análise ou Teste Fechado", body_style), Paragraph("Google Play Console", body_style)],
    ]
    checklist_table = Table(checklist_data, colWidths=[40, 314, 150])
    checklist_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), COLOR_SECONDARY),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('ALIGN', (0,0), (0,-1), 'CENTER'),
        ('BOX', (0,0), (-1,-1), 0.5, COLOR_BORDER),
        ('INNERGRID', (0,0), (-1,-1), 0.5, COLOR_BORDER),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    
    # Adapt header text colors in checklist
    checklist_data[0][0] = Paragraph("<b>Etapa</b>", ParagraphStyle('W1', parent=body_style, textColor=colors.white))
    checklist_data[0][1] = Paragraph("<b>Ação</b>", ParagraphStyle('W2', parent=body_style, textColor=colors.white))
    checklist_data[0][2] = Paragraph("<b>Local</b>", ParagraphStyle('W3', parent=body_style, textColor=colors.white))

    story.append(checklist_table)

    # Build document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF gerado com sucesso em: {filename}")

if __name__ == "__main__":
    out_path = sys.argv[1] if len(sys.argv) > 1 else "Guia_Adequacao_Google_Play_Cultura_FM.pdf"
    create_pdf(out_path)

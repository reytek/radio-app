import sys
import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class OrcamentoNumberedCanvas(canvas.Canvas):
    """
    Canvas de duas etapas para numeração de páginas e cabeçalho/rodapé executivo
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
            self.draw_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_decorations(self, page_count):
        self.saveState()
        
        # Cabeçalho a partir da página 2
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#333333"))
            self.drawString(54, 750, "PROPOSTA COMERCIAL & ORÇAMENTO — APP MOBILE RÁDIO CULTURA FM 104,3")
            
            self.setStrokeColor(colors.HexColor("#E0E0E0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

        # Rodapé em todas as páginas
        self.setFont("Helvetica", 8.5)
        self.setFillColor(colors.HexColor("#666666"))
        self.drawString(54, 36, "Proposta de Desenvolvimento de Aplicativo Mobile — Confidencial")
        
        page_str = f"Página {self._pageNumber} de {page_count}"
        self.drawRightString(558, 36, page_str)
        
        self.setStrokeColor(colors.HexColor("#E0E0E0"))
        self.setLineWidth(0.5)
        self.line(54, 48, 558, 48)
        
        self.restoreState()


def create_orcamento_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    # Paleta de Cores
    COLOR_PRIMARY = colors.HexColor("#D87D00")   # Dourado / Amarelo Cultura
    COLOR_PRIMARY_DARK = colors.HexColor("#B26500")
    COLOR_SECONDARY = colors.HexColor("#1A1A1A") # Grafite Escuro
    COLOR_TEXT = colors.HexColor("#2C2C2C")      # Texto suave
    COLOR_BG_LIGHT = colors.HexColor("#F8F9FA")  # Fundo cartões
    COLOR_BORDER = colors.HexColor("#E2E8F0")
    COLOR_GREEN_BG = colors.HexColor("#E8F5E9")  # Fundo verde para valor
    COLOR_GREEN_BORDER = colors.HexColor("#A5D6A7")
    COLOR_GREEN_TEXT = colors.HexColor("#1B5E20")

    # Estilos Tipográficos
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.white,
        alignment=0,
        spaceAfter=4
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
        fontSize=13,
        leading=17,
        textColor=COLOR_SECONDARY,
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=COLOR_PRIMARY_DARK,
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14.5,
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

    price_title_style = ParagraphStyle(
        'PriceTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=COLOR_GREEN_TEXT,
        alignment=1,
        spaceAfter=2
    )

    price_value_style = ParagraphStyle(
        'PriceValue',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=COLOR_GREEN_TEXT,
        alignment=1,
        spaceAfter=4
    )

    price_sub_style = ParagraphStyle(
        'PriceSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13,
        textColor=COLOR_TEXT,
        alignment=1
    )

    story = []

    # BANNER DE CABEÇALHO
    header_data = [
        [
            Paragraph("PROPOSTA TÉCNICA & COMERCIAL", title_style),
        ],
        [
            Paragraph("Desenvolvimento e Implantação do Aplicativo Mobile <b>Android</b> — <b>Rádio Cultura FM 104,3</b>", subtitle_style)
        ]
    ]
    header_table = Table(header_data, colWidths=[504])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), COLOR_SECONDARY),
        ('PADDING', (0,0), (-1,-1), 16),
        ('BOTTOMPADDING', (0,1), (-1,1), 18),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LINEBELOW', (0,-1), (-1,-1), 3.5, COLOR_PRIMARY)
    ]))
    story.append(header_table)
    story.append(Spacer(1, 12))

    # METADADOS DA PROPOSTA
    meta_data = [
        [Paragraph("<b>Cliente:</b> Rádio Educativa de Picos (Cultura FM)", body_style), Paragraph("<b>Projeto:</b> Aplicativo Mobile Oficial", body_style)],
        [Paragraph("<b>Emissora:</b> 104,3 MHz — Picos/PI", body_style), Paragraph("<b>Plataforma:</b> Exclusivo Android (Google Play)", body_style)],
        [Paragraph("<b>Validade da Proposta:</b> 30 dias", body_style), Paragraph("<b>Data:</b> Fevereiro / 2026", body_style)]
    ]
    meta_table = Table(meta_data, colWidths=[252, 252])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), COLOR_BG_LIGHT),
        ('BOX', (0,0), (-1,-1), 0.5, COLOR_BORDER),
        ('INNERGRID', (0,0), (-1,-1), 0.5, COLOR_BORDER),
        ('PADDING', (0,0), (-1,-1), 7),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 10))

    # 1. OBJETIVO DO PROJETO
    story.append(Paragraph("1. Objetivo do Projeto & Plataforma", h1_style))
    story.append(Paragraph(
        "Apresentamos a proposta para o desenvolvimento, modernização e disponibilização do <b>Aplicativo Mobile Oficial da Rádio Cultura de Picos FM 104,3</b>. "
        "O presente projeto é voltado <b>exclusivamente para a plataforma Android (Google Play Store)</b>, não incluindo versão para iOS (iPhone / Apple App Store). "
        "O aplicativo tem como finalidade expandir a audiência da emissora para o ambiente digital dos smartphones Android com estabilidade de áudio, engajamento dos ouvintes e integração direta ao portal de notícias e canais de atendimento.",
        body_style
    ))

    # 2. ESCOPO DAS FUNCIONALIDADES INCLUSAS
    story.append(Paragraph("2. Funcionalidades e Recursos Inclusos", h1_style))
    
    features = [
        ("Streaming de Áudio ao Vivo em Alta Fidelidade:", "Transmissão estável e contínua com carregamento ultrarrápido do áudio oficial da rádio."),
        ("Reprodução em Segundo Plano (Background Audio):", "O ouvinte continua escutando a rádio enquanto usa outros apps (WhatsApp, redes sociais) ou com a tela do celular bloqueada."),
        ("Controles na Notificação e Tela de Bloqueio:", "Integração nativa de mídia no Android permitindo dar Play, Pause e visualizar o status diretamente da central de notificações."),
        ("Integração com Portal de Notícias:", "Aba exclusiva de notícias sincronizada com o portal oficial (culturadepicos.com.br), com leitor interno otimizado e fluido."),
        ("Canais de Interação Direta com o Ouvinte:", "Atalhos rápidos de 1 clique para WhatsApp do locutor/estúdio, pedidos de música, ligação telefônica e e-mail."),
        ("Presença nas Redes Sociais Oficiais:", "Acesso integrado às redes sociais da rádio (Instagram, Facebook, YouTube)."),
        ("Design Moderno, Leve e Personalizado:", "Interface elegante e intuitiva desenvolvida 100% alinhada à identidade visual e marca da emissora, com excelente usabilidade e baixo consumo de bateria."),
        ("Preparação e Conformidade para Google Play Store:", "Geração de pacote de produção otimizado (.aab), política de privacidade e conformidade com as diretrizes do Google.")
    ]

    for title, desc in features:
        story.append(Paragraph(f"• <b>{title}</b> {desc}", bullet_style))

    story.append(Spacer(1, 8))

    # 3. INVESTIMENTO E CONDIÇÕES COMERCIAIS
    story.append(Paragraph("3. Investimento & Condições Financeiras", h1_style))

    price_box_data = [
        [
            Paragraph("VALOR TOTAL DO INVESTIMENTO (PAGAMENTO ÚNICO)", price_title_style)
        ],
        [
            Paragraph("R$ 1.000,00", price_value_style)
        ],
        [
            Paragraph("<b>SEM MENSALIDADES</b> • Valor único pelo desenvolvimento e entrega do aplicativo", price_sub_style)
        ]
    ]
    price_table = Table(price_box_data, colWidths=[504])
    price_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), COLOR_GREEN_BG),
        ('BOX', (0,0), (-1,-1), 1.5, COLOR_GREEN_BORDER),
        ('PADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(price_table)
    story.append(Spacer(1, 10))

    # 4. TERMOS DE SUPORTE E ALTERAÇÕES FUTURAS
    story.append(Paragraph("4. Garantia, Suporte e Dependência de Sistemas Terceiros", h1_style))

    story.append(Paragraph("4.1. Suporte Técnico e Correção de Bugs Nativos (Incluso)", h2_style))
    story.append(Paragraph(
        "Está <b>totalmente incluso</b> no valor contratado o suporte técnico para correção de eventuais bugs, travamentos, falhas nativas de código "
        "ou incompatibilidades decorrentes de futuras atualizações do sistema operacional Android nos recursos existentes no escopo entregue.",
        body_style
    ))

    story.append(Paragraph("4.2. Integração com Sistemas Terceiros (Portal de Notícias / Streaming KF Mídia)", h2_style))
    story.append(Paragraph(
        "O aplicativo atua como <b>receptor e reprodutor das informações</b> fornecidas diretamente pelos servidores e plataformas contratados pela emissora "
        "(atualmente operados pelo sistema da <b>KF Mídia</b>, como o servidor de áudio streaming e o portal web).<br/><br/>"
        "<b>Esclarecimento Importante:</b> O aplicativo não produz as notícias nem gera o áudio da rádio; ele apenas busca e exibe o que está publicado no site e no streaming. "
        "Dessa forma, caso a empresa terceirizada (KF Mídia) ou a própria emissora realize alterações técnicas — tais como troca de links de transmissão, migração de plataforma, "
        "alteração de portas de áudio ou reestruturação no formato em que as notícias são cadastradas — essas mudanças podem afetar a exibição no aplicativo. "
        "Como essas situações decorrem de alterações externas de terceiros e <b>NÃO configuram defeito ou falha de programação no aplicativo em si</b>, "
        "as adaptações técnicas, reconfigurações e republicações necessárias <b>não estão inclusas no suporte gratuito/vitalício</b>, "
        "sendo orçadas e cobradas à parte como serviço avulso de manutenção sob demanda.",
        body_style
    ))

    story.append(Paragraph("4.3. Novas Telas e Recursos Inéditos (Sob Consulta)", h2_style))
    story.append(Paragraph(
        "Caso a rádio necessite, futuramente, de <b>desenvolvimento de versão para iOS (iPhone/Apple Store)</b>, <b>novas telas</b>, <b>redesign estrutural completo</b>, "
        "módulos de login/cadastro ou recursos inéditos não previstos no escopo inicial, será realizado alinhamento prévio com orçamento específico.",
        body_style
    ))

    story.append(Paragraph("4.4. Isenção de Mensalidades de Manutenção de Software", h2_style))
    story.append(Paragraph(
        "A emissora <b>não terá cobranças mensais recorrentes</b> pelo software desenvolvido. "
        "A emissora fica responsável apenas pelos custos diretos de seus provedores próprios existentes (hospedagem de site, servidor KF Mídia e conta Google Play caso aplicável).",
        body_style
    ))

    # Compilar Documento
    try:
        doc.build(story, canvasmaker=OrcamentoNumberedCanvas)
        print(f"Orçamento gerado com sucesso em: {filename}")
    except PermissionError:
        fallback = filename.replace(".pdf", "_Atualizado.pdf")
        doc_fb = SimpleDocTemplate(
            fallback,
            pagesize=letter,
            leftMargin=54,
            rightMargin=54,
            topMargin=54,
            bottomMargin=54
        )
        doc_fb.build(story, canvasmaker=OrcamentoNumberedCanvas)
        print(f"Arquivo original bloqueado por visualizador. Orçamento gerado com sucesso em: {fallback}")

if __name__ == "__main__":
    out_path = sys.argv[1] if len(sys.argv) > 1 else "Proposta_Orcamento_App_Cultura_FM.pdf"
    create_orcamento_pdf(out_path)

import sys
import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class PrivacyNumberedCanvas(canvas.Canvas):
    """
    Canvas de duas etapas para cálculo dinâmico de páginas e cabeçalho/rodapé padronizados.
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
        
        # Header (páginas > 1)
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#333333"))
            self.drawString(54, 750, "POLÍTICA DE PRIVACIDADE — RÁDIO CULTURA DE PICOS (104,3 FM)")
            
            self.setStrokeColor(colors.HexColor("#E0E0E0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

        # Footer (todas as páginas)
        self.setFont("Helvetica", 8.5)
        self.setFillColor(colors.HexColor("#666666"))
        self.drawString(54, 36, "Rádio Cultura FM 104,3 MHz — Documento Oficial de Privacidade e Conformidade LGPD")
        
        page_str = f"Página {self._pageNumber} de {page_count}"
        self.drawRightString(558, 36, page_str)
        
        self.setStrokeColor(colors.HexColor("#E0E0E0"))
        self.setLineWidth(0.5)
        self.line(54, 48, 558, 48)
        
        self.restoreState()


def create_privacy_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    # Cores personalizadas
    COLOR_PRIMARY = colors.HexColor("#F9A825")   # Amarelo/Dourado Cultura FM
    COLOR_SECONDARY = colors.HexColor("#1A1A1A") # Grafite Escuro
    COLOR_DARK = colors.HexColor("#111111")
    COLOR_TEXT = colors.HexColor("#2C2C2C")      # Texto suave
    COLOR_BG_LIGHT = colors.HexColor("#F8F9FA")  # Fundo claro de cartões
    COLOR_BORDER = colors.HexColor("#E2E8F0")
    COLOR_CONTACT_BG = colors.HexColor("#FFFDE7")# Fundo amarelo suave para contato
    COLOR_CONTACT_BORDER = colors.HexColor("#FFE082")

    # Estilos Tipográficos
    title_style = ParagraphStyle(
        'PrivacyTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=COLOR_PRIMARY,
        alignment=0,
        spaceAfter=4
    )

    subtitle_style = ParagraphStyle(
        'PrivacySubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=colors.white,
        alignment=0,
    )

    h1_style = ParagraphStyle(
        'PrivacyH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12.5,
        leading=16,
        textColor=COLOR_SECONDARY,
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'PrivacyBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14.5,
        textColor=COLOR_TEXT,
        spaceAfter=7
    )

    bullet_style = ParagraphStyle(
        'PrivacyBullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14,
        textColor=COLOR_TEXT,
        leftIndent=15,
        spaceAfter=5
    )

    contact_style = ParagraphStyle(
        'PrivacyContact',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14.5,
        textColor=COLOR_DARK,
        spaceAfter=4
    )

    story = []

    # BANNER DE CABEÇALHO
    header_data = [
        [
            Paragraph("Rádio Cultura de Picos — 104,3 FM", title_style),
        ],
        [
            Paragraph("Política de Privacidade do Aplicativo Mobile", subtitle_style)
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

    # FICHA INFORMATIVA
    meta_data = [
        [Paragraph("<b>Aplicativo:</b> Cultura de Picos", body_style), Paragraph("<b>Emissora:</b> Rádio Educativa de Picos", body_style)],
        [Paragraph("<b>Frequência:</b> FM 104,3 MHz", body_style), Paragraph("<b>Portal Oficial:</b> culturadepicos.com.br", body_style)],
        [Paragraph("<b>Conformidade:</b> LGPD & Google Play Store", body_style), Paragraph("<b>Última Atualização:</b> Fevereiro de 2026", body_style)]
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

    # APRESENTAÇÃO
    story.append(Paragraph(
        "A <b>Rádio Educativa de Picos (Cultura FM 104,3 MHz)</b> respeita a privacidade de seus ouvintes e leitores. "
        "Esta Política de Privacidade descreve como o nosso aplicativo mobile lida com as informações dos usuários, "
        "reafirmando nosso compromisso com a transparência, a Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018) "
        "e as diretrizes globais de segurança da Google Play Store.",
        body_style
    ))

    # SEÇÃO 1
    story.append(Paragraph("1. Coleta e Uso de Dados Pessoais", h1_style))
    story.append(Paragraph(
        "O aplicativo <b>Cultura de Picos</b> foi desenvolvido com o propósito de oferecer acesso gratuito, rápido e direto à transmissão ao vivo da rádio e ao portal de notícias locais e regionais.",
        body_style
    ))
    story.append(Paragraph("• <b>Sem Cadastro ou Login:</b> Nós <b>NÃO exigimos</b> cadastro, criação de conta, nome, e-mail, telefone ou senha para que você utilize as funcionalidades do aplicativo.", bullet_style))
    story.append(Paragraph("• <b>Nenhum Dado Sensível Coletado:</b> Não coletamos fotos, contatos da agenda, dados de localização GPS precisa, dados biométricos, dados financeiros ou arquivos pessoais do seu dispositivo.", bullet_style))

    # SEÇÃO 2
    story.append(Paragraph("2. Informações Técnicas de Rede e Conexão", h1_style))
    story.append(Paragraph(
        "Para possibilitar o funcionamento estável das transmissões e a exibição de conteúdos dinâmicos, são realizadas conexões diretas entre o aplicativo e os nossos servidores:",
        body_style
    ))
    story.append(Paragraph("• <b>Streaming de Áudio ao Vivo:</b> A reprodução contínua da rádio estabelece uma conexão HTTP/HTTPS com nossos servidores dedicados de transmissão de mídia (Icecast/Shoutcast) para entrega do sinal de áudio.", bullet_style))
    story.append(Paragraph("• <b>Notícias e Programação:</b> O aplicativo consulta via API o portal oficial (<code>culturadepicos.com.br</code>) para exibir matérias jornalísticas atualizadas e o título das músicas/programas em exibição no momento.", bullet_style))
    story.append(Paragraph("• <b>Logs Técnicos Transitórios:</b> Como em qualquer transmissão via internet, os servidores podem registrar temporariamente endereços IP e informações técnicas básicas de rede estritamente para viabilizar a entrega do sinal e prevenir abusos operacionais. Esses dados não são utilizados para identificação pessoal nem para criação de perfis comportamentais.", bullet_style))

    # SEÇÃO 3
    story.append(Paragraph("3. Reprodução em Segundo Plano (Foreground Service)", h1_style))
    story.append(Paragraph(
        "O aplicativo utiliza a permissão de áudio em segundo plano (<i>Foreground Service - Media Playback</i>) exclusivamente para permitir que a programação da rádio continue tocando enquanto você utiliza outros aplicativos ou com a tela do celular apagada. "
        "O controle da reprodução permanece sempre visível na central de notificações do sistema operacional do seu celular e pode ser pausado ou encerrado a qualquer instante por você.",
        body_style
    ))

    # SEÇÃO 4
    story.append(Paragraph("4. Links Externos e Redes Sociais", h1_style))
    story.append(Paragraph(
        "O aplicativo disponibiliza atalhos para facilitação de contato direto com a equipe da rádio (WhatsApp, Ligação Telefônica, E-mail) e links para nossas páginas nas redes sociais oficiais (Instagram, Facebook, YouTube). "
        "Ao clicar nesses links, você será direcionado aos respectivos aplicativos ou sites de terceiros, que possuem termos de uso e políticas de privacidade próprios sob responsabilidade de suas respectivas empresas mantenedoras.",
        body_style
    ))

    # SEÇÃO 5
    story.append(Paragraph("5. Visualização de Notícias (WebView)", h1_style))
    story.append(Paragraph(
        "A leitura detalhada de notícias utiliza um componente de visualização de conteúdo web (WebView) apontando estritamente para matérias publicadas no portal oficial <code>culturadepicos.com.br</code>. "
        "Não inserimos rastreadores externos ocultos, cookies de publicidade direcionada de terceiros ou anúncios invasivos não autorizados dentro desta navegação.",
        body_style
    ))

    # SEÇÃO 6
    story.append(Paragraph("6. Alterações nesta Política de Privacidade", h1_style))
    story.append(Paragraph(
        "Podemos atualizar esta Política de Privacidade periodicamente para refletir melhorias contínuas no aplicativo, inclusão de novos recursos ou ajustes em conformidade com as diretrizes legais e das lojas de aplicativos. Recomendamos a consulta periódica deste documento.",
        body_style
    ))

    # SEÇÃO 7
    story.append(Paragraph("7. Contato e Encarregado de Privacidade", h1_style))
    
    contact_data = [
        [
            Paragraph("<b>Rádio Educativa de Picos — Cultura FM 104,3 MHz</b>", contact_style),
        ],
        [
            Paragraph("Em caso de dúvidas sobre esta Política de Privacidade ou sobre o funcionamento do aplicativo, entre em contato conosco pelos canais oficiais:", contact_style)
        ],
        [
            Paragraph(
                "• <b>Endereço:</b> Rua Padre Madeira, 380 A - Centro, Picos - PI, CEP: 64.600-018<br/>"
                "• <b>E-mails Oficiais:</b> gestaoculturafm@gmail.com | financeiro@culturadepicos.com.br<br/>"
                "• <b>Telefone Comercial:</b> (89) 3422-9393<br/>"
                "• <b>WhatsApp do Ouvinte:</b> (89) 9 9983-0304<br/>"
                "• <b>Portal Web:</b> https://culturadepicos.com.br",
                contact_style
            )
        ]
    ]
    contact_table = Table(contact_data, colWidths=[504])
    contact_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), COLOR_CONTACT_BG),
        ('BOX', (0,0), (-1,-1), 1, COLOR_CONTACT_BORDER),
        ('PADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,0), 10),
        ('BOTTOMPADDING', (0,-1), (-1,-1), 10),
    ]))
    
    story.append(KeepTogether([contact_table]))

    # Compilar Documento
    doc.build(story, canvasmaker=PrivacyNumberedCanvas)
    print(f"PDF de Política de Privacidade gerado com sucesso em: {filename}")

if __name__ == "__main__":
    out_path = sys.argv[1] if len(sys.argv) > 1 else "Politica_de_Privacidade_Cultura_FM.pdf"
    create_privacy_pdf(out_path)

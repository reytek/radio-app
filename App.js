import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, FlatList, Linking, Dimensions, ActivityIndicator, Modal, Animated, Share, Easing, Alert, Platform, ScrollView } from 'react-native';
import { WebView } from 'react-native-webview';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import SCHEDULE_DEFAULT from './schedule.json';

const { width } = Dimensions.get('window');

const COLORS = {
  primary: '#F9A825', // Amarelo vibrante do logo
  secondary: '#FFD600', // Destaque
  accent: '#FF6F00', // Laranja do gradiente
  bg: '#0F0F0F', // Fundo quase preto mais moderno
  card: '#1E1E1E',
  text: '#FFFFFF',
  textDim: '#BDBDBD'
};

const DEFAULT_CONFIG = {
  stream_url: 'https://streaming.sistemakfmidia.com.br/listen/culturadepicoscombr/radio.mp3',
  metadata_api_url: 'https://streaming.sistemakfmidia.com.br/api/nowplaying/culturadepicoscombr',
  news_api_url: 'https://www.culturadepicos.com.br/noticias',
  whatsapp_url: 'https://api.whatsapp.com/send?phone=5589999830304',
  whatsapp_display: '(89) 9 9983 - 0304',
  phone_url: 'tel:558934229393',
  phone_display: '(89) 3422 - 9393',
  email: 'gestaoculturafm@gmail.com',
  email_secondary: 'financeiro@culturadepicos.com.br',
  address_line1: 'Rua Padre Madeira, 380 A - Centro',
  address_line2: 'Picos - PI, CEP: 64.600.018',
  instagram_url: 'https://www.instagram.com/culturafmdepicos/',
  facebook_url: 'https://www.facebook.com/culturadepicos',
  youtube_url: 'https://www.youtube.com/channel/UCvyovWJljPlaWzogEdJgGWw',
  privacy_policy_url: 'https://www.culturadepicos.com.br/politica-de-privacidade',
};

const REMOTE_CONFIG_URL = 'https://raw.githubusercontent.com/reytek/cultura-fm-config/main/config.json';

const decodeHtmlEntities = (str) => {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#8211;/g, '-')
    .replace(/&#8212;/g, '—')
    .replace(/&#8216;/g, '‘')
    .replace(/&#8217;/g, '’')
    .replace(/&#8220;/g, '“')
    .replace(/&#8221;/g, '”')
    .replace(/&#038;/g, '&')
    .replace(/&nbsp;/g, ' ');
};

const parseNewsFromHtml = (html) => {
  const items = [];
  const regex = /<a[^>]*href="(\/noticia\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  let count = 0;
  while ((match = regex.exec(html)) !== null && count < 30) {
    const link = match[1];
    const cardContent = match[2];
    
    // Extract title
    const titleMatch = cardContent.match(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/i);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    // Extract image
    const imgMatch = cardContent.match(/<img[^>]*src="([^"]+)"/i);
    const imageUrl = imgMatch ? imgMatch[1].trim() : '';

    // Extract excerpt
    const excerptMatch = cardContent.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const excerpt = excerptMatch ? excerptMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    // Extract category
    const catMatch = cardContent.match(/<span[^>]*style="[^"]*background-color[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const category = catMatch ? catMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    if (title && link) {
      count++;
      items.push({
        id: `kf-${count}-${link}`,
        title: decodeHtmlEntities(title),
        link: link.startsWith('http') ? link : `https://www.culturadepicos.com.br${link}`,
        imageUrl: imageUrl,
        excerpt: decodeHtmlEntities(excerpt),
        category: decodeHtmlEntities(category) || 'NOTÍCIA',
        date: new Date().toISOString()
      });
    }
  }
  return items;
};

const getCurrentProgram = (schedule) => {
  try {
    const list = Array.isArray(schedule) && schedule.length > 0 ? schedule : SCHEDULE_DEFAULT;
    const now = new Date();
    // Obtém o horário local no fuso horário do Brasil/Picos (UTC-3)
    const localTimeString = now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' });
    const localDate = new Date(localTimeString);
    const day = localDate.getDay();
    const currentMinutes = localDate.getHours() * 60 + localDate.getMinutes();

    for (const prog of list) {
      if (prog.dias_semana && prog.dias_semana.includes(day)) {
        const [hIni, mIni] = prog.hora_inicio.split(':').map(Number);
        const [hFim, mFim] = prog.hora_fim.split(':').map(Number);
        const startMin = hIni * 60 + mIni;
        let endMin = hFim * 60 + mFim;
        if (endMin === 0 || (hFim === 23 && mFim === 59)) {
          endMin = 24 * 60;
        }

        if (currentMinutes >= startMin && currentMinutes < endMin) {
          return {
            program: prog.nome,
            locutor: prog.locutor || ''
          };
        }
      }
    }
  } catch (err) {
    console.log('Erro ao calcular programa:', err);
  }
  return { program: 'Rádio Cultura de Picos', locutor: '104,3 FM - Ao Vivo' };
};

export default function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState(false);
  const [activeTab, setActiveTab] = useState('radio');
  const [metadata, setMetadata] = useState(() => {
    const initialProg = getCurrentProgram(SCHEDULE_DEFAULT);
    return {
      title: 'Rádio Cultura de Picos',
      artist: '104,3 FM - Ao Vivo',
      program: initialProg.program,
      locutor: initialProg.locutor
    };
  });
  const [selectedNews, setSelectedNews] = useState(null);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  // Carrega configuração remota dinâmica (com fallback seguro para configuração local)
  useEffect(() => {
    const fetchRemoteConfig = async () => {
      try {
        const response = await fetch(REMOTE_CONFIG_URL, { cache: 'no-cache' });
        if (response.ok) {
          const remoteData = await response.json();
          if (remoteData && typeof remoteData === 'object') {
            setConfig((prev) => ({ ...prev, ...remoteData }));
          }
        }
      } catch (err) {
        console.log('Utilizando configuração local padrão (offline fallback):', err);
      }
    };
    fetchRemoteConfig();
  }, []);

  // Configura o áudio global na inicialização
  useEffect(() => {
    const initAudio = async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'mixWithOthers',
        });
      } catch (err) {
        console.log('Erro ao configurar modo de áudio:', err);
      }
    };
    initAudio();
  }, []);

  // Controla o registro de controles na tela de bloqueio (essencial para Android background, se suportado)
  useEffect(() => {
    const updateLockScreen = async () => {
      if (player && typeof player.setActiveForLockScreen === 'function') {
        try {
          if (playerStatus?.playing) {
            await player.setActiveForLockScreen(true, {
              title: metadata.title,
              artist: metadata.program ? `${metadata.artist} • ${metadata.program}` : metadata.artist,
              albumTitle: 'Rádio Cultura de Picos 104,3 FM',
              artworkUrl: 'https://culturadepicos.com.br/wp-content/uploads/2023/11/logo.png'
            });
          } else {
            await player.setActiveForLockScreen(false);
          }
        } catch (err) {
          console.log('Erro ao configurar lock screen:', err);
        }
      }
    };
    updateLockScreen();
  }, [playerStatus?.playing, metadata.title, metadata.artist, metadata.program]);

  useEffect(() => {
    if (playerStatus?.playing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1000,
            easing: Easing.bezier(0.4, 0, 0.6, 1),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.bezier(0.4, 0, 0.6, 1),
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [playerStatus?.playing]);

  async function togglePlayback() {
    try {
      if (playerStatus?.playing) {
        player.pause();
      } else {
        player.replace(config.stream_url || DEFAULT_CONFIG.stream_url);
        player.play();
      }
    } catch (error) {
      console.log('Erro ao tocar rádio:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao tentar reproduzir a rádio. Verifique sua conexão.');
    }
  }

  const fetchMetadata = async () => {
    try {
      const progInfo = getCurrentProgram(config.schedule);
      
      const url = config.metadata_api_url || DEFAULT_CONFIG.metadata_api_url;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      const data = await response.json();
      
      let songTitle = 'Rádio Cultura de Picos';
      let songArtist = '104,3 FM - Ao Vivo';

      // 1. Formato AzuraCast da KF Mídia (novo)
      if (data?.now_playing?.song) {
        const title = data.now_playing.song.title ? data.now_playing.song.title.trim() : '';
        const artist = data.now_playing.song.artist ? data.now_playing.song.artist.trim() : '';
        const text = data.now_playing.song.text ? data.now_playing.song.text.trim() : '';

        if (title && artist && artist !== title) {
          songTitle = title;
          songArtist = artist;
        } else if (text) {
          songTitle = text;
          songArtist = '104,3 FM - Ao Vivo';
        } else if (title) {
          songTitle = title;
          songArtist = '104,3 FM - Ao Vivo';
        }
      } 
      // 2. Formato legado WordPress/getpgm.php (fallback)
      else if (data?.artista_ar || data?.musica_ar) {
        const artista = data.artista_ar ? data.artista_ar.trim() : '';
        const musica = data.musica_ar ? data.musica_ar.trim() : '';
        
        if (musica !== '') {
          songTitle = musica;
          songArtist = artista !== '' ? artista : '104,3 FM - Ao Vivo';
        } else if (artista !== '') {
          songTitle = artista;
          songArtist = '104,3 FM - Ao Vivo';
        }
      }
      
      setMetadata({ 
        title: songTitle, 
        artist: songArtist,
        program: progInfo.program,
        locutor: progInfo.locutor
      });
    } catch (error) {
      console.log('Erro ao buscar metadados:', error);
      const progInfo = getCurrentProgram(config.schedule);
      setMetadata(prev => ({ 
        ...prev, 
        program: progInfo.program, 
        locutor: progInfo.locutor 
      }));
    }
  };

  const fetchNews = async () => {
    setNewsLoading(true);
    setNewsError(false);
    try {
      const url = config.news_api_url || DEFAULT_CONFIG.news_api_url;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Falha ao buscar notícias');
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (Array.isArray(data)) {
          const formatted = data.map((item, idx) => ({
            id: item.id || `wp-${idx}`,
            title: decodeHtmlEntities(item.title?.rendered || item.title || ''),
            link: item.link,
            imageUrl: item._embedded?.['wp:featuredmedia']?.[0]?.source_url || item.imageUrl || '',
            excerpt: decodeHtmlEntities(item.excerpt?.rendered || item.excerpt || ''),
            category: 'NOTÍCIA',
            date: item.date || new Date().toISOString(),
          }));
          setNews(formatted);
          return;
        }
      }

      // Se for HTML (novo portal KF Mídia)
      const htmlText = await response.text();
      const parsedItems = parseNewsFromHtml(htmlText);
      if (parsedItems.length > 0) {
        setNews(parsedItems);
      } else {
        throw new Error('Nenhuma notícia encontrada no portal');
      }
    } catch (error) {
      console.log('Erro na busca de notícias:', error);
      setNewsError(true);
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
    fetchMetadata();
    const interval = setInterval(fetchMetadata, 15000); // Tenta atualizar a cada 15 segundos

    return () => clearInterval(interval);
  }, []);

  const renderRadio = () => (
    <View style={styles.tabContent}>
      <Image 
        source={require('./assets/logo.png')} 
        style={styles.logo}
        resizeMode="contain"
      />
      
      <View style={styles.playerCard}>
        <View style={styles.playerInfo}>
          {/* Badge do Programa no Ar */}
          <View style={styles.programBadge}>
            <Ionicons name="radio" size={13} color={COLORS.primary} style={{ marginRight: 6 }} />
            <Text style={styles.programBadgeText} numberOfLines={1}>
              {metadata.program}{metadata.locutor ? ` • ${metadata.locutor}` : ''}
            </Text>
          </View>

          {/* Nome da Música */}
          <Text style={styles.programTitle} numberOfLines={2}>{metadata.title}</Text>
          {/* Artista / Banda */}
          <Text style={styles.locutorName} numberOfLines={1}>{metadata.artist}</Text>
        </View>

        <Animated.View style={[styles.playButtonWrapper, { transform: [{ scale: pulseAnim }] }]}>
          <TouchableOpacity style={styles.playButtonTouchable} onPress={togglePlayback} disabled={playerStatus?.isBuffering}>
            <LinearGradient
              colors={['#FFC107', '#FF9800']}
              style={styles.playGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {playerStatus?.isBuffering ? (
                <ActivityIndicator color="black" size="large" />
              ) : (
                <Ionicons name={playerStatus?.playing ? "pause" : "play"} size={44} color="black" style={{ marginLeft: playerStatus?.playing ? 0 : 4 }} />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.socialRow}>
          <SocialIcon name="whatsapp" color={COLORS.primary} url={config.whatsapp_url || DEFAULT_CONFIG.whatsapp_url} />
          <SocialIcon name="instagram" color={COLORS.primary} url={config.instagram_url || DEFAULT_CONFIG.instagram_url} />
          <SocialIcon name="facebook" color={COLORS.primary} url={config.facebook_url || DEFAULT_CONFIG.facebook_url} />
          <SocialIcon name="youtube" color={COLORS.primary} url={config.youtube_url || DEFAULT_CONFIG.youtube_url} />
        </View>
      </View>
    </View>
  );

  const renderNews = () => (
    <View style={{ flex: 1 }}>
      {newsLoading && news.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loadingText}>Carregando notícias...</Text>
        </View>
      ) : newsError && news.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.primary} style={{ marginBottom: 10 }} />
          <Text style={styles.errorText}>Não foi possível carregar as notícias.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchNews}>
            <Text style={styles.retryButtonText}>Tentar Novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={news}
          keyExtractor={item => item.id.toString()}
          refreshing={newsLoading}
          onRefresh={fetchNews}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.newsCard} onPress={() => setSelectedNews(item)}>
              <Image 
                source={item.imageUrl ? { uri: item.imageUrl } : require('./assets/logo.png')} 
                style={styles.newsImage} 
                resizeMode="cover"
              />
              <View style={styles.newsInfo}>
                <View style={styles.newsHeaderRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <TouchableOpacity onPress={() => handleShare(item)} style={styles.miniShare}>
                    <Ionicons name="share-social" size={20} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
                {item.excerpt ? (
                  <Text style={styles.newsExcerpt} numberOfLines={2}>{item.excerpt}</Text>
                ) : null}
                <View style={styles.newsFooterRow}>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>{item.category || 'NOTÍCIA'}</Text>
                  </View>
                  <Text style={styles.newsDate}>📅 {new Date(item.date).toLocaleDateString('pt-BR')}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ padding: 20, paddingBottom: 125 }}
          ListHeaderComponent={<Text style={styles.sectionTitle}>Últimas Notícias</Text>}
        />
      )}

      <Modal 
        visible={!!selectedNews} 
        animationType="slide" 
        onRequestClose={() => setSelectedNews(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setSelectedNews(null)} style={styles.closeButton}>
              <Ionicons name="chevron-down" size={32} color={COLORS.primary} />
            </TouchableOpacity>
            <View style={styles.headerTextContainer}>
              <Text style={styles.modalTitle} numberOfLines={1}>Cultura Notícias</Text>
              <Text style={styles.modalSubtitle} numberOfLines={1}>{selectedNews?.title}</Text>
            </View>
            <TouchableOpacity onPress={() => handleShare(selectedNews)} style={styles.modalShareButton}>
              <Ionicons name="share-social" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          <WebView 
            source={{ uri: selectedNews?.link }} 
            style={styles.webview}
            startInLoadingState={true}
            onShouldStartLoadWithRequest={(request) => {
              const isDomain = request.url.match(/^https?:\/\/(www\.)?culturadepicos\.com\.br/);
              const isBlank = request.url.startsWith('about:blank');
              if (isDomain || isBlank) {
                return true;
              }
              Linking.openURL(request.url).catch(err => console.log('Erro ao abrir link externo:', err));
              return false;
            }}
            injectedJavaScript={`
              (function() {
                const hideSelectors = [
                  'header',
                  'header#topo',
                  '.kf-site-radio > header',
                  'footer',
                  '#promocoes',
                  'nav',
                  '.elementor-location-header',
                  '.elementor-location-footer',
                  '#logotopo',
                  '#no-ar',
                  '#voltarnews',
                  '.elementor-widget-theme-post-navigation',
                  '.elementor-section:has(.elementor-image-carousel)',
                  '.elementor-section:has(a[href*="instagram.com"])',
                  '.elementor-widget-container:has(.elementor-menu-toggle)',
                  'div[data-elementor-type="header"]',
                  '.elementor-top-section:first-of-type'
                ];
                
                const style = document.createElement('style');
                style.innerHTML = \`
                  \${hideSelectors.join(', ')} {
                    display: none !important;
                  }
                  #page { margin-top: 0 !important; padding-top: 0 !important; }
                  .elementor-section-wrap { padding-top: 0 !important; }
                  body { background-color: #FFFFFF !important; }
                  main, article { padding-top: 15px !important; }
                \`;
                document.head.appendChild(style);
                
                hideSelectors.forEach(selector => {
                  const elements = document.querySelectorAll(selector);
                  elements.forEach(el => el.style.display = 'none');
                });
              })();
              true;
            `}
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator color={COLORS.primary} size="large" />
              </View>
            )}
          />
        </View>
      </Modal>
    </View>
  );

  const handleShare = async (item) => {
    try {
      if (!item) return;
      await Share.share({
        message: `${item.title}\n\nConfira na Rádio Cultura de Picos:\n${item.link}`,
      });
    } catch (error) {
      console.log('Erro ao compartilhar:', error);
    }
  };

  const renderContact = () => (
    <View style={styles.tabContent}>
      <View style={styles.contactCard}>
        <Text style={[styles.contactTitle, { fontSize: 20 }]}>Rádio Educativa de Picos - Cultura FM</Text>
        
        <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL(config.phone_url || DEFAULT_CONFIG.phone_url)}>

          <Ionicons name="call" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>Telefone</Text>
            <Text style={styles.contactValue}>{config.phone_display || DEFAULT_CONFIG.phone_display}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL(config.whatsapp_url || DEFAULT_CONFIG.whatsapp_url)}>
          <Ionicons name="logo-whatsapp" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>WhatsApp</Text>
            <Text style={styles.contactValue}>{config.whatsapp_display || DEFAULT_CONFIG.whatsapp_display}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL(`mailto:${config.email || DEFAULT_CONFIG.email}`)}>
          <Ionicons name="mail" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>E-mail</Text>
            <Text style={[styles.contactValue, { fontSize: 13 }]} numberOfLines={1}>{config.email || DEFAULT_CONFIG.email}</Text>
            <Text style={[styles.contactValue, { fontSize: 13, marginTop: 0 }]} numberOfLines={1}>{config.email_secondary || DEFAULT_CONFIG.email_secondary}</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.contactItem}>
          <Ionicons name="location" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>Endereço</Text>
            <Text style={styles.contactValue}>{config.address_line1 || DEFAULT_CONFIG.address_line1}</Text>
            <Text style={[styles.contactValue, { marginTop: 0 }]}>{config.address_line2 || DEFAULT_CONFIG.address_line2}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.contactItem} onPress={() => setPrivacyModalVisible(true)}>
          <Ionicons name="shield-checkmark" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>Privacidade</Text>
            <Text style={styles.contactValue}>Política de Privacidade</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.socialRow, { marginTop: 20 }]}>
        <SocialIcon name="whatsapp" color={COLORS.primary} url={config.whatsapp_url || DEFAULT_CONFIG.whatsapp_url} />
        <SocialIcon name="instagram" color={COLORS.primary} url={config.instagram_url || DEFAULT_CONFIG.instagram_url} />
        <SocialIcon name="facebook" color={COLORS.primary} url={config.facebook_url || DEFAULT_CONFIG.facebook_url} />
        <SocialIcon name="youtube" color={COLORS.primary} url={config.youtube_url || DEFAULT_CONFIG.youtube_url} />
      </View>
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'radio': return renderRadio();
      case 'news': return renderNews();
      case 'contact': return renderContact();
      default: return renderRadio();
    }
  };

  return (
    <LinearGradient colors={['#1F140A', '#050505']} style={styles.container}>
      <StatusBar style="light" />

      {renderContent()}

      <View style={styles.tabBar}>
        <TabItem icon="radio" label="RÁDIO" active={activeTab === 'radio'} onPress={() => setActiveTab('radio')} />
        <TabItem icon="newspaper" label="NOTÍCIAS" active={activeTab === 'news'} onPress={() => setActiveTab('news')} />
        <TabItem icon="mail" label="CONTATO" active={activeTab === 'contact'} onPress={() => setActiveTab('contact')} />
      </View>

      <Modal
        visible={privacyModalVisible}
        animationType="slide"
        onRequestClose={() => setPrivacyModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setPrivacyModalVisible(false)} style={styles.closeButton}>
              <Ionicons name="chevron-down" size={32} color={COLORS.primary} />
            </TouchableOpacity>
            <View style={styles.headerTextContainer}>
              <Text style={styles.modalTitle}>Política de Privacidade</Text>
              <Text style={styles.modalSubtitle}>Rádio Cultura de Picos FM 104,3</Text>
            </View>
          </View>
          <ScrollView style={{ flex: 1, padding: 20 }}>
            <Text style={{ color: COLORS.primary, fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Política de Privacidade</Text>
            <Text style={{ color: COLORS.textDim, fontSize: 12, marginBottom: 15 }}>Última atualização: Fevereiro de 2026</Text>

            <Text style={{ color: COLORS.text, fontSize: 14, lineHeight: 20, marginBottom: 15 }}>
              A Rádio Educativa de Picos (Cultura FM 104,3 MHz) respeita a privacidade de seus ouvintes e leitores. Esta Política de Privacidade descreve como o nosso aplicativo mobile lida com as informações de seus usuários.
            </Text>

            <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: 'bold', marginTop: 10, marginBottom: 5 }}>1. Coleta e Uso de Dados Pessoais</Text>
            <Text style={{ color: COLORS.text, fontSize: 14, lineHeight: 20, marginBottom: 10 }}>
              • Sem Cadastro ou Login: Nós NÃO exigimos cadastro, criação de conta, nome, e-mail, telefone ou senha para que você utilize o aplicativo.{"\n"}
              • Nenhum Dado Sensível Coletado: Não coletamos fotos, contatos, localização GPS precisa, dados financeiros ou arquivos do seu dispositivo.
            </Text>

            <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: 'bold', marginTop: 10, marginBottom: 5 }}>2. Transmissão e Dados Técnicos</Text>
            <Text style={{ color: COLORS.text, fontSize: 14, lineHeight: 20, marginBottom: 10 }}>
              O aplicativo realiza conexões com os servidores oficiais da emissora (culturadepicos.com.br) para transmissão do áudio ao vivo e exibição das últimas notícias. Dados técnicos normais de rede (endereço IP temporário) são processados exclusivamente para entregar o áudio e notícias com qualidade.
            </Text>

            <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: 'bold', marginTop: 10, marginBottom: 5 }}>3. Reprodução em Segundo Plano</Text>
            <Text style={{ color: COLORS.text, fontSize: 14, lineHeight: 20, marginBottom: 10 }}>
              O aplicativo utiliza funcionalidade de áudio em segundo plano (Media Playback) para permitir que a rádio continue tocando enquanto você utiliza outros apps ou com a tela apagada. Você pode pausar o som a qualquer momento pela central de notificações do celular.
            </Text>

            <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: 'bold', marginTop: 10, marginBottom: 5 }}>4. Contato</Text>
            <Text style={{ color: COLORS.text, fontSize: 14, lineHeight: 20, marginBottom: 30 }}>
              Dúvidas sobre a privacidade? Entre em contato pelo e-mail: gestaoculturafm@gmail.com ou pelo telefone (89) 3422-9393.
            </Text>
          </ScrollView>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const SocialIcon = ({ name, color, url, bgColor }) => (
  <TouchableOpacity 
    style={[styles.socialBtn, bgColor && { backgroundColor: bgColor }]} 
    onPress={() => Linking.openURL(url)}
  >
    <FontAwesome5 name={name} size={22} color={color} />
  </TouchableOpacity>
);

const TabItem = ({ icon, label, active, onPress }) => (
  <TouchableOpacity style={styles.tabItem} onPress={onPress}>
    <Ionicons name={icon} size={active ? 28 : 24} color={active ? COLORS.primary : COLORS.textDim} />
    <Text style={[styles.tabLabel, { color: active ? COLORS.primary : COLORS.textDim }]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabContent: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 10, paddingBottom: 110 },
  logo: { width: width * 0.75, height: 130, marginBottom: 20, transform: [{ translateY: -35 }] },
  playerCard: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 35,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 10,
  },
  playerInfo: { alignItems: 'center', marginBottom: 25, width: '100%' },
  programBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(249, 168, 37, 0.15)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(249, 168, 37, 0.35)',
    marginBottom: 14,
    maxWidth: '92%',
  },
  programBadgeText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  programTitle: { color: COLORS.text, fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 8, letterSpacing: 0.5 },
  locutorName: { color: COLORS.primary, fontSize: 16, fontWeight: '500', textAlign: 'center', opacity: 0.9 },
  
  playButtonWrapper: { 
    width: 90, height: 90, 
    borderRadius: 45, 
    elevation: 25, 
    shadowColor: COLORS.accent, 
    shadowOpacity: 0.7, 
    shadowRadius: 25, 
    shadowOffset: { width: 0, height: 8 },
    marginBottom: 10 
  },
  playButtonTouchable: { flex: 1 },
  playGradient: { flex: 1, borderRadius: 45, alignItems: 'center', justifyContent: 'center' },
  
  socialRow: { flexDirection: 'row', marginTop: 35, width: '100%', justifyContent: 'center', gap: 20 },
  socialBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  
  sectionTitle: { color: COLORS.text, fontSize: 22, fontWeight: 'bold', marginBottom: 20, marginTop: 40 },
  newsCard: { backgroundColor: COLORS.card, borderRadius: 20, marginBottom: 20, overflow: 'hidden', borderBottomWidth: 3, borderBottomColor: COLORS.primary },
  newsImage: { width: '100%', height: 200 },
  newsInfo: { padding: 15 },
  newsTitle: { color: COLORS.text, fontSize: 17, fontWeight: 'bold', lineHeight: 22 },
  newsExcerpt: { color: COLORS.textDim, fontSize: 13, lineHeight: 18, marginTop: 6 },
  newsFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  categoryBadge: { backgroundColor: 'rgba(249, 168, 37, 0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(249, 168, 37, 0.3)' },
  categoryBadgeText: { color: COLORS.primary, fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' },
  newsDate: { color: COLORS.textDim, fontSize: 12 },
 
  tabBar: { 
    flexDirection: 'row', 
    height: 110, 
    backgroundColor: '#0A0A0A', 
    borderTopWidth: 1, 
    borderTopColor: '#222',
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingBottom: 42
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 11, marginTop: 4, fontWeight: '700' },

  // Estilos do Modal de Notícias
  modalContainer: { flex: 1, backgroundColor: COLORS.bg },
  modalHeader: { 
    height: 70, 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 15, 
    backgroundColor: '#1A1A1A',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingTop: 10
  },
  closeButton: { padding: 5 },
  headerTextContainer: { flex: 1, marginLeft: 10 },
  modalTitle: { color: COLORS.text, fontSize: 16, fontWeight: 'bold' },
  modalSubtitle: { color: COLORS.primary, fontSize: 12 },
  webview: { flex: 1, backgroundColor: 'transparent' },
  loadingOverlay: { 
    position: 'absolute', 
    top: 0, left: 0, right: 0, bottom: 0, 
    backgroundColor: COLORS.bg, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },

  // Estilos da aba Contato
  contactCard: {
    backgroundColor: COLORS.card,
    borderRadius: 25,
    padding: 25,
    width: '100%',
    borderWidth: 1,
    borderColor: '#333',
  },
  contactTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center'
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  contactTextContent: {
    marginLeft: 15,
    flex: 1,
  },
  contactLabel: {
    color: COLORS.textDim,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  contactValue: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2
  },
  newsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  miniShare: {
    padding: 5,
  },
  modalShareButton: {
    padding: 10,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: COLORS.textDim,
    fontSize: 16,
    marginTop: 10,
  },
  errorText: {
    color: COLORS.text,
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  retryButtonText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 15,
  }
});

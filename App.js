import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, FlatList, Linking, Dimensions, ActivityIndicator, Modal, Animated, Share, Easing, Alert, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

export default function App() {
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState(false);
  const [activeTab, setActiveTab] = useState('radio');
  const [metadata, setMetadata] = useState({ title: 'Rádio Cultura de Picos', artist: '104,3 FM - Ao Vivo' });
  const [selectedNews, setSelectedNews] = useState(null);
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const [showBatteryModal, setShowBatteryModal] = useState(false);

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

  // Verifica se o aviso de bateria deve ser exibido no Android
  useEffect(() => {
    const checkBatteryOptimizations = async () => {
      if (Platform.OS === 'android') {
        try {
          const value = await AsyncStorage.getItem('@dismissed_battery_warning');
          if (value !== 'true') {
            setTimeout(() => {
              setShowBatteryModal(true);
            }, 2500);
          }
        } catch (e) {
          console.log('Erro ao ler AsyncStorage:', e);
        }
      }
    };
    checkBatteryOptimizations();
  }, []);

  const handleConfigureBattery = async () => {
    setShowBatteryModal(false);
    try {
      await AsyncStorage.setItem('@dismissed_battery_warning', 'true');
      try {
        await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
      } catch (err) {
        console.log('Erro ao enviar intent:', err);
        Linking.openSettings(); // Fallback
      }
    } catch (e) {
      console.log('Erro ao salvar AsyncStorage:', e);
    }
  };

  const handleDismissBattery = async () => {
    setShowBatteryModal(false);
    try {
      await AsyncStorage.setItem('@dismissed_battery_warning', 'true');
    } catch (e) {
      console.log('Erro ao salvar AsyncStorage:', e);
    }
  };

  // Controla o registro de controles na tela de bloqueio (essencial para Android background, se suportado)
  useEffect(() => {
    const updateLockScreen = async () => {
      if (player && typeof player.setActiveForLockScreen === 'function') {
        try {
          if (playerStatus?.playing) {
            await player.setActiveForLockScreen(true, {
              title: metadata.title,
              artist: metadata.artist,
              albumTitle: 'Rádio Cultura de Picos',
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
  }, [playerStatus?.playing, metadata.title, metadata.artist]);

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
        player.replace(null);
      } else {
        player.replace('https://str02.kfmidia.com.br:6672/stream');
        player.play();
      }
    } catch (error) {
      console.log('Erro ao tocar rádio:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao tentar reproduzir a rádio. Verifique sua conexão.');
    }
  }

  const fetchMetadata = async () => {
    try {
      // Utiliza a API oficial do site para buscar a programação/música em tempo real
      const response = await fetch('https://culturadepicos.com.br/getpgm.php');
      const data = await response.json();
      
      let title = 'Rádio Cultura de Picos';
      let artist = '104,3 FM - Ao Vivo';

      // Lógica espelhada do site: artista_ar e musica_ar
      if (data?.artista_ar || data?.musica_ar) {
        const artista = data.artista_ar ? data.artista_ar.trim() : '';
        const musica = data.musica_ar ? data.musica_ar.trim() : '';
        
        if (musica !== '') {
          // Se tem música tocando, exibe a música como principal e o programa/locutor embaixo
          title = musica;
          artist = artista !== '' ? artista : '104,3 FM - Ao Vivo';
        } else if (artista !== '') {
          // Se não tem música específica (apenas programação ao vivo)
          title = artista;
          artist = '104,3 FM - Ao Vivo';
        }
      }
      
      setMetadata({ title, artist });
    } catch (error) {
      console.log('Erro ao buscar metadados da API do site:', error);
      // Fallback
      setMetadata({ title: 'Rádio Cultura de Picos', artist: '104,3 FM - Ao Vivo' });
    }
  };

  const fetchNews = async () => {
    setNewsLoading(true);
    setNewsError(false);
    try {
      const response = await fetch('https://culturadepicos.com.br/wp-json/wp/v2/posts?_embed&per_page=10');
      if (!response.ok) {
        throw new Error('Falha ao buscar notícias');
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setNews(data);
      } else {
        throw new Error('Retorno inválido da API de notícias');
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
          <Text style={styles.programTitle} numberOfLines={2}>{metadata.title}</Text>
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
          <SocialIcon name="whatsapp" color={COLORS.primary} url="https://api.whatsapp.com/send?phone=5589999830304" />
          <SocialIcon name="instagram" color={COLORS.primary} url="https://www.instagram.com/culturafmdepicos/" />
          <SocialIcon name="facebook" color={COLORS.primary} url="https://www.facebook.com/culturadepicos" />
          <SocialIcon name="youtube" color={COLORS.primary} url="https://www.youtube.com/channel/UCvyovWJljPlaWzogEdJgGWw" />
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
                source={item._embedded?.['wp:featuredmedia']?.[0]?.source_url ? { uri: item._embedded['wp:featuredmedia'][0].source_url } : require('./assets/logo.png')} 
                style={styles.newsImage} 
                resizeMode="cover"
              />
              <View style={styles.newsInfo}>
                <View style={styles.newsHeaderRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{decodeHtmlEntities(item.title.rendered)}</Text>
                  <TouchableOpacity onPress={() => handleShare(item)} style={styles.miniShare}>
                    <Ionicons name="share-social" size={20} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.newsDate}>📅 {new Date(item.date).toLocaleDateString('pt-BR')}</Text>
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
              <Text style={styles.modalSubtitle} numberOfLines={1}>{decodeHtmlEntities(selectedNews?.title?.rendered)}</Text>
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
                  /* Garante que o fundo do site não contraste mal com o app */
                  body { background-color: #FFFFFF !important; }
                \`;
                document.head.appendChild(style);
                
                // Remove via JS também para garantir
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
      await Share.share({
        message: `${decodeHtmlEntities(item.title.rendered)}\n\nConfira na Rádio Cultura de Picos:\n${item.link}`,
      });
    } catch (error) {
      console.log('Erro ao compartilhar:', error);
    }
  };

  const renderContact = () => (
    <View style={styles.tabContent}>
      <View style={styles.contactCard}>
        <Text style={[styles.contactTitle, { fontSize: 20 }]}>Rádio Educativa de Picos - Cultura FM</Text>
        
        <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL('tel:558934229393')}>
          <Ionicons name="call" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>Telefone</Text>
            <Text style={styles.contactValue}>(89) 3422 - 9393</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL('https://api.whatsapp.com/send?phone=5589999830304')}>
          <Ionicons name="logo-whatsapp" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>WhatsApp</Text>
            <Text style={styles.contactValue}>(89) 9 9983 - 0304</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL('mailto:gestaoculturafm@gmail.com')}>
          <Ionicons name="mail" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>E-mail</Text>
            <Text style={[styles.contactValue, { fontSize: 13 }]} numberOfLines={1}>gestaoculturafm@gmail.com</Text>
            <Text style={[styles.contactValue, { fontSize: 13, marginTop: 0 }]} numberOfLines={1}>financeiro@culturadepicos.com.br</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.contactItem}>
          <Ionicons name="location" size={24} color={COLORS.primary} />
          <View style={styles.contactTextContent}>
            <Text style={styles.contactLabel}>Endereço</Text>
            <Text style={styles.contactValue}>Rua Padre Madeira, 380 A - Centro</Text>
            <Text style={[styles.contactValue, { marginTop: 0 }]}>Picos - PI, CEP: 64.600.018</Text>
          </View>
        </View>
      </View>

      <View style={[styles.socialRow, { marginTop: 20 }]}>
        <SocialIcon name="whatsapp" color={COLORS.primary} url="https://api.whatsapp.com/send?phone=5589999830304" />
        <SocialIcon name="instagram" color={COLORS.primary} url="https://www.instagram.com/culturafmdepicos/" />
        <SocialIcon name="facebook" color={COLORS.primary} url="https://www.facebook.com/culturadepicos" />
        <SocialIcon name="youtube" color={COLORS.primary} url="https://www.youtube.com/channel/UCvyovWJljPlaWzogEdJgGWw" />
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

      {/* Modal de Configuração de Bateria para Android */}
      <Modal
        visible={showBatteryModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowBatteryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.batteryModalCard}>
            <LinearGradient
              colors={['#FF6F00', '#F9A825']}
              style={styles.batteryHeaderGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="battery-dead" size={28} color="black" />
              <Text style={styles.batteryModalTitle}>Segundo Plano</Text>
            </LinearGradient>
            
            <View style={styles.batteryModalBody}>
              <Text style={styles.batteryModalText}>
                Para ouvir a rádio em segundo plano ou com a tela bloqueada sem cortes, é necessário desativar as restrições de bateria deste aplicativo.
              </Text>
              
              <Text style={styles.batteryModalInstruction}>
                Ao clicar abaixo, nas configurações que abrirem, altere a opção de economia para {"\n"}
                <Text style={{ fontWeight: 'bold', color: COLORS.primary }}>"Sem restrições"</Text>.
              </Text>

              <TouchableOpacity style={styles.batteryConfirmBtn} onPress={handleConfigureBattery}>
                <Text style={styles.batteryConfirmBtnText}>Configurar Agora</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.batteryDismissBtn} onPress={handleDismissBattery}>
                <Text style={styles.batteryDismissBtnText}>Não mostrar novamente</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  playerInfo: { alignItems: 'center', marginBottom: 35 },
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
  newsDate: { color: COLORS.textDim, fontSize: 13, marginTop: 8 },
 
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
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  batteryModalCard: {
    width: '100%',
    backgroundColor: '#1E1E1E',
    borderRadius: 25,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#333',
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 }
  },
  batteryHeaderGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 25,
    gap: 15
  },
  batteryModalTitle: {
    color: 'black',
    fontSize: 20,
    fontWeight: '800'
  },
  batteryModalBody: {
    padding: 20,
    alignItems: 'center'
  },
  batteryModalText: {
    color: '#FFF',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 15
  },
  batteryModalInstruction: {
    color: '#BDBDBD',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    width: '100%',
    marginBottom: 20
  },
  batteryConfirmBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    width: '100%',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    elevation: 3
  },
  batteryConfirmBtnText: {
    color: 'black',
    fontWeight: 'bold',
    fontSize: 16
  },
  batteryDismissBtn: {
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center'
  },
  batteryDismissBtnText: {
    color: '#BDBDBD',
    fontSize: 14,
    textDecorationLine: 'underline'
  }
});

import React, { Component } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ImageBackground,
  Dimensions,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useFonts, BreeSerif_400Regular } from '@expo-google-fonts/bree-serif';

const API_URL = 'https://api-mural.onrender.com/recados';
const { width, height } = Dimensions.get('window');

// Importar as imagens com o caminho ajustado para a pasta 'assets'
const fundoImage = require('./assets/fundo2.png');

// Cores dos recados
const CORES_RECADO = ['#FEEA84', '#99D5F0', '#F9C0C3', '#B4E0C4']; // Amarelo, Azul, Rosa, Verde

// Componente funcional para lidar com o carregamento da fonte
const AppWithFonts = () => {
  let [fontsLoaded] = useFonts({
    BreeSerif_400Regular,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text>Carregando...</Text>
      </View>
    );
  }

  return <App />;
};

class App extends Component {
  state = {
    recados: [],
    autor: '',
    mensagem: '',
    isModalVisible: false,
    carregando: false,
    ordenadoPorAutor: false,
  };

  componentDidMount() {
    this.buscarRecados();
  }

  buscarRecados = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`Erro ao buscar dados: ${response.statusText}`);
      }
      const recados = await response.json();
      const recadosOrdenadosPorData = [...recados].sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));
      this.setState({ recados: recadosOrdenadosPorData });
    } catch (error) {
      console.error('Falha ao carregar o mural:', error);
      Alert.alert(
        'Erro',
        'Não foi possível carregar os recados. Verifique a conexão.'
      );
    }
  };

  formatarData = (dataISO) => {
    const data = new Date(dataISO);
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();
    const horas = String(data.getHours()).padStart(2, '0');
    const minutos = String(data.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano}, ${horas}:${minutos}`;
  };

  handleEnviarRecado = async () => {
    const { autor, mensagem } = this.state;
    if (!autor.trim() || !mensagem.trim()) {
      Alert.alert('Atenção', 'Por favor, preencha seu nome e a mensagem.');
      return;
    }
    this.setState({ carregando: true });
    try {
      const novoRecado = { autor, mensagem };
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(novoRecado),
      });
      if (!response.ok) {
        throw new Error('Falha ao enviar o recado para a API.');
      }
      Alert.alert('Sucesso!', 'Seu recado foi publicado no mural.');
      this.setState({ autor: '', mensagem: '', isModalVisible: false });
      this.buscarRecados();
    } catch (error) {
      console.error('Erro ao enviar recado:', error);
      Alert.alert(
        'Erro',
        'Não foi possível enviar seu recado. Tente novamente.'
      );
    } finally {
      this.setState({ carregando: false });
    }
  };

  toggleModal = () => {
    this.setState((prevState) => ({
      isModalVisible: !prevState.isModalVisible,
      autor: '',
      mensagem: '',
    }));
  };

  ordenarRecadosPorAutor = () => {
    this.setState((prevState) => {
      let recadosOrdenados;
      if (prevState.ordenadoPorAutor) {
        recadosOrdenados = [...prevState.recados].sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));
      } else {
        recadosOrdenados = [...prevState.recados].sort((a, b) => {
          const autorA = a.autor.toUpperCase();
          const autorB = b.autor.toUpperCase();
          if (autorA < autorB) return -1;
          if (autorA > autorB) return 1;
          return 0;
        });
      }
      return {
        recados: recadosOrdenados,
        ordenadoPorAutor: !prevState.ordenadoPorAutor,
      };
    });
  };

  renderPostIt = (recado, index) => {
    const backgroundColor = CORES_RECADO[index % CORES_RECADO.length];

    return (
      <View key={recado._id} style={[styles.recadoContainer, { backgroundColor }]}>
        <View style={styles.recadoContent}>
          <Text style={styles.recadoAutor}>{recado.autor}</Text>
          <ScrollView style={styles.recadoTextScroll}>
            <Text style={styles.recadoMensagem}>{recado.mensagem}</Text>
          </ScrollView>
          <Text style={styles.recadoData}>
            {this.formatarData(recado.data_criacao)}
          </Text>
        </View>
      </View>
    );
  };

  render() {
    const { recados, autor, mensagem, isModalVisible, carregando, ordenadoPorAutor } = this.state;

    return (
      <ImageBackground source={fundoImage} style={styles.background}>
        <View style={styles.header}>
          <Text style={styles.titleText}>Mural de avisos</Text>
          <TouchableOpacity
            style={styles.ordenarButton}
            onPress={this.ordenarRecadosPorAutor}
          >
            <Text style={styles.ordenarButtonText}>
              {ordenadoPorAutor ? 'Reordenar por data' : 'Reordenar por autor'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.muralContainer}>
          {recados.map(this.renderPostIt)}
        </ScrollView>

        <TouchableOpacity style={styles.addButton} onPress={this.toggleModal}>
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>

        <Modal
          animationType="fade"
          transparent={true}
          visible={isModalVisible}
          onRequestClose={this.toggleModal}
        >
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPressOut={this.toggleModal}>
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
              <TouchableOpacity style={styles.closeButton} onPress={this.toggleModal}>
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Novo aviso</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Nome do autor:</Text>
                <TextInput
                  style={[styles.input, { fontFamily: 'BreeSerif_400Regular' }]}
                  placeholder="Escreva aqui seu nome"
                  placeholderTextColor="#b3b3b3"
                  value={autor}
                  onChangeText={(text) => this.setState({ autor: text })}
                />
              </View>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Aviso:</Text>
                <TextInput
                  style={[styles.input, styles.textArea, { fontFamily: 'BreeSerif_400Regular', textAlignVertical: 'top' }]}
                  placeholder="Escreva aqui seu aviso"
                  placeholderTextColor="#b3b3b3"
                  value={mensagem}
                  onChangeText={(text) => this.setState({ mensagem: text })}
                  multiline
                />
              </View>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={this.handleEnviarRecado}
                disabled={carregando}
              >
                <Text style={styles.submitButtonText}>
                  {carregando ? 'Adicionando...' : 'Adicionar'}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </ImageBackground>
    );
  }
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  background: {
    flex: 1,
    resizeMode: 'cover',
    width: '100%',
    height: '100%',
  },
  header: {
    paddingTop: 50,
    alignItems: 'center',
  },
  titleText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    backgroundColor: 'transparent',
    fontFamily: 'BreeSerif_400Regular',
    paddingHorizontal: 20,
  },
  ordenarButton: {
    marginTop: 10,
    backgroundColor: 'white',
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  ordenarButtonText: {
    color: '#000',
    fontSize: 14,
    fontFamily: 'BreeSerif_400Regular',
  },
  muralContainer: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  recadoContainer: {
    width: '80%',
    minHeight: 180,
    marginBottom: 20,
    paddingVertical: 20, // Espaçamento interno para o conteúdo
    paddingHorizontal: 15,
    borderRadius: 10, // Arredonda os cantos da caixa
    shadowColor: '#000', // Sombra para dar profundidade
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  recadoContent: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  recadoTextScroll: {
    flex: 1,
  },
  recadoAutor: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'left',
    fontFamily: 'BreeSerif_400Regular',
  },
  recadoMensagem: {
    fontSize: 14,
    textAlign: 'left',
    lineHeight: 18,
    color: '#000',
    fontFamily: 'BreeSerif_400Regular',
  },
  recadoData: {
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 5,
    color: '#555',
    textAlign: 'right',
    fontFamily: 'BreeSerif_400Regular',
  },
  addButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  addButtonText: {
    fontSize: 40,
    color: '#000',
    lineHeight: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#D1A384',
    borderRadius: 20,
    padding: 25,
    paddingTop: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    fontFamily: 'BreeSerif_400Regular',
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: 'BreeSerif_400Regular',
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    fontFamily: 'BreeSerif_400Regular',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#000',
  },
  textArea: {
    minHeight: 120,
  },
  submitButton: {
    backgroundColor: '#fff',
    borderRadius: 25,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
    width: '65%', 
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  submitButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'BreeSerif_400Regular',
  },
});

export default AppWithFonts;

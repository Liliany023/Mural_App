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
  Image,
  Dimensions,
  Modal,
} from 'react-native';

const API_URL = 'https://api-mural.onrender.com/recados';
const { width, height } = Dimensions.get('window');

// Importar as imagens com o caminho ajustado para a pasta 'assets'
const fundoImage = require('./assets/fundo2.png');
const recadoAmareloImage = require('./assets/recado-amarelo.png');
const recadoAzulImage = require('./assets/recado-azul.png');
const recadoRosaImage = require('./assets/recado-rosa.png');
const recadoVerdeImage = require('./assets/recado-verde.png');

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
      console.log('Tentando buscar recados da API...');
      const response = await fetch(API_URL);
      if (!response.ok) {
        console.error(`Erro na resposta da API: ${response.statusText}`);
        throw new Error(`Erro ao buscar dados: ${response.statusText}`);
      }
      const recados = await response.json();
      console.log('Recados recebidos:', recados);
      // Ordenar por data (do mais novo para o mais antigo) por padrão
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
        // Se já está ordenado por autor, reordena por data
        recadosOrdenados = [...prevState.recados].sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));
      } else {
        // Ordena por autor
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
    const postItImages = [
      recadoAmareloImage,
      recadoAzulImage,
      recadoRosaImage,
      recadoVerdeImage,
    ];
    const imageSource = postItImages[index % postItImages.length];

    return (
      <View key={recado._id} style={styles.recadoContainer}>
        <ImageBackground source={imageSource} style={styles.recadoPost}>
          <Text style={styles.recadoAutor}>{recado.autor}</Text>
          <Text style={styles.recadoMensagem}>{recado.mensagem}</Text>
          <Text style={styles.recadoData}>
            {this.formatarData(recado.data_criacao)}
          </Text>
        </ImageBackground>
      </View>
    );
  };

  render() {
    const { recados, autor, mensagem, isModalVisible, carregando, ordenadoPorAutor } =
      this.state;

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

        <TouchableOpacity
          style={styles.addButton}
          onPress={this.toggleModal}
        >
          <View style={styles.addButtonContent}>
            <Text style={styles.addButtonText}>+</Text>
          </View>
        </TouchableOpacity>

        <Modal
          animationType="fade"
          transparent={true}
          visible={isModalVisible}
          onRequestClose={this.toggleModal}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Novo aviso</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Nome do autor:</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Escreva aqui seu nome"
                  placeholderTextColor="#999"
                  value={autor}
                  onChangeText={(text) => this.setState({ autor: text })}
                />
              </View>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Aviso:</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Escreva aqui seu aviso"
                  placeholderTextColor="#999"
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
          </View>
        </Modal>
      </ImageBackground>
    );
  }
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: 'cover',
    width: width,
    height: height,
    paddingTop: 50,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  titleText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 5,
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  ordenarButton: {
    marginTop: 10,
    backgroundColor: 'white',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  ordenarButtonText: {
    color: '#000',
    fontSize: 14,
  },
  muralContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center', // Garante que os post-its sejam centralizados horizontalmente
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  recadoContainer: {
    // A largura foi ajustada para ser flexível e se adaptar à tela
    width: '45%', // Ajustado para 45% para que caibam dois por linha com margem
    margin: 5,
  },
  recadoPost: {
    minHeight: 150,
    paddingTop: 30,
    paddingHorizontal: 15,
    paddingBottom: 15,
    resizeMode: 'contain',
    justifyContent: 'space-between',
  },
  recadoAutor: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'left',
  },
  recadoMensagem: {
    fontSize: 14,
    flex: 1,
    textAlign: 'left',
    lineHeight: 18,
  },
  recadoData: {
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 5,
    color: '#555',
    textAlign: 'right',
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
  addButtonContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    borderColor: '#ccc',
    borderWidth: 1,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#34a853',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default App;
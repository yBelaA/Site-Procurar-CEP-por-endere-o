class BuscaCEP {
    constructor() {
        this.form = document.getElementById('cepForm');
        this.btnBuscar = document.getElementById('btnBuscar');
        this.resultado = document.getElementById('resultado');
        this.resultadosMultiplos = document.getElementById('resultadosMultiplos');
        this.listaResultados = document.getElementById('listaResultados');
        this.erro = document.getElementById('erro');
        this.loading = document.getElementById('loading');
        
        this.init();
    }

    init() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    async handleSubmit(e) {
        e.preventDefault();

        // Obter valores do formulário
        const logradouro = document.getElementById('logradouro').value.trim();
        const bairro = document.getElementById('bairro').value.trim();
        const cidade = document.getElementById('cidade').value.trim();
        const estado = document.getElementById('estado').value;

        // Validar campos obrigatórios
        if (!this.validarCampos(logradouro, cidade, estado)) {
            return;
        }

        // Mostrar loading e esconder resultados anteriores
        this.mostrarLoading();
        this.esconderResultados();

        try {
            // Buscar CEP
            const resultados = await this.buscarCEP(logradouro, cidade, estado);
            
            if (resultados && resultados.length > 0) {
                // Filtrar por bairro se informado
                const resultadosFiltrados = bairro ? 
                    this.filtrarPorBairro(resultados, bairro) : 
                    resultados;
                
                if (resultadosFiltrados.length === 0) {
                    this.mostrarErro(`Nenhum CEP encontrado para o bairro "${bairro}". A oncinha não achou nada! 🐯`);
                } else if (resultadosFiltrados.length === 1) {
                    this.mostrarResultado(resultadosFiltrados[0]);
                } else {
                    this.mostrarResultadosMultiplos(resultadosFiltrados);
                }
            } else {
                this.mostrarErro('Nenhum CEP encontrado para este endereço. A oncinha não achou nada! 🐯');
            }
        } catch (error) {
            this.mostrarErro('Erro ao buscar CEP. A oncinha ficou confusa! Tente novamente. 🐆');
            console.error('Erro:', error);
        } finally {
            this.esconderLoading();
        }
    }

    validarCampos(logradouro, cidade, estado) {
        if (!logradouro) {
            this.mostrarErro('Por favor, informe o logradouro. A oncinha precisa saber onde procurar! 🐾');
            return false;
        }

        if (!cidade) {
            this.mostrarErro('Por favor, informe a cidade. A oncinha não sabe qual cidade explorar! 🌆');
            return false;
        }

        if (!estado) {
            this.mostrarErro('Por favor, selecione o estado. A oncinha precisa saber qual território explorar! 🗺️');
            return false;
        }

        return true;
    }

    filtrarPorBairro(resultados, bairroBuscado) {
        const bairroFormatado = this.formatarTexto(bairroBuscado).toLowerCase();
        
        return resultados.filter(item => {
            if (!item.bairro) return false;
            const bairroItem = this.formatarTexto(item.bairro).toLowerCase();
            return bairroItem.includes(bairroFormatado) || bairroFormatado.includes(bairroItem);
        });
    }

    async buscarCEP(logradouro, cidade, estado) {
        // Limpar e formatar os dados para a URL
        const logradouroFormatado = this.formatarTexto(logradouro);
        const cidadeFormatada = this.formatarTexto(cidade);
        const estadoFormatado = estado.toUpperCase();

        // URL da API ViaCEP
        const url = `https://viacep.com.br/ws/${estadoFormatado}/${cidadeFormatada}/${logradouroFormatado}/json/`;

        try {
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error('Erro na requisição');
            }

            const data = await response.json();

            // Verificar se retornou erro
            if (data.erro) {
                return null;
            }

            // Se for um array (múltiplos resultados)
            if (Array.isArray(data)) {
                return data;
            }

            // Se for um objeto único
            if (data.cep) {
                return [data];
            }

            return null;
        } catch (error) {
            throw error;
        }
    }

    formatarTexto(texto) {
        return texto
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Remove acentos
            .replace(/[^a-zA-Z0-9\s]/g, '') // Remove caracteres especiais
            .trim()
            .replace(/\s+/g, ' '); // Remove espaços extras
    }

    mostrarResultado(dados) {
        document.getElementById('resultLogradouro').textContent = 
            dados.logradouro || 'Não informado';
        document.getElementById('resultBairro').textContent = 
            dados.bairro || 'Não informado';
        document.getElementById('resultCidade').textContent = 
            dados.localidade || 'Não informado';
        document.getElementById('resultEstado').textContent = 
            dados.uf || 'Não informado';
        document.getElementById('resultCep').textContent = 
            this.formatarCEP(dados.cep) || 'Não informado';

        this.resultado.style.display = 'block';
        this.resultadosMultiplos.style.display = 'none';
    }

    mostrarResultadosMultiplos(resultados) {
        this.listaResultados.innerHTML = '';
        
        resultados.forEach(item => {
            const div = document.createElement('div');
            div.className = 'item-resultado';
            div.innerHTML = `
                <p><strong>Logradouro:</strong> ${item.logradouro || 'Não informado'}</p>
                <p><strong>Bairro:</strong> ${item.bairro || 'Não informado'}</p>
                <p><strong>Cidade/UF:</strong> ${item.localidade || 'Não informado'}/${item.uf || 'Não informado'}</p>
                <p><strong>CEP:</strong> <span class="cep-item">${this.formatarCEP(item.cep) || 'Não informado'}</span></p>
            `;
            
            // Adicionar evento de clique para selecionar este resultado
            div.addEventListener('click', () => {
                this.mostrarResultado(item);
            });
            
            this.listaResultados.appendChild(div);
        });
        
        this.resultadosMultiplos.style.display = 'block';
        this.resultado.style.display = 'none';
    }

    formatarCEP(cep) {
        if (!cep) return '';
        // Formatar CEP: 12345678 -> 12345-678
        return cep.replace(/^(\d{5})(\d{3})$/, '$1-$2');
    }

    mostrarErro(mensagem) {
        document.getElementById('erroMensagem').textContent = mensagem;
        this.erro.style.display = 'block';
        this.resultado.style.display = 'none';
        this.resultadosMultiplos.style.display = 'none';
    }

    mostrarLoading() {
        this.loading.style.display = 'block';
        this.btnBuscar.disabled = true;
    }

    esconderLoading() {
        this.loading.style.display = 'none';
        this.btnBuscar.disabled = false;
    }

    esconderResultados() {
        this.resultado.style.display = 'none';
        this.resultadosMultiplos.style.display = 'none';
        this.erro.style.display = 'none';
    }
}

// Inicializar a aplicação quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    new BuscaCEP();
});
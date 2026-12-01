const container = document.getElementById("projetos-container");
const statusProjetos = document.getElementById("projetos-status");
const filtros = document.getElementById("projetos-filtros");
const modal = document.getElementById("projeto-modal");
const modalConteudo = document.getElementById("projeto-modal-conteudo");

let projetos = [];

// Evita que textos do JSON sejam interpretados como HTML
function escapar(texto = "") {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Só gera as <source> das versões de imagem que existirem
function criarImagem(imagem, carregamento = "lazy") {
    if (!imagem) return "";

    const fontes = [
        { chave: "desktop", media: "(min-width: 800px)" },
        { chave: "tablet", media: "(min-width: 500px)" },
        { chave: "mobile", media: "" }
    ]
        .filter(fonte => imagem[fonte.chave])
        .map(fonte => `<source srcset="${escapar(imagem[fonte.chave])}"${fonte.media ? ` media="${fonte.media}"` : ""}>`)
        .join("");

    const dimensoes = imagem.largura && imagem.altura
        ? ` width="${imagem.largura}" height="${imagem.altura}"`
        : "";

    return `
        <picture>
            ${fontes}
            <img src="${escapar(imagem.src)}" alt="${escapar(imagem.alt)}"${dimensoes} loading="${carregamento}" decoding="async">
        </picture>
    `;
}

function criarTags(tecnologias = []) {
    if (!tecnologias.length) return "";

    return `
        <ul class="tags" aria-label="Tecnologias">
            ${tecnologias.map(tecnologia => `<li class="tag">${escapar(tecnologia)}</li>`).join("")}
        </ul>
    `;
}

function criarLinks(links = {}) {
    const botoes = [
        { chave: "codigo", texto: "Ver Código", icone: "fa-brands fa-github" },
        { chave: "demo", texto: "Visualizar Página", icone: "fa-solid fa-arrow-up-right-from-square" }
    ].filter(botao => links[botao.chave]);

    if (!botoes.length) return "";

    return `
        <div class="btn-group">
            ${botoes.map(botao => `
                <a class="btn" href="${escapar(links[botao.chave])}" target="_blank" rel="noopener noreferrer">
                    <i class="${botao.icone}" aria-hidden="true"></i> ${botao.texto}
                </a>
            `).join("")}
        </div>
    `;
}

function criarCard(projeto) {
    const card = document.createElement("article");
    card.classList.add("project-card");
    card.dataset.id = projeto.id;

    card.innerHTML = `
        ${criarImagem(projeto.imagens?.[0])}
        <h3>${escapar(projeto.titulo)}</h3>
        <p>${escapar(projeto.resumo)}</p>
        ${criarTags(projeto.tecnologias)}
        <button type="button" class="btn-detalhes" aria-haspopup="dialog">Ver detalhes</button>
        ${criarLinks(projeto.links)}
    `;

    return card;
}

function renderizarProjetos(filtro = "Todos") {
    const visiveis = filtro === "Todos"
        ? projetos
        : projetos.filter(projeto => projeto.tecnologias?.includes(filtro));

    container.replaceChildren(...visiveis.map(criarCard));
}

// Os filtros só aparecem quando há mais de um projeto
function renderizarFiltros() {
    if (projetos.length < 2) return;

    const tecnologias = [...new Set(projetos.flatMap(projeto => projeto.tecnologias || []))]
        .sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));

    filtros.innerHTML = ["Todos", ...tecnologias].map((tecnologia, indice) => `
        <button type="button" class="filtro" data-filtro="${escapar(tecnologia)}" aria-pressed="${indice === 0}">
            ${escapar(tecnologia)}
        </button>
    `).join("");

    filtros.hidden = false;
}

function mostrarStatus(mensagem, erro = false) {
    statusProjetos.textContent = mensagem;
    statusProjetos.classList.toggle("erro", erro);
    statusProjetos.hidden = !mensagem;
}

function abrirModal(id) {
    const projeto = projetos.find(item => item.id === id);
    if (!projeto) return;

    const funcionalidades = projeto.funcionalidades?.length
        ? `
            <h4>Funcionalidades</h4>
            <ul class="modal-lista">
                ${projeto.funcionalidades.map(item => `<li>${escapar(item)}</li>`).join("")}
            </ul>
        `
        : "";

    const readme = projeto.links?.readme
        ? `<a class="modal-readme" href="${escapar(projeto.links.readme)}" target="_blank" rel="noopener noreferrer">Ler o README completo</a>`
        : "";

    modalConteudo.innerHTML = `
        <h3 id="projeto-modal-titulo">${escapar(projeto.titulo)}</h3>
        ${criarTags(projeto.tecnologias)}
        <div class="modal-galeria">
            ${(projeto.imagens || []).map(imagem => criarImagem(imagem, "eager")).join("")}
        </div>
        ${(projeto.descricao || []).map(paragrafo => `<p>${escapar(paragrafo)}</p>`).join("")}
        ${funcionalidades}
        ${criarLinks(projeto.links)}
        ${readme}
    `;

    modal.showModal();
    modalConteudo.scrollTop = 0;
    history.replaceState(null, "", `#projeto-${id}`);
}

function fecharModal() {
    modal.close();
}

container.addEventListener("click", evento => {
    // Os links do card mantêm o comportamento normal
    if (evento.target.closest("a")) return;

    const card = evento.target.closest(".project-card");
    if (card) abrirModal(card.dataset.id);
});

filtros.addEventListener("click", evento => {
    const botao = evento.target.closest(".filtro");
    if (!botao) return;

    filtros.querySelectorAll(".filtro").forEach(filtro => {
        filtro.setAttribute("aria-pressed", filtro === botao);
    });
    renderizarProjetos(botao.dataset.filtro);
});

modal.addEventListener("click", evento => {
    // Fecha ao clicar no fundo escuro, fora da caixa do modal
    if (evento.target === modal || evento.target.closest(".modal-fechar")) fecharModal();
});

modal.addEventListener("close", () => {
    if (location.hash.startsWith("#projeto-")) {
        history.replaceState(null, "", "#project");
    }
});

document.addEventListener("DOMContentLoaded", () => {
    mostrarStatus("Carregando projetos...");

    fetch("projetos.json") // Busca os dados do JSON
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then(data => {
            projetos = data.projetos || [];

            if (!projetos.length) {
                mostrarStatus("Nenhum projeto publicado ainda.");
                return;
            }

            mostrarStatus("");
            renderizarFiltros();
            renderizarProjetos();

            // Permite compartilhar o link direto de um projeto (#projeto-id)
            if (location.hash.startsWith("#projeto-")) {
                abrirModal(location.hash.replace("#projeto-", ""));
            }
        })
        .catch(error => {
            console.error("Erro ao carregar os dados:", error);
            mostrarStatus("Não foi possível carregar os projetos. ", true);
            statusProjetos.insertAdjacentHTML("beforeend",
                `Veja todos eles no meu <a href="https://github.com/SavioSrg?tab=repositories" target="_blank" rel="noopener noreferrer">GitHub</a>.`);
        });
});

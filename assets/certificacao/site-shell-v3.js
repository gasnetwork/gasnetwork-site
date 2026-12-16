(() => {
  "use strict";
  const groups = [
    [
      "Serviços",
      "/servicos/",
      [
        ["Tubulações", "/servicos/instalacao-tubulacao-gas.html"],
        ["Caça-vazamento", "/servicos/deteccao-vazamento-gas.html"],
        ["Emergência", "/servicos/reparo-emergencial-gas.html"],
        ["Reparo com resina", "/servicos/reparo-com-resina.html"],
      ],
    ],
    [
      "Laudos e ART",
      "/servicos/laudos-e-documentacao-de-gas.html",
      [
        ["Documentação", "/servicos/laudos-e-documentacao-de-gas.html"],
        ["Teste de estanqueidade", "/servicos/teste-estanqueidade-gas.html"],
        ["Condomínios", "/servicos/gas-para-condominios.html"],
      ],
    ],
    [
      "Tubulações",
      "/servicos/tubulacoes-gas-materiais-aplicacoes.html",
      [
        ["Cobre", "/servicos/tubulacao-de-cobre-para-gas.html"],
        ["PEX multicamada", "/servicos/tubulacao-pex-multicamada-gas.html"],
        ["PEAD", "/servicos/tubulacao-pead-gas.html"],
        ["Aço e ferro", "/servicos/tubulacao-aco-ferro-gas.html"],
        ["Central GLP", "/servicos/central-gas-glp.html"],
      ],
    ],
    [
      "Empresa",
      "/empresa/sobre.html",
      [
        ["Quem somos", "/empresa/sobre.html"],
        ["Contato", "/empresa/contato.html"],
        ["Privacidade", "/empresa/privacidade.html"],
      ],
    ],
  ];
  const menuItem = ([label, href, children]) =>
    `<li class="gn3-item"><a href="${href}">${label}${children ? ' <span aria-hidden="true">▾</span>' : ""}</a>${children ? `<div class="gn3-drop">${children.map(([text, url]) => `<a href="${url}">${text}</a>`).join("")}</div>` : ""}</li>`;
  const normalise = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const labelFromUrl = (url) => {
    const path = new URL(url, location.origin).pathname;
    const part = path.split("/").filter(Boolean).pop() || "Início";
    return part
      .replace(/\.html$/, "")
      .replace(/-/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };
  const enhanceBreadcrumbs = () => {
    const candidates = new Set([
      ...document.querySelectorAll(
        'main :is(.crumb,.breadcrumb,.commercial-breadcrumb,nav[aria-label="Breadcrumb"],nav[aria-label="breadcrumb"])',
      ),
    ]);
    document.querySelectorAll("main").forEach((main) => {
      const firstTextBlock = [...main.children].find((node) =>
        node.matches("p,div,nav"),
      );
      const nestedBreadcrumb = firstTextBlock?.querySelector(
        ':is(.crumb,.breadcrumb,.commercial-breadcrumb,nav[aria-label="Breadcrumb"],nav[aria-label="breadcrumb"])',
      );
      if (
        firstTextBlock &&
        firstTextBlock.querySelector('a[href="/"],a[href="https://gasnetwork.com.br/"]') &&
        normalise(firstTextBlock.textContent || "").trim().startsWith("inicio") &&
        /(?:›|»|\/)/.test(firstTextBlock.textContent || "")
      )
        candidates.add(nestedBreadcrumb || firstTextBlock);
    });
    candidates.forEach((node) => {
      node.classList.add("gn3-breadcrumb");
      if (node.tagName === "NAV" && !node.hasAttribute("aria-label"))
        node.setAttribute("aria-label", "Caminho da página");
    });
  };
  let searchIndex;
  async function fetchSearchPages() {
    const response = await fetch("/sitemap.xml", { credentials: "same-origin" });
    if (!response.ok) throw new Error("Não foi possível carregar a busca");
    const xml = new DOMParser().parseFromString(
      await response.text(),
      "application/xml",
    );
    const pages = [];
    for (const node of xml.querySelectorAll("loc")) {
      const value = node.textContent.trim();
      if (!value.startsWith(location.origin + "/")) continue;
      const address = new URL(value);
      const label = labelFromUrl(address.href);
      pages.push({
        url: address.href,
        path: address.pathname,
        label,
        searchText: normalise(`${label} ${address.pathname}`),
      });
    }
    if (!pages.length) throw new Error("A busca não encontrou páginas no sitemap");
    return pages;
  }
  function loadSearchIndex() {
    return searchIndex ??= fetchSearchPages().catch((error) => {
      searchIndex = undefined;
      throw error;
    });
  }
  const setMeta = (selector, attribute, value) => {
    let node = document.head.querySelector(selector);
    if (!node) {
      node = document.createElement("meta");
      const [name, content] = attribute;
      node.setAttribute(name, content);
      document.head.append(node);
    }
    node.setAttribute("content", value);
  };
  const normaliseMetadata = () => {
    const isHome = location.pathname === "/" || location.pathname === "/index.html";
    const rawTitle = (document.title || document.querySelector("h1")?.textContent || "Gás Network").trim();
    const baseTitle = rawTitle
      .replace(/\s*[|–—-]\s*Gás Network(?: Engenharia)?\s*$/i, "")
      .replace(/^Gás Network(?: Engenharia)?\s*[|–—-]\s*/i, "")
      .trim();
    const title = isHome
      ? "Gás Network | Engenharia, Laudos e Soluções em Gás"
      : `${baseTitle || "Engenharia de Gás"} | Gás Network`;
    document.title = title;
    const descriptionNode = document.head.querySelector('meta[name="description"]');
    const current = (isHome
      ? "Engenharia de gás: laudos, ART, estanqueidade, caça-vazamento e reparo de tubulações em São Paulo."
      : (descriptionNode?.content || "Engenharia para redes de gás natural e GLP em São Paulo."))
      .replace(/(?:\s*(?:Contato|Telefone|WhatsApp|Gás Network)\s*:?\s*\(?11\)?\s*98542[- ]?4462\.?)+\s*$/i, "")
      .replace(/[…]+$/g, "")
      .trim();
    const contact = "Gás Network: (11) 98542-4462.";
    const available = 158 - contact.length - 1;
    const summary = current.length > available
      ? (() => {
          const candidate = current.slice(0, available - 1);
          const boundary = candidate.lastIndexOf(" ");
          return `${candidate.slice(0, boundary > available * 0.65 ? boundary : available - 1).replace(/[\s,;:.]+$/g, "")}…`;
        })()
      : current;
    const description = `${summary} ${contact}`;
    if (descriptionNode) descriptionNode.setAttribute("content", description);
    else setMeta('meta[name="description"]', ["name", "description"], description);
    setMeta('meta[property="og:title"]', ["property", "og:title"], document.title);
    setMeta('meta[property="og:description"]', ["property", "og:description"], description);
    setMeta('meta[name="twitter:title"]', ["name", "twitter:title"], document.title);
    setMeta('meta[name="twitter:description"]', ["name", "twitter:description"], description);
  };
  const serviceGuides = [
    [/\bart\b/, "Como definir o escopo da ART", [
      ["Atividade", "Informe se o pedido envolve instalação, adequação, teste ou outro serviço."],
      ["Finalidade", "Envie a exigência recebida para esclarecer o documento solicitado."],
      ["Entrega", "A proposta identifica a atividade assumida e os registros previstos."],
    ]],
    [/\blaudos?\b|documentacao/, "O que a documentação precisa registrar", [
      ["Finalidade", "Informe quem solicitou o documento e para qual finalidade."],
      ["Trecho avaliado", "A proposta identifica as partes da instalação incluídas na avaliação."],
      ["Entrega", "Relatório, laudo e ART têm funções próprias e dependem do escopo."],
    ]],
    [/caca vazamento|deteccao|localizacao.*vazamento/, "Como pedir a investigação do vazamento", [
      ["Teste apontou perda", "Informe qual trecho foi ensaiado e envie o resultado, se disponível."],
      ["Rede embutida", "A equipe avalia os acessos antes de definir como investigar."],
      ["Cheiro de gás agora", "Em risco imediato, acione o 193 de um local seguro."],
    ]],
    [/estanqueidade|ensaio/, "O que precisa ficar claro antes do teste", [
      ["Trecho", "Informe se o pedido é para uma unidade, um ramal ou a rede comum."],
      ["Acesso", "Combine quem pode liberar a área de medidores e os demais pontos previstos."],
      ["Resultado", "O registro descreve o trecho verificado e a conclusão do ensaio."],
    ]],
    [/vistoria|inspecao/, "Como preparar a vistoria", [
      ["Pedido", "Informe o motivo da vistoria e as exigências que recebeu."],
      ["Áreas envolvidas", "Diga se a avaliação abrange a unidade, o condomínio ou ambos."],
      ["Registro", "A proposta define as verificações e a documentação prevista."],
    ]],
    [/conversao|converter/, "O que confirmar antes da conversão", [
      ["Aparelho", "Informe marca e modelo para verificar a compatibilidade."],
      ["Combustível", "Diga qual gás é usado hoje e qual estará disponível no imóvel."],
      ["Instalação", "A equipe avalia o ponto, o aparelho e a necessidade de adaptações."],
    ]],
    [/adequacao|remanejamento|mudanca de ponto/, "O que muda na instalação", [
      ["Motivo", "Explique se é reforma, mudança de aparelho ou correção de uma instalação existente."],
      ["Acesso", "Informe onde ficam os pontos atuais e quais áreas podem ser vistoriadas."],
      ["Escopo", "A proposta indica o que será alterado e verificado depois."],
    ]],
    [/manutencao|revisao/, "Como preparar a manutenção", [
      ["Equipamento", "Informe modelo, tipo de gás e histórico de atendimento, se disponível."],
      ["Sintoma", "Descreva o que mudou e quando o problema começou."],
      ["Diagnóstico", "A equipe avalia o que pode ser ajustado e se há necessidade de substituição."],
    ]],
    [/reparo|conserto|correcao/, "Como encaminhar o reparo", [
      ["Histórico", "Informe em que parte da instalação a falha foi percebida."],
      ["Acesso", "Diga se o trecho está aparente, embutido ou em área comum."],
      ["Verificação", "A proposta indica o reparo previsto e como o resultado será conferido."],
    ]],
    [/projeto|dimensionamento/, "Informações para avaliar o projeto", [
      ["Imóvel", "Informe o uso previsto e se a instalação é nova ou existente."],
      ["Pontos de consumo", "Separe a lista de equipamentos e os ambientes atendidos."],
      ["Entrega", "O escopo define os desenhos, memoriais e registros aplicáveis."],
    ]],
    [/instalacao|central|tubulacao/, "O que avaliar antes da instalação", [
      ["Imóvel", "Informe se é residência, condomínio, comércio ou indústria."],
      ["Rede e aparelhos", "Descreva o combustível e os equipamentos que pretende usar."],
      ["Trajeto", "A proposta esclarece acessos, pontos atendidos e verificações previstas."],
    ]],
  ];

  function mountServiceGuide() {
    const pathname = location.pathname;
    if (!pathname.startsWith("/servicos/")) return;
    const main = document.querySelector("main");
    if (!main) return;
    main.classList.add("gn-service-layout");
    if (!pathname.endsWith(".html") || /resina/i.test(pathname) ||
        main.querySelector(".gn-service-entry")) return;
    const heading = main.querySelector("h1") || document.querySelector("h1");
    if (!heading) return;
    const subject = heading.textContent.replace(/\s+/g, " ").trim();
    if (!subject) return;
    const words = pathname.split("/").pop().replaceAll("-", " ");
    const rule = serviceGuides.find(([pattern]) => pattern.test(words));
    const [, guideTitle, guideItems] = rule || [null, "Como solicitar atendimento", [
      ["Localização", "Informe o bairro ou a cidade e o tipo de imóvel."],
      ["Objetivo", "Explique o que precisa avaliar, instalar ou corrigir."],
      ["Próximo passo", "A equipe confirma a disponibilidade e orienta sobre os dados necessários."],
    ]];
    if (!document.head.querySelector('link[href*="/servicos/service-entry.css"]')) {
      const styles = document.createElement("link");
      styles.rel = "stylesheet";
      styles.href = "/assets/servicos/service-entry.css";
      document.head.append(styles);
    }
    const section = document.createElement("section");
    section.className = "gn-service-entry";
    section.setAttribute("aria-labelledby", "gn-service-entry-title");
    const title = document.createElement("h2");
    title.id = "gn-service-entry-title";
    title.textContent = guideTitle;
    const list = document.createElement("dl");
    for (const [term, description] of guideItems) {
      const item = document.createElement("div");
      const label = document.createElement("dt");
      const copy = document.createElement("dd");
      label.textContent = term;
      copy.textContent = description;
      item.append(label, copy);
      list.append(item);
    }
    const actions = document.createElement("div");
    actions.className = "gn-service-entry-actions";
    const contact = document.createElement("a");
    contact.href = "https://wa.me/5511985424462?text=" +
      encodeURIComponent("Olá! Quero saber mais sobre: " + subject + ".");
    contact.textContent = "Conversar pelo WhatsApp";
    actions.append(contact);
    section.append(title, list, actions);
    main.append(section);
  }
  function mountServiceResponseDetails() {
    if (!/^\/(?:servicos|resina-tubulacao-gas|[a-z0-9-]+-(?:bairros|cidades))\//.test(location.pathname)) return;
    if (document.querySelector('meta[http-equiv="refresh" i]')) return;
    const main = document.querySelector("main");
    const title = main?.querySelector("h1") || document.querySelector("body > .hero h1");
    const opening = title?.nextElementSibling;
    if (!opening?.matches("p")) return;

    const headline = "Plantão emergencial de gás 24 horas";
    const content = opening.textContent + (main?.textContent || "");
    if (!content.includes(headline)) {
      const label = title.previousElementSibling;
      const hasLabel = label?.matches(".service-kicker, .label, .eyebrow, .local-v3__eyebrow");
      if (hasLabel) {
        label.textContent = headline;
      } else {
        const emphasis = document.createElement("strong");
        emphasis.textContent = headline + ". ";
        opening.prepend(emphasis);
      }
      const nextText = hasLabel ? opening.firstChild : opening.firstChild.nextSibling;
      opening.insertBefore(document.createTextNode(
        "Para suspeita de vazamento de gás, confirme pelo CEP a disponibilidade de visita. Se sentir cheiro de gás agora, saia do local e ligue para a distribuidora de um lugar seguro. ",
      ), nextText);
    }

    if (!content.includes("registrada no CREA-SP") || !content.includes("certificada no Programa BIP/ABRINSTAL")) {
      opening.append(document.createTextNode(
        " A Gás Network é registrada no CREA-SP e certificada no Programa BIP/ABRINSTAL para instalação e manutenção de redes de gás, conforme o escopo do certificado.",
      ));
    }
  }

  function mount() {
    mountServiceResponseDetails();
    normaliseMetadata();
    const existingShellCss = document.querySelector(
      'link[href*="site-shell-v3.css"]',
    );
    if (!existingShellCss) {
      const shellCss = document.createElement("link");
      shellCss.rel = "stylesheet";
      shellCss.href = "/assets/site-shell-v3.css?v=20261129-visible1";
      document.head.append(shellCss);
    }
    if (!document.querySelector('link[href*="brand-2027.css"]')) {
      const brandCss = document.createElement("link");
      brandCss.rel = "stylesheet";
      brandCss.href = "/assets/brand-2027.css?v=20261121-1";
      document.head.append(brandCss);
    }
    const iconLinks = [
      { rel: "icon", type: "image/png", sizes: "96x96", href: "/favicon-96x96.png" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
    ];
    const existingIcons = document.head.querySelectorAll(
      'link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"],link[rel="apple-touch-icon-precomposed"]'
    );
    for (const node of existingIcons) {
      const current = iconLinks.find((icon) => icon.rel === node.rel &&
        icon.href === node.getAttribute("href") && (!icon.sizes || icon.sizes === node.getAttribute("sizes")));
      if (!current) node.remove();
    }
    for (const icon of iconLinks) {
      if (document.head.querySelector('link[rel="' + icon.rel + '"][href="' + icon.href + '"]')) continue;
      document.head.append(Object.assign(document.createElement("link"), icon));
    }
    document.documentElement.classList.add("gn-ui-v3");
    document.body.classList.add("gn-ui-v3");
    document
      .querySelectorAll(
        "#gn-site-header,#gn-site-footer,#gn-global-contact,body>header,body>footer,body>.topbar,body>nav",
      )
      .forEach((node) => node.remove());
    const skip = document.createElement("a");
    skip.className = "gn3-skip";
    skip.href = "#conteudo-principal";
    skip.textContent = "Ir para o conteúdo";
    const header = document.createElement("header");
    header.id = "gn3-header";
    header.innerHTML = `<div class="gn3-top"><div class="gn3-wrap"><div class="gn3-top-left"><a href="tel:+5511985424462">(11) 98542-4462</a><a href="mailto:contato@gasnetwork.com.br">contato@gasnetwork.com.br</a><span>São Paulo/SP</span></div><span>Engenharia, laudos e soluções para redes de gás</span></div></div><nav class="gn3-nav" aria-label="Navegação principal"><div class="gn3-wrap"><button class="gn3-toggle" type="button" aria-controls="gn3-menu" aria-expanded="false" aria-label="Abrir menu"><span aria-hidden="true">☰</span></button><a class="gn3-logo" href="/" aria-label="Gás Network — início"><img src="/assets/logo-gas-network-2027-512.webp" width="512" height="171" alt="Gás Network"></a><ul class="gn3-menu" id="gn3-menu">${groups.map(menuItem).join("")}</ul><a class="gn3-budget" href="/empresa/contato.html">Solicitar avaliação</a><a class="gn3-emergency" href="tel:+5511985424462" aria-label="Ligar agora para emergência"><span aria-hidden="true">☎</span></a><form class="gn3-search" role="search"><label class="gn3-sr" for="gn3-search-input">Pesquisar no site</label><span class="gn3-search-icon" aria-hidden="true">⌕</span><input id="gn3-search-input" type="search" autocomplete="off" placeholder="Buscar no site" aria-controls="gn3-search-results" aria-expanded="false"><button type="submit" aria-label="Executar busca">Buscar</button><div id="gn3-search-results" class="gn3-search-results" hidden></div></form></div></nav>`;
    document.body.prepend(skip, header);
    enhanceBreadcrumbs();
    const footer = document.createElement("footer");
    footer.id = "gn3-footer";
    footer.innerHTML = `<div class="gn3-wrap"><div class="gn3-foot-grid"><div><img class="gn3-foot-logo" src="/assets/logo-gas-network-2027-512.webp" width="512" height="171" loading="lazy" alt="Gás Network"><p>Engenharia aplicada a redes de gás, inspeção, vazamentos, reparos, laudos e ART quando aplicável. Visita técnica emergencial em até 4 horas, conforme região e disponibilidade. Confirme o prazo pelo seu CEP.</p></div><div><h2>Soluções</h2><ul><li><a href="/servicos/instalacao-tubulacao-gas.html">Tubulações</a></li><li><a href="/servicos/deteccao-vazamento-gas.html">Caça-vazamento</a></li><li><a href="/servicos/reparo-com-resina.html">Resina</a></li></ul></div><div><h2>Engenharia</h2><ul><li><a href="/servicos/laudos-e-documentacao-de-gas.html">Laudos e ART</a></li><li><a href="/servicos/teste-estanqueidade-gas.html">Estanqueidade</a></li><li><a href="/servicos/gas-para-condominios.html">Condomínios</a></li></ul></div><div><h2>Contato</h2><ul><li><a href="tel:+5511985424462">(11) 98542-4462</a></li><li><a href="mailto:contato@gasnetwork.com.br">contato@gasnetwork.com.br</a></li><li>Rua Ascânio, 263 — São Paulo/SP</li><li><a href="/empresa/privacidade.html">Privacidade</a></li></ul></div></div><div class="gn3-legal">CNPJ 46.701.957/0001-66 · GAS NETWORK SERVIÇOS E INSTALAÇÕES LTDA · © 2026 Gás Network</div></div>`;
    footer.innerHTML = footer.innerHTML.replace(
      "Visita técnica emergencial em até 4 horas, conforme região e disponibilidade. Confirme o prazo pelo seu CEP.",
      "Plantão emergencial 24 horas para vazamentos e tubulações perfuradas. O deslocamento ocorre após triagem, orçamento e aprovação."
    );
    document.body.append(footer);
    const contact = document.createElement("div");
    contact.id = "gn3-contact";
    contact.innerHTML =
      '<a href="tel:+5511985424462" data-gn-event="fixed_call">Ligar</a><a href="https://wa.me/5511985424462" rel="noopener" data-gn-event="fixed_whatsapp">WhatsApp</a>';
    const primaryServiceWhatsApp = document.querySelector(
      'main .hero-actions a[href^="https://wa.me/5511985424462?text="]',
    );
    if (primaryServiceWhatsApp) {
      contact.querySelector('[data-gn-event="fixed_whatsapp"]').href = primaryServiceWhatsApp.href;
    }
    document.body.append(contact);
    const credentialPath = "/servicos/empresa-certificada-bip-abrinstal.html";
    if (location.pathname !== credentialPath) {
      const credential = document.createElement("a");
      credential.id = "gn3-bip-credential";
      credential.href = credentialPath;
      credential.setAttribute(
        "aria-label",
        "Consultar certificação BIP Abrinstal da Gás Network, Certificado ABNT 438.016/25, escopo residencial C1/IRR, válido até 24 de julho de 2027",
      );
      credential.innerHTML =
        '<img src="/assets/credenciais/selo-bip-horizontal-site.webp" width="260" height="100" alt="" aria-hidden="true"><span><strong>Empresa certificada e homologada</strong><small>BIP/ABRINSTAL · Comgás</small></span>';
      document.body.append(credential);
      const main = document.querySelector("main");
      const actions = Array.from(document.querySelectorAll(
        "main a[href], main button, main summary, #gn3-footer a[href]",
      ));
      const reading = Array.from(document.querySelectorAll(
        "main :is(h1, h2, h3, h4, p, li, dt, dd, blockquote, figcaption), #gn3-footer .gn3-legal",
      ));
      const range = document.createRange();
      let frame = 0;
      const checkCredential = () => {
        frame = 0;
        const badge = credential.getBoundingClientRect();
        const intersects = (rect) =>
          rect.width > 0 && rect.height > 0 &&
          rect.bottom > badge.top && rect.top < badge.bottom &&
          rect.right > badge.left && rect.left < badge.right;
        const coversAction = actions.some((action) =>
          intersects(action.getBoundingClientRect()) && getComputedStyle(action).visibility === "visible",
        );
        const coversText = !coversAction && reading.some((element) => {
          if (!intersects(element.getBoundingClientRect()) || getComputedStyle(element).visibility !== "visible") return false;
          range.selectNodeContents(element);
          return Array.from(range.getClientRects()).some(intersects);
        });
        const overlaps = coversAction || coversText;
        credential.classList.toggle("gn3-credential-yield", overlaps);
      };
      const scheduleCredentialCheck = () => {
        if (!frame) frame = requestAnimationFrame(checkCredential);
      };
      window.addEventListener("scroll", scheduleCredentialCheck, { passive: true });
      window.addEventListener("resize", scheduleCredentialCheck);
      document.addEventListener("toggle", scheduleCredentialCheck, true);
      if (main && "ResizeObserver" in window) {
        new ResizeObserver(scheduleCredentialCheck).observe(main);
      }
      scheduleCredentialCheck();
    }
    const toggle = header.querySelector(".gn3-toggle"),
      list = header.querySelector(".gn3-menu");
    const closeMenu = () => {
      list.classList.remove("open");
      header.querySelectorAll(".gn3-item.open").forEach((item) => item.classList.remove("open"));
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu");
    };
    toggle.addEventListener("click", () => {
      const open = list.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    header.addEventListener("mouseleave", () => {
      if (matchMedia("(hover: hover)").matches) closeMenu();
    });
    document.addEventListener("pointerdown", (event) => {
      if (list.classList.contains("open") && !header.contains(event.target)) closeMenu();
    });
    addEventListener("scroll", closeMenu, { passive: true });
    addEventListener("resize", closeMenu, { passive: true });
    header.querySelectorAll(".gn3-item>a").forEach((link) =>
      link.addEventListener("click", (event) => {
        if (innerWidth <= 980 && link.nextElementSibling) {
          event.preventDefault();
          link.parentElement.classList.toggle("open");
        }
      }),
    );
    const form = header.querySelector(".gn3-search"),
      input = form.querySelector("input"),
      results = form.querySelector(".gn3-search-results");
    let timer;
    let searchRevision = 0;
    let renderedQuery = "";
    const closeResults = () => {
      clearTimeout(timer);
      searchRevision++;
      renderedQuery = "";
      results.hidden = true;
      input.setAttribute("aria-expanded", "false");
    };
    const renderResults = async () => {
      const query = normalise(input.value.trim());
      if (query.length < 2) {
        closeResults();
        return;
      }
      const revision = ++searchRevision;
      results.hidden = false;
      results.innerHTML = '<span class="gn3-search-status">Pesquisando…</span>';
      input.setAttribute("aria-expanded", "true");
      try {
        const pages = await loadSearchIndex();
        if (revision !== searchRevision) return;
        const terms = query.split(/\s+/).filter(Boolean);
        const matches = pages
          .filter((page) => terms.every((term) => page.searchText.includes(term)))
          .slice(0, 10);
        renderedQuery = query;
        if (!matches.length) {
          results.innerHTML = '<span class="gn3-search-status">Nenhuma página encontrada. Tente outra palavra.</span>';
          return;
        }
        results.replaceChildren(...matches.map((page) => {
          const link = document.createElement("a");
          const path = document.createElement("small");
          link.href = page.url;
          link.textContent = page.label;
          path.textContent = page.path;
          link.append(path);
          return link;
        }));
      } catch (error) {
        if (revision !== searchRevision) return;
        results.innerHTML =
          '<span class="gn3-search-status">A busca está temporariamente indisponível.</span>';
      }
    };
    input.addEventListener("input", () => {
      closeResults();
      timer = setTimeout(renderResults, 180);
    });
    input.addEventListener("focus", () => {
      if (input.value.trim().length >= 2) renderResults();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearTimeout(timer);
      const query = normalise(input.value.trim());
      const first = !results.hidden && query === renderedQuery && results.querySelector("a");
      if (first) location.href = first.href;
      else renderResults();
    });
    document.addEventListener("click", (event) => {
      if (!form.contains(event.target)) closeResults();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        const active = document.activeElement;
        const restoreMenuFocus = list.classList.contains("open") && list.contains(active);
        const restoreSearchFocus = !results.hidden && results.contains(active);
        if (restoreSearchFocus) input.focus({ preventScroll: true });
        closeMenu();
        closeResults();
        if (restoreMenuFocus) toggle.focus({ preventScroll: true });
      }
    });
    list.querySelectorAll("a").forEach((link) => {
      if (!link.nextElementSibling) link.addEventListener("click", closeMenu);
    });
    mountServiceGuide();
    const revealTargets = document.querySelectorAll(
      "main > section:not(:first-child), main article > section, .svc-card, .home-service-card, .service-card, .trust-card",
    );
    if (
      !document.querySelector("main.gn-service-layout") &&
      revealTargets.length &&
      typeof IntersectionObserver === "function" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.documentElement.classList.add("gn-reveal-ready");
      revealTargets.forEach((element, index) => {
        element.classList.add("gn-reveal");
        element.style.setProperty("--gn-reveal-delay", `${Math.min(index % 4, 3) * 55}ms`);
      });
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -8%", threshold: 0 },
      );
      revealTargets.forEach((element) => observer.observe(element));
    }
    if (!document.querySelector('script[src*="measurement.js"]')) {
      const script = document.createElement("script");
      script.src = "/assets/measurement.js?v=10";
      script.defer = true;
      document.head.append(script);
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();

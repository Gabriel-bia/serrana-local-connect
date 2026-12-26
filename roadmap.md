# Roadmap

- [x] Simplificar o último passo do Conecta e oferecer a foto original no contato dos cartões e detalhes do produto, indicando o contato cadastrado; anexo real conferido com compartilhamento simulado no computador e celular. Recebimento no WhatsApp físico não verificado.

- [x] Revisão — Botão de conversa dos produtos abre o WhatsApp cadastrado no próprio produto (loja só como reserva); conferido com os 11 produtos da LB Estação Essências. Pendente do usuário: confirmar o número da própria loja LB no painel.
- [x] Revisão — Lojas, produtos, busca, categorias e prestadores chegam prontos do servidor e fotos novas usam miniaturas; medido no celular simulado.

- [x] Otimizar o LCP da página inicial com catálogo em streaming; banner confirmado como elemento LCP e teste móvel reduzido de cerca de 656 ms para 584 ms, sem publicar.
- [x] Etapa 1 — Página inicial compacta com busca laranja fixa, categorias preenchidas, cartões de 122 px, menu inferior e ordenação preservada; validada no computador e celular simulado.
- [x] Etapa 2 — Lojas com faixas e filtro por categoria interna, busca de Produtos/Lojas/Serviços com categoria, loja e preço, e links diretos de serviços corrigidos; validado no celular simulado.
- [x] Etapa 3 — Banners com local (início ou página de uma loja), destino, rolagem contínua sem salto, arraste, pausa e tempo de 3 a 10 s; "Destacar no banner" em lojas e prestadores gera banner automático. Validado no computador e celular simulado com banners simulados; painel conferido sem salvar.
- [x] Etapa 4 — Filtros combinados com a busca nas listas do painel: loja, categoria dentro da loja, prestador, destaque, local do banner e visível/oculto; conferido no painel.
- [x] Etapa 5 — Sacola por loja e salvos somente em sessionStorage, com quantidade, total, recado, nome, retirada/entrega e confirmação de envio que remove só aquela loja; validado no computador e celular simulado.
- [x] Etapa 6 — Imagem PNG de 1080 px do pedido, do produto ou do serviço, com prévia, Enviar com as fotos, Copiar/Salvar imagem e Abrir conversa; validado com compartilhamento simulado. Recebimento dentro do WhatsApp em aparelho físico não verificado.
- [x] Revisar as seis etapas no computador e celular simulado, listar pendências e não publicar.

- [x] Alternar aleatoriamente prestadores, serviços e tópicos a cada visita, mantendo a ordem durante a navegação e os destaques em seção fixa; validado no computador e celular simulado.

- [x] Preparar fotos compatíveis junto ao link, inclusive recém-selecionadas; três panos de microfibra, foto WebP, primeiro toque e seleção de dois produtos validados no computador e celular simulado. Conferidos os caminhos de destaques, busca, categorias, página do produto e seleção na loja; todos usam o mesmo compartilhamento. Recebimento dentro do WhatsApp em Android físico não verificado.

- [x] Corrigir a confirmação de salvamento dos produtos em destaque e atualizar a página inicial; sucesso e falha validados sem alterar cadastros reais.
- [x] Incluir produtos de lojas destacadas na área de destaques, preservando os individuais e ocultando inativos e lojas bloqueadas; 84 produtos reais conferidos no computador e celular simulado.

- [x] Acelerar a abertura e a rolagem da página inicial, removendo cargas duplicadas e reduzindo as imagens dos cards sem alterar o visual.

- [x] Corrigir a abertura dos perfis, especialmente HR Soluções Elétricas, e validar o carregamento real de lojas e prestadores.

- [x] Preservar imagem anexada e link no compartilhamento de perfis; novo toque após preparação das fotos, sem troca silenciosa por texto, validado no computador e celular simulado.

- [x] Organizar serviços criados por categoria na página inicial e nos perfis de prestadores; categorias vazias ocultas e serviços sem categoria preservados.
- [x] Compartilhar lojas e prestadores com a logo/foto do perfil e link; testes com imagens reais no computador e celular simulado, incluindo alternativas com links (envio final em aplicativos externos não verificado).

- [x] Enviar as fotos principais de todos os produtos selecionados no compartilhamento nativo e incluir seus links nas alternativas; validado com dois produtos e com compartilhamento individual no celular simulado.

- [x] Incluir foto no compartilhamento compatível e link da foto no contato direto; validar mensagens, arquivo real de imagem e alternativas no computador e celular simulado (envio final pelo WhatsApp não verificado).

- [x] Incluir nome, valor e link público nos contatos por cards e detalhes; preservar a mensagem cadastrada nos contatos gerais, com testes no computador e celular simulado.

- [x] Add administrative search, category/status filters and clear controls to existing listings.
- [x] Persist product activation, preserve category relationships, and validate administrative flows on desktop/mobile.

- [x] Retorno inteligente e compartilhamento público das lojas e prestadores
- [x] Linha exclusiva de destaques e ordem aleatória estável durante a navegação
- [x] Seleção múltipla por toque prolongado e compartilhamento dos produtos da loja
- [x] Validar regras, links diretos, navegação e seleção no computador e celular (simulado), como visitante e com sessão conectada

- [x] Diagnóstico do atraso inicial (dados carregavam só no navegador, depois da abertura da página)
- [x] Investigação do agente (causa: carregamento exclusivamente no navegador)
- [x] Carregar catálogo pelo servidor (SSR) — HTML da home caiu de ~24 MB para ~240 KB
- [x] Migrar 78 imagens do banco para o armazenamento de arquivos (bucket público catalog-images)
- [x] Salvamentos futuros enviam imagens ao armazenamento automaticamente (uploadCatalogImage + dataApi)
- [x] Tela de carregamento com logo SE e mensagem "Personalizando os melhores produtos para você"
- [x] Typecheck sem erros
- [x] Validar a página inicial no navegador (sem erros; produtos e prestadores aparecem)

- [x] Opção "valor a combinar" nos preços de produtos e serviços no admin, com exibição "A combinar" no site
- [x] Botão de compartilhar (link, descrição e imagem) em todos os cards: produto, serviço, prestador, loja e trabalho

- [x] Alternar faixas de Lojas e Prestadores na inicial, sorteando o primeiro tópico e os produtos em destaque a cada visita, sem erros de hidratação; validado no computador e celular simulado.

- [x] Alternar lojas e prestadores por categoria e intercalar categorias de produtos e serviços na inicial, usando somente o nome de cada categoria como título e preservando os destaques; validado no computador e celular simulado.
- [x] Melhorar a loja com produtos em grade e filtros por tópico interno; serviços passam a usar automaticamente a primeira categoria do prestador no perfil e no painel, sem alterar cadastros durante a evolução.
- [x] Trocar cartões de lojas por produtos na alternância de categorias com prestadores, sem repetir produtos e mantendo destaques e serviços; conferido no computador e celular.
- [x] Intercalar tópicos de serviços entre produtos e prestadores na inicial, preservando categorias, sorteio e destaques; conferido no computador e celular.
- [x] Tornar o banner principal do Serrana Express um banner cadastrado e editável no painel, na primeira posição da rolagem, preservando os dois banners existentes e sem duplicar a imagem fixa; conferido na inicial e no painel.

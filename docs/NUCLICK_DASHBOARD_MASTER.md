# NuSystem Tecnologia — Master Design System para Dashboards
**Versão:** 1.0  
**Perfil visual:** Hybrid (claro + escuro) · Premium Glassmorphism · Advanced Data Visualization  
**Objetivo:** estabelecer um padrão reutilizável para criação de dashboards modernos, profissionais, responsivos e visualmente marcantes em todos os produtos da NuSystem Tecnologia.

---

## 1. Diretriz principal

Todo dashboard desenvolvido para a NuSystem deve transmitir:

- **Inteligência:** dados importantes aparecem com hierarquia e contexto.
- **Confiança:** interface consistente, legível e previsível.
- **Modernidade:** acabamento premium, animações discretas e visual tecnológico.
- **Clareza:** gráficos e indicadores ajudam a tomar decisões; não são decoração.
- **Consistência:** diferentes módulos e produtos devem parecer parte do mesmo ecossistema.

O visual deve ser sofisticado e futurista, sem exageros. Evitar excesso de neon, gradientes fortes, sombras pesadas, elementos piscando ou efeitos que prejudiquem a leitura.

## 2. Identidade visual

### 2.1 Tema híbrido

Implementar os temas **Light** e **Dark**, com alternância acessível e persistência da preferência do usuário.

- Respeitar inicialmente `prefers-color-scheme`, quando não houver preferência salva.
- Disponibilizar alternância no cabeçalho ou menu do usuário.
- Aplicar o tema de forma consistente a páginas, modais, menus, tabelas, gráficos, tooltips e estados vazios.
- Não misturar superfícies claras e escuras sem intenção de design.

### 2.2 Paleta de referência

Usar tokens semânticos; não espalhar códigos de cor diretamente nos componentes.

| Token | Light | Dark | Uso |
|---|---|---|---|
| `--background` | `#F4F7FB` | `#08111F` | Fundo geral |
| `--surface` | `#FFFFFF` | `#101C2D` | Cards e painéis |
| `--surface-elevated` | `#FFFFFF` | `#16243A` | Modais e menus |
| `--surface-muted` | `#EDF2F8` | `#0D1929` | Áreas secundárias |
| `--text-primary` | `#172338` | `#F2F6FC` | Texto principal |
| `--text-secondary` | `#63718A` | `#A8B5C8` | Texto auxiliar |
| `--border` | `#DCE4EF` | `#26364D` | Bordas e divisores |
| `--primary` | `#087EA4` | `#36C5E8` | Ação e destaque |
| `--secondary` | `#5267D8` | `#8292FF` | Série secundária |
| `--accent` | `#7857D6` | `#A78BFA` | Destaque complementar |
| `--success` | `#16865B` | `#35D39A` | Sucesso |
| `--warning` | `#B7791F` | `#F5BD55` | Atenção |
| `--danger` | `#C43D55` | `#FF7185` | Erro e risco |
| `--info` | `#2377C8` | `#65B7FF` | Informação |

As cores de status devem manter significado consistente em todo o produto. Não depender somente da cor: usar também texto, ícone ou padrão visual.

### 2.3 Gradientes e brilho

- Gradientes são opcionais e reservados a detalhes, fundos de destaque ou pequenos elementos decorativos.
- Preferir transições sutis entre tons de azul, ciano e violeta.
- Usar glow apenas em foco, seleção ou destaque pontual.
- Nunca aplicar brilho intenso em textos longos, tabelas ou áreas densas.

### 2.4 Tipografia

- Preferência: **Inter**; alternativas: `Manrope`, `Roboto` ou fonte sans-serif do sistema.
- Títulos com peso 600–700; corpo com peso 400–500.
- Números de KPIs devem usar algarismos tabulares quando disponíveis.
- Manter hierarquia tipográfica clara e evitar textos excessivamente pequenos.
- Valores, datas e percentuais devem seguir a localidade do usuário; padrão Brasil: `pt-BR`, moeda `BRL` quando aplicável.

## 3. Linguagem visual premium

### 3.1 Cards e superfícies

- Cards com cantos arredondados consistentes, normalmente entre 12 e 18 px.
- Bordas finas e discretas; sombras suaves apenas para indicar elevação.
- Glassmorphism moderado: transparência e `backdrop-filter` somente em áreas pontuais, com fallback opaco.
- Evitar colocar todos os elementos dentro de cards. Usar espaço e agrupamento para organizar a página.
- KPIs devem apresentar rótulo, valor, variação e contexto temporal quando disponíveis.

### 3.2 Espaçamento e grid

Adotar escala baseada em múltiplos de 4 px: `4, 8, 12, 16, 24, 32, 40, 48`.

- Sidebar desktop: largura de referência entre 240 e 272 px; permitir modo recolhido.
- Cabeçalho: altura de referência entre 60 e 72 px.
- Conteúdo com largura fluida e limite máximo adequado a telas muito largas.
- Usar grid responsivo; não fixar larguras que provoquem rolagem horizontal.
- Priorizar respiro visual e alinhamento consistente.

### 3.3 Ícones e estados

- Usar Lucide Icons como biblioteca padrão.
- Ícones devem ter tamanho e espessura consistentes.
- Botões com rótulo sempre que a ação não for universalmente reconhecida.
- Incluir estados `default`, `hover`, `focus`, `active`, `disabled`, `loading`, `success` e `error`.

## 4. Estrutura padrão do dashboard

A estrutura abaixo é a referência inicial. Adaptar conforme o contexto do produto, sem adicionar módulos que não tenham utilidade.

1. **Sidebar:** marca/produto, navegação agrupada, item ativo, recolhimento e identificação do usuário.
2. **Header:** título ou breadcrumb, busca quando necessária, período global, notificações, ajuda e perfil.
3. **Resumo executivo:** KPIs prioritários e comparações relevantes.
4. **Área analítica:** gráficos principais, tendências e distribuições.
5. **Detalhamento:** tabelas, listas, atividades recentes ou registros que expliquem os indicadores.
6. **Estados auxiliares:** carregamento, ausência de dados, erro, acesso negado e filtros sem resultados.

### 4.1 Hierarquia da informação

- Mostrar primeiro o que exige atenção ou decisão.
- Limitar a quantidade de KPIs no primeiro bloco; priorizar os mais importantes.
- Cada gráfico deve responder a uma pergunta clara.
- Exibir unidade, período, fonte ou definição quando isso evitar interpretações erradas.
- Não usar gráficos 3D ou efeitos que distorçam a comparação.

## 5. Padrão avançado de gráficos

### 5.1 Biblioteca

Preferência por **Apache ECharts** para visualizações avançadas e grande flexibilidade. **Recharts** é uma alternativa adequada para projetos React com gráficos mais simples. Escolher uma biblioteca principal por produto e evitar misturar bibliotecas sem necessidade.

### 5.2 Tipos recomendados

- Linha/área: evolução temporal, tendências e comparações.
- Barras horizontais ou verticais: ranking e comparação entre categorias.
- Barras empilhadas: composição ao longo do tempo, quando a leitura continuar clara.
- Donut: participação de poucas categorias; sempre exibir legenda e valores.
- Dispersão: correlação entre variáveis.
- Funil: conversão por etapas.
- Heatmap: intensidade por período, categoria ou unidade.
- Gauge: somente para metas ou limites bem definidos; não usar como decoração.
- Tabela analítica: quando a precisão dos valores for mais importante que a forma visual.

### 5.3 Interatividade obrigatória quando fizer sentido

- Tooltip com valor exato, série, categoria e período.
- Legenda clicável para ativar/desativar séries.
- Filtros e seletores de período sincronizados com os dados.
- Zoom ou seleção de intervalo em séries temporais extensas.
- Drill-down para detalhar categorias, unidades ou períodos, se houver rota/dados disponíveis.
- Exportação de dados ou imagem quando fizer parte dos requisitos do produto.
- Animações de entrada curtas e discretas, respeitando `prefers-reduced-motion`.

### 5.4 Regras de integridade dos gráficos

- Eixos, unidades e escalas devem ser explícitos.
- Não truncar eixos de barras de forma enganosa.
- Não comparar períodos de durações diferentes sem normalização ou aviso.
- Não preencher lacunas com zero, interpolação ou estimativas sem indicar isso.
- Diferenciar ausência de dados de valor zero.
- Não inventar séries, valores, metas ou tendências.
- Cores das séries devem ser consistentes entre gráficos relacionados.
- Oferecer alternativa tabular ou resumo textual para dados essenciais.
- Em gráficos com muitas categorias, agrupar em “Outros” somente se a regra for transparente.

## 6. KPIs e indicadores

Cada KPI deve conter, quando aplicável:

- Nome objetivo.
- Valor atual com unidade.
- Período de referência.
- Comparação com período anterior ou meta.
- Variação absoluta e/ou percentual.
- Indicador visual de tendência, acompanhado de texto.
- Tooltip com fórmula ou definição do indicador, quando não for autoexplicativo.

Não classificar uma variação como positiva ou negativa sem conhecer o sentido do indicador. Por exemplo, aumento de receita pode ser positivo; aumento de inadimplência normalmente não.

## 7. Tabelas e filtros

### Tabelas

- Cabeçalho fixo em listas longas, quando útil.
- Ordenação por colunas relevantes.
- Busca e filtros claros.
- Paginação no servidor para grandes volumes.
- Formatação consistente de moeda, datas, percentuais e status.
- Ações por linha agrupadas e com confirmação para operações destrutivas.
- Estados vazios e de carregamento.
- Em telas pequenas, permitir rolagem horizontal controlada ou transformar linhas em cartões; nunca comprimir colunas até ficarem ilegíveis.

### Filtros

- Indicar filtros ativos e permitir limpá-los facilmente.
- Exibir o intervalo de datas aplicado.
- Definir se o filtro é global ou local.
- Sincronizar filtros com a URL quando isso facilitar compartilhamento e navegação.
- Evitar filtros redundantes ou sem efeito sobre os dados apresentados.

## 8. Arquitetura recomendada

### 8.1 Stack padrão

- **Framework:** Next.js (React) ou React com Vite, conforme a necessidade do projeto.
- **Linguagem:** TypeScript em modo estrito.
- **Estilização:** Tailwind CSS com design tokens e variáveis CSS.
- **Componentes:** shadcn/ui e Radix UI, quando compatíveis com a arquitetura.
- **Ícones:** Lucide React.
- **Gráficos:** Apache ECharts ou Recharts.
- **Animações:** Motion (Framer Motion), com uso moderado.
- **Formulários:** React Hook Form + Zod.
- **Dados remotos:** TanStack Query quando houver necessidade de cache, sincronização e estados de consulta.
- **Tabelas:** TanStack Table para tabelas avançadas.
- **Testes:** Vitest, Testing Library e Playwright.
- **Qualidade:** ESLint, Prettier e verificação TypeScript.

As versões devem ser compatíveis entre si e escolhidas conforme a documentação oficial vigente no início do projeto. Não fixar versões antigas neste documento.

### 8.2 Organização sugerida

```text
src/
  app/                  # rotas, layouts e providers
  components/
    ui/                 # componentes básicos reutilizáveis
    dashboard/          # componentes específicos de dashboard
    charts/             # gráficos e configurações
    tables/             # tabelas e filtros
  features/
    analytics/
    users/
    finance/
    operations/
  hooks/
  lib/
    api/
    formatters/
    permissions/
    utils/
  styles/
    tokens.css
    themes.css
  types/
  tests/
```

Organizar por funcionalidade quando o projeto crescer. Evitar componentes gigantes e lógica de negócio dentro da camada visual.

### 8.3 Separação de responsabilidades

- **UI:** apresentação, acessibilidade e interação.
- **Domínio:** regras de negócio, cálculos e validações.
- **Dados:** acesso à API, cache, transformação e tratamento de erros.
- **Configuração:** tema, permissões, rotas e preferências.
- **Visualização:** adaptação dos dados para gráficos, sem alterar a fonte original.

Não colocar credenciais, segredos ou regras críticas exclusivamente no frontend. Validar permissões no servidor e na API.

### 8.4 Contrato de dados

- Definir tipos explícitos para cada indicador e conjunto de dados.
- Padronizar datas com ISO 8601 na comunicação entre sistemas.
- Documentar unidade, moeda, fuso horário e regra de agregação.
- Tratar `null`, valores ausentes e erros de API explicitamente.
- Não usar dados fictícios em produção.
- Dados demonstrativos devem estar claramente identificados como demonstração.

## 9. Responsividade

Projetar primeiro para a experiência desktop de gestão, mas garantir uso real em telas menores.

### Referências de breakpoint

| Faixa | Comportamento |
|---|---|
| Até 639 px | Uma coluna; sidebar em drawer; KPIs compactos |
| 640–767 px | Duas colunas quando couber |
| 768–1023 px | Sidebar recolhida ou drawer; grids adaptáveis |
| 1024–1279 px | Layout desktop compacto |
| 1280 px ou mais | Layout completo com sidebar e múltiplas colunas |

Breakpoints podem ser ajustados ao conteúdo. Não esconder informação crítica apenas para caber na tela.

### Regras mobile

- Sidebar deve virar menu drawer acessível.
- KPIs devem reorganizar-se sem perder rótulos e unidades.
- Gráficos devem recalcular dimensões e manter tooltips utilizáveis por toque.
- Tabelas devem oferecer estratégia mobile clara.
- Alvos de toque preferencialmente com pelo menos 44 × 44 px.
- Evitar hover como único meio de revelar informação ou executar ações.
- Testar orientação retrato e paisagem quando relevante.

## 10. Acessibilidade e usabilidade

Seguir WCAG 2.2 nível AA como objetivo de qualidade.

- Contraste adequado entre texto e fundo.
- Navegação completa por teclado.
- Foco visível e não encoberto.
- Rótulos acessíveis em campos e botões.
- Mensagens de erro claras e associadas aos campos.
- Não transmitir estado apenas por cor.
- Respeitar redução de movimento.
- Garantir que gráficos tenham título, resumo textual e/ou tabela equivalente.
- Não usar texto essencial dentro de imagens.
- Manter ordem de leitura coerente para leitores de tela.

## 11. Performance

- Carregar módulos e gráficos pesados sob demanda quando possível.
- Evitar renderizações desnecessárias.
- Paginar, filtrar e agregar grandes volumes no servidor.
- Usar cache com política explícita e invalidação correta.
- Evitar animações contínuas e efeitos caros.
- Dimensionar gráficos de forma responsiva e liberar instâncias/listeners ao desmontar componentes.
- Otimizar imagens e fontes.
- Definir estados de carregamento sem bloquear toda a interface.
- Monitorar Core Web Vitals e erros em produção.

## 12. Segurança e privacidade

- Autenticação e autorização devem ser aplicadas no backend.
- Restringir dados por usuário, organização, unidade e perfil, conforme o produto.
- Não expor informações sensíveis em logs, URLs ou mensagens de erro.
- Proteger operações de escrita e validar entradas no servidor.
- Aplicar controles contra XSS, CSRF e outras ameaças pertinentes à arquitetura.
- Usar HTTPS e gestão segura de sessão.
- Observar a LGPD: finalidade, minimização, retenção, acesso e auditoria.
- Mascarar informações pessoais em telas e exportações quando necessário.
- Não confiar em filtros de interface como mecanismo de segurança.

## 13. Microinterações e feedback

- Transições curtas, suaves e funcionais.
- Feedback imediato para ações do usuário.
- Skeletons em áreas com carregamento previsível.
- Toasts para confirmações e avisos não bloqueantes.
- Diálogos para decisões importantes e ações destrutivas.
- Botões devem indicar carregamento e impedir submissões duplicadas.
- Evitar animações que atrasem tarefas frequentes.

## 14. Estados que todo módulo deve prever

1. Carregando.
2. Carregado com dados.
3. Sem dados cadastrados.
4. Sem resultados para os filtros atuais.
5. Erro de conexão ou API.
6. Acesso não autorizado.
7. Dados parcialmente disponíveis.
8. Atualização em andamento.
9. Falha ao salvar ou exportar.

Cada estado deve explicar o que ocorreu e, quando possível, oferecer uma ação útil para recuperação.

## 15. Padrão de conteúdo e linguagem

- Usar português do Brasil por padrão.
- Textos curtos, objetivos e profissionais.
- Preferir termos conhecidos pelo público do sistema.
- Explicar siglas e métricas específicas.
- Usar datas, números e moedas no padrão local.
- Evitar mensagens genéricas como “Algo deu errado” sem orientação adicional.
- Manter consistência entre rótulos, menus, botões e notificações.

## 16. Critérios de qualidade e aceite

Um dashboard só deve ser considerado pronto quando:

- [ ] Tema claro e escuro funcionam em todas as áreas.
- [ ] Preferência de tema é preservada.
- [ ] Layout funciona nos breakpoints definidos.
- [ ] Sidebar, header, filtros e navegação estão funcionais.
- [ ] KPIs apresentam valores, unidades e períodos corretos.
- [ ] Gráficos usam dados reais e têm tooltip/legenda adequados.
- [ ] Gráficos possuem alternativa textual ou tabular para dados essenciais.
- [ ] Filtros realmente atualizam os dados exibidos.
- [ ] Tabelas têm ordenação, paginação e estados adequados quando necessários.
- [ ] Loading, vazio, erro e acesso negado foram implementados.
- [ ] Não há rolagem horizontal inesperada na página.
- [ ] Navegação por teclado e foco visível foram testados.
- [ ] Contraste e semântica foram verificados.
- [ ] Não existem erros relevantes no console.
- [ ] TypeScript, lint e testes passam.
- [ ] Permissões e dados sensíveis são protegidos no backend.
- [ ] Performance foi verificada em volume de dados representativo.

## 17. Instruções para ferramentas de IA e equipes de desenvolvimento

Ao gerar ou modificar um dashboard seguindo este documento:

1. Antes de codificar, identifique o objetivo do dashboard, público, métricas, fontes de dados e ações disponíveis.
2. Reaproveite os componentes, tokens e padrões existentes no projeto.
3. Não invente dados, indicadores, integrações, endpoints ou regras de negócio.
4. Se a API ainda não existir, crie uma camada de serviço tipada e use dados mockados claramente identificados apenas para desenvolvimento.
5. Entregue a interface completa, não apenas uma imagem estática.
6. Todos os controles visíveis devem funcionar ou estar explicitamente identificados como indisponíveis.
7. Implemente os temas Light e Dark desde o início.
8. Use gráficos avançados somente quando melhorarem a compreensão dos dados.
9. Não sacrificar acessibilidade, performance ou legibilidade em favor de efeitos visuais.
10. Ao finalizar, informe arquivos criados/alterados, decisões técnicas, comandos para executar e testes realizados.

### Prompt operacional reutilizável

> Desenvolva este dashboard seguindo integralmente o arquivo `NUCLICK_DASHBOARD_MASTER.md`. Adote o tema híbrido Light/Dark, acabamento premium com Glassmorphism moderado e visualizações avançadas interativas. Preserve a identidade visual e os componentes já existentes no projeto. Priorize clareza, hierarquia de informação, responsividade, acessibilidade, segurança e performance. Não invente dados nem funcionalidades. Antes de concluir, execute os testes e valide os critérios de aceite deste documento.

---

## 18. Princípio final NuSystem

**Tecnologia que simplifica. Inteligência que transforma.**

O dashboard deve impressionar no primeiro olhar e continuar sendo excelente no uso diário. A estética premium é um meio para tornar a informação mais clara, a gestão mais eficiente e a tomada de decisão mais segura.

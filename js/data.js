// ============================================================
// COTOCOPOSITIVO SIMULATOR (3D) — Catálogo & Especificação v11
// ============================================================
window.GAME_DATA = (function () {
  function formatMoney(value) {
    return (
      Number(value || 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) + ' $'
    );
  }

  // Catálogo de Especialistas (STAFF_CATALOG)
  const STAFF_CATALOG = {
    atendente: {
      id: 'atendente',
      name: 'Atendente de Luz',
      icon: '🌟',
      cost: 100,
      commissionPct: 15,
      shirtColor: 0x2563eb,
      description: 'Acolhe clientes na Triagem e agiliza o fluxo de entrada com empatia.'
    },
    energia: {
      id: 'energia',
      name: 'Terapeuta de Energia',
      icon: '⚡',
      cost: 180,
      commissionPct: 20,
      shirtColor: 0x1d4ed8,
      description: 'Especialista em alívio de sobrecarga mental e descompressão emocional.'
    },
    coach: {
      id: 'coach',
      name: 'Mentor Cognitivo / Coach',
      icon: '🧭',
      cost: 250,
      commissionPct: 25,
      shirtColor: 0x2563eb,
      description: 'Atua na reprogramação cognitiva individual e na mediação de grupos.'
    },
    motivacao: {
      id: 'motivacao',
      name: 'Treinador de Foco',
      icon: '🔥',
      cost: 300,
      commissionPct: 25,
      shirtColor: 0x1e40af,
      description: 'Destrava a paralisia da procrastinação com micro-metas energizantes.'
    },
    pesquisador: {
      id: 'pesquisador',
      name: 'Cientista de Neurociência',
      icon: '🔬',
      cost: 380,
      commissionPct: 30,
      shirtColor: 0x1d4ed8,
      description: 'Monitora biomarcadores de cortisol e guia protocolos de neuroplasticidade.'
    },
    influencer: {
      id: 'influencer',
      name: 'Criador de Conteúdo / Influencer',
      icon: '🎥',
      cost: 420,
      commissionPct: 25,
      shirtColor: 0x2563eb,
      description: 'Conecta histórias reais ao ecossistema @cotocopositivo para despertar propósito.'
    },
    espiritual: {
      id: 'espiritual',
      name: 'Mestre da Presença',
      icon: '🌸',
      cost: 480,
      commissionPct: 30,
      shirtColor: 0x1e3a8a,
      description: 'Guia práticas profundas de silêncio, presença plena e reconexão interior.'
    }
  };

  // Definições dos tipos de salas
  const ROOM_TYPES = {
    triagem: {
      type: 'triagem',
      name: 'Triagem & Acolhimento',
      shortName: 'Triagem',
      icon: '🌻',
      isTreatment: false,
      staffType: 'atendente',
      floorColor: 0xdbeafe,
      accentColor: 0x2563eb,
      description: 'Ponto de chegada onde cada visitante apresenta sua queixa e é encaminhado.'
    },
    descompressao: {
      type: 'descompressao',
      name: 'Sala de Descompressão',
      shortName: 'Descompressão',
      icon: '🎧',
      isTreatment: true,
      staffType: 'energia',
      floorColor: 0xcffafe,
      accentColor: 0x0891b2,
      description: 'Ambiente sensorial para esvaziar abas mentais e reduzir o ruído interno.'
    },
    coach: {
      type: 'coach',
      name: 'Consultório de Coach',
      shortName: 'Coach',
      icon: '🧭',
      isTreatment: true,
      staffType: 'coach',
      floorColor: 0xe0e7ff,
      accentColor: 0x4f46e5,
      description: 'Espaço de reprogramação cognitiva para virar a chave do olhar pessimista.'
    },
    reuniao: {
      type: 'reuniao',
      name: 'Sala de Reunião Positiva',
      shortName: 'Reunião',
      icon: '🤝',
      isTreatment: true,
      staffType: 'coach',
      floorColor: 0xd1fae5,
      accentColor: 0x059669,
      description: 'Mediação empática e comunicação não-violenta para dissolver tensões.'
    },
    motivacao: {
      type: 'motivacao',
      name: 'Estação de Motivação',
      shortName: 'Motivação',
      icon: '🚀',
      isTreatment: true,
      staffType: 'motivacao',
      floorColor: 0xfef3c7,
      accentColor: 0xd97706,
      description: 'Energia ativa, foco prático e celebração de pequenas vitórias.'
    },
    pesquisa: {
      type: 'pesquisa',
      name: 'Lab. de Neurociência',
      shortName: 'Pesquisa',
      icon: '🧠',
      isTreatment: true,
      staffType: 'pesquisador',
      floorColor: 0xe0f2fe,
      accentColor: 0x0284c7,
      description: 'Biofeedback HRV e técnicas baseadas em evidências contra fadiga mental.'
    },
    streaming: {
      type: 'streaming',
      name: 'Estúdio Streaming',
      shortName: 'Streaming',
      icon: '🎙️',
      isTreatment: true,
      staffType: 'influencer',
      floorColor: 0xfce7f3,
      accentColor: 0xdb2777,
      description: 'Expressão, comunidade e propósito compartilhado no ecossistema @cotocopositivo.'
    },
    espiritual: {
      type: 'espiritual',
      name: 'Santuário da Presença',
      shortName: 'Espiritual',
      icon: '🌸',
      isTreatment: true,
      staffType: 'espiritual',
      floorColor: 0xede9fe,
      accentColor: 0x7c3aed,
      description: 'Silêncio restaurador, respiração profunda e serenidade sustentável.'
    }
  };

  // Itens Exclusivos por Sala (ROOM_SPECIFIC_ITEMS)
  const ROOM_SPECIFIC_ITEMS = {
    triagem: [
      { id: 'tri_totem', name: 'Totem Digital', cost: 120, boost: 0.15, icon: '📱' },
      { id: 'tri_bebedouro', name: 'Bebedouro Gelado', cost: 160, boost: 0.20, icon: '💧' },
      { id: 'tri_ficus', name: 'Vaso Ficus', cost: 100, boost: 0.15, icon: '🌿' }
    ],
    descompressao: [
      { id: 'des_lofi', name: 'Caixas Lo-Fi 432Hz', cost: 220, boost: 0.25, icon: '🔊' },
      { id: 'des_cromo', name: 'Cromoterapia', cost: 280, boost: 0.30, icon: '🌈' },
      { id: 'des_difusor', name: 'Difusor Aromático', cost: 180, boost: 0.20, icon: '💨' }
    ],
    coach: [
      { id: 'coa_poltrona', name: 'Poltrona Zero Gravidade', cost: 350, boost: 0.35, icon: '🛋️' },
      { id: 'coa_flip', name: 'Flipchart Cognitivo', cost: 160, boost: 0.20, icon: '📋' },
      { id: 'coa_tapete', name: 'Tapete Acústico', cost: 190, boost: 0.20, icon: '🧶' }
    ],
    reuniao: [
      { id: 'reu_vidro', name: 'Divisória de Vidro', cost: 380, boost: 0.35, icon: '🪟' },
      { id: 'reu_mesa', name: 'Mesa Oval Colaborativa', cost: 320, boost: 0.30, icon: '🪵' },
      { id: 'reu_mic', name: 'Microfone 360°', cost: 240, boost: 0.25, icon: '🎙️' }
    ],
    motivacao: [
      { id: 'mot_esteira', name: 'Mini-Esteira Ativa', cost: 420, boost: 0.40, icon: '🏃' },
      { id: 'mot_sino', name: 'Sino de Conquista', cost: 180, boost: 0.20, icon: '🔔' },
      { id: 'mot_cafe', name: 'Cafeteira Espresso', cost: 280, boost: 0.25, icon: '☕' }
    ],
    pesquisa: [
      { id: 'pes_hrv', name: 'Monitor HRV', cost: 480, boost: 0.45, icon: '📈' },
      { id: 'pes_soft', name: 'Software Neuroplasticidade', cost: 550, boost: 0.50, icon: '💻' },
      { id: 'pes_micro', name: 'Microscópio Óptico', cost: 420, boost: 0.35, icon: '🔬' }
    ],
    streaming: [
      { id: 'str_led', name: 'Kit LED / Softbox', cost: 360, boost: 0.35, icon: '💡' },
      { id: 'str_cam', name: 'Câmera 4K Cinema', cost: 580, boost: 0.50, icon: '🎥' },
      { id: 'str_acust', name: 'Painéis Acústicos', cost: 290, boost: 0.30, icon: '🎛️' }
    ],
    espiritual: [
      { id: 'esp_fonte', name: 'Fonte de Pedra', cost: 320, boost: 0.30, icon: '⛲' },
      { id: 'esp_zafus', name: 'Zafus / Tatames', cost: 210, boost: 0.25, icon: '🧘' },
      { id: 'esp_resina', name: 'Braseiro de Resina', cost: 170, boost: 0.20, icon: '🕯️' }
    ]
  };

  // Diagnósticos (SICKNESS_TYPES)
  const SICKNESS_TYPES = [
    {
      id: 'ruminite',
      name: 'Ruminite & Sobrecarga de Abas',
      idealRoom: 'descompressao',
      grossValue: 260,
      icon: '🌀',
      crystalColor: 0x06b6d4,
      complaint: '“Minha cabeça está com 47 abas abertas e não consigo desligar nenhuma!”',
      gratitude: '“Respirei, esvaziei o ruído e finalmente voltei a ouvir meus próprios pensamentos em paz!”'
    },
    {
      id: 'copo_vazio',
      name: 'Síndrome do Copo Meio Vazio',
      idealRoom: 'coach',
      grossValue: 320,
      icon: '🥛',
      crystalColor: 0x6366f1,
      complaint: '“Mesmo quando tudo dá certo, meu cérebro só enxerga o que pode dar errado.”',
      gratitude: '“Aprendi a questionar meus pensamentos automáticos e enxergar possibilidades reais!”'
    },
    {
      id: 'tensao_coletiva',
      name: 'Tensão Coletiva & Ruído de Equipe',
      idealRoom: 'reuniao',
      grossValue: 400,
      icon: '⚡',
      crystalColor: 0x10b981,
      complaint: '“Todo mundo fala ao mesmo tempo no trabalho e ninguém se escuta de verdade.”',
      gratitude: '“Descobri como conversar com clareza e empatia sem carregar o peso do clima tenso!”'
    },
    {
      id: 'procrastinacao',
      name: 'Paralisia da Procrastinação',
      idealRoom: 'motivacao',
      grossValue: 380,
      icon: '⏳',
      crystalColor: 0xf59e0b,
      complaint: '“Olho para minha lista de tarefas há três horas e travo antes do primeiro passo.”',
      gratitude: '“Quebrei o gigante em passos de 5 minutos e já saí daqui cheio de energia pra agir!”'
    },
    {
      id: 'fadiga_cortisol',
      name: 'Fadiga Mental & Cortisol Elevado',
      idealRoom: 'pesquisa',
      grossValue: 460,
      icon: '🧠',
      crystalColor: 0x0284c7,
      complaint: '“Acordo cansado, minha memória falha e parece que estou sempre em modo alerta.”',
      gratitude: '“Entender como meu sistema nervoso funciona mudou minha rotina de foco e descanso!”'
    },
    {
      id: 'isolamento_proposito',
      name: 'Isolamento & Falta de Propósito',
      idealRoom: 'streaming',
      grossValue: 500,
      icon: '📡',
      crystalColor: 0xec4899,
      complaint: '“Sinto que estou no piloto automático, desconectado de pessoas e de um sentido.”',
      gratitude: '“Me reconectei com minha voz, minha história e a alegria de contribuir com o mundo!”'
    },
    {
      id: 'desconexao_presenca',
      name: 'Mente Acelerada & Falta de Presença',
      idealRoom: 'espiritual',
      grossValue: 600,
      icon: '🌸',
      crystalColor: 0x8b5cf6,
      complaint: '“Estou sempre vivendo no futuro ou no passado, nunca consigo habitar o agora.”',
      gratitude: '“Senti uma calma profunda que não experimentava há anos. Obrigado, @cotocopositivo!”'
    }
  ];

  // Marcos de Curas (CURED_MILESTONES)
  const CURED_MILESTONES = [
    { count: 5, bonus: 1000, title: '5 Vidas Transformadas!' },
    { count: 10, bonus: 2000, title: '10 Mentes Renovadas!' },
    { count: 20, bonus: 4000, title: '20 Histórias de Superação!' },
    { count: 35, bonus: 7000, title: '35 Corações Leves!' },
    { count: 50, bonus: 12000, title: '50 Curas — Farol CotocoPositivo!' }
  ];

  // Progressão de Imóveis (3 Níveis com Preservação Total de salas/itens/equipe)
  // Cada slot tem key único estável para migração perfeita entre níveis!
  const LEVELS = [
    {
      level: 0,
      label: 'Nível 1',
      name: 'Salinha Comercial',
      gridW: 15,
      gridH: 12,
      entrance: { x: 7, z: 11 },
      goal: { cured: 6, rooms: 3, items: 3, money: 3500 },
      slots: [
        { key: 'triagem', type: 'triagem', label: 'Triagem', cost: 0, gx: 1, gz: 7, w: 4, h: 3, doorSide: 'east' },
        { key: 'descompressao', type: 'descompressao', label: 'Descompressão', cost: 400, gx: 1, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'coach', type: 'coach', label: 'Coach', cost: 550, gx: 6, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'reuniao', type: 'reuniao', label: 'Reunião', cost: 750, gx: 10, gz: 6, w: 4, h: 4, doorSide: 'west' }
      ]
    },
    {
      level: 1,
      label: 'Nível 2',
      name: 'Andar Corporativo',
      gridW: 20,
      gridH: 14,
      entrance: { x: 10, z: 13 },
      goal: { cured: 16, rooms: 6, items: 6, money: 8500 },
      slots: [
        { key: 'triagem', type: 'triagem', label: 'Triagem', cost: 0, gx: 1, gz: 9, w: 4, h: 3, doorSide: 'east' },
        { key: 'descompressao', type: 'descompressao', label: 'Descompressão', cost: 400, gx: 1, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'coach', type: 'coach', label: 'Coach', cost: 550, gx: 6, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'reuniao', type: 'reuniao', label: 'Reunião', cost: 750, gx: 11, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'motivacao', type: 'motivacao', label: 'Motivação', cost: 950, gx: 15, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'pesquisa', type: 'pesquisa', label: 'Pesquisa', cost: 1200, gx: 15, gz: 7, w: 4, h: 4, doorSide: 'west' },
        { key: 'streaming', type: 'streaming', label: 'Streaming', cost: 1500, gx: 1, gz: 5, w: 4, h: 3, doorSide: 'east' }
      ]
    },
    {
      level: 2,
      label: 'Nível 3',
      name: 'Edifício CotocoPositivo HQ',
      gridW: 24,
      gridH: 16,
      entrance: { x: 12, z: 15 },
      goal: { cured: 40, rooms: 8, items: 10, money: 20000 },
      slots: [
        { key: 'triagem', type: 'triagem', label: 'Triagem', cost: 0, gx: 1, gz: 11, w: 4, h: 3, doorSide: 'east' },
        { key: 'descompressao', type: 'descompressao', label: 'Descompressão', cost: 400, gx: 1, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'coach', type: 'coach', label: 'Coach', cost: 550, gx: 6, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'reuniao', type: 'reuniao', label: 'Reunião', cost: 750, gx: 11, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'motivacao', type: 'motivacao', label: 'Motivação', cost: 950, gx: 16, gz: 1, w: 4, h: 4, doorSide: 'south' },
        { key: 'pesquisa', type: 'pesquisa', label: 'Pesquisa', cost: 1200, gx: 19, gz: 6, w: 4, h: 4, doorSide: 'west' },
        { key: 'streaming', type: 'streaming', label: 'Streaming', cost: 1500, gx: 1, gz: 6, w: 4, h: 4, doorSide: 'east' },
        { key: 'espiritual', type: 'espiritual', label: 'Espiritual', cost: 2200, gx: 19, gz: 11, w: 4, h: 4, doorSide: 'west' },
        { key: 'streaming_pro', type: 'streaming', label: 'Streaming Pro', cost: 2800, gx: 13, gz: 10, w: 4, h: 4, doorSide: 'north' }
      ]
    }
  ];

  const FIRST_NAMES = [
    'Ana', 'Lucas', 'Marina', 'Pedro', 'Sofia', 'Gabriel', 'Clara', 'Mateus',
    'Beatriz', 'Rafael', 'Júlia', 'Tiago', 'Lívia', 'Bruno', 'Helena', 'Diego',
    'Camila', 'Felipe', 'Isabela', 'Rodrigo', 'Letícia', 'André', 'Manuela', 'Caio'
  ];

  const LAST_NAMES = [
    'Silva', 'Costa', 'Oliveira', 'Santos', 'Pereira', 'Almeida', 'Ribeiro',
    'Ferreira', 'Mendes', 'Rocha', 'Cardoso', 'Nunes', 'Teixeira', 'Martins', 'Dias'
  ];

  const SKIN_TONES = [0xffdfc4, 0xf0c097, 0xd89b6e, 0xa86b42, 0x6f4329];
  const HAIR_COLORS = [0x2b1e16, 0x5c3a21, 0xa86f38, 0xd9a84e, 0x8b3a2b, 0x1f2430, 0x9ca3af];
  const SHIRT_COLORS = [
    0xe76f51, 0x2a9d8f, 0xf4a261, 0x9b72cf, 0xe57a99,
    0x4ea8de, 0x52b788, 0xf28482, 0xe9c46a, 0x38bdf8
  ];

  return {
    formatMoney,
    STAFF_CATALOG,
    ROOM_TYPES,
    ROOM_SPECIFIC_ITEMS,
    SICKNESS_TYPES,
    CURED_MILESTONES,
    LEVELS,
    FIRST_NAMES,
    LAST_NAMES,
    SKIN_TONES,
    HAIR_COLORS,
    SHIRT_COLORS
  };
})();

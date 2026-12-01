/* =====================================================================
   NAVEGAÇÃO — menu lateral de ícones, título no topo e troca de telas
   ===================================================================== */
let tela = 'inicio';
const filtros = {};
const SUBTITULOS = {
  inicio:'Escolha a área que deseja acessar', painel:'Resumo geral: saldos, gráficos e contas pendentes',
  agenda:'Compromissos da equipe', obras:'Obras e andamento de cada uma', propostas:'Orçamentos enviados aos clientes',
  contratos:'Contratos fechados', financeiro:'Lançamentos, saldo real e previsão', clientes:'Cadastro de clientes',
  funcionarios:'Equipe própria', prestadores:'Prestadores de serviço', fornecedores:'Fornecedores de material',
};
function menu(){
  const itens = [['inicio','🏠','Início'], ['painel','📊','Painel'], ...Object.entries(TABELAS).map(([k,t]) => [k, t.icone, t.titulo])];
  document.getElementById('nav').innerHTML = itens.map(([k,i,n]) => {
    const ativo = tela===k || tela.startsWith(k.replace(/s$/,'')+':');
    return `<button class="nav ${ativo?'active':''}" onclick="ir('${k}')" title="${k==='inicio'||k==='painel' ? n : TABELAS[k].titulo}">
      <span class="ic">${i}</span><span class="lb">${n}</span></button>`;
  }).join('');
}
function ir(t){ tela = t; render(); window.scrollTo(0,0); }
function render(){
  menu();
  const base = tela.split(':')[0], sec = base==='obra' ? 'obras' : base==='proposta' ? 'propostas' : base;
  const titulo = sec==='inicio' ? 'Gestão de Obras' : sec==='painel' ? 'Painel' : (TABELAS[sec] || {}).titulo || '';
  document.getElementById('tituloTela').textContent = titulo;
  document.getElementById('subTela').textContent = base==='obra' ? 'Detalhe da obra' : base==='proposta' ? 'Proposta comercial' : SUBTITULOS[sec] || '';
  const main = document.getElementById('main');
  main.classList.toggle('inicio', tela==='inicio');
  main.innerHTML = tela === 'inicio' ? inicio()
    : tela === 'painel' ? painel()
    : tela === 'agenda' ? agenda()
    : tela === 'financeiro' ? financeiro()
    : tela.startsWith('obra:') ? detalheObra(tela.slice(5))
    : tela.startsWith('proposta:') ? verProposta(tela.slice(9)) : lista(tela);
  /* nas telas de lista o título já está no topo: esconde o repetido (mantém nos detalhes) */
  const h = main.querySelector(':scope > .top h2');
  if (h && !tela.includes(':')) h.classList.add('repetido');
}

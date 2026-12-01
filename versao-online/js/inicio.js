/* =====================================================================
   INÍCIO — tela de entrada com quatro quadros grandes (Obras, Financeiro,
   Agenda e Propostas). Fotos em assets/home-*.jpg, do Unsplash (Unsplash License,
   uso comercial livre): obras - Olek Buzunov (0Pd_qKGIZ5k); financeiro - Jakub Zerdzicki
   (ip7GFn5JqX8); agenda - Eric Rothermel (FoKO4DpXamQ); propostas - Jonathan Borba (rn00OVh0gEI)
   ===================================================================== */
function inicio(){
  const hj = hoje();
  const ativas = DB.obras.filter(o => o.status === 'Em andamento').length;
  const T = totaisFin(DB.financeiro);
  const compHoje = DB.agenda.filter(e => e.data === hj && e.status !== 'Cancelado').length;
  const prox = proximos(null, 999).length;
  const aguard = DB.propostas.filter(p => p.status === 'Enviada').length;
  const quadros = [
    ['obras', 'Obras', `${ativas} em andamento`],
    ['financeiro', 'Financeiro', `Saldo real ${brl(T.saldo)} · previsto ${brl(T.previsto)}`],
    ['agenda', 'Agenda', compHoje ? `${compHoje} compromisso(s) hoje` : `${prox} compromisso(s) pela frente`],
    ['propostas', 'Propostas', `${aguard} aguardando resposta`],
  ];
  return `<div class="home">${quadros.map(([k, nome, info]) =>
    `<button class="home-q" style="background-image:url('assets/home-${k}.jpg')" onclick="ir('${k}')">
       <span class="home-txt"><b>${nome}</b><small>${info}</small></span></button>`).join('')}</div>`;
}

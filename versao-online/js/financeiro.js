/* =====================================================================
   FINANCEIRO — tela própria:
   - resumo do mês (resultado previsto, barras de recebimentos/despesas,
     gráfico dos meses, saldo atual e previsão para o fim do mês)
   - navegação ‹ mês › (abre no mês atual) e botões de filtro
   - lançamentos em duas abas: "A pagar / A receber" e "Realizados",
     com a chave "Pago?" para marcar ou desmarcar com um clique
   O resumo considera só o filtro de obra; busca, tipo e categoria
   filtram a tabela.
   ===================================================================== */
const FIN_PASSO = 50, FIN_LIMITE = {pend: FIN_PASSO, feitos: FIN_PASSO};
const mesCurto = m => { const [a,n] = m.split('-').map(Number); const s = MESES_NOME[n-1].slice(0,3); return s[0].toUpperCase()+s.slice(1)+'/'+a; };
const somaMes = (m, n) => { const [a,b] = m.split('-').map(Number); return ymd(new Date(a, b-1+n, 1)).slice(0,7); };
const fimDoMes = m => { const [a,n] = m.split('-').map(Number); return ymd(new Date(a, n, 0)); };
const somaV = (l, fn) => l.filter(fn).reduce((s,r)=>s+Number(r.valor||0),0);

function filtrosFin(){
  return filtros.financeiro || (filtros.financeiro = {texto:'', obra:'', tipo:'', categoria:'', mes: hoje().slice(0,7), aba:'pend'});
}
function fin(campo, valor){ const f = filtrosFin(); f[campo] = valor; FIN_LIMITE.pend = FIN_LIMITE.feitos = FIN_PASSO; render(); }
function maisFin(aba, n){ FIN_LIMITE[aba] = n; render(); }

/* chave "Pago?": marca como pago hoje, ou volta para a pagar / a receber */
function alternarPago(id){
  const r = buscar('financeiro', id); if (!r) return;
  if (realizado(r)){ if (!r.vencimento) r.vencimento = r.data; r.data = ''; r.pago = 'A pagar / A receber'; }
  else { r.data = hoje(); r.pago = 'Pago'; }
  salvar(); render();
}

function financeiro(){
  const f = filtrosFin(), hj = hoje(), mesAtual = hj.slice(0,7), M = f.mes;
  const base = DB.financeiro.filter(r => !f.obra || r.obra === f.obra);

  /* ---------- resumo ---------- */
  const doMes = M ? base.filter(r => dataLanc(r).startsWith(M)) : base;
  const recPrev = somaV(doMes, r => r.tipo==='Receita'), recFeito = somaV(doMes, r => r.tipo==='Receita' && realizado(r));
  const despPrev = somaV(doMes, r => r.tipo==='Despesa'), despFeito = somaV(doMes, r => r.tipo==='Despesa' && realizado(r));
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const saldoAtual = totaisFin(base).saldo;
  const previsao = M ? totaisFin(base.filter(r => dataLanc(r).slice(0,7) <= M)).previsto : totaisFin(base).previsto;
  const v = x => `<span class="${x>=0?'pos':'neg'}">${brl(x)}</span>`;
  const barra = (titulo, cor, feito, prev, rotFeito) => `<div class="fin-barra">
      <div class="fb-top"><b>${titulo}</b><span>${pct(feito, prev)}%</span></div>
      <div class="fb-trilho"><i style="width:${Math.min(100, pct(feito, prev))}%;background:${cor}"></i></div>
      <div class="fb-lin"><span style="color:${cor}">${rotFeito}</span><b style="color:${cor}">${brl(feito)}</b></div>
      <div class="fb-lin"><span>Previsto</span><b>${brl(prev)}</b></div></div>`;

  const resumo = `<div class="fin-resumo box">
    <div class="fr-esq">
      <div class="fr-lbl">Resultado previsto ${M ? 'em '+MESES_NOME[Number(M.slice(5))-1] : '(todos os meses)'}</div>
      <div class="fr-grande">${v(recPrev - despPrev)}</div>
      <div class="fr-barras">${barra('Recebimentos', '#34d399', recFeito, recPrev, 'Recebido')}${barra('Despesas', '#f43f5e', despFeito, despPrev, 'Pago')}</div>
    </div>
    <div class="fr-graf">${graficoFin(base, M || mesAtual)}</div>
    <div class="fr-dir">
      <div class="fr-lbl">Saldo atual</div>
      <div class="fr-saldo">${v(saldoAtual)}</div>
      <div class="fr-sub">só o que já foi pago / recebido</div>
      <div class="fr-prev">${M ? `Previsão em ${dataBR(fimDoMes(M))}` : 'Previsão geral'}: <b>${v(previsao)}</b></div>
      <div class="fr-sub">saldo + a receber − a pagar${M ? ' até o fim do mês' : ''}</div>
    </div></div>`;

  /* ---------- barra de mês e filtros ---------- */
  const pill = (campo, val, nome) => `<button class="pill ${f[campo]===val?'on':''}" onclick="fin('${campo}','${val}')">${nome}</button>`;
  const nav = `<div class="fin-nav">
    <div class="fn-mes">
      ${M ? `<button class="circ" onclick="fin('mes','${somaMes(M,-1)}')" title="Mês anterior">‹</button>
        <span class="mes-pill">${mesCurto(M)}</span>
        <button class="circ" onclick="fin('mes','${somaMes(M,1)}')" title="Próximo mês">›</button>
        ${M!==mesAtual ? `<button class="pill" onclick="fin('mes','${mesAtual}')">Mês atual</button>` : ''}
        <button class="pill" onclick="fin('mes','')">Todos os meses</button>`
      : `<span class="mes-pill">Todos os meses</span><button class="pill" onclick="fin('mes','${mesAtual}')">Ver mês atual</button>`}
    </div>
    <div class="fn-pills">
      ${pill('tipo','','Todos')}${pill('tipo','Receita','Recebimentos')}${pill('tipo','Despesa','Despesas')}
      <span class="sep"></span>
      ${pill('categoria','','Todas as categorias')}${CATEGORIAS.map(c => pill('categoria', c, c)).join('')}
    </div></div>`;

  /* ---------- tabela (aba a pagar / realizados) ---------- */
  const q = f.texto.toLowerCase();
  let rows = base.filter(r => (!f.tipo || r.tipo===f.tipo) && (!f.categoria || r.categoria===f.categoria)
    && (!q || [r.descricao, nomeLanc(r), r.categoria, r.obs, (buscar('obras', r.obra)||{}).nome].some(x => String(x||'').toLowerCase().includes(q))));
  const noMes = r => !M || dataLanc(r).startsWith(M);
  /* atrasados de meses anteriores continuam aparecendo em "a pagar" no mês atual e nos seguintes */
  const pend = rows.filter(r => !realizado(r) && (noMes(r) || (M && M >= mesAtual && dataLanc(r) < hj)))
    .sort((a,b) => dataLanc(a).localeCompare(dataLanc(b)));
  const feitos = rows.filter(r => realizado(r) && noMes(r)).sort((a,b) => dataLanc(b).localeCompare(dataLanc(a)));
  const aba = f.aba === 'feitos' ? 'feitos' : 'pend', lista = aba === 'pend' ? pend : feitos;
  const atrasados = pend.filter(r => dataLanc(r) < hj).length;
  const lim = FIN_LIMITE[aba], resto = lista.length - lim;

  const linha = r => { const atras = !realizado(r) && dataLanc(r) < hj, rec = r.tipo==='Receita';
    return `<tr class="click ${atras?'atrasado':''}" onclick="abrir('financeiro','${r.id}')">
      <td>${dataBR(aba==='pend' ? dataLanc(r) : r.data)}${atras?'<div class="atr">atrasado</div>':''}</td>
      <td>${esc(r.descricao)}${(r.anexos||[]).length?` <span class="clip" title="${r.anexos.length} documento(s)">📎${r.anexos.length}</span>`:''}
        ${r.obra?`<div class="cat">🏗 ${esc((buscar('obras', r.obra)||{}).nome||'')}</div>`:''}</td>
      <td><b>${esc(nomeLanc(r)) || '<span class="muted">—</span>'}</b></td>
      <td>${esc(r.categoria||'')}</td>
      <td class="num ${rec?'pos':'neg'}">${rec?'+':'−'} ${brl(r.valor)}</td>
      <td>${r.parcela ? `<span class="parc">${esc(r.parcela)}</span><span class="rec-txt">Recorrente</span>` : '<span class="muted">Única</span>'}</td>
      <td onclick="event.stopPropagation()"><label class="sw" title="${realizado(r)?'Pago — clique para voltar a pendente':'Marcar como pago hoje'}">
        <input type="checkbox" ${realizado(r)?'checked':''} onchange="alternarPago('${r.id}')"><i></i></label></td></tr>`; };

  const tabela = `<div class="box fin-tab">
    <div class="ft-abas">
      <button class="aba ${aba==='pend'?'on':''}" onclick="fin('aba','pend')">⏳ A pagar / A receber <span class="qtd">${pend.length}</span>${atrasados?` <span class="atr-tag">${atrasados} atrasado(s)</span>`:''}</button>
      <button class="aba ${aba==='feitos'?'on':''}" onclick="fin('aba','feitos')">✅ Realizados <span class="qtd">${feitos.length}</span></button>
      <div class="ft-tools">
        <input id="busca" placeholder="🔍 Buscar..." value="${esc(f.texto)}" oninput="filtros.financeiro.texto=this.value;render();focoBusca()">
        <select onchange="fin('obra',this.value)"><option value="">Todas as obras</option>
          ${DB.obras.map(o=>`<option value="${o.id}" ${f.obra===o.id?'selected':''}>${esc(o.nome)}</option>`).join('')}</select>
      </div>
    </div>
    <button class="nova-linha" onclick="abrir('financeiro')">＋ Novo lançamento</button>
    ${lista.length ? `<div class="tablewrap"><table>
      <tr><th>${aba==='pend'?'Vencimento':'Pagamento'}</th><th>Descrição</th><th>${f.tipo==='Receita'?'Recebido de':f.tipo==='Despesa'?'Pago a':'Beneficiário / Pagador'}</th><th>Categoria</th><th class="num">Valor</th><th>Parcela</th><th>Pago?</th></tr>
      ${lista.slice(0, lim).map(linha).join('')}</table></div>
      <div class="ft-rodape">
        <div class="fin-mais">${resto > 0 ? `<span>Mostrando ${lim} de ${lista.length}</span>
          <button class="btn sec" onclick="maisFin('${aba}', ${lim + FIN_PASSO})">▼ Mostrar mais ${Math.min(FIN_PASSO, resto)}</button>
          ${resto > FIN_PASSO ? `<button class="btn sec" onclick="maisFin('${aba}', ${lista.length})">Mostrar todos (${lista.length})</button>` : ''}`
          : lim > FIN_PASSO ? `<button class="btn sec" onclick="maisFin('${aba}', FIN_PASSO)">▲ Mostrar menos</button>` : ''}</div>
        <div class="ft-total"><span>Total ${aba==='pend'?'pendente':'realizado'}</span>
          <span class="pos">+ ${brl(somaV(lista, r=>r.tipo==='Receita'))}</span>
          <span class="neg">− ${brl(somaV(lista, r=>r.tipo==='Despesa'))}</span>
          <b>= ${v(somaV(lista, r=>r.tipo==='Receita') - somaV(lista, r=>r.tipo==='Despesa'))}</b></div>
      </div>`
    : `<div class="empty">${aba==='pend' ? 'Nada a pagar ou receber' : 'Nenhum lançamento realizado'}${M ? ' em '+mesCurto(M) : ''}${f.texto||f.tipo||f.categoria||f.obra ? ' com esse filtro' : ''}.</div>`}
  </div>`;

  return `<div class="top"><h2>💰 Financeiro</h2><div class="tools">
      <button class="btn sec" onclick="abrirImportar('financeiro')" title="Trazer vários lançamentos de uma planilha Excel ou CSV">⬆ Importar planilha</button>
      <button class="btn sec" onclick="exportarCSV('financeiro')" title="Baixar os lançamentos para abrir no Excel">⬇ Exportar</button>
      <button class="btn" onclick="abrir('financeiro')">+ Novo lançamento</button></div></div>
    ${resumo}${nav}${tabela}`;
}

/* gráfico pequeno: 4 meses (2 antes, o escolhido e o seguinte) — receitas acima, despesas abaixo, linha do resultado */
function graficoFin(base, M){
  const meses = [-2,-1,0,1].map(n => somaMes(M, n));
  const d = meses.map(m => { const l = base.filter(r => dataLanc(r).startsWith(m));
    const rec = somaV(l, r=>r.tipo==='Receita'), desp = somaV(l, r=>r.tipo==='Despesa'); return {m, rec, desp, res: rec-desp}; });
  const max = Math.max(1, ...d.map(x => Math.max(x.rec, x.desp)));
  const W = 300, H = 150, meio = 70, esc_ = 58 / max, bw = 34, passo = W / 4;
  const xs = i => passo * i + passo / 2;
  const pts = d.map((x,i) => `${xs(i)},${meio - Math.max(-60, Math.min(60, x.res * esc_))}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="fin-graf" role="img" aria-label="Receitas e despesas por mês">
    <line x1="0" x2="${W}" y1="${meio}" y2="${meio}" stroke="rgba(255,255,255,.15)"/>
    ${d.map((x,i) => `<g><title>${mesCurto(x.m)} — receitas ${brl(x.rec)}, despesas ${brl(x.desp)}, resultado ${brl(x.res)}</title>
      <rect x="${xs(i)-bw/2}" y="${meio - x.rec*esc_}" width="${bw}" height="${x.rec*esc_}" rx="4" fill="#34d399" opacity="${x.m===M?1:.55}"/>
      <rect x="${xs(i)-bw/2}" y="${meio}" width="${bw}" height="${x.desp*esc_}" rx="4" fill="#f43f5e" opacity="${x.m===M?1:.55}"/>
      <text x="${xs(i)}" y="${H-4}" text-anchor="middle" font-size="11" fill="${x.m===M?'#22d3ee':'#8a96b8'}" font-weight="${x.m===M?700:400}">${mesCurto(x.m).replace('/20','/')}</text></g>`).join('')}
    <polyline points="${pts}" fill="none" stroke="#e7ecfb" stroke-width="2"/>
    ${d.map((x,i) => `<circle cx="${xs(i)}" cy="${meio - Math.max(-60, Math.min(60, x.res * esc_))}" r="4" fill="#e7ecfb"/>`).join('')}
  </svg>`;
}

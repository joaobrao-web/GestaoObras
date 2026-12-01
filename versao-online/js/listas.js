/* =====================================================================
   LISTAS (Obras, Clientes, Funcionários, Fornecedores...). O Financeiro tem tela própria: financeiro.js
   ===================================================================== */
function lista(t){
  const T = TABELAS[t], f = filtros[t] || (filtros[t] = {texto:'', obra:'', tipo:'', mes:''});
  let rows = DB[t].slice();
  if (f.texto){
    const q = f.texto.toLowerCase();
    rows = rows.filter(r => T.campos.some(c => c.tipo!=='itens' && String(c.tipo==='ref' ? (buscar(c.ref,r[c.k])||{}).nome||'' : (c.padrao && !r[c.k] ? c.padrao(r) : r[c.k])||'').toLowerCase().includes(q)));
  }
  if (t==='agenda') rows.sort((a,b)=>((b.data||'')+(b.hora||'')).localeCompare((a.data||'')+(a.hora||'')));
  else if (t==='propostas' || t==='contratos') rows.sort((a,b)=>(b.data||'').localeCompare(a.data||'') || String(b.numero).localeCompare(String(a.numero)));
  else rows.sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));

  const cols = T.colunas.map(k => T.campos.find(c=>c.k===k));
  const iClip = Math.max(0, cols.findIndex(c=>c.k==='nome'));   // coluna que mostra o 📎 de anexos
  const extra = t==='agenda' ? `<button class="btn sec" onclick="AGENDA.modo='mes';render()">📅 Ver calendário</button>` : '';
  const clique = t==='obras' ? id=>`ir('obra:${id}')` : t==='propostas' ? id=>`ir('proposta:${id}')` : id=>`abrir('${t}','${id}')`;

  return `<div class="top"><h2>${T.icone} ${T.titulo}</h2>
    <div class="tools">
      <input id="busca" placeholder="🔍 Buscar..." value="${esc(f.texto)}" oninput="filtros['${t}'].texto=this.value;render();focoBusca()">
      ${extra}
      <button class="btn sec" onclick="abrirImportar('${t}')" title="Trazer vários registros de uma planilha Excel ou CSV">⬆ Importar planilha</button>
      <button class="btn sec" onclick="exportarCSV('${t}')" title="Baixar esta lista para abrir no Excel">⬇ Exportar</button>
      <button class="btn" onclick="abrir('${t}')">+ Novo ${T.singular}</button>
    </div></div>
  <div class="tablewrap">${rows.length ? `<table>
    <tr>${cols.map(c=>`<th class="${c.tipo==='dinheiro'?'num':''}">${c.lc || c.l.replace(' (R$)','')}</th>`).join('')}</tr>
    ${rows.map(r=>`<tr class="click" onclick="${clique(r.id)}">${cols.map((c,i)=>`<td class="${c.tipo==='dinheiro'?'num':''}">${mostrar(c, c.padrao && !r[c.k] ? c.padrao(r) : r[c.k])}${i===iClip && (r.anexos||[]).length?` <span class="clip" title="${r.anexos.length} documento(s) anexado(s)">📎${r.anexos.length}</span>`:''}</td>`).join('')}</tr>`).join('')}
  </table>` : `<div class="empty">Nada cadastrado${f.texto?' com esse filtro':''}. Clique em <b>+ Novo ${T.singular}</b>.</div>`}</div>`;
}
function focoBusca(){ const b=document.getElementById('busca'); if(b){ b.focus(); b.setSelectionRange(b.value.length,b.value.length);} }

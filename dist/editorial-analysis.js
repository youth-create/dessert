(() => {
  "use strict";

  let allMatrixFlavors = false;

  function summaries(rows, flavorCount) {
    const dormCount = rows.filter(d => d.dorm).length;
    const metrics = [
      [rows.length, "款甜品", rows.length === D.length ? "全图鉴" : `全图鉴共 ${D.length} 款`],
      [countries(rows).length, "个国家", `覆盖 ${continents(rows).length} 个大洲`],
      [flavorCount, "种风味", "统一标签"],
      [rows.length ? pct(dormCount / rows.length) : "—", "宿舍友好", `${dormCount} 款`]
    ];
    return `<dl class="ed-metrics" aria-label="当前样本统计">${metrics.map(([value, unit, note]) => `<div><dt>${unit}</dt><dd class="ed-metric-count">${value}</dd><dd class="ed-metric-note">${note}</dd></div>`).join("")}</dl>`;
  }

  function distribution(rows) {
    const counts = CODES.map(name => ({name, count: rows.filter(d => d.continent === name).length}));
    const ordered = [...counts].sort((a, b) => b.count - a.count);
    const top = ordered[0];
    const topRegions = ordered.filter(d => d.count === top.count);
    const extent = rows.length ? Math.max(.25, Math.ceil(top.count / rows.length * 4) / 4) : 1;
    const message = !rows.length ? "当前筛选没有匹配样本。" : topRegions.length > 1
      ? `${topRegions.map(d => d.name).join("、")}并列最多，各 ${top.count} 款。`
      : `${top.name}在当前样本中收录最多，${top.count} 款。`;
    return `<section class="ed-distribution" aria-labelledby="ed-distribution-title">
      <h2 id="ed-distribution-title">大洲分布</h2>
      <p class="ed-dist-lead">${message}</p>
      <div class="ed-dist-body">${ordered.map(({name, count}) => {
        const share = rows.length ? count / rows.length : 0;
        return `<button class="ed-dist-row" data-action="cont" data-value="${name}" aria-pressed="${state.filters.continent === name}" aria-label="${name} ${count} 款，占 ${pct(share)}，点击筛选">
          <span class="ed-dist-label">${name}</span><span class="ed-dist-count">${count} 款 <span>${pct(share)}</span></span>
          <span class="ed-dist-track"><span style="width:${share / extent * 100}%;background:${CONT[name][0]}"></span></span>
        </button>`;
      }).join("")}<div class="ed-dist-scale" aria-hidden="true"><span>0%</span><span>${pct(extent)}</span></div></div>
      <p class="ed-dist-note">比例以当前样本为分母。大洲分布反映图鉴的收录范围。</p>
    </section>`;
  }

  function circularWords(names,counts,word){
    const rings=[
      {names:names.slice(0,1),radius:0,minSize:8,maxSize:8,width:32},
      {names:names.slice(1,6),radius:18.5,minSize:4.6,maxSize:6,width:20},
      {names:names.slice(6,18),radius:39.5,minSize:3.5,maxSize:4.8,width:18}
    ];
    const words=rings.flatMap(({names:members,radius,minSize,maxSize,width})=>members.map((name,index)=>{
      const angle=2*Math.PI*index/members.length;
      const size=minSize+(maxSize-minSize)*Math.sqrt(counts[name]/counts[names[0]]);
      return word(name,`--word-x:${50+radius*Math.sin(angle)}%;--word-y:${50-radius*Math.cos(angle)}%;--circle-word-size:${Math.min(size,width/[...name].length)}cqw;`);
    }));
    return `<div class="ed-word-circle">${words.join("")}</div>`;
  }

  function spectrum(rows, counts, names) {
    const mode = state.cloud;
    const switches = [["cloud", "词谱"], ["groups", "分类"], ["rank", "频次排行"]]
      .map(([key, text]) => `<button type="button" data-action="cloud" data-value="${key}" aria-pressed="${mode === key}">${text}</button>`)
      .join("");
    const top = names[0];
    const summary = top && mode !== "cloud"
      ? `<p class="ed-spectrum-lead"><b>${top}</b><span>出现 ${counts[top]} 款 · ${pct(counts[top] / rows.length)}</span></p>`
      : "";
    const word = (name,position="") => `<button type="button" class="ed-word" data-action="flavor" data-value="${name}" data-tip="${name} · ${counts[name]} 款" aria-label="${name}，${counts[name]} 款，点击筛选" aria-pressed="${state.filters.flavors.includes(name)}" style="--word-size:${(1 + Math.sqrt(counts[name] / counts[top]) * 1.25).toFixed(2)}rem;--word-accent:${GROUPS[FLAVORS[name]][0]};${position}">${name}</button>`;
    let body = empty("当前筛选没有风味记录。");
    if (names.length) {
      if (mode === "rank") {
        body = `<ol class="ed-words-rank">${names.map(name => `<li><button type="button" data-action="flavor" data-value="${name}"><span>${name}</span><b>${counts[name]} 款</b></button></li>`).join("")}</ol>`;
      } else if (mode === "groups") {
        body = `<div class="ed-words-groups">${Object.keys(GROUPS).map(group => {
          const members = names.filter(name => FLAVORS[name] === group);
          return members.length ? `<section><h3>${group}</h3><div class="ed-words">${members.map(name=>word(name)).join("")}</div></section>` : "";
        }).join("")}</div>`;
      } else {
        body = circularWords(names,counts,word);
      }
    }

    return `<section class="ed-spectrum" id="ed-flavor-section" aria-labelledby="ed-spectrum-title">
      <div class="ed-spectrum-intro"><h2 id="ed-spectrum-title">风味字谱</h2>
        <p>${mode === "cloud" ? "出现越频繁，越靠近圆心。点选词语可筛选样本。" : "按出现款数观察风味。点选词语可筛选样本。"}</p>${summary}
      </div>
      <div class="ed-spectrum-data"><div class="ed-switch" aria-label="切换风味字谱显示方式">${switches}</div>
        ${body}${mode === "cloud" && names.length > 18 ? `<p class="ed-caption">词谱显示前 18 种风味。频次排行提供全部 ${names.length} 种。</p>` : ""}
      </div>
    </section>`;
  }

  function matrix(rows, counts, {showAll=false} = {}) {
    const order = matrixFlavors(rows, counts, true);
    const previewLength = 12;
    const columns = showAll || allMatrixFlavors ? order : order.slice(0, previewLength);
    const ratio = state.heat === "ratio";
    const regionGroups = CODES.map(name => {
      const samples = rows.filter(d => d.continent === name);
      return {name, samples, frequency: freq(samples)};
    });
    const max = Math.max(0, ...regionGroups.flatMap(group => Object.values(group.frequency)));
    const palette = ["#eeeae1", "#dbdfcf", "#bccebc", "#91b3a1", "#507d70", "#2d5d53"];
    const fill = value => Math.max(0, Math.min(5, Math.ceil(value * 5)));

    return `<section class="ed-matrix" id="ed-heat-section" aria-labelledby="ed-matrix-title">
      <header class="ed-section-heading"><div><h2 id="ed-matrix-title">大洲 × 风味矩阵</h2>
        <p>${ratio ? "比例按各大洲的当前样本数计算。" : "次数是当前筛选中包含该风味的甜品数。"}有值的格子可以进一步筛选。</p></div>
        <div class="ed-matrix-controls">
          <div class="ed-switch" aria-label="热力图计量方式">
            <button type="button" data-action="heat" data-value="ratio" aria-pressed="${ratio}">比例</button>
            <button type="button" data-action="heat" data-value="count" aria-pressed="${!ratio}">次数</button>
          </div>
          ${choice("排列风味", "heatOrder", {frequency:"按频次",coverage:"按跨洲覆盖"}, state.heatOrder, "ui")}
        </div>
      </header>
      <div class="ed-heat-wrap" role="region" aria-label="可横向滚动的风味热力图" tabindex="0">
        <table class="ed-heat" aria-label="大洲与风味热力图" style="--matrix-cols:${columns.length}">
          <thead><tr><th scope="col">大洲</th>${columns.map(name => `<th scope="col">${name}</th>`).join("")}</tr></thead>
          <tbody>${regionGroups.map(({name, samples, frequency}) => `<tr><th scope="row">${name}<span>${samples.length} 款</span></th>${columns.map(flavor => {
            const n = frequency[flavor];
            const share = samples.length ? n / samples.length : 0;
            const color = fill(ratio ? share : (max ? n / max : 0));
            const summary = `${name} · ${flavor} · ${n} / ${samples.length} 款${samples.length ? ` · ${pct(share)}` : " · 当前无样本"}`;
            const number = !samples.length ? "—" : ratio ? pct(share) : String(n);
            return `<td><button type="button" data-action="cell" data-value="${name}:${flavor}" aria-label="${summary}" ${n ? `data-tip="${summary}"` : "disabled"} style="--heat-fill:${samples.length ? palette[color] : "#ebe6dc"};--heat-ink:${color >= 4 ? "#fff9ed" : "#203e38"}">${number}</button></td>`;
          }).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="ed-matrix-footer">
        <div class="ed-color-key"><span>${ratio ? "0%" : "0 款"}</span><div aria-hidden="true">${palette.map(color => `<i style="background:${color}"></i>`).join("")}</div><span>${ratio ? "100%" : `${max} 款`}</span></div>
        <p>— 表示该大洲没有当前筛选样本。${showAll && order.length ? ` 矩阵包含 ${order.length} 种风味，超出屏幕时可横向滚动。` : ""}</p>
        ${!showAll && order.length > previewLength ? `<button type="button" class="ed-text-button" data-editorial-action="toggle-flavors" aria-expanded="${allMatrixFlavors}">${allMatrixFlavors ? `收起至前 ${previewLength} 种` : `查看全部 ${order.length} 种风味`}</button>` : ""}
      </div>
    </section>`;
  }

  function renderAnalysis(rows) {
    const counts = freq(rows);
    const names = sortFlavors(counts);
    const easy = rows.filter(d => d.level <= 2).length;
    const gentle = rows.filter(d => d.level <= 2 && d.sweet <= 2).length;
    return `<article class="view ed-analysis" aria-labelledby="ed-title">
      <header class="ed-masthead">
        <div><p class="ed-kicker">SWEET ATLAS <span>数据专题</span></p><h1 id="ed-title">风味的坐标</h1></div>
        <div class="ed-mast-note"><p class="ed-deck">从甜度与制作难度看各地甜品，再按大洲比较共同风味。</p>
          <nav class="ed-section-nav" aria-label="专题目录"><button type="button" data-editorial-action="jump" data-target="ed-heat-section">地域热力图</button><button type="button" data-editorial-action="jump" data-target="ed-flavor-section">风味字谱</button><button type="button" data-editorial-action="jump" data-target="ed-archive-section">样本检索</button></nav>
        </div>
      </header>
      ${summaries(rows, names.length)}
      <section class="ed-filters" aria-label="筛选当前分析">
        <div class="ed-filter-inputs">${continentSelect()}${flavorSelect()}${range("甜度","sweet")}${range("难度","level")}${tick("宿舍友好","dorm")}${tick("节庆甜品","fest")}</div>
        ${filterBar(rows)}
      </section>
      <div class="ed-overview">
        <section class="ed-scatter" aria-labelledby="ed-scatter-title">
          <header><div><h2 id="ed-scatter-title">甜度与制作难度</h2><p>一款甜品一个标记，颜色对应大洲。评分采用 1–5 分编辑标注。</p></div></header>
          <div class="ed-plot">${scatter(rows)}${rows.length ? "" : `<p class="ed-chart-empty">当前筛选没有匹配甜品。</p>`}</div>
        </section>
        <aside class="ed-reading-rail" aria-label="大洲分布与读图笔记">
          ${distribution(rows)}
          ${rows.length ? `<section class="ed-reading-note"><h3>低甜与低难度</h3><p>当前有 <strong>${easy} 款</strong>难度不超过 2 分，其中 <strong>${gentle} 款</strong>的甜度也不超过 2 分。</p></section>` : ""}
        </aside>
      </div>
      ${matrix(rows, counts)}
      ${spectrum(rows, counts, names)}
      <div class="ed-secondary">${patternAnalysis(rows)}</div>
      <div class="ed-secondary ed-archive" id="ed-archive-section">${resultTable(rows)}</div>
    </article>`;
  }

  document.addEventListener("click", event => {
    const action = event.target.closest("[data-editorial-action]");
    if (!action) return;
    if (action.dataset.editorialAction === "jump") {
      const section = document.getElementById(action.dataset.target);
      section?.scrollIntoView({behavior:slowMotion() ? "auto" : "smooth"});
      const heading = section?.querySelector("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
      return;
    }
    allMatrixFlavors = !allMatrixFlavors;
    render();
    document.querySelector("[data-editorial-action='toggle-flavors']")?.focus({preventScroll:true});
  });

  window.AtlasEditorialAnalysis = { render:renderAnalysis, matrix, spectrum };
})();

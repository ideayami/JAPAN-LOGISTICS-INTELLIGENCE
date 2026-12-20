import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const MODES = ['トラック輸送','鉄道貨物輸送','内航海運','外航海運','航空貨物','宅配便','路線便','チャーター便','冷蔵・冷凍輸送','危険物輸送','重量物輸送','精密機器輸送','特殊貨物輸送','倉庫・保管'];

const SOURCES = [
  { name: '国土交通省', url: 'https://www.mlit.go.jp/', note: '物流政策・統計の公式情報' },
  { name: 'e-Stat（政府統計）', url: 'https://www.e-stat.go.jp/', note: '貨物輸送量などの公式統計' },
  { name: '気象庁 防災情報', url: 'https://www.jma.go.jp/bosai/', note: '気象・災害の公式情報' },
  { name: '国土地理院', url: 'https://www.gsi.go.jp/', note: '地図・地理情報' },
];

interface Operator { name: string; region: string; mode: string; cargo: string; warehouse: string; website: string; status: string }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN LOGISTICS INTELLIGENCE</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/search">全国物流事業者検索</a>
        <a href="#/modes">輸送手段</a>
        <a href="#/regions">地域別</a>
        <a href="#/register">事業者登録</a>
        <a href="#/requests">輸送依頼</a>
        <a href="#/warehouses">倉庫・施設</a>
        <a href="#/routes">ルート比較</a>
        <a href="#/infrastructure">港湾・空港・鉄道</a>
        <a href="#/disaster">災害時物流</a>
        <a href="#/ai">AI物流案内</a>
        <a href="#/data">実データ</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN LOGISTICS INTELLIGENCE — 全国物流・輸送・倉庫・サプライチェーン統合プラットフォーム</p>
    <p>開発・運用は完全無料です。自己申告と公的確認済みを区別して表示します。</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '対応可否・料金・所要時間は確認できた情報と見積もり情報を区別します。空き状況には更新日時と有効期限を表示します。');
}

function loadOperators(): Operator[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-logistics-intelligence:operators') ?? '[]') as Operator[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function sourceCards(): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const source of SOURCES) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '公式ページを開く');
    link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', '取得状況：公式ページへのリンク（自動取得は利用条件確認後に段階実装）'), link);
    grid.append(card);
  }
  return grid;
}

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '日本全国の物流事業者・倉庫・輸送能力'), notice());
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['全国物流事業者検索', '企業名・地域・輸送手段で検索', '#/search'],
    ['輸送手段検索', '輸送方法から事業者を探す', '#/modes'],
    ['地域別物流情報', '47都道府県の物流情報', '#/regions'],
    ['事業者プロフィール登録', '輸送手段・倉庫を登録（このブラウザ内）', '#/register'],
    ['輸送依頼・共同配送募集', '輸送・倉庫利用の募集を登録', '#/requests'],
    ['倉庫・物流施設検索', '一般・冷蔵・冷凍・定温倉庫', '#/warehouses'],
    ['輸送ルート比較', 'トラック・鉄道・海上・航空・複合輸送', '#/routes'],
    ['港湾・空港・鉄道貨物', '物流インフラ情報', '#/infrastructure'],
    ['災害時物流情報', '公式発表と代替輸送の案内', '#/disaster'],
    ['AI物流案内', '輸送計画・倉庫・共同配送の候補整理', '#/ai'],
    ['データソース', '公的情報源と利用条件', '#/sources'],
  ];
  for (const [title, text, href] of cards) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '開く');
    link.href = href;
    card.append(el('h3', '', title), el('p', '', text), link);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderSearch(): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国物流事業者検索'), notice(),
    el('p', '', '公的データの自動取得は利用条件確認後に段階実装します。現在はこのブラウザに登録した事業者を検索できます。'));
  const search = el('input', 'input');
  search.placeholder = '企業名・輸送手段・貨物で検索';
  search.setAttribute('aria-label', '企業名・輸送手段・貨物で検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    const q = search.value.trim();
    const found = loadOperators().filter((o) => !q || o.name.includes(q) || o.mode.includes(q) || o.cargo.includes(q) || o.region.includes(q) || o.warehouse.includes(q));
    for (const operator of found) {
      const card = el('article', 'card');
      card.append(el('h3', '', operator.name),
        el('p', '', `所在地：${operator.region || '未確認'}／輸送手段：${operator.mode}`),
        el('p', '', `対応貨物：${operator.cargo || '未確認'}／倉庫：${operator.warehouse || '未確認'}`),
        el('p', 'meta', `確認状況：${operator.status}／出典：事業者自己申告（このブラウザ内）`));
      if (operator.website) {
        const link = el('a', 'button secondary', '公式サイト');
        link.href = operator.website; link.target = '_blank'; link.rel = 'noopener noreferrer';
        card.append(link);
      }
      list.append(card);
    }
    if (!found.length) list.append(el('p', '', '該当する事業者がありません。事業者登録から登録できます。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
}

function renderModes(): void {
  const page = el('section', '');
  page.append(el('h1', '', '輸送手段検索'), notice());
  const grid = el('div', 'card-grid');
  const operators = loadOperators();
  for (const mode of MODES) {
    const card = el('article', 'card');
    const count = operators.filter((o) => o.mode === mode).length;
    card.append(el('h3', '', mode), el('p', '', `登録事業者：${count}件（このブラウザ内）`));
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderRegions(): void {
  const page = el('section', '');
  page.append(el('h1', '', '地域別物流情報'), notice());
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  const operators = loadOperators();
  const draw = () => {
    list.replaceChildren();
    for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
      const card = el('article', 'card');
      const count = operators.filter((o) => o.region.includes(pref)).length;
      card.append(el('h3', '', pref), el('p', '', `登録事業者：${count}件（このブラウザ内）／物流統計：未取得`));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
}

function renderRegister(): void {
  const page = el('section', '');
  page.append(el('h1', '', '事業者プロフィール登録'), notice(),
    el('p', '', '登録情報はこのブラウザ内に保存され、確認状況は「事業者自己申告・未確認」となります。車両の正確な位置や運行情報、機密輸送情報は登録しないでください。'));
  const form = el('form', 'form');
  const name = el('input', 'input'); name.required = true; name.placeholder = '企業名';
  const region = el('input', 'input'); region.placeholder = '所在地・対応地域';
  const mode = el('select', 'input');
  for (const m of MODES) { const opt = el('option', '', m); opt.value = m; mode.append(opt); }
  const cargo = el('input', 'input'); cargo.placeholder = '対応貨物・温度帯';
  const warehouse = el('input', 'input'); warehouse.placeholder = '倉庫・物流拠点（公開可能な範囲）';
  const website = el('input', 'input'); website.type = 'url'; website.placeholder = '公式サイトURL';
  const submit = el('button', 'button', '登録する'); submit.type = 'submit';
  const message = el('p', 'meta', '');
  form.append(name, region, mode, cargo, warehouse, website, submit, message);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const operators = loadOperators();
    operators.unshift({ name: name.value.trim(), region: region.value.trim(), mode: mode.value, cargo: cargo.value.trim(), warehouse: warehouse.value.trim(), website: website.value.trim(), status: '事業者自己申告・未確認' });
    localStorage.setItem('japan-logistics-intelligence:operators', JSON.stringify(operators));
    message.textContent = '登録しました。全国物流事業者検索で確認できます。';
    form.reset();
  });
  page.append(form);
  root.replaceChildren(page);
}

interface RequestItem { kind: string; title: string; region: string; condition: string }
function renderRequests(): void {
  const page = el('section', '');
  page.append(el('h1', '', '輸送依頼・共同配送募集'), notice(),
    el('p', '', '輸送依頼、倉庫利用、共同配送、空き輸送能力、帰り便の募集を登録できます。実際の運送契約・決済・配車確定は行いません。登録内容はこのブラウザ内に保存されます。'));
  const key = 'japan-logistics-intelligence:requests';
  let items: RequestItem[] = [];
  try { items = JSON.parse(localStorage.getItem(key) ?? '[]') as RequestItem[]; } catch { items = []; }
  const card = el('div', 'card');
  const draw = () => {
    card.replaceChildren();
    if (!items.length) card.append(el('p', '', '募集はまだありません。'));
    for (const item of items) {
      const row = el('div', 'row task-row');
      const del = el('button', 'button secondary', '削除');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (!window.confirm(`「${item.title}」を削除しますか？`)) return;
        items = items.filter((x) => x !== item);
        localStorage.setItem(key, JSON.stringify(items));
        draw();
      });
      row.append(el('span', '', `${item.kind}／${item.title}／希望地域：${item.region || '未入力'}／条件：${item.condition || '未入力'}`), del);
      card.append(row);
    }
  };
  draw();
  const form = el('form', 'row');
  const kind = el('select', 'input inline-input');
  for (const k of ['輸送依頼','配送委託','倉庫利用依頼','定期輸送','スポット輸送','チャーター輸送','共同配送','空き輸送能力','帰り便','その他']) {
    const opt = el('option', '', k); opt.value = k; kind.append(opt);
  }
  const title = el('input', 'input'); title.required = true; title.placeholder = '募集内容';
  const region = el('input', 'input'); region.placeholder = '発地・着地・希望地域';
  const condition = el('input', 'input'); condition.placeholder = '数量・重量・納期・温度帯';
  const add = el('button', 'button secondary', '登録'); add.type = 'submit';
  form.append(kind, title, region, condition, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    items.push({ kind: kind.value, title: title.value.trim(), region: region.value.trim(), condition: condition.value.trim() });
    localStorage.setItem(key, JSON.stringify(items));
    draw();
    form.reset();
  });
  page.append(card, form);
  root.replaceChildren(page);
}


const WAREHOUSES = ['一般倉庫','冷蔵倉庫','冷凍倉庫','危険物倉庫','定温倉庫','自動倉庫','物流センター','配送センター','クロスドック施設','コンテナターミナル','貨物駅','港湾物流施設','空港貨物施設'];
function renderWarehouses(): void {
  const page = el('section', '');
  page.append(el('h1', '', '倉庫・物流施設検索'), notice(),
    el('p', '', '空きスペースは常時最新とは限らないため、情報更新日時と事業者への確認が必要であることを明示します。公的データの自動取得は利用条件確認後に段階実装します。'));
  const search = el('input', 'input');
  search.placeholder = '施設の種類で検索（例：冷蔵）';
  search.setAttribute('aria-label', '施設の種類で検索');
  const grid = el('div', 'card-grid');
  const draw = () => {
    grid.replaceChildren();
    const q = search.value.trim();
    for (const warehouse of WAREHOUSES.filter((w) => !q || w.includes(q))) {
      const card = el('article', 'card');
      card.append(el('h3', '', warehouse), el('p', '', '施設情報：未取得（公式ページで確認）'), el('p', 'meta', '空き状況：未確認。更新日時と有効期限を確認してください。'));
      grid.append(card);
    }
    if (!grid.children.length) grid.append(el('p', '', '該当する施設の種類がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, grid, sourceCards());
  root.replaceChildren(page);
}

function renderRoutes(): void {
  const page = el('section', '');
  page.append(el('h1', '', '物流ルート検索・比較'), notice(),
    el('p', '', 'トラック、鉄道、海上、航空、複合輸送を比較します。料金・時間が取得できない場合は推測値を確定情報のように表示しません。推計値・参考値・実際の見積額を区別します。'));
  const grid = el('div', 'card-grid');
  for (const mode of ['トラック輸送','鉄道貨物輸送','海上輸送','航空貨物','複合輸送','共同配送・混載','帰り便・空車活用']) {
    const card = el('article', 'card');
    card.append(el('h3', '', mode), el('p', '', '推定輸送時間・料金：未取得'), el('p', 'meta', '実際の運行可能性、運賃、納期は保証しません。'));
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderInfrastructure(): void {
  const page = el('section', '');
  page.append(el('h1', '', '港湾・空港・鉄道貨物情報'), notice(),
    el('p', '', '運行・取扱状況は各事業者の公式情報を優先します。施設の正確な位置を公開できない場合は地域単位で表示します。'));
  const grid = el('div', 'card-grid');
  for (const item of ['港湾・コンテナターミナル','空港貨物ターミナル','貨物駅・コンテナ取扱駅','トラックターミナル','物流団地','フェリー輸送']) {
    const card = el('article', 'card');
    card.append(el('h3', '', item), el('p', '', '施設情報：未取得（公式ページで確認）'));
    grid.append(card);
  }
  page.append(grid, sourceCards());
  root.replaceChildren(page);
}

function renderDisaster(): void {
  const page = el('section', '');
  page.append(el('h1', '', '災害時物流情報'), notice(),
    el('p', '', '災害時の安全な通行や施設稼働をAIが独自判断して保証しません。必ず道路管理者・自治体・事業者の公式情報を確認してください。確認済み情報のみを掲載します。'));
  const grid = el('div', 'card-grid');
  for (const item of ['災害関連の公式発表','交通規制・道路通行情報','港湾・空港の公式情報','物資輸送拠点','代替輸送手段']) {
    const card = el('article', 'card');
    card.append(el('h3', '', item), el('p', '', '情報：未取得（公式ページで確認）'));
    grid.append(card);
  }
  page.append(grid, sourceCards());
  root.replaceChildren(page);
}

function renderAi(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'AI物流案内'), notice(),
    el('p', '', 'AIは輸送計画、倉庫検索、帰り便・共同配送候補、物流コスト要素、サプライチェーン課題の整理を補助します。実在しない事業者や倉庫を生成せず、空き車両、運賃、道路の安全性、危険物輸送の法的判断、契約締結を保証・実行しません。'));
  const grid = el('div', 'card-grid');
  for (const item of ['AI TRANSPORT PLANNER','AI WAREHOUSE FINDER','AI BACKHAUL MATCHING','AI JOINT DELIVERY ANALYZER','AI LOGISTICS COST ANALYZER','AI SUPPLY CHAIN ANALYZER','AI SAFETY CHECK ASSISTANT']) {
    const card = el('article', 'card');
    card.append(el('h3', '', item), el('p', '', '候補整理の初期版です。出典・更新日時・不確実性を表示します。'));
    grid.append(card);
  }
  page.append(grid);
  const form = el('form', 'form');
  const input = el('input', 'input');
  input.required = true;
  input.placeholder = '相談内容を入力（例：東京から大阪へ冷蔵食品を送りたい）';
  input.setAttribute('aria-label', '物流の相談内容');
  const button = el('button', 'button', '案内文を作成'); button.type = 'submit';
  const result = el('div', 'card');
  result.append(el('p', '', '相談内容を入力すると、確認項目の整理と、ブラウザ版AIへ貼り付けるための指示文を作成します。運賃・空き状況・安全性は保証しません。'));
  form.append(input, button);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const q = input.value.trim();
    result.replaceChildren(
      el('h3', '', '確認項目の整理（AI参考・未確認）'),
      el('p', '', `相談内容：${q}`),
      el('p', '', '確認すること：出発地・到着地、貨物の種類と温度帯、重量・容積、希望日時、積み下ろし条件、許認可の確認状況、更新日時と有効期限。'),
      el('p', 'meta', '以下の指示文をブラウザ版AIに貼り付けると、候補整理の補助に使えます。実在しない事業者や空き状況を生成させないでください。'),
      el('p', '', `次の物流相談について、確認項目と選択肢の整理だけを行ってください。実在しない事業者・倉庫・空き車両・運賃を作らないでください。相談：${q}`),
    );
  });
  page.append(form, result);
  root.replaceChildren(page);
}

function renderSources(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice(),
    el('p', '', '国土交通省、e-Stat、経済産業省、自治体オープンデータ、道路交通情報の公式提供元、港湾・空港・鉄道貨物の公開情報、気象庁、国土地理院を優先して調査します。リアルタイム情報が無料で取得できない場合はリアルタイムと表示しません。利用条件が確認できないデータは本番公開に使用しません。'),
    sourceCards());
  root.replaceChildren(page);
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録が必要な構成は採用しません。無料枠を超えた場合は処理を停止・制限します。'),
    el('p', '', 'AIは参考候補の提示に限定します。実在しない事業者を生成せず、料金・納期・安全な輸送ルートを保証せず、危険物の輸送可否をAIだけで判断しません。'),
    el('p', '', '車両位置・ドライバー・荷主・貨物情報は権限と同意がある場合のみ扱います。'));
  root.replaceChildren(page);
}


// ===== 実データ表示（公式統計・公開データ） =====
interface StatsFile { source: string; sourceUrl: string; license: string; retrievedAt: string; note: string; indicators: Array<{indicator:string;code:string;unit:string;years:[number,number]|null}>; rows?: Array<[string,string,number,number,string]>; parts?: string[] }
interface FacilitiesFile { source: string; sourceUrl: string; license: string; retrievedAt: string; note: string; items?: Array<{name:string;category:string;address:string;lat:number;lon:number;website:string}>; parts?: string[] }

async function renderData(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '実データ'), el('p', 'lead', '公式統計と公開データの実データを表示します。出典・取得日・利用条件を明記し、未取得の値は掲載しません。'));
  const statsBox = el('div', 'card');
  const facBox = el('div', 'card');
  statsBox.append(el('p', '', '公式統計を読み込んでいます…'));
  facBox.append(el('p', '', '施設データを読み込んでいます…'));
  page.append(el('h2', '', '都道府県別 公式統計'), statsBox, el('h2', '', '施設・事業所データ（公開データ）'), facBox);
  root.replaceChildren(page);

  try {
    const res = await fetch('data/statistics.json');
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as StatsFile;
    if (!data.rows && data.parts) { data.rows = []; for (const part of data.parts) { const pr = await fetch(`data/${part}`); const pj = (await pr.json()) as {rows: Array<[string,string,number,number,string]>}; data.rows.push(...pj.rows); } }
    const statsRows = data.rows ?? [];
    const indSel = el('select', 'input');
    for (const i of data.indicators) { const o = el('option', '', `${i.indicator}（${i.unit}）`); o.value = i.indicator; indSel.append(o); }
    const yearSel = el('select', 'input');
    const search = el('input', 'input'); search.placeholder = '都道府県名で絞り込み';
    const tableBox = el('div', '');
    const drawYears = () => {
      const years = [...new Set(statsRows.filter(r => r[1] === indSel.value).map(r => r[2]))].sort((a,b)=>b-a);
      yearSel.replaceChildren(...years.map(y => { const o = el('option','',`${y}年`); o.value = String(y); return o; }));
    };
    const draw = () => {
      const q = search.value.trim();
      const rows = statsRows.filter(r => r[1] === indSel.value && r[2] === Number(yearSel.value) && (!q || r[0].includes(q)))
        .sort((a,b)=>b[3]-a[3]);
      const table = el('table', 'data-table');
      const head = el('tr','');
      for (const h of ['順位','都道府県','指標','年','値']) head.append(el('th','',h));
      table.append(head);
      rows.forEach((r, idx) => {
        const tr = el('tr','');
        tr.append(el('td','',String(idx+1)), el('td','',r[0]), el('td','',r[1]), el('td','',String(r[2])), el('td','',`${r[3].toLocaleString('ja-JP')} ${r[4]}`));
        table.append(tr);
      });
      tableBox.replaceChildren(el('p','meta',`${rows.length}件を表示（全${statsRows.length.toLocaleString('ja-JP')}件）`), table);
    };
    indSel.addEventListener('change', () => { drawYears(); draw(); });
    yearSel.addEventListener('change', draw);
    search.addEventListener('input', draw);
    drawYears(); draw();
    const src = el('a','button secondary','出典を開く'); src.href = data.sourceUrl; src.target='_blank'; src.rel='noopener noreferrer';
    statsBox.replaceChildren(
      el('p','meta',`出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}`),
      el('p','meta', data.note), indSel, yearSel, search, tableBox, src);
  } catch {
    statsBox.replaceChildren(el('p','','公式統計データは未取得です。'));
  }

  try {
    const res = await fetch('data/facilities.json');
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as FacilitiesFile;
    if (!data.items && data.parts) { data.items = []; for (const part of data.parts) { const pr = await fetch(`data/${part}`); const pj = (await pr.json()) as {items: NonNullable<FacilitiesFile['items']>}; data.items.push(...pj.items); } }
    const facItems = data.items ?? [];
    const cats = [...new Set(facItems.map(i => i.category))].sort();
    const catSel = el('select','input');
    const all = el('option','','すべての分類'); all.value=''; catSel.append(all);
    for (const c of cats) { const o = el('option','',c); o.value=c; catSel.append(o); }
    const search = el('input','input'); search.placeholder='名称・住所で検索';
    const list = el('div','card-grid');
    const count = el('p','meta','');
    const draw = () => {
      const q = search.value.trim();
      const items = facItems.filter(i => (!catSel.value || i.category===catSel.value) && (!q || i.name.includes(q) || i.address.includes(q)));
      count.textContent = `${items.length.toLocaleString('ja-JP')}件が該当（全${facItems.length.toLocaleString('ja-JP')}件、先頭100件を表示）`;
      list.replaceChildren(...items.slice(0,100).map(i => {
        const card = el('article','card');
        card.append(el('h3','',i.name), el('p','',`分類：${i.category}`),
          el('p','',`住所：${i.address || '未確認'}`),
          el('p','meta',`位置：${i.lat.toFixed(5)}, ${i.lon.toFixed(5)}`));
        if (i.website) { const a = el('a','button secondary','公式サイト'); a.href=i.website; a.target='_blank'; a.rel='noopener noreferrer'; card.append(a); }
        return card;
      }));
      if (!items.length) list.append(el('p','','該当するデータがありません。'));
    };
    catSel.addEventListener('change', draw);
    search.addEventListener('input', draw);
    draw();
    const src = el('a','button secondary','出典を開く'); src.href=data.sourceUrl; src.target='_blank'; src.rel='noopener noreferrer';
    facBox.replaceChildren(
      el('p','meta',`出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}`),
      el('p','meta', data.note), catSel, search, count, list, src);
  } catch {
    facBox.replaceChildren(el('p','','施設データは未取得です。'));
  }
}

function route(): void {
  const hash = location.hash;
  if (hash.startsWith('#/search')) renderSearch();
  else if (hash.startsWith('#/modes')) renderModes();
  else if (hash.startsWith('#/regions')) renderRegions();
  else if (hash.startsWith('#/register')) renderRegister();
  else if (hash.startsWith('#/requests')) renderRequests();
  else if (hash.startsWith('#/warehouses')) renderWarehouses();
  else if (hash.startsWith('#/routes')) renderRoutes();
  else if (hash.startsWith('#/infrastructure')) renderInfrastructure();
  else if (hash.startsWith('#/disaster')) renderDisaster();
  else if (hash.startsWith('#/ai')) renderAi();
  else if (hash.startsWith('#/sources')) renderSources();
  else if (hash.startsWith('#/about')) renderAbout();
  else if (hash.startsWith('#/data')) void renderData();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

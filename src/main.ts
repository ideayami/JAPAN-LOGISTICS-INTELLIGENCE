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


// ===== カテゴリ解説（公式情報で確認済み、確認日2026-12-20） =====
interface CategoryInfo { name: string; summary: string; checked: string; sourceName: string; sourceUrl: string; caution?: string }
const CONFIRMED = '確認状態：公式情報で確認（確認日：2026-12-20）';
function infoCard(info: CategoryInfo): HTMLElement {
  const card = el('article', 'card');
  const link = el('a', 'button secondary', '出典（公式ページ）を開く');
  link.href = info.sourceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer';
  card.append(el('h3', '', info.name), el('p', '', info.summary), el('p', '', `確認した内容：${info.checked}`),
    el('p', 'meta', `出典：${info.sourceName}／${CONFIRMED}`));
  if (info.caution) card.append(el('p', 'meta', info.caution));
  card.append(link);
  return card;
}
const MLIT_WAREHOUSE = { sourceName: '国土交通省 北陸信越運輸局「営業倉庫について」', sourceUrl: 'https://wwwtb.mlit.go.jp/hokushin/hrt54/track/eigyou.html' };
const MLIT_OUTLINE = { sourceName: '国土交通省「総合物流施策大綱（2026年度～2030年度）」', sourceUrl: 'https://www.mlit.go.jp/report/press/content/001992928.pdf' };
const MLIT_PARCEL = { sourceName: '国土交通省 報道発表「令和7年度 宅配便・メール便取扱実績について」', sourceUrl: 'https://www.mlit.go.jp/report/press/jidosha04_hh_000371.html' };
const JR_FREIGHT = { sourceName: 'JR貨物（日本貨物鉄道）「国際物流」', sourceUrl: 'https://www.jrfreight.co.jp/service/transport/international.html' };
const FDMA = { sourceName: '総務省消防庁「令和6年版 消防白書 危険物規制」', sourceUrl: 'https://www.fdma.go.jp/publication/hakusho/r6/chapter1/section2/para2/68041.html' };
const MLIT_PORT = { sourceName: '国土交通省 四国地方整備局 港湾空港部「国際物流ターミナル」', sourceUrl: 'https://www.pa.skr.mlit.go.jp/general/policy/overview/international_terminal.html' };
const MLIT_PORT_DOMESTIC = { sourceName: '国土交通省 四国地方整備局 港湾空港部「国内物流ターミナル」', sourceUrl: 'https://www.pa.skr.mlit.go.jp/general/policy/overview/domestic_terminal.html' };
const MLIT_ROAD_DISASTER = { sourceName: '国土交通省「道路防災情報」', sourceUrl: 'https://www.mlit.go.jp/road/bosai/bosai.html' };
const MLIT_DISASTER_PORTAL = { sourceName: '国土交通省 防災ポータル「交通・物流情報」', sourceUrl: 'https://www.mlit.go.jp/river/bousai/bousai-portal/helpful04/index.html' };
const MLIT_RELIEF = { sourceName: '国土交通省「ラストマイルにおける支援物資輸送・拠点開設・運営ハンドブック（改訂版）」令和6年3月', sourceUrl: 'https://www.mlit.go.jp/seisakutokatsu/freight/content/001768883.pdf' };
const JARTIC = { sourceName: '公益財団法人日本道路交通情報センター（JARTIC）', sourceUrl: 'https://www.jartic.or.jp/service/opendata/' };

const MODE_INFO: CategoryInfo[] = [
  { name: 'トラック輸送', summary: '道路を使って貨物を運ぶ輸送で、国内物流の中心的な手段です。', checked: '国は総合物流施策大綱で、ドライバー不足への対応として鉄道・海運へのモーダルシフトと物流効率化を推進していること', ...MLIT_OUTLINE },
  { name: '鉄道貨物輸送', summary: '貨物列車でコンテナ等を運ぶ輸送です。駅間の鉄道輸送と、駅と荷主間のトラック集配を組み合わせて使われます。', checked: 'JR貨物が国際海上コンテナ（20/40フィート）の鉄道ダイレクト輸送や、貨物駅内の保税蔵置場での積み替えサービスを提供していること', ...JR_FREIGHT },
  { name: '内航海運', summary: '国内の港の間で船舶により貨物を運ぶ輸送です。フェリーやRORO船でトラック・トレーラーごと運ぶ方式もあります。', checked: '総合物流施策大綱で海運による貨物輸送量の目標が示され、モーダルシフトの受け皿として輸送力増強が掲げられていること', ...MLIT_OUTLINE },
  { name: '外航海運', summary: '海外の港との間で船舶により貨物を運ぶ国際輸送です。', checked: '国際物流ターミナルは、ばら貨物からコンテナ貨物まで多様な荷姿の外貿貨物を取り扱うターミナルであること', ...MLIT_PORT },
  { name: '航空貨物', summary: '航空機で貨物を運ぶ輸送です。旅客機の貨物室を使うベリー貨物と、貨物専用機による輸送があります。', checked: '総合物流施策大綱で、陸・海・空の輸送モードを総動員した「新モーダルシフト」として航空機の空きスペース活用が挙げられていること', ...MLIT_OUTLINE },
  { name: '宅配便', summary: '小口貨物を戸口まで届ける輸送サービスです。', checked: '令和7年度の宅配便取扱個数は51億6,178万個で、うちトラック運送が50億6,393万個、航空等利用運送が9,785万個であること（国土交通省発表）', ...MLIT_PARCEL },
  { name: '路線便', summary: '決まった路線とダイヤで、複数の荷主の貨物を混載して運ぶトラック輸送です。', checked: '総合物流施策大綱で、共同配送・混載等による物流効率化が推進されていること', ...MLIT_OUTLINE },
  { name: 'チャーター便', summary: '車両を貸し切って特定の貨物を運ぶ輸送です。', checked: '総合物流施策大綱で、輸送モードごとの役割分担に留意した輸送力の確保が掲げられていること', ...MLIT_OUTLINE, caution: '料金・空き車両は条件により変わるため、事業者への見積もり確認が必要です。' },
  { name: '冷蔵・冷凍輸送', summary: '温度管理が必要な食品等を、冷蔵・冷凍設備のある車両や倉庫で運ぶ輸送です。', checked: '冷蔵倉庫は冷凍水産物・食肉等＋10℃以下で保管することが適当な物品を保管する倉庫で、温度帯による級区分（C級・F級等）があること', ...MLIT_WAREHOUSE },
  { name: '危険物輸送', summary: '石油・化学薬品等、消防法上の危険物を運ぶ輸送です。量の多少を問わず、法令で定める安全基準に従う必要があります。', checked: '消防庁が、危険物の運搬は量の多少を問わず法令の安全確保基準に従って行わなければならないと示していること', ...FDMA, caution: '輸送可否はAIだけで判断せず、法令と専門事業者に確認してください。' },
  { name: '重量物輸送', summary: '大型機械・構造物など、重く大きい貨物を専用車両等で運ぶ輸送です。', checked: '総合物流施策大綱で、輸送モードごとの役割分担に留意した輸送力増強が掲げられていること', ...MLIT_OUTLINE, caution: '通行許可や経路条件は貨物ごとに異なるため、事業者・道路管理者への確認が必要です。' },
  { name: '精密機器輸送', summary: '振動・衝撃・温湿度に弱い機器を、梱包や車両設備で保護して運ぶ輸送です。', checked: '総合物流施策大綱で、物流の自動化・機械化と輸送品質の確保が推進されていること', ...MLIT_OUTLINE },
  { name: '特殊貨物輸送', summary: '形状・性質が特殊で、専用の取り扱いが必要な貨物の輸送です。', checked: '倉庫業法の分類では、危険品倉庫・貯蔵槽倉庫・冷蔵倉庫など貨物の性質に応じた倉庫区分が定められていること', ...MLIT_WAREHOUSE, caution: '取り扱い可否は貨物の性質と法令により異なるため、専門事業者に確認してください。' },
  { name: '倉庫・保管', summary: '貨物を倉庫で預かり保管するサービスです。営業倉庫は倉庫業法による登録を受けた倉庫業者が営みます。', checked: '営業倉庫は倉庫業法による登録を受けた者が他人から物品を預かり保管する倉庫で、普通倉庫・冷蔵倉庫・危険品倉庫等の分類があること', ...MLIT_WAREHOUSE },
];

const WAREHOUSE_INFO: CategoryInfo[] = [
  { name: '一般倉庫', summary: '普通倉庫は一類・二類・三類・野積・貯蔵槽・危険品等の区分があり、一類倉庫は危険物等を除き保管物品に特に制限のない倉庫です。', checked: '営業倉庫の分類と各区分の定義', ...MLIT_WAREHOUSE },
  { name: '冷蔵倉庫', summary: '冷凍水産物・食肉等、＋10℃以下で保管することが適当な物品を保管する倉庫です。温度帯によりC級・F級等の区分があります。', checked: '冷蔵倉庫の定義と温度帯区分', ...MLIT_WAREHOUSE },
  { name: '冷凍倉庫', summary: '冷蔵倉庫のうち、より低い温度帯（F級：－18℃以下等）で保管する区分に当たります。', checked: '冷蔵倉庫の温度帯区分（F1級－24℃超～－18℃以下など）', ...MLIT_WAREHOUSE },
  { name: '危険物倉庫', summary: '危険品倉庫は、石油・化学薬品等の危険物を保管する倉庫（建屋・タンク）です。', checked: '危険品倉庫の定義', ...MLIT_WAREHOUSE, caution: '保管可否は消防法等の規制により異なるため、専門事業者に確認してください。' },
  { name: '定温倉庫', summary: '一定の温度範囲を保って保管する倉庫です。冷蔵倉庫の温度帯区分の中で、貨物に適した温度で管理されます。', checked: '冷蔵倉庫に温度帯による級区分があること', ...MLIT_WAREHOUSE },
  { name: '自動倉庫', summary: '自動荷役機器や倉庫管理システム（WMS）・倉庫制御システム（WCS）で入出庫を自動化した倉庫です。', checked: '総合物流施策大綱で、WMS・WCS等の活用による自動荷役機器・自動倉庫の最適運用の推進が掲げられていること', ...MLIT_OUTLINE },
  { name: '物流センター', summary: '保管・仕分け・出荷等を行う物流拠点です。陸・海・空の輸送モードの結節点となる拠点では荷役の自動化・機械化が進められています。', checked: '総合物流施策大綱における物流拠点の自動化・機械化の推進', ...MLIT_OUTLINE },
  { name: '配送センター', summary: '貨物を仕分けて配送先へ送り出す拠点です。', checked: '総合物流施策大綱で、地域のラストマイル配送の維持・確保が掲げられていること', ...MLIT_OUTLINE },
  { name: 'クロスドック施設', summary: '入荷した貨物を保管せず、仕分けてそのまま出荷する通過型の施設です。', checked: 'JR貨物が東京貨物ターミナル駅等で、通関機能のある保税蔵置場でのコンテナ積み替え（クロスドック）サービスを提供していること', ...JR_FREIGHT },
  { name: 'コンテナターミナル', summary: '港湾でコンテナ貨物の積み下ろし・保管を行うターミナルです。国際物流ターミナルは外貿貨物を取り扱います。', checked: '国際物流ターミナルがばら貨物からコンテナ貨物まで多様な外貿貨物を取り扱うこと', ...MLIT_PORT },
  { name: '貨物駅', summary: '貨物列車の発着とコンテナの積み下ろしを行う駅です。海上20フィートコンテナは全国約60の貨物駅で鉄道輸送の取扱いが可能です。', checked: 'JR貨物の海上コンテナ取扱貨物駅数と輸送サービス', ...JR_FREIGHT },
  { name: '港湾物流施設', summary: '港湾区域で貨物の保管・荷役を行う施設です。国内物流ターミナルは内貿貨物を取り扱います。', checked: '国内物流ターミナルが複数品目の内貿貨物を取り扱うこと、複合一貫輸送の定義', ...MLIT_PORT_DOMESTIC },
  { name: '空港貨物施設', summary: '空港で航空貨物の積み下ろし・保管・通関等を行う施設です。', checked: '総合物流施策大綱で、航空機の空きスペース活用を含む新モーダルシフトが掲げられていること', ...MLIT_OUTLINE },
];

const ROUTE_INFO: CategoryInfo[] = [
  { name: 'トラック輸送', summary: '戸口から戸口まで直接運べるため、集配と幹線輸送の両方に使われます。', checked: '宅配便取扱個数の大半（令和7年度50億6,393万個）がトラック運送であること', ...MLIT_PARCEL, caution: '料金・所要時間は距離・貨物・日時で変わるため、ここでは確定値として表示せず事業者見積もりで確認してください。' },
  { name: '鉄道貨物輸送', summary: 'コンテナを貨物列車で運び、駅と荷主間はトラックで集配する組み合わせが基本です。', checked: 'JR貨物のコンテナ輸送・国際一貫輸送サービスの内容', ...JR_FREIGHT, caution: '運賃・日数は区間と条件で変わるため、事業者見積もりで確認してください。' },
  { name: '海上輸送', summary: 'フェリー・RORO船・コンテナ船等で運ぶ輸送です。長距離・大量輸送に適します。', checked: '総合物流施策大綱で海運貨物輸送量の目標と輸送力増強が示されていること', ...MLIT_OUTLINE, caution: '運航ダイヤ・料金は航路と条件で変わるため、船会社・事業者の公式情報で確認してください。' },
  { name: '航空貨物', summary: '速達性が高い輸送です。旅客機の貨物室を使うベリー貨物も含まれます。', checked: '宅配便のうち航空等利用運送が令和7年度9,785万個であること', ...MLIT_PARCEL, caution: '料金・搭載可否は貨物と便で変わるため、事業者見積もりで確認してください。' },
  { name: '複合輸送', summary: '船舶・鉄道・トラック等、種類の異なる2つ以上の輸送手段を、単一運送人の一元管理の下で使う運送形態です。', checked: '複合一貫輸送の定義（国土交通省）', ...MLIT_PORT_DOMESTIC },
  { name: '共同配送・混載', summary: '複数の荷主・事業者が貨物をまとめて運び、積載効率を上げる方法です。', checked: '総合物流施策大綱で物流効率化の推進が掲げられていること', ...MLIT_OUTLINE },
  { name: '帰り便・空車活用', summary: '往路の配送後に空で戻る車両の空きスペースを活用する輸送です。', checked: '総合物流施策大綱で、ドライバーの待ち時間削減等による物流効率化が掲げられていること', ...MLIT_OUTLINE, caution: '空き車両の有無は日時と区間で変わるため、事業者への確認が必要です。' },
];

const INFRA_INFO: CategoryInfo[] = [
  { name: '港湾・コンテナターミナル', summary: '国際物流ターミナルは、ばら貨物からコンテナ貨物まで多様な外貿貨物を取り扱うターミナルです。船舶大型化に対応した整備が進められています。', checked: '国際物流ターミナルの役割と整備方針', ...MLIT_PORT },
  { name: '空港貨物ターミナル', summary: '空港で航空貨物を取り扱う施設です。航空機の空きスペース活用が新モーダルシフトの一環として掲げられています。', checked: '総合物流施策大綱における航空貨物活用の方針', ...MLIT_OUTLINE },
  { name: '貨物駅・コンテナ取扱駅', summary: 'JR貨物の貨物駅ではコンテナの積み下ろしとトラック集配の結節が行われます。海上20フィートコンテナは全国約60駅で取扱可能です。', checked: 'JR貨物の貨物駅ネットワークと取扱サービス', ...JR_FREIGHT },
  { name: 'トラックターミナル', summary: '路線便等の貨物を集約・仕分けする拠点です。物流拠点の荷役自動化・機械化が推進されています。', checked: '総合物流施策大綱における物流拠点の自動化・機械化', ...MLIT_OUTLINE },
  { name: '物流団地', summary: '物流施設が集積する地区です。港湾・空港と高規格アクセス道路等の連携による物流効率化が進められています。', checked: '港湾等と道路の連携強化による物流効率化の方針', sourceName: '国土交通省 港湾局', sourceUrl: 'https://www.mlit.go.jp/kowan/kowan_homepage/gyousei/kowan/kowan_02e.html' },
  { name: 'フェリー輸送', summary: 'トラックやトレーラーごと船に載せて運ぶ輸送です。ドライバーが同乗する方法と、荷台だけを運ぶ方法があります。', checked: 'JR貨物が国際フェリー・RORO一貫輸送サービスを提供していること', ...JR_FREIGHT },
];

const DISASTER_INFO: CategoryInfo[] = [
  { name: '災害関連の公式発表', summary: '国土交通省の防災ポータルで、交通規制等の道路交通情報や鉄道・航空の運行情報、物流会社の配送状況への入口がまとめられています。', checked: '防災ポータル「交通・物流情報」の掲載内容', ...MLIT_DISASTER_PORTAL, caution: '現在の災害状況は時点により変わるため、公式ページで最新情報を確認してください。' },
  { name: '交通規制・道路通行情報', summary: '国土交通省の道路情報提供システムで通行止めや道路規制を確認でき、日本道路交通情報センターは高速・一般道路の情報を24時間（5分更新）提供しています。', checked: '道路防災情報ページの案内とJARTICの提供内容', ...MLIT_ROAD_DISASTER, caution: '通行可否は現地状況で変わるため、出発前に公式情報で再確認してください。' },
  { name: '港湾・空港の公式情報', summary: '災害時の港湾・空港の状況は、国土交通省防災ポータルや各施設の公式発表で確認します。', checked: '防災ポータルに交通・物流情報の入口がまとめられていること', ...MLIT_DISASTER_PORTAL, caution: '施設の稼働状況は時点により変わるため、公式発表で確認してください。' },
  { name: '物資輸送拠点', summary: '支援物資は、物資拠点に集めたのち各避難所等へ配送する流れが基本です。国土交通省が拠点開設・運営のハンドブックを公表しています。', checked: '支援物資輸送・拠点開設・運営ハンドブック（改訂版、令和6年3月）の内容', ...MLIT_RELIEF },
  { name: '代替輸送手段', summary: '道路が使えない場合、鉄道・船舶・航空等への切り替えが検討されます。災害時における通行可否の情報（通れるマップ）は国土交通省が提供しています。', checked: '防災ポータルにおける「通れるマップ」等の案内', ...MLIT_DISASTER_PORTAL, caution: '安全な経路をAIが保証することはありません。公式情報で確認してください。' },
];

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
    ['実データ', '公式統計11,363件・施設15,606件（出典・取得日付き）', '#/data'],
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
  for (const info of MODE_INFO) {
    const card = infoCard(info);
    const count = operators.filter((o) => o.mode === info.name).length;
    card.append(el('p', 'meta', `登録事業者：${count}件（このブラウザ内）`));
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
      card.append(el('h3', '', pref), el('p', '', `登録事業者：${count}件（このブラウザ内）`), el('p', 'meta', '都道府県別の公式物流統計は「実データ」ページで確認できます（出典：統計ダッシュボード）。'));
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

interface RequestItem { kind: string; title: string; region: string; condition: string; updatedAt?: string; expiresAt?: string }
function renderRequests(): void {
  const page = el('section', '');
  page.append(el('h1', '', '輸送依頼・共同配送募集'), notice(),
    el('p', '', '輸送依頼、倉庫利用、共同配送、空き輸送能力、帰り便の募集を登録できます。実際の運送契約・決済・配車確定は行いません。登録内容はこのブラウザ内に保存されます。'));
  const key = 'japan-logistics-intelligence:requests';
  let items: RequestItem[] = [];
  try { items = JSON.parse(localStorage.getItem(key) ?? '[]') as RequestItem[]; } catch { items = []; }
  const filterRow = el('div', 'row');
  const kindFilter = el('select', 'input inline-input');
  kindFilter.setAttribute('aria-label', '募集の種類で絞り込み');
  for (const k of ['すべての種類','輸送依頼','配送委託','倉庫利用依頼','定期輸送','スポット輸送','チャーター輸送','共同配送','空き輸送能力','帰り便','その他']) {
    const opt = el('option', '', k); opt.value = k === 'すべての種類' ? '' : k; kindFilter.append(opt);
  }
  const onlyValid = el('input', ''); onlyValid.type = 'checkbox';
  const onlyValidLabel = el('label', 'meta', '有効期限内のみ表示'); onlyValidLabel.prepend(onlyValid);
  filterRow.append(kindFilter, onlyValidLabel);
  const card = el('div', 'card');
  const draw = () => {
    card.replaceChildren();
    const visible = items.filter((item) => (!kindFilter.value || item.kind === kindFilter.value)
      && (!onlyValid.checked || (item.expiresAt ? new Date(item.expiresAt).getTime() >= Date.now() : false)));
    card.append(el('p', 'meta', `${visible.length}件を表示（全${items.length}件、このブラウザ内）`));
    if (!visible.length) card.append(el('p', '', items.length ? '条件に合う募集がありません。' : '募集はまだありません。'));
    for (const item of visible) {
      const row = el('div', 'row task-row');
      const del = el('button', 'button secondary', '削除');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (!window.confirm(`「${item.title}」を削除しますか？`)) return;
        items = items.filter((x) => x !== item);
        localStorage.setItem(key, JSON.stringify(items));
        draw();
      });
      const remainDays = item.expiresAt ? Math.ceil((new Date(item.expiresAt).getTime() - Date.now()) / 86400000) : null;
      const remainText = remainDays === null ? '' : remainDays < 0 ? '／期限切れのため要確認' : `／有効期限まであと${remainDays}日`;
      row.append(el('span', '', `${item.kind}／${item.title}／希望地域：${item.region || '未入力'}／条件：${item.condition || '未入力'}／更新日時：${item.updatedAt ?? '未記録（要確認）'}／有効期限：${item.expiresAt ?? '未設定（要確認）'}${remainText}`), del);
      card.append(row);
    }
  };
  kindFilter.addEventListener('change', draw);
  onlyValid.addEventListener('change', draw);
  draw();
  const form = el('form', 'row');
  const kind = el('select', 'input inline-input');
  for (const k of ['輸送依頼','配送委託','倉庫利用依頼','定期輸送','スポット輸送','チャーター輸送','共同配送','空き輸送能力','帰り便','その他']) {
    const opt = el('option', '', k); opt.value = k; kind.append(opt);
  }
  const title = el('input', 'input'); title.required = true; title.placeholder = '募集内容';
  const region = el('input', 'input'); region.placeholder = '発地・着地・希望地域';
  const condition = el('input', 'input'); condition.placeholder = '数量・重量・納期・温度帯';
  const expiry = el('input', 'input'); expiry.type = 'date'; expiry.required = true; expiry.setAttribute('aria-label', '有効期限');
  const add = el('button', 'button secondary', '登録'); add.type = 'submit';
  form.append(kind, title, region, condition, expiry, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    items.push({ kind: kind.value, title: title.value.trim(), region: region.value.trim(), condition: condition.value.trim(), updatedAt: new Date().toLocaleString('ja-JP'), expiresAt: expiry.value });
    localStorage.setItem(key, JSON.stringify(items));
    draw();
    form.reset();
  });
  page.append(filterRow, card, form);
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
    for (const info of WAREHOUSE_INFO.filter((w) => !q || w.name.includes(q))) {
      const card = infoCard(info);
      card.append(el('p', 'meta', '個別施設の空き状況は事業者ごとに変わるため、更新日時と有効期限を事業者に確認してください。'));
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
  for (const info of ROUTE_INFO) {
    grid.append(infoCard(info));
  }
  page.append(grid);
  const est = el('section', 'card');
  est.append(el('h2', '', '見積もり依頼文の作成'),
    el('p', 'meta', '入力内容から事業者へ送る見積もり依頼文を作成します。料金・納期・空き状況は事業者の回答で確認してください（このページでは金額を算出・保証しません）。'));
  const estForm = el('form', 'form');
  const from = el('input', 'input'); from.required = true; from.placeholder = '発地（例：東京都大田区）'; from.setAttribute('aria-label', '発地');
  const to = el('input', 'input'); to.required = true; to.placeholder = '着地（例：大阪府大阪市）'; to.setAttribute('aria-label', '着地');
  const cargo = el('input', 'input'); cargo.required = true; cargo.placeholder = '貨物の種類（例：冷蔵食品・パレット積み）'; cargo.setAttribute('aria-label', '貨物の種類');
  const amount = el('input', 'input'); amount.placeholder = '数量・重量・容積（例：パレット4枚・約800kg）'; amount.setAttribute('aria-label', '数量・重量・容積');
  const temp = el('select', 'input'); temp.setAttribute('aria-label', '温度帯');
  for (const t of ['温度帯：指定なし', '常温', '冷蔵（＋10℃以下）', '冷凍（－18℃以下）', '定温']) { const o = el('option', '', t); o.value = t; temp.append(o); }
  const when = el('input', 'input'); when.placeholder = '希望日時・納期（例：平日午前集荷、翌日着希望）'; when.setAttribute('aria-label', '希望日時・納期');
  const estBtn = el('button', 'button', '依頼文を作成'); estBtn.type = 'submit';
  const estOut = el('textarea', 'input'); estOut.rows = 9; estOut.readOnly = true;
  estOut.placeholder = 'ここに見積もり依頼文が表示されます。コピーして事業者へ送れます。';
  estOut.setAttribute('aria-label', '見積もり依頼文');
  estForm.append(from, to, cargo, amount, temp, when, estBtn, estOut);
  estForm.addEventListener('submit', (event) => {
    event.preventDefault();
    estOut.value = [
      '輸送の見積もりをお願いします。',
      `発地：${from.value.trim()}`,
      `着地：${to.value.trim()}`,
      `貨物：${cargo.value.trim()}`,
      `数量・重量・容積：${amount.value.trim() || '未定（相談希望）'}`,
      `温度帯：${temp.value}`,
      `希望日時・納期：${when.value.trim() || '未定（相談希望）'}`,
      '確認したいこと：対応可否、料金（内訳）、集荷・配達可能日時、所要日数、積み下ろし条件、保険・補償の範囲、見積もりの有効期限。',
      'よろしくお願いします。',
    ].join('\n');
    estOut.select();
  });
  est.append(estForm);
  page.append(est);
  root.replaceChildren(page);
}

function renderInfrastructure(): void {
  const page = el('section', '');
  page.append(el('h1', '', '港湾・空港・鉄道貨物情報'), notice(),
    el('p', '', '運行・取扱状況は各事業者の公式情報を優先します。施設の正確な位置を公開できない場合は地域単位で表示します。'));
  const grid = el('div', 'card-grid');
  for (const info of INFRA_INFO) {
    grid.append(infoCard(info));
  }
  page.append(grid, sourceCards());
  root.replaceChildren(page);
}

function renderDisaster(): void {
  const page = el('section', '');
  page.append(el('h1', '', '災害時物流情報'), notice(),
    el('p', '', '災害時の安全な通行や施設稼働をAIが独自判断して保証しません。必ず道路管理者・自治体・事業者の公式情報を確認してください。確認済み情報のみを掲載します。'));
  const grid = el('div', 'card-grid');
  for (const info of DISASTER_INFO) {
    grid.append(infoCard(info));
  }
  page.append(grid);
  const memo = el('section', 'card');
  memo.append(el('h2', '', '代替輸送チェックメモの作成'),
    el('p', 'meta', '発地・着地・貨物を入力すると、公式情報で確認すべき項目のチェックメモを作成します。通行可否・安全な経路・施設稼働はこのページでは判断・保証しません。必ず道路管理者・自治体・事業者の公式情報を確認してください。'));
  const memoForm = el('form', 'form');
  const mFrom = el('input', 'input'); mFrom.required = true; mFrom.placeholder = '発地（例：宮城県仙台市）'; mFrom.setAttribute('aria-label', '代替輸送の発地');
  const mTo = el('input', 'input'); mTo.required = true; mTo.placeholder = '着地（例：岩手県盛岡市）'; mTo.setAttribute('aria-label', '代替輸送の着地');
  const mCargo = el('input', 'input'); mCargo.placeholder = '貨物（例：飲料水・常温、パレット2枚）'; mCargo.setAttribute('aria-label', '代替輸送の貨物');
  const mBtn = el('button', 'button', 'チェックメモを作成'); mBtn.type = 'submit';
  const mOut = el('textarea', 'input'); mOut.rows = 11; mOut.readOnly = true;
  mOut.placeholder = 'ここに代替輸送チェックメモが表示されます。';
  mOut.setAttribute('aria-label', '代替輸送チェックメモ');
  memoForm.append(mFrom, mTo, mCargo, mBtn, mOut);
  memoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    mOut.value = [
      `代替輸送チェックメモ（作成日時：${new Date().toLocaleString('ja-JP')}）`,
      `発地：${mFrom.value.trim()}／着地：${mTo.value.trim()}／貨物：${mCargo.value.trim() || '未入力'}`,
      '□ 道路の通行止め・規制（国土交通省 道路防災情報／JARTIC）を確認した',
      '□ 鉄道貨物・フェリー・航空貨物の公式運行情報を確認した',
      '□ 港湾・空港・貨物駅の公式発表で取扱状況を確認した',
      '□ 物資輸送拠点・自治体の公式案内を確認した',
      '□ 事業者へ対応可否・料金・所要日数・見積もり有効期限を確認した',
      '□ 危険物・温度管理が必要な貨物は専門事業者と法令を確認した（AIだけで判断しない）',
      '※ 通行可否と安全性は公式情報と現地状況で変わります。出発前に再確認してください。',
    ].join('\n');
    mOut.select();
  });
  memo.append(memoForm);
  page.append(memo, sourceCards());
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
interface FacilitiesFile { source: string; sourceUrl: string; license: string; retrievedAt: string; note: string; items?: Array<{name:string;category:string;address:string;lat:number;lon:number;website:string;source?:string}>; parts?: string[] }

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
    const prefSel = el('select', 'input'); prefSel.setAttribute('aria-label', '推移を見る都道府県');
    for (const pref of PREFECTURES) { const o = el('option', '', pref); o.value = pref; prefSel.append(o); }
    prefSel.value = '東京都';
    const trendBox = el('div', '');
    const tableBox = el('div', '');
    const drawYears = () => {
      const years = [...new Set(statsRows.filter(r => r[1] === indSel.value).map(r => r[2]))].sort((a,b)=>b-a);
      yearSel.replaceChildren(...years.map(y => { const o = el('option','',`${y}年`); o.value = String(y); return o; }));
    };
    const draw = () => {
      const q = search.value.trim();
      const rows = statsRows.filter(r => r[1] === indSel.value && r[2] === Number(yearSel.value) && (!q || r[0].includes(q)))
        .sort((a,b)=>b[3]-a[3]);
      const prev = new Map(statsRows.filter(r => r[1] === indSel.value && r[2] === Number(yearSel.value) - 1).map(r => [r[0], r[3]]));
      const table = el('table', 'data-table');
      const head = el('tr','');
      for (const h of ['順位','都道府県','指標','年','値','前年との差']) head.append(el('th','',h));
      table.append(head);
      rows.forEach((r, idx) => {
        const tr = el('tr','');
        const pv = prev.get(r[0]);
        const diff = pv === undefined ? '前年データなし' : `${r[3] - pv >= 0 ? '+' : ''}${(r[3] - pv).toLocaleString('ja-JP')} ${r[4]}`;
        tr.append(el('td','',String(idx+1)), el('td','',r[0]), el('td','',r[1]), el('td','',String(r[2])), el('td','',`${r[3].toLocaleString('ja-JP')} ${r[4]}`), el('td','',diff));
        table.append(tr);
      });
      const csvBtn = el('button','button secondary','表示中をCSVで保存'); csvBtn.type='button';
      csvBtn.addEventListener('click', () => {
        const csv = ['都道府県,指標,年,値,単位,出典', ...rows.map(r => [r[0],r[1],r[2],r[3],r[4],data.source].map(v => `"${String(v).replaceAll('"','""')}"`).join(','))].join('\n');
        const a = el('a',''); a.href = URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'})); a.download='logistics-statistics.csv'; a.click(); URL.revokeObjectURL(a.href);
      });
      const totalVal = rows.reduce((sum,r)=>sum+r[3],0);
      tableBox.replaceChildren(el('p','meta',`${rows.length}件を表示（全${statsRows.length.toLocaleString('ja-JP')}件）／表示分の合計：${totalVal.toLocaleString('ja-JP')} ${rows[0]?.[4] ?? ''}（値のない都道府県は含みません）`), csvBtn, table);
    };
    const drawTrend = () => {
      const series = statsRows.filter(r => r[1] === indSel.value && r[0] === prefSel.value).sort((a,b)=>a[2]-b[2]);
      trendBox.replaceChildren(el('h3', '', `推移：${prefSel.value}／${indSel.value}`));
      if (series.length < 2) { trendBox.append(el('p', 'meta', 'この組み合わせは推移表示に必要な年数分のデータがありません（未取得の年は補完しません）。')); return; }
      const w = 640, h = 180, pad = 36;
      const vals = series.map(r => r[3]);
      const min = Math.min(...vals), max = Math.max(...vals);
      const span = max - min || 1;
      const pts = series.map((r, i) => `${(pad + (w - pad * 2) * i / (series.length - 1)).toFixed(1)},${(h - pad - (h - pad * 2) * (r[3] - min) / span).toFixed(1)}`).join(' ');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', `${prefSel.value}の${indSel.value}の推移グラフ`);
      svg.style.width = '100%'; svg.style.maxWidth = `${w}px`; svg.style.height = 'auto';
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('points', pts); line.setAttribute('fill', 'none');
      line.setAttribute('stroke', '#1d4ed8'); line.setAttribute('stroke-width', '2');
      svg.append(line);
      const first = series[0]!, last = series[series.length - 1]!;
      trendBox.append(svg, el('p', 'meta',
        `${first[2]}年 ${first[3].toLocaleString('ja-JP')} ${first[4]} → ${last[2]}年 ${last[3].toLocaleString('ja-JP')} ${last[4]}（${series.length}年分、出典：${data.source}）。欠けた年は線で結んでいますが値は補完していません。`));
    };
    prefSel.addEventListener('change', drawTrend);
    indSel.addEventListener('change', () => { drawYears(); draw(); drawTrend(); });
    yearSel.addEventListener('change', draw);
    search.addEventListener('input', draw);
    drawYears(); draw(); drawTrend();
    const src = el('a','button secondary','出典を開く'); src.href = data.sourceUrl; src.target='_blank'; src.rel='noopener noreferrer';
    statsBox.replaceChildren(
      el('p','meta',`出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}`),
      el('p','meta', data.note), indSel, yearSel, search, tableBox, prefSel, trendBox, src);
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
    const bookmarkKey = 'japan-logistics-intelligence:facility-bookmarks';
    const loadBookmarks = (): string[] => { try { const v = JSON.parse(localStorage.getItem(bookmarkKey) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };
    const bookmarkId = (i: NonNullable<FacilitiesFile['items']>[number]) => `${i.name}|${i.lat.toFixed(5)}|${i.lon.toFixed(5)}`;
    const onlyBookmarks = el('input',''); onlyBookmarks.type='checkbox';
    const onlyLabel = el('label','meta','ブックマークのみ表示（このブラウザ内に保存）'); onlyLabel.prepend(onlyBookmarks);
    const facCsvBtn = el('button','button secondary','絞り込み結果をCSVで保存'); facCsvBtn.type='button';
    const list = el('div','card-grid');
    const count = el('p','meta','');
    const catSummary = el('p','meta', '分類別件数：' + cats.map(c => `${c} ${facItems.filter(i=>i.category===c).length.toLocaleString('ja-JP')}件`).join('／'));
    const compareBox = el('div','card');
    const compared: NonNullable<FacilitiesFile['items']> = [];
    const drawCompare = () => {
      compareBox.replaceChildren(el('h3','','施設比較（最大4件）'));
      if (!compared.length) { compareBox.append(el('p','meta','各施設の「比較に追加」で選ぶと、ここに比較表を表示します。空き状況・運賃は含まれないため事業者に確認してください。')); return; }
      const table = el('table','data-table');
      const head = el('tr',''); head.append(el('th','','項目')); compared.forEach(i=>head.append(el('th','',i.name))); table.append(head);
      for (const [label, get] of [['分類',(i:NonNullable<FacilitiesFile['items']>[number])=>i.category],['住所',(i:NonNullable<FacilitiesFile['items']>[number])=>i.address||'未確認'],['位置',(i:NonNullable<FacilitiesFile['items']>[number])=>`${i.lat.toFixed(5)}, ${i.lon.toFixed(5)}`],['出典',(i:NonNullable<FacilitiesFile['items']>[number])=>i.source??'Wikidata']] as Array<[string,(i:NonNullable<FacilitiesFile['items']>[number])=>string]>) {
        const tr = el('tr',''); tr.append(el('th','',label)); compared.forEach(i=>tr.append(el('td','',get(i)))); table.append(tr);
      }
      const clear = el('button','button secondary','比較をクリア'); clear.type='button';
      clear.addEventListener('click',()=>{compared.length=0;drawCompare();});
      compareBox.append(table, clear);
    };
    drawCompare();
    let shown = 100;
    let nearbyFrom: { name: string; lat: number; lon: number } | null = null;
    const distKm = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
      const rad = Math.PI / 180;
      const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
      return 6371 * 2 * Math.asin(Math.sqrt(h));
    };
    const nearbyInfo = el('p','meta','各施設の「近い順に表示」で、その施設から直線距離が近い順に並べ替えます。直線距離は概算で、道路距離・所要時間ではありません。');
    const nearbyClear = el('button','button secondary','近い順を解除'); nearbyClear.type='button'; nearbyClear.hidden = true;
    const geoBtn = el('button','button secondary','現在地から近い順に表示'); geoBtn.type='button';
    const geoNote = el('p','meta','現在地はボタンを押してブラウザで許可した場合のみ、この画面での距離計算に使い、保存・送信しません。直線距離は概算です。');
    geoBtn.addEventListener('click', () => {
      if (!navigator.geolocation) { geoNote.textContent = 'このブラウザでは現在地を取得できません。各施設の「近い順に表示」を使ってください。'; return; }
      geoNote.textContent = '現在地を取得しています…（ブラウザの許可が必要です）';
      navigator.geolocation.getCurrentPosition(
        (pos) => { nearbyFrom = { name: '現在地', lat: pos.coords.latitude, lon: pos.coords.longitude }; shown = 100; draw(); geoNote.textContent = '現在地から直線距離が近い順に表示中です（概算。位置情報は保存・送信していません）。'; },
        () => { geoNote.textContent = '現在地を取得できませんでした（許可されなかったか、取得に失敗しました）。各施設の「近い順に表示」を使ってください。'; },
        { timeout: 10000 },
      );
    });
    const onlyWebsite = el('input',''); onlyWebsite.type='checkbox';
    const onlyWebsiteLabel = el('label','meta','公式サイトありのみ表示'); onlyWebsiteLabel.prepend(onlyWebsite);
    const more = el('button','button secondary','さらに100件表示'); more.type='button';
    const draw = () => {
      const q = search.value.trim();
      const bookmarks = new Set(loadBookmarks());
      const filtered = facItems.filter(i => (!catSel.value || i.category===catSel.value) && (!q || i.name.includes(q) || i.address.includes(q)) && (!onlyBookmarks.checked || bookmarks.has(bookmarkId(i))) && (!onlyWebsite.checked || !!i.website));
      const items = nearbyFrom ? [...filtered].sort((a,b) => distKm(nearbyFrom!, a) - distKm(nearbyFrom!, b)) : filtered;
      nearbyClear.hidden = !nearbyFrom;
      if (nearbyFrom) nearbyInfo.textContent = `「${nearbyFrom.name}」から直線距離が近い順に表示中（概算。道路距離・所要時間ではありません）。`;
      facCsvBtn.onclick = () => { const csv = ['名称,分類,住所,緯度,経度,出典,取得日', ...items.map(i => [i.name,i.category,i.address||'未確認',i.lat,i.lon,i.source ?? 'Wikidata',data.retrievedAt].map(v => `"${String(v).replaceAll('"','""')}"`).join(','))].join('\n'); const a = el('a',''); a.href = URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'})); a.download='logistics-facilities.csv'; a.click(); URL.revokeObjectURL(a.href); };
      count.textContent = `${items.length.toLocaleString('ja-JP')}件が該当（全${facItems.length.toLocaleString('ja-JP')}件、${Math.min(shown,items.length).toLocaleString('ja-JP')}件を表示）`;
      more.hidden = shown >= items.length;
      list.replaceChildren(...items.slice(0,shown).map(i => {
        const card = el('article','card');
        card.append(el('h3','',i.name), el('p','',`分類：${i.category}`),
          el('p','',`住所：${i.address || '未確認'}`),
          el('p','meta',`位置：${i.lat.toFixed(5)}, ${i.lon.toFixed(5)}／出典：${i.source ?? 'Wikidata'}`));
        const map = el('a','button secondary','地図で位置を確認'); map.href=`https://www.openstreetmap.org/?mlat=${i.lat}&mlon=${i.lon}#map=15/${i.lat}/${i.lon}`; map.target='_blank'; map.rel='noopener noreferrer'; card.append(map);
        const cmp = el('button','button secondary','比較に追加'); cmp.type='button';
        cmp.addEventListener('click',()=>{ if(compared.length<4 && !compared.includes(i)) compared.push(i); drawCompare(); compareBox.scrollIntoView({behavior:'smooth'}); });
        card.append(cmp);
        if (nearbyFrom && distKm(nearbyFrom, i) > 0) card.append(el('p','meta',`直線距離（概算）：約${distKm(nearbyFrom, i).toFixed(1)}km`));
        const near = el('button','button secondary','近い順に表示'); near.type='button';
        near.addEventListener('click',()=>{ nearbyFrom = i; shown = 100; draw(); nearbyInfo.scrollIntoView({behavior:'smooth'}); });
        card.append(near);
        const bm = el('button','button secondary', bookmarks.has(bookmarkId(i)) ? 'ブックマーク済み' : 'ブックマーク'); bm.type='button';
        bm.addEventListener('click',()=>{ const cur = new Set(loadBookmarks()); const id = bookmarkId(i); if (cur.has(id)) cur.delete(id); else cur.add(id); localStorage.setItem(bookmarkKey, JSON.stringify([...cur])); draw(); });
        card.append(bm);
        if (i.website) { const a = el('a','button secondary','公式サイト'); a.href=i.website; a.target='_blank'; a.rel='noopener noreferrer'; card.append(a); }
        return card;
      }));
      if (!items.length) list.append(el('p','','該当するデータがありません。'));
    };
    nearbyClear.addEventListener('click',()=>{ nearbyFrom = null; nearbyInfo.textContent = '各施設の「近い順に表示」で、その施設から直線距離が近い順に並べ替えます。直線距離は概算で、道路距離・所要時間ではありません。'; shown = 100; draw(); });
    more.addEventListener('click',()=>{shown+=100;draw();});
    catSel.addEventListener('change', ()=>{shown=100;draw();});
    onlyBookmarks.addEventListener('change', ()=>{shown=100;draw();});
    onlyWebsite.addEventListener('change', ()=>{shown=100;draw();});
    search.addEventListener('input', ()=>{shown=100;draw();});
    draw();
    const src = el('a','button secondary','出典を開く'); src.href=data.sourceUrl; src.target='_blank'; src.rel='noopener noreferrer';
    facBox.replaceChildren(
      el('p','meta',`出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}`),
      el('p','meta', data.note), catSummary, catSel, search, onlyLabel, onlyWebsiteLabel, facCsvBtn, geoBtn, geoNote, nearbyInfo, nearbyClear, count, compareBox, list, more, src);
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

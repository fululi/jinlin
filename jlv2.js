/* jlv2.js — jl-1053 v0.84.0 首页尾部三张折叠卡（独立模块，零侵入）
   外部JS视觉批 jl-B(2026-10-11, 只动渲染层零动业务逻辑): ①温度计v2七档刻度分档高亮(当前档白亮加粗+微光晕/其余档40%透明度, 边界对齐v1温区80/65/55/45/35/20)
   ②温度数字与状态标签温区四色(冰蓝#5ad0ff→灰#b8c2c8→暖金#ffd21f→橙红#ff5459, 折叠sum行与展开tnow行同色; 冰点/冷点/高潮状态机极值优先) ③仅renderTemp/statePill邻域, 红线零触碰
   ① 大资金 · 国家队：4只宽基ETF主力净额 + 市场结构判断（权重托底≠全面进攻）
   ② 市场温度 · v2：温度 + 冰点/冷点状态机（规则组判定，非阈值）+ 九因子 + 场景提示
   ③ 大盘异动 · 分组：事件流六组聚合（涨跌停结构/板块异动/个股扩散/风险事件/指数异动/成交额异动）
   jl-1077 v0.84.25 二期并批：板块异动(同板块N只·T分钟同类聚簇)+个股扩散(≥M只升级+顶部醒目横幅) 复用事件流判定零新源；
   指数异动+成交额异动 腾讯分钟源自算(东财整族被拒不碰)；休市/断档=冻结不报错，通道死走降级卡
   jl-1078 v0.84.26: 聚合剔除ST(5%涨跌停口径≠主板, CFG.yd.exst可关)，六组/代表个股/横幅/最新全口径生效
   jl-1079 v0.84.27: ST剔除推广全站——主模块异动Tab(事件流全tab/涨停池/密度图/气泡)+本模块涨跌停池(温度v2九因子/连板/炸板/溢价)同口径
   jl-1080 v0.84.28: 内置离线板块映射(jl_sector_map.js 东财EM2016二级5929只·纯静态零在线)——①板块异动聚簇键=映射优先(治"恒0组"根因: hy富化常败)
   ②热点板块持续=主模块温度逐股涨跌×映射聚合→行业涨幅榜首(无数据显"板块映射未覆盖") ③跌停明细可点展开+DT池sort根修(fbt:asc恒空行→fund:desc)+事件流口径交叉校验
   jl-1084 v0.84.30: 跨零点崩溃根修(编号让位: 另会话 jl-1081~1083 三合一已占)——dt2=sn.t-yv.t在if(!sn)保护之前对null取.t(零点后快照按日期闸不恢复+温度史留昨日条目→必炸)→paint死→boot首句崩→
   9个抓取全不调度→三卡永久消失(休市无mktLive轮询自愈, 交易日9:15后被60s轮询掩盖两周边界雷); 两行修: ①dt2补sn判空走既有"采样中"降级 ②boot()paint加防爆盾(渲染异常不再杀抓取链)
   jl-1086 v0.84.32: 离线板块地基(任务A)+事件日志器(任务B)同批——A1新文件jl_concept_map.js(东财F10 ssbk全量: l1/l2/概念[]/主概念mc, 统计唯一归属杜绝一票多板块重复计数)
   A2 板块异动聚簇键=主概念mc优先(conOf)·jl-1080二级映射次之·hy兜底; A4跌停明细板块列同键位; B新文件jl_event_log.js(IndexedDB权威状态源+写成功才推进+纯观察者tap)——
   本模块仅3处接入: secOf旁加conOf只读/485聚簇键位/495与517行同式per的两处被动tap(失败静默); 判定逻辑/参数/样式零改
   jl-1121 v0.84.60: 温度v2九因子宫格展示补全(纯渲染层·零数据链变更·零新增请求)——①最高连板: ZT池聚合一处落存最高lbc行(名称/代码/行业入池缓存top字段, 旧缓存无top自然降级原样), 宫格副行显示 股票名·题材(主概念mc优先→二级行业→池hybk兜底) ②热点板块持续: 板块名上副行(离线聚合/在线兜底两路同口径), 均幅与涨幅榜首留副行注 ③涨停/跌停宫格标签改"涨停数量/跌停数量" ④炸板率副行挂 炸板数/涨停数(deriveState现成, 口径=炸板/(涨停+炸板)) ⑤ATR波动率标签改"ATR14/价"去解释小字(副行仅留"上证"); jsum折叠摘要/规则组/状态机/阈值/异动卡零触碰
   原则：现有模块一律不动；本模块自建抓取(JSONP)+自建缓存(jlv2_*)；卡样=透亮玻璃
   （底 ≤rgba(255,255,255,.04)、无深色渐变遮罩、无backdrop模糊、细青边#81e6d92e、文字亮白#eef9fc）
   阈值全部集中在 CFG，便于回测校准；仅为状态描述，不构成操作建议。
   温度量化批 temp-q1 2026-10-25: sum行与tnow行加分位P(近20交易日温度史百分位, tempPctJL)+Δ30分盘中动量(mom30JL, 读主模块序列 jinlin_mtemp_series_v1)——均纯显示层, 温度公式/状态机/九因子/抓取链零触碰。 */
  /* 温度审查 q1-r2 2026-10-25: ①声明修正——上批"纯显示层"不含luLimJL(在index.html, 为涨停/跌停判定口径修正, 影响分档统计, 改法正确); ②tempPctJL直读localStorage+调用处加"数据属今天"闸(与v1卡同源同显隐); ③分位P口径注明: 20日基准=各日末次采样(≈收盘温度), 盘中为跨时段对比, sum/tnow标签改"20日收盘"; 温度公式/状态机/九因子/抓取链仍未动 */
  /* q1-r2·竞价行 2026-10-25(v269): 工作日9:25前"冷点"改显示"竞价"(Claude方案)——竞价段三池常空+温度取盘前/昨日采样, coldT腿(≤30)无时段闸会闪冷点假信号; 仅显示层, 冰点/高潮不改, 周末照常 */
(function () {
  "use strict";
  if (window.__JLV2__) return;
  window.__JLV2__ = 1;

  var UT = "7eea3edcaed734bea9cbfc24409ed989";
  var CFG = {
    etfs: [["1.510300", "沪深300ETF×4", "510300/310/330/159919", ["1.510300", "1.510310", "1.510330", "0.159919"]], ["1.510500", "中证500ETF", "510500"], ["1.512100", "中证1000ETF", "512100"], ["1.510880", "红利ETF", "510880"], ["1.510050", "上证50ETF", "510050"], ["1.588000", "科创50ETF", "588000"], ["0.159915", "创业板ETF", "159915"]], /* jl-C4: 0..3 结构判断用, 位次不动; 宽基合计=0(300×4)+4+5+6 */
    gjdSum: [0, 4, 5, 6], shareSids: ["1.510300", "1.510310", "1.510330", "0.159919", "1.510050", "1.588000", "0.159915"],
    idx: [["1.000300", "沪深300"], ["1.000001", "上证指数"], ["0.399006", "创业板指"]],
    ice: { dtBig: 50, zbRate: 40, lb: 2, prem: -2, minN: 10 }, // 冰点规则组阈值; minN: 涨停+跌停合计不足时"跌停≥涨停×2"比值腿不判(盘初小样本误报)
    coldT: 30,                                              // 温度低于此直接判冷点
    hot: { zt: 100, lb: 6, prem: 4 },                       // 高潮（对偶状态）
    bounce: { dtJump: 8, zbFail: 35 },                      // 温度快升但涨停扩散失败
    persistMin: 15,                                         // 异动持续性：N分钟无跟进→已衰竭
    yd: { bkN: 3, bkWin: 30, spM: 5, spWin: 30, exst: 1 },   // jl-1077 二期①: 板块异动=同板块≥bkN只·bkWin分钟同类 | 个股扩散=spWin分钟同类≥spM只不同股; jl-1078 exst=剔ST/*ST(5%涨跌停口径≠主板, 0=关)
    tx: {                                                    // jl-1077 二期②: 指数/成交额异动（腾讯分钟源自算）
      hosts: ["https://proxy.finance.qq.com/ifzqgtimg", "https://web.ifzq.gtimg.cn", "https://ifzq.gtimg.cn"],
      idx: [["sh000001", "沪指"], ["sz399001", "深成指"], ["sz399006", "创业板指"]],
      amt: [["sh000001", "沪市"], ["sz399106", "深市"]],      // 全市场分钟成交额=沪000001+深综399106（399001为成分指口径偏小）
      idx1m: 0.5, idx5m: 1.0, idxCool: 10,                   // 指数: 1分钟±% / 5分钟同向累计±% 触发, 同向冷却合并
      amtWin: 5, amtUp: 2.0, amtDn: 0.5, amtBasis: 5          // 成交额: 5分钟窗 vs 历史同期均值, ≥2倍放量 ≤0.5倍缩量, 基准天数
    },
    refrLive: 60e3, refrEtf: 120e3
  };

  /* ---------- 小工具 ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function today() { return new Date().toLocaleDateString("sv-SE"); }
  function ymd() { return today().replace(/-/g, ""); }
  function hhmm(v) { var s = String(v == null ? 0 : v).replace(/[^0-9]/g, ""); if (s.length > 4) s = s.slice(-4); while (s.length < 4) s = "0" + s; return s.slice(0, 2) + ":" + s.slice(2, 4); } /* 入参为HHMM(如1040/941) */
  function nowMin() { var d = new Date(); return d.getHours() * 100 + d.getMinutes(); }
  function mktLive() { var d = new Date(), w = d.getDay(), m = d.getHours() * 100 + d.getMinutes(); if (!(w >= 1 && w <= 5 && m >= 915 && m <= 1505)) return false; if (m > 1131 && m < 1259) return false; /* jl-B2-T7: 午休不轮询 */ if (m >= 935 && S.snap && S.snap.td && S.snap.td !== today() && S.snap.ms && new Date(S.snap.ms).getHours() * 100 + new Date(S.snap.ms).getMinutes() >= 935 && new Date(S.snap.ms).toLocaleDateString("sv-SE") === today()) return false; /* jl-B2-T7: 今天9:35后采到的快照仍属旧交易日=休市(节假日), 停轮询; 快照全失败时不下此结论 */ return true; }
  function fmtYi(v) { if (!isFinite(v)) return "—"; var a = v / 1e8; return (a >= 0 ? "+" : "") + a.toFixed(1) + "亿"; }
  function pct(v) { return isFinite(v) ? (v >= 0 ? "+" : "") + v.toFixed(2) + "%" : "—"; }

  /* ---------- JSONP（自建，不碰 emJsonpJL / jlReq） ---------- */
  var cbN = 0, REQ = { attempts: 0, succeeded: 0, failed: 0, active: 0, cacheHits: 0, startedAt: Date.now() };
  function reqStats() { return { attempts: REQ.attempts, succeeded: REQ.succeeded, failed: REQ.failed, active: REQ.active, cacheHits: REQ.cacheHits, startedAt: REQ.startedAt }; }
  window.JLV2ReqStatsJL = reqStats;
  function jsonp(hosts, path, cb, tmo) {
    var i = 0, done = false, mycb = "jlv2cb" + (++cbN), tm;
    REQ.active++;
    function fin(ok) { if (done) return; done = true; REQ.active--; if (ok) REQ.succeeded++; else REQ.failed++; clearTimeout(tm); try { delete window[mycb]; } catch (e) { } }
    function tryHost() {
      if (done) return;
      if (i >= hosts.length) { fin(false); cb(new Error("all-hosts-fail"), null); return; }
      var h = hosts[i++];
      var s = document.createElement("script");
      var sep = path.indexOf("?") >= 0 ? "&" : "?";
      s.src = h + path + sep + "cb=" + mycb + "&_=" + Date.now();
      REQ.attempts++; /* 每个真实script请求都计，含换host重试；不是jlReq估算值 */
      tm = setTimeout(function () { s.remove(); tryHost(); }, tmo || 8000);
      window[mycb] = function (d) { fin(true); s.remove(); cb(null, d); };
      s.onerror = function () { if (!done) { clearTimeout(tm); s.remove(); tryHost(); } };
      document.body.appendChild(s);
    }
    tryHost();
  }
  var P2 = ["https://push2.eastmoney.com", "https://push2delay.eastmoney.com"];
  var P2H = ["https://push2his.eastmoney.com", "https://push2delay.eastmoney.com"];
  var P2X = ["https://push2ex.eastmoney.com"];

  /* ---------- 样式（透亮玻璃，定稿口径） ---------- */
  var css = document.createElement("style");
  css.textContent =
    "#jlv2root{margin-top:14px}" +
    ".jlv2{position:relative;overflow:hidden;background:rgba(255,255,255,0.055);border:1px solid rgba(255,215,130,0.22);border-radius:20px;padding:15px;margin-top:14px;color:#FFFFFF;backdrop-filter:blur(20px) saturate(1.5);-webkit-backdrop-filter:blur(20px) saturate(1.5)}"+".jlv2::after{content:\"\";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,220,150,.30) 50%,transparent 60%);transform:translateX(-100%);pointer-events:none;border-radius:inherit}"+".jlv2:active::after{animation:jlShine2 .6s ease!important /* 11-12: 全局animation:none省电规则误杀提醒闪→白名单 */}"+".jlv2>*{position:relative;z-index:1}"+"@keyframes jlShine2{to{transform:translateX(100%)}}" +
    "body.day .jlv2{background:rgba(0,0,0,0.03);border-color:#0a7d6b3d;color:#12262b}" +
    "" + /* 11-06: 旧温度v1卡/国家队A卡并进「市场情绪」总卡, 只隐藏不删(回滚删这一行) */
    ".jlv2 h3{font-size:12px;font-weight:600;margin:0;display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer}" +
    ".jlv2 h3 small{font-size:12px;color:#FFFFFF;font-weight:600;text-align:right}" +
    ".jlv2 .jsum{font-size:12px;color:#FFFFFF;font-weight:600;margin-top:8px;display:flex;align-items:center;gap:7px;flex-wrap:wrap}" +
    ".jlv2 .jsum .dot{width:7px;height:7px;border-radius:50%;flex:none;box-shadow:0 0 7px currentColor}" +
    ".jlv2 .jbody{display:none;margin-top:11px;border-top:1px solid #81e6d91c;padding-top:11px}" +
    ".jlv2.open .jbody{display:block}" +
    ".jlv2 .jchev{flex:none;width:17px;height:17px;border-radius:50%;border:1px solid #81e6d94d;color:#81e6d9;font-size:9px;display:flex;align-items:center;justify-content:center;transition:transform .18s}" +
    ".jlv2.open .jchev{transform:rotate(90deg)}" +
    ".jlv2 .jh{font-size:9px;color:#81e6d9;letter-spacing:.24em;margin:12px 0 7px;display:flex;align-items:center;gap:8px}" +
    ".jlv2 .jh::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,#81e6d93d,transparent)}" +
    ".jlv2 .row{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:8px 0;flex-wrap:wrap;border-bottom:1px solid #81e6d914;font-size:12px}" +
    ".jlv2 .row:last-child{border-bottom:none}" +
    ".jlv2 .row small{color:#FFFFFF;font-weight:600;font-size:12px}" +
    ".jlv2 .mono{font-family:ui-monospace,'SF Mono',monospace}" +
    ".up{color:#ff5459}.dn{color:#1fdc93}.mu{color:#FFFFFF;font-weight:600}.hl{color:#ffd21f}" +
    /* 温度计v2 */
    ".jlv2 .tnow{display:flex;align-items:baseline;gap:9px}" +
    ".jlv2 .tnow b{font-size:26px;font-family:ui-monospace,monospace}" +
    ".jlv2 .zpill{font-size:12px;color:#81e6d9;border:1px solid #81e6d9;border-radius:9px;padding:2px 9px;font-weight:600}" +
    ".jlv2 .zpill.ice{color:#5ad0ff;border-color:#5ad0ff}.jlv2 .zpill.hot{color:#ff5459;border-color:#ff5459}" +
    ".jlv2 .t2g{display:flex;align-items:center;gap:12px;margin-top:4px}.jlv2 .t2n{font-size:44px;line-height:1;font-weight:600;letter-spacing:-1px}.jlv2 .t2s{font-size:11.5px;line-height:1.75;color:#fff}" +
    ".jlv2 .t2p{display:inline-block;font-size:11px;padding:0 8px;border-radius:9px;border:1px solid currentColor}" +
    ".jlv2 .t2r{display:flex;align-items:baseline;gap:8px;padding:7px 0;border-top:1px solid rgba(255,255,255,.12)}.jlv2 .t2r .k{flex:0 0 74px;font-size:11.5px;color:#fff}.jlv2 .t2r .v{flex:0 0 auto;font-size:16px;font-weight:600}.jlv2 .t2r .m{flex:1;font-size:11px;text-align:right;line-height:1.5;color:#fff}.jlv2 .t2r .t{font-size:10px;padding:0 6px;border-radius:8px;border:1px solid currentColor;margin-left:4px;white-space:nowrap}" +
    ".jlv2 .t2main{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.3)}.jlv2 .t2ml{display:flex;align-items:center;gap:8px;font-size:12px;padding:6px 0;color:#fff;cursor:pointer}.jlv2 .t2ml b{font-weight:600;color:#ffe14d;flex:0 0 auto}.jlv2 .t2ml span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jlv2 .t2ml i{font-style:normal;margin-left:auto;font-size:11px;color:#ffe14d;flex:0 0 auto}" +
    ".jlv2 .g2v{font-size:15px;font-weight:600;margin:2px 0}.jlv2 .g2e{display:flex;align-items:center;gap:8px;font-size:12px;padding:5px 0;color:#fff}.jlv2 .g2e em{font-style:normal;flex:0 0 74px}.jlv2 .g2e .bar{flex:1;height:8px;position:relative}.jlv2 .g2e .bar s{position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:rgba(255,255,255,.6)}.jlv2 .g2e .bar i{position:absolute;top:0;bottom:0;border-radius:4px}.jlv2 .g2e b{flex:0 0 54px;text-align:right;font-weight:600}.jlv2 .g2e small{flex:0 0 54px;text-align:right;font-size:10.5px}.jlv2 .g2e u{text-decoration:none;flex:0 0 52px;text-align:right;font-size:10.5px}" +
    ".jlv2 .fgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:10px}" +
    ".jlv2 .ft{border:1px solid #ffffff10;border-radius:10px;padding:7px 8px;background:rgba(255,255,255,0.045)}" +
    ".jlv2 .ft span{font-size:12px;color:#FFFFFF;font-weight:600;display:block}" +
    ".jlv2 .ft b{font-size:13px;font-family:ui-monospace,monospace;display:block;margin-top:2px}" +
    ".jlv2 .ft small{font-size:12px;color:#FFFFFF;font-weight:600;display:block;margin-top:2px;line-height:1.4}" +
    ".jlv2 .rule{display:flex;gap:9px;align-items:flex-start;padding:7px 0;border-bottom:1px solid #81e6d914;font-size:12px;line-height:1.6}" +
    ".jlv2 .rule:last-of-type{border-bottom:none}" +
    ".jlv2 .rst{flex:none;width:15px;height:15px;border-radius:50%;font-size:9px;display:flex;align-items:center;justify-content:center;margin-top:1px}" +
    ".jlv2 .rst.ok{color:#0a1a14;background:#1fdc93;font-weight:700}" +
    ".jlv2 .rst.no{color:#3a1c1e;background:rgba(255,255,255,0.08);border:1px solid #ffffff26}" +
    ".jlv2 .scn{border:1px solid #ffffff12;border-radius:11px;padding:8px 10px;margin-top:7px;font-size:12px;color:#FFFFFF;font-weight:600;background:rgba(255,255,255,0.045)}" +
    ".jlv2 .scn b{color:#FFFFFF;display:block;font-size:12px;margin-bottom:2px;font-weight:650}" +
    ".jlv2 .scn.on{border-color:#81e6d98c;color:#FFFFFF;background:#81e6d926}" +
    ".jlv2 .scn.on b{color:#81e6d9}" +
    /* 国家队 */
    ".jlv2 .erow{display:grid;grid-template-columns:112px 1fr 58px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #81e6d914;font-size:12px}" +
    ".jlv2 .erow:last-of-type{border-bottom:none}" +
    ".jlv2 .erow .nm b{display:block;font-size:12px;font-weight:650}" +
    ".jlv2 .erow .nm small{color:#FFFFFF;font-size:12px;letter-spacing:.05em}" +
    ".jlv2 .ebar{position:relative;height:15px;border-radius:4px;background:rgba(255,255,255,0.045);overflow:hidden}" +
    ".jlv2 .ebar::before{content:'';position:absolute;left:50%;top:0;bottom:0;width:1px;background:#ffffff26}" +
    ".jlv2 .ebar i{position:absolute;top:2px;bottom:2px;border-radius:2px}" +
    ".jlv2 .ebar em{position:absolute;top:0;bottom:0;font-style:normal;font-size:12px;line-height:15px;font-family:ui-monospace,monospace;white-space:nowrap}" +
    ".jlv2 .bigState{font-size:17px;font-weight:600;color:#ffd21f;letter-spacing:.03em}" +
    ".jlv2 .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}" +
    ".jlv2 .chip{font-size:12px;border:1px solid #ffffff1f;border-radius:8px;padding:4px 8px;color:#FFFFFF;font-weight:600}" +
    ".jlv2 .chip.on{border-color:#81e6d9;color:#FFFFFF;background:#81e6d933;font-weight:700}" +
    /* 大盘异动 */
    ".jlv2 .grp{margin-top:4px}" +
    ".jlv2 .grpH{display:flex;justify-content:space-between;font-size:12px;font-weight:600;color:#81e6d9;padding:6px 0;border-bottom:1px dashed #81e6d92e}" +
    ".jlv2 .grpH small{color:#FFFFFF;font-weight:600}" +
    ".jlv2 .ev{display:grid;grid-template-columns:34px 1fr auto;gap:8px;padding:7px 0;border-bottom:1px solid #81e6d90f;font-size:12px;align-items:start}" +
    ".jlv2 .ev:last-child{border-bottom:none}" +
    ".jlv2 .ev .tm{font-family:ui-monospace,monospace;color:#FFFFFF;font-size:9px;padding-top:1px}" +
    ".jlv2 .ev .tt b{display:block;font-size:12px;font-weight:650}" +
    ".jlv2 .ev .tt small{color:#FFFFFF;font-weight:600;font-size:12px;display:block;margin-top:2px;line-height:1.5}" +
    ".jlv2 .tags{display:flex;flex-direction:column;gap:3px;align-items:flex-end}" +
    ".jlv2 .tg{font-size:12px;border-radius:5px;padding:2px 6px;border:1px solid #ffffff26;color:#FFFFFF;font-weight:600;white-space:nowrap}" +
    ".jlv2 .tg.up{border-color:#ff54598c;color:#ffa4a8}" +
    ".jlv2 .tg.dn{border-color:#1fdc938c;color:#1fdc93}" +
    ".jlv2 .tg.warn{border-color:#ffd21f8c;color:#ffd21f}" +
    ".jlv2 .tg.live{border-color:#81e6d9;color:#81e6d9;background:#81e6d914}" +
    ".jlv2 .tg.dead{border-color:#ffffff1f;color:#FFFFFF}" +
    ".jlv2 .hold{color:#ffd21f}.jlv2 .watch{color:#FFFFFF;font-weight:600}" +
    ".jlv2 .foot{font-size:12px;color:#FFFFFF;font-weight:600;margin-top:10px;line-height:1.6}" +
    ".jlv2 .g2{font-size:12px;color:#FFFFFF;font-weight:600;padding:6px 0}";
  document.head.appendChild(css);

  /* ---------- 状态 ---------- */
  var S = {
    snap: null,   // {t,up,down,flat,amt,at}
    hist: {},     // {date:{t,zt,dt,zbr,state}}
    idx: null,    // [{secid,name,pct}]
    pool: null,   // {zt:{n,lb,zbc},zb:{n},dt:{n},date}
    prem: null,   // {avg,n}
    atr: null,    // {vol,atr,close,prevDate}
    etf: null,    // [{secid,name,code,today,d5,arr}]
    hot: null,    // {name,streak}
    grp: null,    // {groups:[],count,latest,banner}
    tx: null,     // jl-1077 腾讯分钟源: {ok,date,today,pts:{code:[[mn,价]]},slots:{"HHMM":全市场分钟额}} 断档保留旧值=冻结
    txOk: 0,      // jl-1077 通道存活(返回过有效数据)与数据有无分离
    open: lsGet("jlv2_open_v1", { t: 0, g: 0, y: 0 }),
    mtab: lsGet("jlv2_mtab_v1", "t"), wxk: "zt"
  };
  // 载入今日已有缓存
  (function loadCache() {
    var d = today();
    var sn = lsGet("jlv2_snap_v1", null); if (sn && sn.date === d) S.snap = sn;
    S.hist = lsGet("jlv2_temp_hist_v1", {});
    (function () { /* 温度修: 旧版按打开页面的日期记史, 周末/节假日会复制上一交易日一条→冰点后第N天/Δ温度错位; 清掉周末键+与前一条成交额完全相同的复制键 */
      var ks = Object.keys(S.hist).sort(), pv = null, ch = 0;
      ks.forEach(function (k) {
        var w = new Date(k + "T12:00:00").getDay(), e = S.hist[k] || {};
        if (w === 0 || w === 6 || (pv && pv.amt && e.amt === pv.amt)) { delete S.hist[k]; ch = 1; } else pv = e;
      });
      if (ch) lsSet("jlv2_temp_hist_v1", S.hist);
    })();
    var po = lsGet("jlv2_pool_v1", null); if (po && po.date === d) S.pool = po;
    var pr = lsGet("jlv2_prem_v1", null); if (pr && pr.date === d) S.prem = pr;
    var at = lsGet("jlv2_atr_v1", null); if (at && at.date === d) S.atr = at;
    var et = lsGet("jlv2_etf_v1", null); if (et && et.rows && et.rows.length) { S.etf = et.rows; S.etfAt = et.at || ""; } /* jl-1075: 缓存形状修；旧日期也可降级展示，renderGjd/买入闸按asOf与isToday识别，不冒充今日 */
    var ho = lsGet("jlv2_hot_v1", null); if (ho) S.hot = ho;
  })();
  function dgText(k, fb) { try { if (window.__jlDg) return window.__jlDg.text(k, fb); } catch (e) {} return fb; } /* jl-1075: 降级卡文本桥(index.html jl-1074模块), 未就绪时回退原文案 */

  function prevTradeDay() {
    if (S.atr && S.atr.prevDate) return S.atr.prevDate;
    var h = lsGet("jlv2_prevday_v1", null);
    return h && h.date === today() ? h.prev : null;
  }

  /* ---------- 抓取 ---------- */
  function fetchSnap(cb) {
    jsonp(P2, "/api/qt/ulist.np/get?fltt=2&invt=2&secids=1.000001,0.399001&fields=f6,f12,f48,f104,f105,f106,f124&ut=" + UT, function (e, d) {
      if (e || !d || !d.data || !d.data.diff || !d.data.diff.length) { cb(e || new Error("snap")); return; }
      var up = 0, dn = 0, fl = 0, amt = 0, ts = 0;
      d.data.diff.forEach(function (r) { up += +r.f104 || 0; dn += +r.f105 || 0; fl += +r.f106 || 0; amt += +r.f6 || 0; if ((+r.f124 || 0) > ts) ts = +r.f124; });
      if (!(up > 0)) { cb(new Error("snap-empty")); return; }
      /* 温度修: f124=行情时间(秒)→数据所属交易日td/数据时刻hm; 缺f124时工作日当今天、周末不认 */
      var wd = new Date().getDay(), dd = ts > 1e9 ? new Date(ts * 1e3) : null;
      var r = { src: "v2", td: dd ? dd.toLocaleDateString("sv-SE") : (wd >= 1 && wd <= 5 ? today() : null), hm: dd ? dd.toTimeString().slice(0, 5) : "", up: up, down: dn, flat: fl, amt: amt, at: Date.now() };
      ingestSnap(r);
      try { window.__jlMtSnap = r; document.dispatchEvent(new CustomEvent("jl:mtsnap", { detail: r })); } catch (eE) {}
      cb(null, S.snap);
    });
  }
  /* 温度修: v1/v2 两张温度卡共用同一次采样(谁新用谁)——原 v1 15分钟采一次、v2 每分钟采一次, 同屏两个温度对不上 */
  function ingestSnap(r) {
    var upR = r.up / Math.max(1, r.up + r.down);
    var t = Math.max(0, Math.min(100, Math.round(50 + (upR - 0.5) * 100)));
    S.snap = { date: today(), td: r.td, t: t, up: r.up, down: r.down, flat: r.flat, amt: r.amt, at: r.hm || hhmm(String(nowMin()).padStart(4, "0")), ms: r.at };
    lsSet("jlv2_snap_v1", S.snap);
    if (!r.td) return; /* 认不出交易日(周末且缺f124)→不写日史 */
    var h = lsGet("jlv2_temp_hist_v1", {});
    var y = h[r.td] || {};
    h[r.td] = { t: t, zt: y.zt, dt: y.dt, zbr: y.zbr, state: y.state, amt: Math.round(r.amt) };
    var ks = Object.keys(h).sort(); if (ks.length > 90) ks.slice(0, ks.length - 90).forEach(function (k) { delete h[k]; });
    lsSet("jlv2_temp_hist_v1", h); S.hist = h;
  }
  document.addEventListener("jl:mtsnap", function (ev) {
    var r = ev && ev.detail;
    if (!r || r.src === "v2" || (S.snap && S.snap.ms >= r.at)) return;
    ingestSnap(r);
    try { paint(); } catch (eP) {}
  });
  function curTd() { return (S.snap && S.snap.td) || today(); } /* 温度修: 当前数据所属交易日(周末=上周五), 比"昨日"都以它为准 */
  function fetchIdx(cb) {
    jsonp(P2, "/api/qt/ulist.np/get?fltt=2&invt=2&secids=" + CFG.idx.map(function (x) { return x[0]; }).join(",") + "&fields=f12,f14,f3&ut=" + UT, function (e, d) {
      if (e || !d || !d.data || !d.data.diff || !d.data.diff.length) { cb(e || new Error("idx")); return; }
      S.idx = d.data.diff.map(function (r, i) { return { secid: CFG.idx[i] ? CFG.idx[i][0] : r.f12, name: r.f14, pct: +r.f3 }; });
      lsSet("jlv2_idx_v1", { date: today(), idx: S.idx, at: hhmm(String(nowMin()).padStart(4, "0")) });
      cb(null, S.idx);
    });
  }
  function fetchPoolOne(kind, date, cb) {
    var srt = kind === "DT" ? "fund:desc" : "fbt:asc"; /* jl-1080: DT池fbt:asc恒返空行(实测tc=21而pool=[]), fund:desc才出明细——跌停计数自上线恒0的根修 */
    jsonp(P2X, "/getTopic" + kind + "Pool?ut=" + UT + "&dpt=wz.ztzt&Pageindex=0&pagesize=200&sort=" + srt + "&date=" + date, function (e, d) {
      if (e || !d || !d.data || !d.data.pool) { cb(e || new Error(kind)); return; }
      var pool = d.data.pool;
      if (CFG.yd.exst) pool = pool.filter(function (r) { return !/ST/.test(String(r.n || "")); }); /* jl-1079: 涨跌停池家族剔ST——温度v2九因子/连板高度/炸板率/溢价/涨跌停结构组判定全口径对齐主模块 */
      cb(null, pool, d.data.qdate != null ? String(d.data.qdate) : ""); /* jl-B2-G2: 透传池子自报交易日(实测01:00查20261029返回qdate=20261028) */
    });
  }
  function fetchPools(cb) {
    var out = { zt: null, zb: null, dt: null, date: today(), qd: "" }, left = 3, bad = 0; /* jl-B2-G2: qd=涨停池自报交易日(qdate), 板块强度按它核日期; 查询日≠数据日(盘前/夜间返回上一交易日) */
    function fin() { if (--left > 0) return; if (bad >= 3) { cb(new Error("pools")); return; } S.pool = out; lsSet("jlv2_pool_v1", out); cb(null, out); }
    fetchPoolOne("ZT", ymd(), function (e, p, qd) { if (e) { bad++; } else { out.qd = qd || ""; var lb = 0, zb = 0, top = null; p.forEach(function (r) { var L = +r.lbc || 0; if (L > lb) { lb = L; top = { c: String(r.c || ""), nm: String(r.n || ""), hy: String(r.hybk || "") }; } zb += +r.zbc || 0; }); out.zt = { n: p.length, lb: lb, zbc: zb, top: top, rows: p.map(function (r) { return { c: String(r.c || ""), n: String(r.n || ""), lbc: +r.lbc || 0, fund: +r.fund || 0, zbc: +r.zbc || 0, fbt: +r.fbt || 0, hy: String(r.hybk || "").replace(/[ⅠⅡⅢ]+$/, "") }; }) }; } /* jl-B2-G2: 落存逐股(已剔ST·200只), 板块强度涨停因子改读这份, 不再借异动卡50只池 */ fin(); }); /* jl-1121: 最高连板行落存top(名称/代码/行业, 同板并列取首封最早——ZT池按fbt升序) */
    fetchPoolOne("ZB", ymd(), function (e, p) { if (e) { bad++; } else { out.zb = { n: p.length }; } fin(); });
    fetchPoolOne("DT", ymd(), function (e, p) { if (e) { bad++; } else { out.dt = { n: p.length, rows: p.map(function (r) { return { c: String(r.c), n: String(r.n), zdp: +r.zdp || 0, days: +r.days || 1, fund: +r.fund || 0 }; }) }; } fin(); }); /* jl-1080: 跌停明细落存(zdp跌幅/days连跌天数/fund封单), 温度卡点数字弹出 */
  }
  function fetchPremium(cb) {
    var pd = prevTradeDay();
    if (!pd) { cb(new Error("no-prevday")); return; }
    var _h0 = lsGet("jlv2_prevday_v1", null), sess = (S.atr && S.atr.kdate) || (_h0 && _h0.sess) || ""; /* jl-B1-T1: 记下本次溢价属于哪个交易日 */
    fetchPoolOne("ZT", pd, function (e, p) {
      if (e || !p || !p.length) { cb(e || new Error("zt-prev")); return; }
      var ids = p.slice(0, 80).map(function (r) { return (r.m === 1 ? "1." : "0.") + r.c; });
      jsonp(P2, "/api/qt/ulist.np/get?fltt=2&invt=2&secids=" + ids.join(",") + "&fields=f12,f3&ut=" + UT, function (e2, d2) {
        if (e2 || !d2 || !d2.data || !d2.data.diff || !d2.data.diff.length) { cb(e2 || new Error("prem-q")); return; }
        var s = 0, n = 0;
        d2.data.diff.forEach(function (r) { var v = +r.f3; if (isFinite(v)) { s += v; n++; } });
        if (!n) { cb(new Error("prem-empty")); return; }
        S.prem = { date: today(), avg: s / n, n: n, pool: pd, sess: sess };
        lsSet("jlv2_prem_v1", S.prem);
        cb(null, S.prem);
      });
    });
  }
  function fetchAtr(cb) {
    jsonp(P2H, "/api/qt/stock/kline/get?secid=1.000001&klt=101&fqt=1&lmt=25&end=20500101&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56&ut=" + UT, function (e, d) {
      if (e || !d || !d.data || !d.data.klines || d.data.klines.length < 16) { cb(e || new Error("atr")); return; }
      var rows = d.data.klines.map(function (r) { var p = r.split(","); return { d: p[0].replace(/-/g, ""), o: +p[1], c: +p[2], h: +p[3], l: +p[4] }; });
      var n = rows.length, trs = [];
      for (var i = n - 14; i < n; i++) {
        var pc = rows[i - 1].c;
        trs.push(Math.max(rows[i].h - rows[i].l, Math.abs(rows[i].h - pc), Math.abs(rows[i].l - pc)));
      }
      var atr = trs.reduce(function (a, b) { return a + b; }, 0) / trs.length;
      var close = rows[n - 1].c, prevD = rows[n - 2].d, lastD = rows[n - 1].d;
      S.atr = { date: today(), vol: close ? atr / close * 100 : null, atr: atr, close: close, kdate: lastD, prevDate: prevD };
      lsSet("jlv2_atr_v1", S.atr);
      lsSet("jlv2_prevday_v1", { date: today(), prev: prevD, sess: lastD }); /* jl-B1-T1: 溢价口径=最新一根日K所属交易日(sess)的"上一交易日涨停池×sess当日涨幅"——原 lastD===今天?prevD:lastD 在开盘前/周末取到"涨停股当天涨幅"冒充次日溢价 */
      cb(null, S.atr);
    });
  }
  var ETF_HIST = { flow: {}, amt: {} }, ETF_FLY = false, ETF_Q = [];
  function etfPhaseJL() { var w = new Date().getDay(), n = nowMin(); return (w === 0 || w === 6 || n < 930) ? "pre" : n >= 1500 ? "close" : "live"; }
  function etfDayJL(kind, sid, path, cb) {
    var key = today() + "|" + etfPhaseJL() + "|" + sid, box = ETF_HIST[kind], hit = box[key];
    if (hit) { REQ.cacheHits++; cb(null, hit.rows, hit.at); return; }
    jsonp(P2H, path, function (e, d) {
      var rows = !e && d && d.data && d.data.klines && d.data.klines.length ? d.data.klines : null;
      if (!rows) { cb(e || new Error(kind)); return; }
      var at = Date.now(); box[key] = { rows: rows, at: at }; cb(null, rows, at);
    });
  }
  function etfLiveJL(cb) {
    var ids = [], seen = {};
    CFG.etfs.forEach(function (e) { (e[3] || [e[0]]).forEach(function (sid) { if (!seen[sid]) { seen[sid] = 1; ids.push(sid); } }); });
    jsonp(P2, "/api/qt/ulist.np/get?fltt=2&invt=2&fields=f12,f62,f124,f6&secids=" + ids.join(",") + "&ut=" + UT, function (e, d) {
      var dl = !e && d && d.data && d.data.diff ? (Array.isArray(d.data.diff) ? d.data.diff : Object.values(d.data.diff)) : [], byCode = {}, out = {};
      dl.forEach(function (r) { byCode[String(r.f12)] = r; });
      ids.forEach(function (sid) { if (byCode[sid.slice(2)]) out[sid] = byCode[sid.slice(2)]; });
      cb(out);
    });
  }
  function liveRowsJL(sids, live, field) {
    var dl = sids.map(function (sid) { return live && live[sid]; });
    return dl.length === sids.length && dl.every(function (r) { return r && r.f124 && new Date(+r.f124 * 1e3).toLocaleDateString("sv-SE") === today() && isFinite(+r[field]); }) ? dl : null;
  }
  function fetchOneEtf(i, live, cb) {
    /* asOf/fetchedAt/quoteAt/flowSource原契约不变；四只300ETF仍按同日期对齐。 */
    var e0 = CFG.etfs[i], sids = e0[3] || [e0[0]], got = [], received = [], left = sids.length, bad = null;
    sids.forEach(function (sid, j) {
      etfDayJL("flow", sid, "/api/qt/stock/fflow/daykline/get?secid=" + sid + "&lmt=25&end=20500101&fields1=f1,f2,f3,f7&fields2=f51,f52&ut=" + UT, function (e, rows, at) {
        if (e) bad = e; else { got[j] = rows; received[j] = at; }
        if (--left > 0) return;
        if (bad) { cb(bad); return; }
        var m = {};
        got.forEach(function (kl) { kl.forEach(function (r) { var p = r.split(","), o = m[p[0]] || (m[p[0]] = { n: 0, v: 0 }); o.n++; o.v += +p[1]; }); });
        var arr = Object.keys(m).sort().filter(function (k) { return m[k].n === sids.length; }).map(function (k) { return { d: k, v: m[k].v }; });
        if (!arr.length) { cb(new Error("etf" + i)); return; }
        var fetchedAt = Math.min.apply(null, received), quoteAt = null, flowSource = "daykline";
        var fin = function () {
          var last = arr[arr.length - 1], prev = arr.slice(-21, -1).filter(function (r) { return isFinite(r.v); });
          var avgAbs = prev.length ? prev.reduce(function (a, r) { return a + Math.abs(r.v); }, 0) / prev.length : NaN;
          var d5 = arr.slice(-5).reduce(function (a, b) { return a + b.v; }, 0);
          var out = { secid: e0[0], name: e0[1], code: e0[2], today: last.v, asOf: last.d, fetchedAt: fetchedAt, quoteAt: quoteAt, flowSource: flowSource, isToday: last.d === today(), rel: isFinite(avgAbs) && avgAbs > 0 ? last.v / avgAbs : NaN, d5: d5, arr: arr };
          fetchVolRatio(sids, live, function (vr) { out.vr = vr; cb(null, out); });
        };
        var dl = liveRowsJL(sids, live, "f62");
        if (dl) {
          if (arr[arr.length - 1].d === today()) arr.pop();
          arr.push({ d: today(), v: dl.reduce(function (a, r) { return a + +r.f62; }, 0) });
          fetchedAt = Date.now(); quoteAt = Math.min.apply(null, dl.map(function (r) { return +r.f124 * 1e3; })); flowSource = "ulist";
        }
        fin();
      });
    });
  }
  /* jl-VR 成交额量比(Kimi回测 2024-05→2026-10 约580日): 分母=近20日截尾均值(去掉最高/最低各10%), 盘中按A股U型累计占比折算成全天口径.
     多只合并(300×4)时用成交额相加(份额单价不同不能直接加量); 单只额比≈量比. 折算表样本仅6天, 作初值 */
  var VR_FRAC = [[930, 0], [945, 0.17], [1030, 0.33], [1130, 0.63], [1300, 0.63], [1330, 0.70], [1430, 0.90], [1500, 1]];
  function vrFracJL(hm) { /* hm=HHMM → 截至该时刻的全天成交累计占比(线性插值), 9:45前返回0(不判定) */
    if (hm < 945) return 0;
    if (hm >= 1500) return 1;
    var toM = function (x) { return Math.floor(x / 100) * 60 + x % 100; }, t = toM(hm);
    for (var i = 1; i < VR_FRAC.length; i++) {
      var a = VR_FRAC[i - 1], b = VR_FRAC[i], ta = toM(a[0]), tb = toM(b[0]);
      if (t <= tb) return tb === ta ? b[1] : a[1] + (b[1] - a[1]) * (t - ta) / (tb - ta);
    }
    return 1;
  }
  function trimMeanJL(a) { /* 截尾均值: 去掉最高/最低各10%(至少各1个, 样本≥5时) */
    var v = a.filter(isFinite).slice().sort(function (x, y) { return x - y; }), k = v.length >= 5 ? Math.max(1, Math.floor(v.length * 0.1)) : 0;
    v = v.slice(k, v.length - k);
    return v.length ? v.reduce(function (x, y) { return x + y; }, 0) / v.length : NaN;
  }
  function volRatioCalc(rows, td, hm) { /* rows=[{d,a}]升序; 返回 {vr, frac, d, live} */
    if (!rows || rows.length < 6) return null;
    var last = rows[rows.length - 1], live = last.d === td && hm < 1500, frac = live ? vrFracJL(hm) : 1;
    if (!(frac > 0)) return { vr: NaN, frac: 0, d: last.d, live: live };
    var base = trimMeanJL(rows.slice(-21, -1).map(function (r) { return r.a; }));
    return { vr: base > 0 ? last.a / frac / base : NaN, frac: frac, d: last.d, live: live };
  }
  function fetchVolRatio(sids, live, cb) {
    var got = [], left = sids.length, bad = false;
    sids.forEach(function (sid, j) {
      etfDayJL("amt", sid, "/api/qt/stock/kline/get?secid=" + sid + "&klt=101&fqt=0&lmt=25&end=20500101&fields1=f1&fields2=f51,f57&ut=" + UT, function (e, rows) {
        if (e) bad = true; else got[j] = rows;
        if (--left > 0) return;
        if (bad) { cb(null); return; }
        var m = {};
        got.forEach(function (kl) { kl.forEach(function (r) { var p = r.split(","), o = m[p[0]] || (m[p[0]] = { n: 0, a: 0 }); o.n++; o.a += +p[1]; }); });
        var rows2 = Object.keys(m).sort().filter(function (k) { return m[k].n === sids.length; }).map(function (k) { return { d: k, a: m[k].a }; });
        var dl = liveRowsJL(sids, live, "f6");
        if (dl && rows2.length) {
          if (rows2[rows2.length - 1].d === today()) rows2.pop();
          rows2.push({ d: today(), a: dl.reduce(function (a, r) { return a + +r.f6; }, 0) });
        }
        try { cb(volRatioCalc(rows2, today(), nowMin())); } catch (e2) { cb(null); }
      });
    });
  }
  function fetchEtfs(cb) {
    if (cb) ETF_Q.push(cb);
    if (ETF_FLY) return; /* 启动/回前台/降级重试不叠发 */
    ETF_FLY = true;
    function done(e, out) { ETF_FLY = false; var q = ETF_Q.splice(0); q.forEach(function (f) { try { f(e, out); } catch (eQ) {} }); }
    function run(live) {
      var out = [], left = CFG.etfs.length, bad = 0;
      CFG.etfs.forEach(function (e0, i) {
        setTimeout(function () {
          fetchOneEtf(i, live, function (e, r) {
            if (e) bad++; else out[i] = r;
            if (--left > 0) return;
            if (bad >= CFG.etfs.length) {
              try { window.__jlDg && window.__jlDg.fail("jlv2:etf", function () { return new Promise(function (res) { fetchEtfs(function (e2) { paint(); res(!e2); }); }); }, "东财ETF净额通道受阻(网络/IP或风控)", function () { return !!(S.etf && S.etf.some(Boolean)); }); } catch (eD) {}
              done(new Error("etf-all")); return;
            }
            S.etf = out; S.etfAt = hhmm(String(nowMin()).padStart(4, "0"));
            try { window.__jlDg && window.__jlDg.ok("jlv2:etf"); } catch (eO) {}
            lsSet("jlv2_etf_v1", { date: today(), rows: out, at: S.etfAt }); S.etfMs = Date.now();
            try { document.dispatchEvent(new CustomEvent("jl:etf", { detail: out[0] || null })); } catch (eE) {}
            done(null, out);
          });
        }, i * 350);
      });
    }
    var wd = new Date().getDay(); if (wd === 0 || wd === 6 || nowMin() < 930) run({}); else etfLiveJL(run);
  }
  /* jl-P2: ETF份额快照(ulist f38, 东财ETF该字段=基金份额, 待手机端确认). 按f124数据日存, 相邻两日份额差×最新价≈当日申赎金额 */
  function fetchShares(cb) {
    jsonp(P2, "/api/qt/ulist.np/get?fltt=2&invt=2&fields=f2,f12,f38,f124&secids=" + CFG.shareSids.join(",") + "&ut=" + UT, function (e, d) {
      try {
        var dl = !e && d && d.data && d.data.diff ? (Array.isArray(d.data.diff) ? d.data.diff : Object.values(d.data.diff)) : [];
        var h = lsGet("jlv2_etf_share_v1", {}), n = 0;
        dl.forEach(function (r) {
          var sh = +r.f38, px = +r.f2, dd = r.f124 ? new Date(+r.f124 * 1e3).toLocaleDateString("sv-SE") : "";
          if (!(sh > 0) || !(px > 0) || !dd) return;
          (h[dd] = h[dd] || {})[String(r.f12)] = [sh, px]; n++;
        });
        if (n) { var ks = Object.keys(h).sort(); if (ks.length > 30) ks.slice(0, ks.length - 30).forEach(function (k) { delete h[k]; }); lsSet("jlv2_etf_share_v1", h); }
      } catch (e2) {}
      cb && cb();
    });
  }
  function shareFlow() { /* 返回 {d, prev, amt(元), n} 或 null: 最近两个都有数据的日期, 份额差×最新价合计 */
    var h = lsGet("jlv2_etf_share_v1", {}), ks = Object.keys(h).sort();
    if (ks.length < 2) return { d: ks[0] || null, prev: null, amt: NaN, n: 0 };
    var a = h[ks[ks.length - 1]], b = h[ks[ks.length - 2]], amt = 0, n = 0;
    Object.keys(a).forEach(function (c) { if (b[c]) { amt += (a[c][0] - b[c][0]) * a[c][1]; n++; } });
    return { d: ks[ks.length - 1], prev: ks[ks.length - 2], amt: n ? amt : NaN, n: n };
  }
  function gjdWide() { /* 宽基合计: 300×4 + 50 + 科创50 + 创业板, 四行都到且同一asOf才算 */
    if (!S.etf) return null;
    var rs = CFG.gjdSum.map(function (i) { return S.etf[i]; });
    if (rs.some(function (r) { return !r || !isFinite(r.today); })) return null;
    var asOf = rs[0].asOf;
    if (rs.some(function (r) { return r.asOf !== asOf; })) return null;
    var d5 = rs.reduce(function (a, r) { return a + (isFinite(r.d5) ? r.d5 : 0); }, 0);
    return { today: rs.reduce(function (a, r) { return a + r.today; }, 0), d5: d5, asOf: asOf, isToday: rs[0].isToday };
  }
  function fetchHot(cb) {
    jsonp(P2, "/api/qt/clist/get?pn=1&pz=3&po=1&np=1&fltt=2&invt=2&fid=f3&fs=m:90+t:2&fields=f3,f12,f14&ut=" + UT, function (e, d) {
      if (e || !d || !d.data || !d.data.diff || !d.data.diff.length) { cb(e || new Error("hot")); return; }
      var name = String(d.data.diff[0].f14 || "—").replace(/[ⅠⅡⅢ]+$/, "");
      var h = lsGet("jlv2_hot_v1", {});
      var streak = (h.name === name && h.date === today()) ? (h.streak || 1) : (h.date === yesterdayStr() && h.name === name ? (h.streak || 1) + 1 : 1);
      S.hot = { date: today(), name: name, streak: streak };
      lsSet("jlv2_hot_v1", S.hot);
      cb(null, S.hot);
    });
  }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString("sv-SE"); }

  /* ---------- P2 异动分组（读 jinlin_yd_v1 缓存 + 自补 8205/8218/8202） ---------- */
  var YD_UP = { 8201: 1, 8202: 1, 8203: 1, 8204: 1, 8206: 1 };
  var YD_NAME = { 8201: "火箭发射", 8202: "快速反弹", 8203: "大笔买入", 8204: "封涨停", 8205: "打开涨停", 8206: "有大买盘", 8207: "有大卖盘", 8218: "加速下跌", 8219: "高台跳水", 8220: "大笔卖出", 8221: "封跌停", 8222: "打开跌停" };
  var YD_DIR = { 8201: 1, 8202: 1, 8203: 1, 8204: 1, 8206: 1, 8222: 1, 8205: -1, 8207: -1, 8218: -1, 8219: -1, 8220: -1, 8221: -1 }; /* jl-1077: 事件类型→影响方向(1偏多/-1偏空), 板块异动/个股扩散共用; 打开跌停=翘板偏多 */
  /* jl-1080: 离线板块映射(jl_sector_map.js 静态引入, 东财EM2016二级行业5929只)——
     板块异动聚簇/热点板块持续/跌停明细所在板块三处共用; 纯静态零在线请求; 通达信导出整文件替换+?v=升位即换源 */
  var SEC_MAP = (window.__JL_SECTORS__ && window.__JL_SECTORS__.map) || {};
  function secOf(code) { return SEC_MAP[code] || ""; }
  /* jl-1086: 离线概念映射(jl_concept_map.js 静态引入, 东财F10 ssbk: l1/l2/概念[]/主概念mc)——
     板块异动聚簇主键(A2)/事件日志主概念分布(B3)/跌停明细板块列(A4)共用; 纯静态零在线; 重跑gen_concept_map.py整文件替换+?v=升位即换源 */
  var CON_MAP = (window.__JL_CONCEPTS__ && window.__JL_CONCEPTS__.map) || {};
  function conOf(code) { var v = CON_MAP[code]; return (v && v.mc) || ""; } /* 主概念: 每票恰一个, 统计唯一归属 */
  S.ownYd = S.ownYd || []; /* 本模块补抓的异动事件（8205/8218/8202）*/
  function ownYdKeyJL(x) { return String(x.c) + "|" + String(x.t) + "|" + String(x.tm); }
  function mergeOwnYdJL(rows) {
    var mp = new Map(), seq = 0;
    (S.ownYd || []).concat(rows || []).forEach(function (x) { if (!x || !x.c) return; mp.set(ownYdKeyJL(x), { x: x, q: seq++ }); });
    S.ownYd = Array.from(mp.values()).sort(function (a, b) { return (+a.x.tm - +b.x.tm) || (a.q - b.q); }).slice(-600).map(function (v) { return v.x; });
    return S.ownYd;
  }
  function fetchOwnYd(cb) {
    var tys = ["8205", "8218", "8202"], left = tys.length, okN = 0; /* jl-1076: 通道存活(返回过有效数据)与事件有无分离——区分"真无事件"和"取不到" */
    tys.forEach(function (ty) {
      jsonp(P2X, "/getAllStockChanges?type=" + ty + "&pageindex=0&pagesize=200&ut=" + UT + "&dpt=wzchanges", function (e, d) {
        if (!e && d && d.data && d.data.allstock) {
          okN++;
          mergeOwnYdJL(d.data.allstock.map(function (x) { return { c: String(x.c), m: +x.m, n: String(x.n), t: +x.t, tm: +x.tm }; }));
        }
        if (--left <= 0) { S.ydFetchOk = okN > 0; cb(null, S.ownYd); }
      });
    });
  }
  /* ---------- jl-1077 腾讯分钟源（指数异动/成交额异动自算; 东财整族被拒不碰） ----------
     通道: /appstock/app/minute/query?code=XX → {"data":{code:{"data":{"data":["HHMM 价 累计手 累计额"],"date":"20260930"}}}}
     休市冻结: 响应自带date, ≠今日=假期/未开盘→不产新事件只显冻结行; 断档保留S.tx旧值=冻结; 全败走降级卡 */
  var txHostI = 0; /* 记忆当前可用host, 失败逐个轮换 */
  function txMin(v) { v = +v; return Math.floor(v / 100) * 60 + v % 100; }
  function txGet(path, cb) {
    var tried = 0;
    (function go() {
      var h = CFG.tx.hosts[txHostI % CFG.tx.hosts.length];
      var ac = null, tm = 0;
      try { ac = new AbortController(); } catch (eC) {}
      if (ac) tm = setTimeout(function () { try { ac.abort(); } catch (eA) {} }, 9e3);
      fetch(h + path, { cache: "no-store", signal: ac ? ac.signal : undefined }).then(function (r) {
        if (tm) clearTimeout(tm);
        return r && r.ok ? r.json() : Promise.reject(new Error("http" + (r && r.status)));
      }).then(function (j) { cb(null, j); }).catch(function (e) {
        if (tm) clearTimeout(tm);
        txHostI++; tried++;
        if (tried < CFG.tx.hosts.length) go(); else cb(e || new Error("tx"));
      });
    })();
  }
  function fetchTxMin(cb) {
    var seen = {}, codes = [];
    CFG.tx.idx.concat(CFG.tx.amt).forEach(function (x) { if (!seen[x[0]]) { seen[x[0]] = 1; codes.push(x[0]); } });
    var left = codes.length, okN = 0, acc = {};
    codes.forEach(function (code) {
      txGet("/appstock/app/minute/query?code=" + code, function (e, j) {
        try {
          var node = !e && j && j.data && j.data[code] && j.data[code].data;
          if (node && node.data && node.data.length) { okN++; acc[code] = { date: String(node.date || ""), rows: node.data }; }
        } catch (eP) {}
        if (--left <= 0) {
          S.txOk = okN > 0 ? 1 : 0;
          if (okN) { parseTx(acc); try { window.__jlDg && window.__jlDg.ok("jlv2:tx"); } catch (eD) {} }
          else { try { window.__jlDg && window.__jlDg.fail("jlv2:tx", function () { return new Promise(function (res) { fetchTxMin(function () { paint(); res(true); }); }); }, "腾讯分钟源受阻(指数/成交额自算未返回 · 网络/IP)", function () { return !!S.txOk; }); } catch (eD) {} }
          if (cb) cb(null);
        }
      });
    });
  }
  function parseTx(acc) {
    var dtx = "", pts = {}, cumKeys = {};
    Object.keys(acc).forEach(function (code) {
      var a = acc[code], arr = [], byKey = {};
      if (!dtx || a.date > dtx) dtx = a.date;
      (a.rows || []).forEach(function (r) {
        var p = String(r).split(" ");
        if (p.length < 4) return;
        var mn = txMin(p[0]);
        if (mn >= 570 && mn <= 901) { arr.push([mn, +p[1]]); byKey[p[0]] = +p[3]; } /* 竞价异常行(如925)剔除 */
      });
      if (arr.length) { pts[code] = arr; cumKeys[code] = byKey; }
    });
    /* 全市场每分钟成交额 = 沪000001+深综399106 累计额差分（399001为成分指口径偏小不用） */
    var slots = {}, allK = {}, prev = 0, prevK = "";
    function txAdjacentJL(a, b) { var x = txMin(a), y = txMin(b); return y - x === 1 || (x === 690 && (y === 780 || y === 781)); } /* 午休算相邻交易分钟；普通缺口不算 */
    CFG.tx.amt.forEach(function (x) { Object.keys(cumKeys[x[0]] || {}).forEach(function (k) { allK[k] = 1; }); });
    Object.keys(allK).sort().forEach(function (k) {
      var tot = 0, full = true;
      CFG.tx.amt.forEach(function (x) { var v = (cumKeys[x[0]] || {})[k]; if (v == null) { full = false; return; } tot += v; });
      if (!full) return; /* 午休边界某源缺该分钟→跳过, 不串位 */
      var dv = Math.max(0, tot - prev);
      slots[k] = prevK && !txAdjacentJL(prevK, k) ? null : dv; /* 缺分钟时差值归属未知，不伪造放量/缩量 */
      prev = tot; prevK = k;
    });
    S.tx = { ok: true, date: dtx, today: !!dtx && (dtx.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3") === today()), pts: pts, slots: slots };
    /* 量能基准入库: 完整日曲线幂等入库, 保留 amtBasis+1 天（休市补看上一交易日也能入, 部分曲线>100分钟才收防污染） */
    if (dtx && Object.keys(slots).length > 100) {
      var st = lsGet("jlv2_amt_v1", {}) || {}; st.days = st.days || {};
      var day = {}; Object.keys(slots).forEach(function (k) { if (slots[k] != null && isFinite(slots[k])) day[k] = Math.round(slots[k]); });
      st.days[dtx] = day;
      var dk = Object.keys(st.days).sort();
      for (var q = 0; q < dk.length - (CFG.tx.amtBasis + 1); q++) delete st.days[dk[q]];
      lsSet("jlv2_amt_v1", st);
    }
  }
  /* 指数事件: 1分钟|环比|≥idx1m 或 5分钟净幅≥idx5m → 快拉/快跳水; 同向idxCool分钟内合并(时间滚最新, 幅度取更强) */
  function calcIdxEv(pts, cf) {
    var raw = [], i, byMn = {};
    pts.forEach(function (p) { if (p && isFinite(+p[1]) && +p[1] > 0) byMn[+p[0]] = +p[1]; });
    function sameSession(a, b) { return (a <= 690 && b <= 690) || (a >= 780 && b >= 780); }
    for (i = 0; i < pts.length; i++) {
      var mn = +pts[i][0], cur = byMn[mn], p1 = byMn[mn - 1], p5 = byMn[mn - 5];
      var m1 = p1 > 0 && sameSession(mn - 1, mn) ? (cur - p1) / p1 * 100 : null;
      if (m1 != null && Math.abs(m1) >= cf.idx1m) { raw.push({ start: mn, mn: mn, dir: m1 > 0 ? 1 : -1, m1: m1, m5: null }); continue; }
      var m5 = p5 > 0 && sameSession(mn - 5, mn) ? (cur - p5) / p5 * 100 : null;
      if (m5 != null && Math.abs(m5) >= cf.idx5m) raw.push({ start: mn, mn: mn, dir: m5 > 0 ? 1 : -1, m1: m1, m5: m5 });
    }
    var out = [];
    raw.forEach(function (e) {
      var last = out[out.length - 1];
      if (last && last.dir === e.dir && e.mn - last.mn <= cf.idxCool) {
        last.mn = e.mn;
        if (e.m5 != null && (last.m5 == null || Math.abs(e.m5) > Math.abs(last.m5))) { last.m5 = e.m5; if (e.m1 != null) last.m1 = e.m1; }   /* v28: m5有效m1空时保留已有m1, 不抹成— */
        else if (e.m5 == null && last.m5 == null && Math.abs(e.m1) > Math.abs(last.m1)) last.m1 = e.m1;
      } else out.push(e);
    });
    return out;
  }
  /* 量能事件: amtWin分钟窗合计 vs 历史同期窗均值 → ≥amtUp放量 ≤amtDn缩量; 每类只保最新一条(天然防每分钟刷屏) */
  function calcAmtEv(slots, basis, cf) {
    var ks = Object.keys(slots).sort(), up = null, dn = null, i, j;
    for (i = cf.amtWin - 1; i < ks.length; i++) {
      var sum = 0, bsum = 0, bn = 0;
      var valid = true;
      for (j = i - cf.amtWin + 1; j <= i; j++) { var sv = slots[ks[j]]; if (sv == null || !isFinite(sv) || sv < 0) { valid = false; break; } sum += sv; var b = basis[ks[j]]; if (b != null && b > 0) { bsum += b; bn++; } }
      if (!valid || bn < cf.amtWin || bsum <= 0) continue; /* 当前窗或基准窗不满不判定 */
      var r = sum / bsum;
      if (r >= cf.amtUp) up = { mn: txMin(ks[i]), r: r, amt: sum, avg: bsum };
      else if (r <= cf.amtDn) dn = { mn: txMin(ks[i]), r: r, amt: sum, avg: bsum };
    }
    return { up: up, dn: dn };
  }
  function holdingsMap() {
    var st = lsGet("jinlin_stocks_v2", []), mh = {}, mw = {};
    (Array.isArray(st) ? st : []).forEach(function (h) {
      if (!h || !h.code) return;
      if (+h.qty > 0) mh[String(h.code)] = (h.name || h.code);
      else mw[String(h.code)] = (h.name || h.code);
    });
    return { mh: mh, mw: mw };
  }
  function buildGroups() {
    var cc = lsGet("jinlin_yd_v1", null);
    var evs = [];
    if (cc && cc.date === today() && cc.ev && cc.ev.length) evs = cc.ev.slice(0, 1200); /* jl-1080: 800→1200对齐主模块写入上限——主模块按类型分块append, 800截掉尾部类型(8205/8218/8219/8220/8221/8222恒丢失)=板块异动恒0第二根因 */
    var evSeen = new Set(evs.map(ownYdKeyJL));
    (S.ownYd || []).forEach(function (x) { var k = ownYdKeyJL(x); if (!evSeen.has(k)) { evSeen.add(k); evs.push(x); } });
    if (CFG.yd.exst) evs = evs.filter(function (e) { return e && !/ST/.test(String(e.n || "")); }); /* jl-1078: 剔除ST/*ST(S*ST同名命中)——5%涨跌停口径≠主板, 六组聚合/代表个股/扩散横幅/最新全不掺入; 原始缓存不动, 只滤聚合入口 */
    /* jl-1076: tm实为HHMMSS(如144506=14:45:06), 原闸按HHMM(930~1500)比对=全量误筛——"大盘异动恒0组"自上线即如此的根源。统一换算真实分钟再过滤/分桶(原HHMM直接除以15跨整点还会出9:90伪时刻) */
    var toMin = function (v) { v = +v; return v > 2359 ? Math.floor(v / 10000) * 60 + Math.floor(v % 10000 / 100) : Math.floor(v / 100) * 60 + v % 100; };
    var fromMin = function (m) { return Math.floor(m / 60) * 100 + m % 60; };
    evs.forEach(function (e) { if (e) e.mn = toMin(e.tm); });
    evs = evs.filter(function (e) { return e && e.mn >= 570 && e.mn <= 900; });
    var H = holdingsMap();
    var nm = nowMin(), nReal = hhmm2min(nm); /* 跨小时修正：HHMM→真实分钟差 */
    function hhmm2min(v) { v = +v; return Math.floor(v / 100) * 60 + v % 100; }
    function persist(e) { var d = nReal - hhmm2min(e.tm); return d <= CFG.persistMin ? (d >= 3 ? "已持续" + d + "分" : "待确认") : "已衰竭"; }
    function tags(dir, per) {
      var a = dir > 0 ? '<i class="tg up">影响：偏多</i>' : dir < 0 ? '<i class="tg dn">影响：偏空</i>' : '<i class="tg">影响：中性</i>';
      var b = per === "dead" ? '<i class="tg dead">已衰竭</i>' : per === "live" ? '<i class="tg live">跟进中</i>' : '<i class="tg warn">待确认</i>';
      return a + b;
    }
    var groups = [];
    var banner = ""; /* jl-1077: 个股扩散升级事件的顶部醒目横幅(C组赋值) */
    // A 涨跌停结构
    (function () {
      var zt4 = evs.filter(function (e) { return e.t === 8204 || e.t === 8205 || e.t === 8221 || e.t === 8222; });
      if (!zt4.length) return;
      var _dts = {}; zt4.forEach(function (e) { if (e.t === 8221) _dts[e.c] = 1; });
      S.evDtN = Object.keys(_dts).length; /* jl-1080: 事件流封跌停去重股数——与跌停池家数交叉校验用(口径差异标注) */
      var bk = {};
      zt4.forEach(function (e) { var k = Math.floor(e.mn / 15) * 15; (bk[k] = bk[k] || []).push(e); });
      var keys = Object.keys(bk).sort(function (a, b) { return b - a; }).slice(0, 2);
      var rows = "";
      keys.forEach(function (k) {
        var arr = bk[k], up = arr.filter(function (e) { return e.t === 8204 || e.t === 8202; }).length;
        var zb = arr.filter(function (e) { return e.t === 8205; }).length;
        var dn = arr.filter(function (e) { return e.t === 8221 || e.t === 8222; }).length;
        var ttl = zb >= Math.max(3, up) ? "炸板潮" : dn > up ? "跌停潮" : up >= 3 ? "封板潮" : "涨跌停波动";
        var dir = ttl === "炸板潮" || ttl === "跌停潮" ? -1 : ttl === "封板潮" ? 1 : 0;
        var per = arr.some(function (e) { return nReal - e.mn <= 10; }) ? "live" : "dead";
        var hold = arr.map(function (e) { return H.mh[e.c] ? "●" + esc(H.mh[e.c]) : (H.mw[e.c] ? "○" + esc(H.mw[e.c]) : ""); }).filter(Boolean).slice(0, 2).join(" ");
        rows += '<div class="ev"><span class="tm">' + hhmm(fromMin(+k)) + '</span><span class="tt"><b>' + ttl + ' · ' + arr.length + '只</b><small>封' + up + ' / 炸' + zb + ' / 跌向' + dn + (hold ? '<br><span class="hold">' + hold + '</span>' : '') + '</small></span><span class="tags">' + tags(dir, per) + '</span></div>';
      });
      groups.push({ t: "涨跌停结构", n: zt4.length, html: rows });
    })();
    // B 板块异动（jl-1077 二期: 同板块≥N只·T分钟内触发同类事件→聚合成板块级事件, 复用事件流判定零新源）
    (function () {
      var p = CFG.yd, base = evs.reduce(function (m, e) { return Math.max(m, e.mn); }, 0); /* 基准=最新事件分钟: 休市缓存日不随墙钟误判衰竭 */
      if (!base) return;
      var cls = {};
      evs.forEach(function (e) {
        if (e.mn == null || base - e.mn < 0 || base - e.mn > p.bkWin) return;
        var sy = conOf(e.c) || secOf(e.c) || e.hy; /* jl-1086: 主概念mc优先(任务A2——每票恰一个, 统计唯一归属杜绝一票多板块重复计数) · jl-1080二级映射次之(治"恒0组"根因: hy富化常败) · 事件流hy兜底(东财口径) */
        if (!sy || sy === "其他") return; /* 未映射不参簇——防伪板块事件 */
        var k = sy + "|" + e.t, c = cls[k] || (cls[k] = { hy: sy, t: +e.t, mp: {}, list: [] });
        if (!c.mp[e.c]) { c.mp[e.c] = 1; c.list.push(e); } /* 同股同类只计一只 */
      });
      var top = Object.keys(cls).map(function (k) { return cls[k]; }).filter(function (c) { return c.list.length >= p.bkN; });
      top.forEach(function (c) { c.list.sort(function (a, b) { return b.mn - a.mn; }); c.at = c.list[0].mn; });
      top.sort(function (a, b) { return b.at - a.at || b.list.length - a.list.length; });
      var rows = "", live = 0;
      top.slice(0, 3).forEach(function (c) {
        var dir = YD_DIR[c.t] || 0, per = base - c.at <= 10 ? "live" : (base - c.at <= CFG.persistMin ? "warn" : "dead");
        if (per !== "dead") live++;
        var hold = c.list.map(function (e) { return H.mh[e.c] ? "●" + esc(H.mh[e.c]) : (H.mw[e.c] ? "○" + esc(H.mw[e.c]) : ""); }).filter(Boolean).slice(0, 2).join(" ");
        rows += '<div class="ev"><span class="tm">' + hhmm(fromMin(c.at)) + '</span><span class="tt"><b>' + esc(c.hy) + ' · ' + (YD_NAME[c.t] || c.t) + ' ' + c.list.length + '只</b><small>代表 ' + c.list.slice(0, 3).map(function (e) { return esc(e.n); }).join(" · ") + (hold ? '<br><span class="hold">' + hold + '</span>' : '') + '</small></span><span class="tags">' + tags(dir, per) + '</span></div>';
      });
      if (rows) groups.push({ t: "板块异动", n: live, html: rows }); /* 右侧计数=进行中(未衰竭)板块事件数 */
      try { if (window.__JLEVLOG__) window.__JLEVLOG__({ k: "bk", day: today(), base: base, evs: evs, top: top.map(function (c) { return { hy: c.hy, t: c.t, nm: YD_NAME[c.t] || String(c.t), n: c.list.length, at: c.at, per: base - c.at <= 10 ? "live" : (base - c.at <= CFG.persistMin ? "warn" : "dead"), codes: c.list.map(function (e) { return e.c; }) }; }) }); } catch (eL) {} /* jl-1086: 任务B事件日志器被动tap(纯观察者: per=上方渲染行同式同CFG, 结构化输出喂jl_event_log.js; 失败静默不影响展示) */
    })();
    // C 个股扩散（jl-1077 二期: 同类事件T分钟内扩散至≥M只不同股票→升级扩散事件, 卡片顶部醒目横幅; 15分钟环比降为辅助行）
    (function () {
      var p = CFG.yd, base = evs.reduce(function (m, e) { return Math.max(m, e.mn); }, 0);
      if (!base) return;
      var w = {};
      evs.forEach(function (e) {
        if (base - e.mn < 0 || base - e.mn > p.spWin) return;
        var c = w[e.t] || (w[e.t] = { t: +e.t, mp: {}, list: [] });
        if (!c.mp[e.c]) { c.mp[e.c] = 1; c.list.push(e); } /* 不同股票去重计数 */
      });
      var sp = Object.keys(w).map(function (k) { return w[k]; }).filter(function (c) { return c.list.length >= p.spM; });
      sp.forEach(function (c) { c.list.sort(function (a, b) { return b.mn - a.mn; }); c.at = c.list[0].mn; });
      sp.sort(function (a, b) { return b.list.length - a.list.length; });
      var rows = "", live = 0;
      sp.slice(0, 3).forEach(function (c, i) {
        var dir = YD_DIR[c.t] || 0, per = base - c.at <= 10 ? "live" : (base - c.at <= CFG.persistMin ? "warn" : "dead");
        if (per !== "dead") live++;
        var hold = c.list.map(function (e) { return H.mh[e.c] ? "●" + esc(H.mh[e.c]) : (H.mw[e.c] ? "○" + esc(H.mw[e.c]) : ""); }).filter(Boolean).slice(0, 2).join(" ");
        rows += '<div class="ev"><span class="tm">' + hhmm(fromMin(c.at)) + '</span><span class="tt"><b>' + (YD_NAME[c.t] || c.t) + '扩散 · ' + c.list.length + '只</b><small>近' + p.spWin + '分钟 · 代表 ' + c.list.slice(0, 3).map(function (e) { return esc(e.n); }).join(" · ") + (hold ? '<br><span class="hold">' + hold + '</span>' : '') + '</small></span><span class="tags">' + tags(dir, per) + '</span></div>';
        if (i === 0 && per !== "dead") { /* 顶部醒目横幅: 偏空红系/偏多金系, 跟进中/待确认 */
          banner = '<div class="grp" style="margin:3px 0;border:1px solid ' + (dir < 0 ? "#ff5459" : "#ffd21f") + '55;background:' + (dir < 0 ? "rgba(255,84,89,.10)" : "rgba(255,210,31,.08)") + ';border-radius:10px;padding:7px 9px;font-size:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<b style="font-size:10.5px;color:#fff;font-weight:650;text-shadow:0 1px 2px rgba(0,0,0,.35)">⚠ ' + (YD_NAME[c.t] || "异动") + '扩散 · ' + c.list.length + '只</b>' +
            '<small style="color:rgba(255,255,255,.86);font-size:8.5px">近' + p.spWin + '分钟 ≥' + p.spM + '只 · 影响' + (dir > 0 ? "偏多" : dir < 0 ? "偏空" : "中性") + ' · ' + (per === "live" ? "跟进中" : "待确认") + '</small></div>';
        }
      });
      var w15 = Math.floor(base / 15) * 15, upN = {};
      evs.forEach(function (e) { if (YD_UP[e.t] && Math.floor(e.mn / 15) * 15 === w15) upN[e.c] = 1; });
      var cur = Object.keys(upN).length;
      if (rows) groups.push({ t: "个股扩散", n: live, html: rows }); /* jl-1207: 撤参数说明行(本15分钟上涨类·N/T/M·CFG.yd), 用户定: 计算口径不上卡面 */
      try { if (window.__JLEVLOG__) window.__JLEVLOG__({ k: "sp", day: today(), base: base, evs: evs, sp: sp.map(function (c) { return { t: c.t, nm: YD_NAME[c.t] || String(c.t), n: c.list.length, at: c.at, per: base - c.at <= 10 ? "live" : (base - c.at <= CFG.persistMin ? "warn" : "dead"), codes: c.list.map(function (e) { return e.c; }) }; }) }); } catch (eL) {} /* jl-1086: 任务B事件日志器被动tap(C组=现有"≥M只升级"事件, 升级类日志唯一来源; per=上方渲染行同式; 失败静默) */
    })();
    // D 风险事件
    (function () {
      var rk = evs.filter(function (e) { return e.t === 8218 || e.t === 8219 || e.t === 8220 || e.t === 8221; });
      if (!rk.length) return;
      var bk = {};
      rk.forEach(function (e) { var k = Math.floor(e.mn / 15) * 15; (bk[k] = bk[k] || []).push(e); });
      var keys = Object.keys(bk).sort(function (a, b) { return b - a; }).slice(0, 2);
      var rows = "";
      keys.forEach(function (k) {
        var arr = bk[k];
        var jp = arr.filter(function (e) { return e.t === 8219; }).length, js = arr.filter(function (e) { return e.t === 8218; }).length;
        var per = nReal - +k <= 10 ? "live" : "dead";
        var hold = arr.map(function (e) { return H.mh[e.c] ? "●" + esc(H.mh[e.c]) : ""; }).filter(Boolean).slice(0, 2).join(" ");
        rows += '<div class="ev"><span class="tm">' + hhmm(fromMin(+k)) + '</span><span class="tt"><b>风险事件聚集 · ' + arr.length + '只</b><small>高台跳水' + jp + ' · 加速下跌' + js + ' · 大笔卖出' + (arr.length - jp - js) + (hold ? '<br><span class="hold">' + hold + '</span>' : '') + '</small></span><span class="tags">' + tags(-1, per) + '</span></div>';
      });
      groups.push({ t: "风险事件", n: rk.length, html: rows });
    })();
    // E 指数异动 + F 成交额异动（jl-1077 二期: 腾讯分钟源自算; 休市date≠今日→冻结行, 通道死→降级卡, 均不报错）
    (function () {
      var tx = S.tx;
      if (!tx || !tx.ok) { groups.push({ t: "指数异动", n: 0, html: dgText("jlv2:tx", "腾讯分钟源未到 · 稍后自动重试") }); return; }
      if (!tx.today) { /* 休市/未开盘: 冻结显示, 不随墙钟产新事件 */
        S.idxEvLast = [];
        var mmdd = tx.date ? tx.date.slice(4, 6) + "-" + tx.date.slice(6, 8) : "";
        groups.push({ t: "指数异动", n: 0, html: '<div class="g2">休市冻结 · 分钟数据停在 ' + mmdd + '（不报错 · 开盘自动恢复）</div>' });
        groups.push({ t: "成交额异动", n: 0, html: '<div class="g2">休市冻结 · 量能基准 ' + mmdd + '</div>' });
        return;
      }
      var cf = CFG.tx, rowsI = "", nI = 0;
      S.idxEvLast = []; /* jl-gate: 结构化存每指数最近一条异动, 供首页买入闸读 */
      cf.idx.forEach(function (ix) {
        var pts = tx.pts[ix[0]];
        if (!pts || pts.length < 2) return;
        var evs2 = calcIdxEv(pts, cf), last = evs2[evs2.length - 1]; /* 每指数只显示最近一条 */
        if (!last) return;
        var end = pts[pts.length - 1][0]; /* 数据尾=状态基准, 非墙钟 */
        var per = end - last.mn <= 10 ? "live" : (end - last.mn <= CFG.persistMin ? "warn" : "dead");
        if (per !== "dead") nI++;
        S.idxEvLast.push({ name: ix[1], dir: last.dir, ago: end - last.mn, m1: last.m1, m5: last.m5, per: per });
        var m1n = last.m1 != null && isFinite(last.m1), m5n = last.m5 != null && isFinite(last.m5);   /* v27: 缺分钟不崩(TypeError 裸 toFixed), 空值显"—" */
        var amp = m5n ? "5分钟" + (last.m5 >= 0 ? "+" : "") + last.m5.toFixed(2) + "%" : (m1n ? "1分钟" + (last.m1 >= 0 ? "+" : "") + last.m1.toFixed(2) + "%" : "分钟 —");
        var sub = "自 " + hhmm(fromMin(last.start)) + " 起" + (m5n ? " · 近1分钟" + (m1n ? (last.m1 >= 0 ? "+" : "") + last.m1.toFixed(2) + "%" : "—") : "") + " · 1分" + cf.idx1m + "%/5分" + cf.idx5m + "%触发";
        rowsI += '<div class="ev"><span class="tm">' + hhmm(fromMin(last.mn)) + '</span><span class="tt"><b>' + ix[1] + (last.dir > 0 ? " 快拉" : " 快跳水") + ' · ' + amp + '</b><small>' + sub + '</small></span><span class="tags">' + tags(last.dir, per) + '</span></div>';
      });
      if (rowsI) groups.push({ t: "指数异动", n: nI, html: rowsI });
      /* F 成交额: 基准=历史同期分钟均值(数据日除外, ≤amtBasis天) */
      var st = lsGet("jlv2_amt_v1", null), days = st && st.days ? st.days : {};
      var bd = Object.keys(days).filter(function (d) { return d !== tx.date; }).sort().slice(-cf.amtBasis);
      if (!bd.length) { groups.push({ t: "成交额异动", n: 0, html: '<div class="g2">量能基准积累中 · 已入 ' + Object.keys(days).length + ' 日（需历史交易日分钟曲线做同期均值）</div>' }); return; }
      var basis = {};
      bd.forEach(function (d) { Object.keys(days[d]).forEach(function (k) { (basis[k] = basis[k] || []).push(days[d][k]); }); });
      Object.keys(basis).forEach(function (k) { var a = basis[k]; basis[k] = a.reduce(function (x, y) { return x + y; }, 0) / a.length; });
      var ra = calcAmtEv(tx.slots, basis, cf), rowsA = "", nA = 0;
      var ks = Object.keys(tx.slots).sort(), endA = ks.length ? txMin(ks[ks.length - 1]) : 0;
      [[ra.up, "全市场放量", 1], [ra.dn, "全市场缩量", 0]].forEach(function (it) { /* 缩量=中性 */
        var e = it[0];
        if (!e) return;
        var per = endA - e.mn <= 10 ? "live" : (endA - e.mn <= CFG.persistMin ? "warn" : "dead");
        if (per !== "dead") nA++;
        rowsA += '<div class="ev"><span class="tm">' + hhmm(fromMin(e.mn)) + '</span><span class="tt"><b>' + it[1] + ' · 同期' + e.r.toFixed(1) + '倍</b><small>近' + cf.amtWin + '分钟 ' + (e.amt / 1e8).toFixed(0) + '亿 vs 均值' + (e.avg / 1e8).toFixed(0) + '亿 · 基准' + bd.length + '日 · ≥' + cf.amtUp + '倍放量/≤' + cf.amtDn + '倍缩量</small></span><span class="tags">' + tags(it[2], per) + '</span></div>';
      });
      if (rowsA) groups.push({ t: "成交额异动", n: nA, html: rowsA });
      else groups.push({ t: "成交额异动", n: 0, html: '<div class="g2">量能平稳 · 近' + cf.amtWin + '分钟在同期均值' + cf.amtDn + '~' + cf.amtUp + '倍区间内</div>' });
    })();
    var latest = evs.length ? hhmm(fromMin(evs[0].mn)) + " " + esc(evs[0].n) + " " + (YD_NAME[evs[0].t] || evs[0].t) : "";
    S.grp = { groups: groups, count: groups.reduce(function (a, g) { return a + g.n; }, 0), latest: latest, banner: banner };
  }

  /* ---------- 派生：温度状态机 / 结构判断 ---------- */
  function deriveState() {
    var sn = S.snap, po = S.pool, pr = S.prem;
    if (!sn) return null;
    var zt = po && po.zt ? po.zt.n : null, lb = po && po.zt ? po.zt.lb : null;
    var zb = po && po.zb ? po.zb.n : null, dt = po && po.dt ? po.dt.n : null;
    var zbr = (zb != null && zt != null && (zt + zb) > 0) ? Math.round(zb / (zt + zb) * 100) : null;
    var prem = pr ? pr.avg : null;
    /* 温度修: 开盘前/池子未出时涨停=跌停=炸板=0, 原式 0>=0×2 判"跌停≥涨停×2"成立、空池最高连板0判"≤2板"成立→盘前误报冷点; 三池全空=未知, 比值腿要求涨停+跌停≥minN */
    var poolEmpty = !(zt || zb || dt);
    var r1 = dt != null && zt != null && !poolEmpty ? (dt >= CFG.ice.dtBig || (dt + zt >= CFG.ice.minN && dt >= zt * 2)) : null;
    var r2 = zbr != null ? (zbr >= CFG.ice.zbRate) : null;
    var r3 = lb != null && !poolEmpty ? (lb <= CFG.ice.lb) : null;
    var r4 = prem != null ? (prem <= CFG.ice.prem) : null;
    var met = [r1, r2, r3, r4].filter(function (x) { return x === true; }).length;
    var known = [r1, r2, r3, r4].filter(function (x) { return x != null; }).length;
    var state;
    if (zt != null && zt >= CFG.hot.zt && lb != null && lb >= CFG.hot.lb && prem != null && prem >= CFG.hot.prem) state = "高潮";
    else if (known >= 3 && met >= 3) state = "冰点";
    else if (sn.t <= CFG.coldT || (known >= 2 && met >= 2)) state = "冷点";
    else state = "正常";
    // 写入日史（供 冰点后第N天 / Δ温度）——温度修: 只在数据交易日=今天时写(周末/节假日/盘前数据属上一交易日, 而池子按今天日期取=空, 写进去会把上一交易日的状态冲掉)
    if (sn.td && sn.td === today()) {
      var h = lsGet("jlv2_temp_hist_v1", {}), y0 = h[sn.td] || {};
      h[sn.td] = { t: sn.t, zt: zt, dt: dt, zbr: zbr, state: state, amt: y0.amt };
      var ks = Object.keys(h).sort(); if (ks.length > 90) ks.slice(0, ks.length - 90).forEach(function (k) { delete h[k]; });
      lsSet("jlv2_temp_hist_v1", h); S.hist = h;
    }
    var _d925 = new Date().getDay(); if (_d925 >= 1 && _d925 <= 5 && nowMin() < 925 && state === "冷点") state = "竞价"; /* q1-r2·竞价行(v269): 9:25前池空+温度取盘前采样→冷点是假信号; 仅显示层改"竞价", 日史已在上方按原状态写入, 状态机/公式/阈值零触碰 */
    return { zt: zt, lb: lb, zb: zb, dt: dt, zbr: zbr, prem: prem, r: [r1, r2, r3, r4], met: met, state: state };
  }
  function iceDaysAgo(st) {
    var ks = Object.keys(S.hist).sort(), cd = curTd();
    var n = 0;
    for (var i = ks.length - 1; i >= 0; i--) {
      if (ks[i] >= cd) continue;
      if (S.hist[ks[i]].state === "冰点") return n + 1;
      n++;
      if (n > 5) break;
    }
    return -1;
  }
  function deriveStruct() {
    if (!S.idx || !S.snap) return null;
    var p300 = null, psh = null, pcy = null;
    S.idx.forEach(function (x) { if (x.secid === "1.000300") p300 = x.pct; if (x.secid === "1.000001") psh = x.pct; if (x.secid === "0.399006") pcy = x.pct; });
    if (p300 == null || !S.snap.up) return null;
    var upR = S.snap.up / Math.max(1, S.snap.up + S.snap.down) * 100;
    var v;
    /* 阈值：涨跌比偏离带 40~55；300 涨跌分界 0.25%（0.3 实测漏判 +0.29 类弱托底日） */
    if (upR < 40 && p300 >= 0.25) v = 1;
    else if (upR < 40 && p300 <= -0.25) v = 3;
    else if (upR >= 55 && p300 >= 0.2) v = 0;
    else if (upR >= 55 && p300 <= -0.2) v = 2;
    else v = 4;
    return { v: v, p300: p300, psh: psh, pcy: pcy, upR: upR };
  }

  /* ---------- 渲染 ---------- */
  var ROOT = null;
  function ensureRoot() {
    if (!ROOT) ROOT = $("jlv2root");
    if (!ROOT) { ROOT = document.createElement("div"); ROOT.id = "jlv2root"; document.body.appendChild(ROOT); }
    return ROOT;
  }
  function statePill(st) { return st === "冰点" ? "zpill ice" : st === "高潮" ? "zpill hot" : "zpill"; }
  function tColJL(t) { /* jl-B2: 温度数值温区四色——冰蓝(冷侧<45)→灰(平45-54)→暖金(温热55-79)→橙红(沸≥80), 界对齐v1温区 */
    if (t == null) return "rgba(255,255,255,.85)";
    return t < 45 ? "#5ad0ff" : t < 55 ? "#b8c2c8" : t < 80 ? "#ffd21f" : "#ff5459";
  }
  function sColJL(st) { /* jl-B2: 状态标签四色(状态机语义)——冰点/冷点=冰蓝, 正常=灰, 高潮=橙红 */
    if (!st) return "#FFFFFF";
    return st.state === "冰点" || st.state === "冷点" ? "#5ad0ff" : st.state === "高潮" ? "#ff5459" : "#FFFFFF";
  }
  /* 温度量化 temp-q1(q1-r2修订): 分位P=当日温度在近20个交易日温度史(jlv2_temp_hist_v1, 排除当日)中的百分位——口径注明: 史内各日只存末次采样(≈收盘温度), 盘中读数为跨时段对比(早盘分位系统性偏低), 卡面标签已标"收盘"; 直读localStorage与v1卡同源同刻, 样本≥8才显示; Δ30分=盘中动量(读主模块序列 jinlin_mtemp_series_v1, 与v1卡同一个数, 取距当前25~45分钟的样本); 显示层, 公式/状态机/抓取链零触碰 */
  function tempPctJL(t) {
    try {
      var h = lsGet("jlv2_temp_hist_v1", {}), d0 = today(), ks = Object.keys(h).filter(function (k) { return k < d0; }).sort().slice(-20);
      if (ks.length < 8 || t == null) return null;
      return Math.round(ks.filter(function (k) { return h[k].t <= t; }).length / ks.length * 100);
    } catch (e) { return null; }
  }
  function mom30JL(sn) {
    try {
      var se = JSON.parse(localStorage.getItem("jinlin_mtemp_series_v1") || "null");
      if (!se || se.td !== sn.td || !/^\d{2}:\d{2}$/.test(sn.at || "")) return null;
      var s = se.s || [], f = function (h) { return +h.slice(0, 2) * 60 + +h.slice(3, 5); }, nm = f(sn.at);
      for (var i = s.length - 1; i >= 0; i--) { var g = nm - f(s[i][0]); if (g >= 25) return g <= 45 ? sn.t - s[i][1] : null; }
      return null;
    } catch (e) { return null; }
  }
  /* jl-1080: 热点板块持续——离线板块映射聚合主模块温度逐股涨跌(jinlin_mtemp_v1.data.rows, 增强通道顺手持久化) → 行业涨幅榜首
     板块上涨占比+平均涨幅; 样本<8不参榜(防小板块霸榜); 连日数独立键jlv2_hotoff_v1(与在线jlv2_hot_v1互不污染); 无数据=映射未覆盖 */
  function calcHotSector() {
    var rows = null;
    try { var mc = lsGet("jinlin_mtemp_v1", null); rows = mc && mc.data && mc.data.rows; } catch (e) { rows = null; } /* lsGet已parse, 勿再JSON.parse */
    if (!rows || !rows.length) return null;
    var agg = {};
    for (var i = 0; i < rows.length; i++) {
      var hy = SEC_MAP[rows[i][0]];
      if (!hy) continue;
      var o = agg[hy] || (agg[hy] = { n: 0, up: 0, s: 0 }), p = +rows[i][1] || 0;
      o.n++; if (p > 0) o.up++; o.s += p;
    }
    var best = null;
    Object.keys(agg).forEach(function (k) {
      var o = agg[k];
      if (o.n < 8) return;
      var a = o.s / o.n;
      if (!best || a > best.avg) best = { name: k, avg: a, upR: o.up / o.n, n: o.n };
    });
    if (!best) return null;
    var h = lsGet("jlv2_hotoff_v1", {});
    if (h.name === best.name && h.date === today()) best.streak = h.streak || 1;
    else {
      best.streak = (h.date === yesterdayStr() && h.name === best.name) ? (h.streak || 1) + 1 : 1;
      lsSet("jlv2_hotoff_v1", { date: today(), name: best.name, streak: best.streak });
    }
    return best;
  }
  /* jl-1080: 跌停明细弹层——温度卡"跌停"数字可点开; 与涨跌停结构组"封跌停"事件流计数交叉校验, 不一致以跌停池为准并标注口径差异 */
  function dtDetailHtml(dtr) {
    var rs = dtr.rows.slice(0, 30).map(function (r) {
      return '<div class="ev"><span class="tt"><b>' + esc(r.n) + '</b><small>' + r.c + " · " + esc(conOf(r.c) || secOf(r.c) || "未映射") + (r.days > 1 ? " · 连" + r.days + "天" : "") + '</small></span><span class="mono dn">' + r.zdp.toFixed(2) + '%</span></div>';
    }).join("");
    var diff = S.evDtN != null && S.evDtN !== dtr.n ? ' · <span class="dn">⚠口径差异 事件流' + S.evDtN + '家</span>' : "";
    return '<div style="margin:6px 0 2px;padding:7px 9px;border:1px solid #81e6d92e;border-radius:8px;background:rgba(255,255,255,.04)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b style="font-size:10px">当日跌停明细 · ' + dtr.n + '家</b><span style="font-size:12px;color:#FFFFFF">跌停池为准' + diff + '</span></div>' + rs + '<div class="g2" style="margin-top:4px">按封单额降序 · 剔除ST · 跌幅为现价对昨收</div></div>';
  }
  window.__JLDtDetailJL = function () { S.dtOpen = !S.dtOpen; paint(); };
  function renderTemp() {
    var st = deriveState(), sn = S.snap;
    var yk = Object.keys(S.hist).filter(function (k) { return k < curTd(); }).sort().pop(); /* 温度修: 以数据交易日为"今天"+排序后取上一条 */
    var yv = yk ? S.hist[yk] : null;
    var dt2 = sn && yv && yv.t != null ? sn.t - yv.t : null; /* jl-1084: 补sn判空——跨零点重载snap按日期闸不恢复(null)+温度史留昨日条目(有t)→原式对null取.t抛TypeError→paint死→boot()首句崩→9个抓取全不调度→三卡永久消失(休市无mktLive轮询自愈); 判空后走699行既有"采样中…"降级路径 */
    var head = '<b>市场温度 · v2</b><small>采样 ' + (sn ? (sn.td && sn.td !== today() ? sn.td.slice(5) + " " : "") + sn.at : "—") + ' · 东财沪深快照 · 自建通道</small>'; /* 温度修: 数据不属今天(周末/盘前)时带日期, 免把上一交易日看成今天 */
    if (!sn) { return { head: head, sum: '<span class="jsum">采样中… 点标题展开</span>', body: "" }; }
    var zbr = st ? st.zbr : null;
    var sumParts = [];
    var zc = tColJL(sn.t), sc = sColJL(st); /* jl-B2: 温度数字=温区色, 状态标签=状态机色 */
    sumParts.push('<span class="mono" style="color:' + zc + ';font-weight:700">' + sn.t + '</span> ' + (st && st.state !== "正常" ? '<span class="' + statePill(st.state) + '" style="font-size:12px;padding:1px 7px;color:' + sc + ';border-color:' + sc + '">' + st.state + '</span>' : '<span class="mu" style="color:' + sc + '">平</span>'));
    if (dt2 != null && dt2 !== 0) sumParts.push('<span class="' + (dt2 > 0 ? "up" : "dn") + ' mono">' + (dt2 > 0 ? "▲" : "▼") + Math.abs(dt2) + '</span>');
    var tqP = sn.td && sn.td === today() ? tempPctJL(sn.t) : null, tqM = mom30JL(sn); /* 温度审查q1-r2: P显示加"数据属今天"闸(与v1对齐, 陈旧数据两卡同隐)+20日收盘分位+Δ30分动量 */
    if (tqP != null) sumParts.push('<span class="mono">P' + tqP + '·20日收盘</span>');
    if (tqM != null) sumParts.push('<span class="' + (tqM > 0 ? "up" : "dn") + ' mono">30分' + (tqM > 0 ? "+" : "") + tqM + '</span>');
    if (st && st.zt != null) sumParts.push('<span class="mono">涨停' + st.zt + '/跌停' + (st.dt == null ? "—" : st.dt) + '</span>');
    if (zbr != null) sumParts.push('<span class="mono">炸板' + zbr + '%</span>');
    var alertDot = st && (st.state === "冰点" || st.state === "高潮") ? '<span class="dot" style="color:#ff5459"></span>' : (st && st.state === "冷点" ? '<span class="dot" style="color:#ffd21f"></span>' : "");
    /* jl-B2: 7档位分档高亮——当前档白亮加粗+微光晕, 其余档调暗至40%透明度; 边界对齐v1温区(80/65/55/45/35/20) */
    var LV7 = ["100 沸", "热", "温", "50 平", "冷", "过冷", "0 冰"];
    var lv = sn.t == null ? -1 : sn.t >= 80 ? 0 : sn.t >= 65 ? 1 : sn.t >= 55 ? 2 : sn.t >= 45 ? 3 : sn.t >= 35 ? 4 : sn.t >= 20 ? 5 : 6;
    var scale = '<div class="row" style="border-bottom:none;gap:0;display:flex;justify-content:space-between;font-size:12px">' + LV7.map(function (s, i) {
      return '<span style="' + (i === lv ? "color:#fff;font-weight:700;text-shadow:0 0 6px rgba(255,255,255,.5)" : "color:#FFFFFF;font-weight:600;opacity:.9") + '">' + s + '</span>';
    }).join("") + '</div>';
    function tile(lb, val, cls, sub) { return '<div class="ft"><span>' + lb + '</span><b class="' + cls + '">' + val + '</b><small>' + sub + '</small></div>'; }
    var upR = Math.round(sn.up / Math.max(1, sn.up + sn.down) * 100);
    var yzbr = yv && yv.zbr != null ? yv.zbr : null;
    var hotSec = calcHotSector(); /* jl-1080: 离线板块映射聚合→行业涨幅榜首 */
    var dtr = S.pool && S.pool.dt && S.pool.dt.rows && S.pool.dt.rows.length ? S.pool.dt : null;
    var dtDiff = dtr && S.evDtN != null && S.evDtN !== dtr.n ? " · ⚠口径差" : "";
    var topLb = S.pool && S.pool.zt && S.pool.zt.top ? S.pool.zt.top : null; /* jl-1121: v12前旧池缓存无top→自然降级原样 */
    var lbNm = topLb && topLb.nm ? esc(String(topLb.nm).slice(0, 5) + (String(topLb.nm).length > 5 ? "…" : "")) : "";
    var lbTh = topLb ? (conOf(topLb.c) || secOf(topLb.c) || String(topLb.hy || "").replace(/ⅠⅡⅢ+$/, "") || "") : ""; /* jl-1121: 题材=主概念mc优先→二级行业→池hybk兜底 */
    var zbn = st ? st.zb : null, ztn = st ? st.zt : null; /* jl-1121: 炸板/涨停池家数(deriveState现成, 炸板率口径=炸板/(涨停+炸板)) */
    var grid =
      tile("上涨占比", upR + "%", upR >= 55 ? "up" : upR <= 45 ? "dn" : "mu", esc(sn.up) + "/" + esc(sn.down) + " 家") +
      tile("涨停数量", st && st.zt != null ? st.zt : "—", (st && st.zt != null && st.zt >= 60) ? "up" : (st && st.zt != null && st.zt <= 25) ? "dn" : "mu", "涨停池口径") +
      (dtr
        ? '<div class="ft" role="button" tabindex="0" style="cursor:pointer" onclick="__JLDtDetailJL()" title="点击展开/收起当日跌停明细"><span>跌停数量</span><b class="' + ((st && st.dt != null && st.dt >= 40) ? "dn" : "mu") + '">' + (st && st.dt != null ? st.dt : "—") + '</b><small>跌停池 · 点看明细' + dtDiff + '</small></div>'
        : tile("跌停数量", st && st.dt != null ? st.dt : "—", (st && st.dt != null && st.dt >= 40) ? "dn" : "mu", "跌停池 · 本模块自建")) +
      tile("炸板率", zbr != null ? zbr + "%" : "—", zbr != null && zbr >= 40 ? "dn" : "mu", zbn != null && ztn != null ? "炸板" + zbn + "/涨停" + ztn : "盘中暂态 · 收盘定版") +
      tile("最高连板", st && st.lb != null ? st.lb + "板" : "—", (st && st.lb != null && st.lb >= 6) ? "up" : (st && st.lb != null && st.lb <= 2) ? "dn" : "mu", lbNm ? lbNm + (lbTh ? " · " + esc(lbTh) : "") : "涨停池口径") +
      tile("昨涨停溢价", st && st.prem != null ? pct(st.prem) : "—", (st && st.prem != null && st.prem >= 3) ? "up" : (st && st.prem != null && st.prem <= -1) ? "dn" : "mu", S.prem && S.prem.pool && S.prem.sess ? S.prem.pool.slice(4, 6) + "-" + S.prem.pool.slice(6) + "涨停→" + S.prem.sess.slice(4, 6) + "-" + S.prem.sess.slice(6) : "T-1 · 强势股次日") +
      tile("成交额变化", amtDiffHtml(), amtDiffCls(), amtDiffSub()) + /* jl-1076 */
      tile("ATR14/价", S.atr && S.atr.vol != null ? S.atr.vol.toFixed(2) + "%" : "—", "mu", "上证") +
      tile("热点板块持续", hotSec ? hotSec.streak + "天" : (S.hot ? S.hot.streak + "天" : "板块映射未覆盖"), hotSec ? (hotSec.avg > 0 ? "up" : "dn") : "mu", hotSec ? esc(hotSec.name) + " · 均" + (hotSec.avg >= 0 ? "+" : "") + hotSec.avg.toFixed(1) + "%" : (S.hot ? esc(S.hot.name) + " · 行业涨幅榜首" : "离线板块映射聚合")); /* jl-1080 · jl-1121: 板块名上副行, 持续天数上值行 */
    var rules = "";
    if (st) {
      var rtxt = [
        ["跌停≥" + CFG.ice.dtBig + "家 或 跌停:涨停≥2:1", st.dt != null && st.zt != null ? st.dt + "家:" + st.zt + "家" : "缺数"], /* 1208 用户: 措辞专业化 */
        ["炸板率≥" + CFG.ice.zbRate + "%", zbr != null ? zbr + "%（炸板/涨停+炸板）" : "缺数"],
        ["最高连板≤" + CFG.ice.lb + "板", st.lb != null ? st.lb + "板" : "缺数"],
        ["昨涨停股今均溢价≤" + CFG.ice.prem + "%", st.prem != null ? pct(st.prem) : "缺数"]
      ];
      rules = rtxt.map(function (r, i) {
        var v = st.r[i];
        return '<div class="rule"><span class="rst ' + (v === true ? "ok" : v === false ? "no" : "no") + '">' + (v === true ? "✓" : v === false ? "✗" : "?") + '</span><span class="rl">' + r[0] + '<small>当前 ' + r[1] + '</small></span></div>';
      }).join("");
      rules += '<div class="row" style="border-bottom:none"><span>判定 <b class="mono">' + st.met + '/' + st.r.filter(function (x) { return x != null; }).length + '</b> 达标</span><span class="' + (st.state === "冰点" ? "hl" : "mu") + '">→ ' + st.state + (st.state === "冷点" ? "（未触发冰点）" : "") + '</span></div>';
    }
    var scn = "";
    if (st) {
      var iceD = iceDaysAgo(st.state);
      var items = [
        [st.state === "冰点", "冰点当日", "风险释放接近极端 · 次日重点观察止跌与强势股修复"],
        [st.state !== "冰点" && iceD === 1, "冰点后第1天", "观察是否止跌、强势股是否修复"], /* 温度修: 原条件要求今天也是冰点→冰点后的修复日永远不提示 */
        [st.state !== "冰点" && iceD >= 2, "冰点后第" + iceD + "天", "确认修复是否扩散"],
        [st.state === "冷点", "冷点阶段", "减少追高 · 优先关注低位启动"],
        [dt2 != null && dt2 >= CFG.bounce.dtJump && (st.zbr != null && yzbr != null && st.zbr >= CFG.bounce.zbFail), "温度快升 + 涨停扩散失败", "警惕冲高回落"]
      ].filter(function (x) { return x[0]; });
      if (!items.length) items = [[true, "状态正常", "无特别提示 · 按计划执行"]];
      scn = items.map(function (x) { return '<div class="scn on"><b>' + x[1] + '</b>' + x[2] + '</div>'; }).join("");
    }
    /* 11-09 用户定版: 温度=半圆表盘(指针今天/小圈昨天) + 一行一个因子(左数右白话) + 今天主线(点了直接到板块强度推荐卡) */
    var tc = function (cls) { return cls === "up" ? "#ff5459" : cls === "dn" ? "#1fdc93" : "#fff"; };
    var ang = function (v) { var a = Math.PI * (1 - Math.max(0, Math.min(100, v)) / 100); return [75 + 63 * Math.cos(a), 82 - 63 * Math.sin(a)]; };
    var pN = ang(sn.t), pY = yv && yv.t != null ? ang(yv.t) : null, pNi = [75 + (pN[0] - 75) * 0.82, 82 + (pN[1] - 82) * 0.82];
    var gauge = '<svg width="150" height="92" viewBox="0 0 150 92" style="flex:0 0 auto"><defs><linearGradient id="jlT2g" x1="0" x2="1"><stop offset="0" stop-color="#4fc3ff"/><stop offset=".5" stop-color="#ffe14d"/><stop offset="1" stop-color="#ff5459"/></linearGradient></defs>' +
      '<path d="M12 82 A63 63 0 0 1 138 82" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M12 82 A63 63 0 0 1 138 82" fill="none" stroke="url(#jlT2g)" stroke-width="11" stroke-linecap="round" stroke-dasharray="198" stroke-dashoffset="' + (198 * (1 - Math.max(0, Math.min(100, sn.t)) / 100)).toFixed(1) + '"/>' +
      (pY ? '<circle cx="' + pY[0].toFixed(1) + '" cy="' + pY[1].toFixed(1) + '" r="4" fill="none" stroke="#fff" stroke-width="1.3"/>' : "") +
      '<line x1="75" y1="82" x2="' + pNi[0].toFixed(1) + '" y2="' + pNi[1].toFixed(1) + '" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="75" cy="82" r="5" fill="#fff"/>' +
      '<text x="2" y="91" font-size="9" fill="#fff">冰</text><text x="139" y="91" font-size="9" fill="#fff">沸</text></svg>';
    var stTxt = st ? (st.state === "正常" ? "平 · 正常" : st.state) : "—";
    var top = '<div class="t2g">' + gauge + '<div><div class="t2n" style="color:' + zc + '">' + sn.t + '</div><div class="t2s"><span class="t2p" style="color:' + sc + '">' + stTxt + '</span></div>' +
      '<div class="t2s">' + (dt2 != null ? "昨 " + yv.t + " → 今 " + sn.t + ' <b style="font-weight:600;color:' + (dt2 > 0 ? "#ff5459" : dt2 < 0 ? "#1fdc93" : "#fff") + '">' + (dt2 > 0 ? "▲" : dt2 < 0 ? "▼" : "") + Math.abs(dt2) + "</b>" : "昨天没记录") + (tqP != null ? "<br>20日分位 P" + tqP : "") + "</div></div></div>";
    var rowT = function (k, v, cls, m, tag, click) { return '<div class="t2r"' + (click ? ' role="button" style="cursor:pointer" onclick="' + click + '"' : "") + '><span class="k">' + k + '</span><span class="v" style="color:' + tc(cls) + '">' + v + '</span><span class="m">' + m + (tag ? '<span class="t" style="color:' + tc(cls) + '">' + tag + "</span>" : "") + "</span></div>"; };
    var thOf = function (c, hy) { return conOf(c) || secOf(c) || String(hy || "").replace(/[ⅠⅡⅢ]+$/, "") || "其他"; };
    var ztRows = S.pool && S.pool.zt && S.pool.zt.rows || [], G = {};
    ztRows.forEach(function (r) { var k = thOf(r.c, r.hy); G[k] = (G[k] || 0) + 1; });
    var gTop = Object.keys(G).filter(function (k) { return k !== "其他"; }).sort(function (x, y) { return G[y] - G[x]; }).slice(0, 3);
    var lbSame = topLb ? ztRows.filter(function (r) { return thOf(r.c, r.hy) === (lbTh || thOf(topLb.c, topLb.hy)); }).length : 0;
    var premTag = st && st.prem != null ? (st.prem >= 3 ? ["up", "偏热"] : st.prem <= -1 ? ["dn", "亏钱"] : ["", "一般"]) : ["", ""];
    var ad = amtDiff();
    var fac =
      rowT("上涨家数", upR + "%", upR >= 55 ? "up" : upR <= 45 ? "dn" : "", esc(sn.up) + " 涨 / " + esc(sn.down) + " 跌" + (upR <= 45 ? " · 跌的多" : upR >= 55 ? " · 涨的多" : ""), upR >= 55 ? "偏热" : upR <= 45 ? "偏冷" : "") +
      rowT("涨停 / 跌停", (st && st.zt != null ? st.zt : "—") + " / " + (st && st.dt != null ? st.dt : "—"), st && st.zt >= 60 ? "up" : st && st.zt != null && st.zt <= 25 ? "dn" : "", "全市场的，不分板块" + (gTop.length ? "<br>涨停最多：" + gTop.map(function (k) { return esc(k) + " " + G[k]; }).join(" · ") : "") + (dtr ? "<br>点这行看跌停名单" : ""), st && st.zt >= 60 ? "偏热" : st && st.zt != null && st.zt <= 25 ? "偏冷" : "", dtr ? "__JLDtDetailJL()" : "") +
      (S.dtOpen && dtr ? dtDetailHtml(dtr) : "") +
      rowT("炸板率", zbr != null ? zbr + "%" : "—", zbr != null && zbr >= 40 ? "dn" : "", zbn != null && ztn != null ? "冲到涨停的 " + (zbn + ztn) + " 只里 " + zbn + " 只没封住" + (zbr >= 40 ? "<br>追涨停容易被套" : "") : "盘中暂态 · 收盘定版", zbr != null && zbr >= 40 ? "偏冷" : "") +
      rowT("最高连板", st && st.lb != null ? st.lb + " 板" : "—", st && st.lb >= 5 ? "up" : st && st.lb != null && st.lb <= 2 ? "dn" : "", lbNm ? lbNm + (lbTh ? " · " + esc(lbTh) : "") + (lbSame > 1 ? "<br>同板块今天涨停 " + lbSame + " 只" : "") : "涨停池口径", st && st.lb >= 5 ? "偏热" : st && st.lb != null && st.lb <= 2 ? "偏冷" : "") +
      rowT("昨涨停溢价", st && st.prem != null ? pct(st.prem) : "—", premTag[0], st && st.prem != null ? "上个交易日涨停的票，今天平均" + (st.prem >= 0 ? "又涨了 " : "跌了 ") + Math.abs(st.prem).toFixed(2) + "%<br>= 追涨停第二天" + (st.prem >= 0 ? "能赚到钱" : "在亏钱") : "T-1 · 强势股次日", premTag[1]) +
      rowT("成交额", amtDiffHtml(), amtDiffCls(), ad != null ? "比上个交易日同时段" + (ad >= 0 ? "多 " : "少 ") + Math.abs(ad).toFixed(1) + "%" : amtDiffSub(), ad != null ? (ad >= 0 ? "放量" : "缩量") : "") +
      rowT("热点板块", hotSec ? hotSec.streak + " 天" : (S.hot ? S.hot.streak + " 天" : "—"), hotSec ? (hotSec.avg > 0 ? "up" : "dn") : "", hotSec ? esc(hotSec.name) + " · 平均" + (hotSec.avg >= 0 ? "+" : "") + hotSec.avg.toFixed(1) + "% · 行业涨幅第一" : (S.hot ? esc(S.hot.name) + " · 行业涨幅第一" : "板块映射未覆盖"), "");
    var ML = null; try { ML = window.jlMainLineJL && window.jlMainLineJL(); } catch (eM) { ML = null; }
    var mainH = "";
    if (ML && ML.list && ML.list.length) {
      var yi = function (v) { return (v >= 0 ? "+" : "−") + (Math.abs(v) / 1e8).toFixed(1) + "亿"; };
      mainH = '<div class="t2main"><div style="font-size:12px;font-weight:600;color:#fff">今天主线' + (ML.review ? " · " + esc(String(ML.day || "").slice(5)) + " 复盘" : "") + '</div>' + ML.list.map(function (o) {
        var bits = [o.kind];
        if (o.s) bits.push(o.s.st + "第" + o.s.n + "天" + (o.s.g != null ? " 累计" + (o.s.g >= 0 ? "+" : "") + o.s.g.toFixed(1) + "%" : ""));
        if (isFinite(o.f)) bits.push("主力 " + yi(o.f) + (o.at ? " · " + o.at + "进榜" : ""));
        return '<div class="t2ml" data-jlmain="' + esc(o.sec) + '"><b>' + esc(o.sec) + "</b><span>" + bits.join(" · ") + "</span><i>看推荐股 ›</i></div>";
      }).join("") + "</div>";
    }
    var body = top + '<div style="margin-top:8px">' + fac + "</div>" + mainH +
      '<div class="jh">冰点判定 · 规则组</div>' + rules +
      '<div class="jh">场景提示</div>' + scn;
    S.__tq = { t: sn.t, zc: zc, st: stTxt, sc: sc, p: tqP, dt2: dt2, ml: ML, at: sn.at }; /* 11-10 大盘情绪三格用 */
    return { head: head, sum: '<span class="jsum">' + alertDot + sumParts.join('<span style="color:#FFFFFF">·</span>') + '</span>', body: body };
  }
  function amtDiffBase() { /* jl-1076: 返回{diff(元),prev(元)}——质疑"1.44万亿是多了还是少了", 额度差才是人话 */
    /* 温度修: 改同时段对比——今天截至HH:MM累计额 vs 上一交易日截至同一分钟累计额, 两边都取腾讯分钟曲线(沪000001+深综399106, jlv2_amt_v1)同口径;
       原式拿今天盘中累计去比昨天最后一次采样(≈全天), 盘中恒显示缩量。上一交易日曲线没覆盖到当前分钟→不比(不拿半天当全天) */
    if (!S.tx || !S.tx.slots || !S.tx.date) return null;
    var tk = Object.keys(S.tx.slots).sort(); if (!tk.length) return null;
    var last = tk[tk.length - 1], cur = 0; tk.forEach(function (k) { cur += S.tx.slots[k]; });
    var days = (lsGet("jlv2_amt_v1", {}) || {}).days || {};
    var pk = Object.keys(days).filter(function (k) { return k < S.tx.date; }).sort().pop(); if (!pk) return null;
    var pd = days[pk], pks = Object.keys(pd).sort();
    if (!pks.length || pks[pks.length - 1] < last) return null;
    var pv = 0; pks.forEach(function (k) { if (k <= last) pv += pd[k]; });
    if (!(pv > 0) || !(cur > 0)) return null;
    return { diff: cur - pv, prev: pv, hm: last.slice(0, 2) + ":" + last.slice(2) };
  }
  window.__jlAmtSameTime = amtDiffBase; /* 温度修: 给 index.html v1 温度卡共用, 两张卡同一个成交额对比 */
  function amtDiff() { var a = amtDiffBase(); return a && a.prev ? a.diff / a.prev * 100 : null; }
  function fmtAmtDiff(v) { /* ±额度差: 元→万亿/亿 */
    var y = v / 1e8;
    return (y >= 0 ? "+" : "") + (Math.abs(y) >= 1e4 ? (y / 1e4).toFixed(2) + "万亿" : Math.abs(y) >= 100 ? y.toFixed(0) + "亿" : y.toFixed(1) + "亿");
  }
  function amtDiffHtml() { /* jl-1076: 有昨日基准→±额度差; 无基准→今日总额+明示基准缺失(原裸挂总额被当变化值=误导) */
    var a = amtDiffBase();
    if (a) return fmtAmtDiff(a.diff);
    if (S.snap && isFinite(S.snap.amt)) return (S.snap.amt / 1e12).toFixed(2) + "万亿";
    return "—";
  }
  function amtDiffSub() { var a = amtDiffBase(), d = amtDiff(); return d != null ? "较上一交易日同时段(截至" + a.hm + ") · " + (d >= 0 ? "+" : "") + d.toFixed(1) + "%" : "今日总额 · 上一交易日同时段基准缺失(需该日完整分钟曲线)"; }
  function amtDiffCls() { var d = amtDiff(); return d == null ? "mu" : (d >= 0 ? "up" : "dn"); }
  function renderGjd() {
    var stx = deriveStruct();
    var etfOk = S.etf && S.etf.length && S.etf.some(Boolean);
    var _asOf = S.etf && S.etf.length ? S.etf.filter(Boolean).filter(function (r) { return !r.isToday; }).map(function (r) { return r.asOf; })[0] : null; /* jl-C2: 非今日数据明示截至日期 */
    var head = '<b>大资金 · 国家队</b><small>ETF主力净额口径' + (S.etfAt ? ' · ' + S.etfAt : '') + (_asOf ? ' · <span style="color:#ffd21f">截至 ' + String(_asOf).slice(5) + ' 收盘</span>' : '') + '</small>'; /* jl-1075: at改独立S.etfAt(数组态无.at) */
    if (!stx && !etfOk) { return { head: head, sum: '<span class="jsum">采样中… 点标题展开</span>', body: '<div class="g2" data-dg-key="jlv2:etf">' + dgText("jlv2:etf", "ETF 净额通道未到 · 稍后自动重试") + '</div>' }; } /* jl-1075: 结构+ETF双缺时ETF降级卡也要露面(原body空=卡内什么都不显) */
    var VN = ["普涨 · 全面进攻", "权重强 · 个股弱", "权重弱 · 个股强", "普跌 · 防御", "结构均衡"];
    var v = stx ? stx.v : 4;
    var e300 = etfOk ? S.etf[0] : null;
    var sumParts = [];
    if (stx) sumParts.push('<b class="' + (v === 1 || v === 2 ? "hl" : v === 3 ? "dn" : v === 0 ? "up" : "mu") + '" style="font-size:10.5px">' + VN[v] + '</b>');
    if (e300 && isFinite(e300.today)) sumParts.push('<span class="mono">300ETF ' + fmtYi(e300.today) + '</span>');
    var _wd0 = gjdWide(); if (_wd0) sumParts.push('<span class="mono">宽基 ' + fmtYi(_wd0.today) + '</span>');
    var alertDot = v === 1 ? '<span class="dot" style="color:#ffd21f"></span>' : "";
    /* 11-09 用户定版: 每只写清多少亿 + 连续几天流入/流出(用已拉的日K资金 arr, 零新增请求); 结论一句大字; 5个按钮/口径说明删 */
    var yi = function (v) { return isFinite(v) ? (v >= 0 ? "+" : "−") + (Math.abs(v) / 1e8).toFixed(1) + "亿" : "—"; };
    var runOf = function (arr) { /* 从最近一天往回数同方向的天数和这几天合计 */
      if (!arr || !arr.length) return null; var sg = arr[arr.length - 1].v >= 0 ? 1 : -1, n = 0, sum = 0;
      for (var i = arr.length - 1; i >= 0; i--) { var v = arr[i].v; if (!isFinite(v) || (v >= 0 ? 1 : -1) !== sg) break; n++; sum += v; }
      return { sg: sg, n: n, sum: sum };
    };
    var runTxt = function (r) { return r ? '<u style="color:' + (r.sg > 0 ? "#ff5459" : "#1fdc93") + '">连' + (r.sg > 0 ? "入" : "出") + r.n + "天</u>" : "<u></u>"; };
    var rows = "", vtxt = "", vcol = "#ffe14d";
    if (etfOk) {
      var mx = Math.max.apply(null, S.etf.map(function (r) { return r && isFinite(r.today) ? Math.abs(r.today) : 0; }).concat([1]));
      var NM = ["沪深300", "中证500", "中证1000", "红利", "上证50", "科创50", "创业板"];
      var line = function (nm, v, d5, rn, bold) {
        var w = isFinite(v) ? Math.max(1.5, Math.abs(v) / mx * 48) : 0;
        return '<div class="g2e"' + (bold ? ' style="border-top:1px solid rgba(255,255,255,.2);margin-top:3px;padding-top:7px"' : "") + '><em>' + (bold ? '<b style="font-weight:600;flex:none;text-align:left">' + nm + "</b>" : nm) + '</em><span class="bar"><s></s>' + (isFinite(v) ? '<i style="' + (v >= 0 ? "left:50%;background:#ff5459" : "right:50%;background:#1fdc93") + ";width:" + w.toFixed(1) + '%"></i>' : "") + '</span><b style="color:' + (!isFinite(v) ? "#fff" : v >= 0 ? "#ff5459" : "#1fdc93") + '">' + yi(v) + '</b><small style="color:' + (!isFinite(d5) ? "#fff" : d5 >= 0 ? "#ff5459" : "#1fdc93") + '">' + yi(d5) + "</small>" + runTxt(rn) + "</div>";
      };
      rows = '<div class="g2e" style="font-size:10.5px;padding-bottom:0"><em></em><span style="flex:1"></span><b style="font-weight:500">' + (_asOf ? String(_asOf).slice(5) : "今天") + '</b><small>近5日</small><u>连续</u></div>';
      rows += S.etf.map(function (r, i) { return r ? line(NM[i] || r.name, r.today, r.d5, runOf(r.arr)) : ""; }).join("");
      var wd = gjdWide();
      if (wd) { /* 宽基合计的连续天数: 四只按日期相加 */
        var mm = {}, okN = CFG.gjdSum.length; CFG.gjdSum.forEach(function (i) { (S.etf[i] && S.etf[i].arr || []).forEach(function (x) { var o = mm[x.d] || (mm[x.d] = { n: 0, v: 0 }); o.n++; o.v += x.v; }); });
        var wa = Object.keys(mm).sort().filter(function (k) { return mm[k].n === okN; }).map(function (k) { return { d: k, v: mm[k].v }; });
        var wr = runOf(wa);
        rows += line("宽基合计", wd.today, wd.d5, wr, 1);
        if (wr && wr.n >= 2) rows += '<div style="font-size:11px;color:#fff;text-align:right;padding:2px 0 4px">宽基已连续 ' + wr.n + " 天净" + (wr.sg > 0 ? "流入" : "流出") + "，合计 " + yi(wr.sum) + "</div>";
      }
      var sf = shareFlow();
      if (isFinite(sf.amt)) rows += '<div class="g2e"><em>份额' + (sf.amt >= 0 ? "申购" : "赎回") + '</em><span style="flex:1;font-size:10.5px">' + (sf.amt >= 0 ? "份额变多 = 有人在买入ETF" : "份额变少 = 有人在卖出ETF") + " · " + String(sf.d).slice(5) + " vs " + String(sf.prev).slice(5) + '</span><b style="color:' + (sf.amt >= 0 ? "#ff5459" : "#1fdc93") + '">' + yi(sf.amt) + "</b></div>";
      var big = e300 && isFinite(e300.today) ? e300.today : NaN, sm = [1, 2, 5, 6].reduce(function (a, i) { var r = S.etf[i]; return a + (r && isFinite(r.today) ? r.today : 0); }, 0);
      if (isFinite(big)) {
        if (big > 0 && sm < 0) { vtxt = "托权重，没托小票"; }
        else if (big > 0 && sm >= 0) { vtxt = "大小票一起托"; vcol = "#ff5459"; }
        else if (big <= 0 && sm > 0) { vtxt = "托小票，权重在撤"; }
        else { vtxt = "大资金在撤"; vcol = "#1fdc93"; }
      }
    } else rows = '<div class="g2" data-dg-key="jlv2:etf">' + dgText("jlv2:etf", "ETF 净额通道未到 · 稍后自动重试") + "</div>";
    var struct = "";
    if (stx) {
      var vrOf = function (k) { var r = etfOk && S.etf[k]; return r && r.vr && isFinite(r.vr.vr) ? r.vr.vr : null; };
      var v300 = vrOf(0), v500 = vrOf(1), v1000 = vrOf(2), vfr = e300 && e300.vr ? e300.vr.frac : null;
      var sync = v300 != null && v500 != null && v1000 != null
        ? (v300 >= 1.5 && (v500 <= 0.65 || v1000 <= 0.65) ? "只托了权重，中小盘没跟" : (v500 >= 1 && v1000 >= 1 ? "中小盘跟上了" : "没明显放量"))
        : (vfr === 0 ? "开盘15分钟后判定" : "量的数据未到");
      var bx = function (v) { return v == null ? "—" : v.toFixed(2) + " 倍"; };
      struct = '<div style="margin-top:8px;font-size:12px;display:flex;justify-content:space-between;color:#fff"><span>中小盘跟没跟上</span><span style="color:#ffe14d">' + sync + "</span></div>" +
        (v300 != null ? '<div style="font-size:11px;line-height:1.6;color:#fff">成交量是平时的：300 ' + bx(v300) + " · 500 " + bx(v500) + " · 1000 " + bx(v1000) + (vfr != null && vfr < 1 ? "（盘中按时间折算）" : "") + "</div>" : "");
    }
    var lead = (vtxt ? '<div class="g2v" style="color:' + vcol + '">' + vtxt + "</div>" : "") + (stx ? '<div style="font-size:11px;line-height:1.6;color:#fff">沪深300 ' + pct(stx.p300) + "，" + Math.round(stx.upR) + "% 的股票在涨" + (stx.pcy != null ? "；创业板 " + pct(stx.pcy) : "") + "</div>" : "");
    var body = lead + '<div style="margin-top:6px">' + rows + "</div>" + struct;
    try { var _gv = _wd0 ? _wd0.today : (e300 && isFinite(e300.today) ? e300.today : NaN); S.__gq = { v: _gv, lab: _wd0 ? "宽基合计" : "300ETF", run: typeof wr !== "undefined" && wr ? wr : (_wd0 ? null : null), vt: vtxt, asOf: (_wd0 && _wd0.asOf) || (e300 && e300.asOf) || _asOf }; } catch (eGq) { S.__gq = null; } /* 11-10 大盘情绪三格用；今日也明示实际数据日期 */
    return { head: head, sum: '<span class="jsum">' + alertDot + sumParts.join('<span style="color:#FFFFFF">·</span>') + '</span>', body: body };
  }
  function renderYd() {
    buildGroups();
    var g = S.grp || { groups: [], count: 0, latest: "" };
    var head = '<b>大盘异动 · 分组</b><small>事件流聚合 · ' + hhmm(String(nowMin()).padStart(4, "0")) + '</small>';
    var sumParts = [];
    sumParts.push('<span class="mono">' + g.groups.length + '</span> 组');
    if (g.latest) sumParts.push('最新 <span class="mu">' + g.latest + '</span>');
    var riskOn = g.groups.some(function (x) { return x.t === "风险事件"; });
    var alertDot = riskOn ? '<span class="dot" style="color:#ff5459"></span>' : "";
    var body = "";
    if (!g.groups.length) { /* jl-1076: 问题:"大盘异动是画不出来还是?"——通道全败=降级卡(数据源不可用+重试), 通道活但真无事件=原文案 */
      if (S.ydFetchOk) { body = '<div class="g2">今日暂无聚合事件（异动 Tab 打开过才有事件缓存 · 本模块会自行补抓 8205/8218/8202）</div>'; try { window.__jlDg && window.__jlDg.ok("jlv2:yd"); } catch (eOy) {} }
      else {
        body = '<div class="g2" data-dg-key="jlv2:yd">' + dgText("jlv2:yd", "今日暂无聚合事件（异动 Tab 打开过才有事件缓存 · 本模块会自行补抓 8205/8218/8202）") + "</div>";
        try { window.__jlDg && window.__jlDg.fail("jlv2:yd", function () { return new Promise(function (res) { fetchOwnYd(function () { paint(); res(true); }); }); }, "异动事件通道受阻(自抓8205/8218/8202未返回 · 网络/IP)", function () { return !!(S.ydFetchOk || S.ownYd.length); }); } catch (eDy) {}
      }
    } else { try { window.__jlDg && window.__jlDg.ok("jlv2:yd"); } catch (eOy2) {} }
    var ORDER = ["指数异动", "涨跌停结构", "成交额异动", "板块异动", "个股扩散", "风险事件"];
    var map = {}; g.groups.forEach(function (x) { map[x.t] = x; });
    /* jl-1208: 分组卡改一行摘要+跳转——明细以首页"大盘异动·上证分时"面板为准(事件画在分时图上); 分组计算照跑(事件日志tap依赖) */
    var liveG = ORDER.filter(function (t) { return map[t] && map[t].n > 0; }).map(function (t) { return t + ' <span class="mono">' + map[t].n + '</span>'; });
    body += (g.banner || "") + (g.groups.length ? '<div class="g2">' + (liveG.length ? liveG.join(' · ') : "各组暂无事件") + '</div>' : "") +
      '<div style="margin:6px 0 2px"><button type="button" data-jl-ydjump style="font-size:10.5px;font-weight:600;padding:5px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#ffd21f;cursor:pointer">看 大盘异动 · 上证分时 ›</button></div>';
    /* jl-1207: 撤口径说明foot(持续性规则/数据源/剔ST), 用户定: 计算方式文字不上卡面 */
    return { head: head, sum: '<span class="jsum">' + alertDot + sumParts.join('<span style="color:#FFFFFF">·</span>') + '</span>', body: body };
  }

  document.addEventListener("click", function (ev) { /* jl-1208: 分组卡跳转——点开首页上证图下的大盘异动面板并滚到它 */
    var b = ev.target && ev.target.closest && ev.target.closest("[data-jl-ydjump]");
    if (!b) return;
    ev.stopPropagation();
    var hv = document.querySelector('[data-hv="heat"]');
    if (hv) hv.click();
    var yd = document.getElementById("yiDongJL");
    if (yd) setTimeout(function () { try { yd.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (eS) { yd.scrollIntoView(); } }, 60);
  }, true);
  /* 调试钩子（金粲惯例 window 挂钩）：__JLV2S__=状态 __JLV2P__=手动重绘 __JLV2C__=配置 */
  window.__JLV2S__ = S;
  window.__JLV2P__ = function () { try { paint(); } catch (e) {} };
  window.__JLV2C__ = CFG;
  window.__JLV2TD__ = curTd; /* jl-B1-G1: 数据所属交易日(快照f124口径, 周末=上周五)单一真源, 板块强度等只读调用 */
  window.__JLV2T__ = { calcIdxEv: calcIdxEv, calcAmtEv: calcAmtEv, parseTx: parseTx, fetchTxMin: fetchTxMin, fetchEtfs: fetchEtfs, deriveState: deriveState, deriveStruct: deriveStruct, tempPctJL: tempPctJL, gjdWide: gjdWide, shareFlow: shareFlow, mergeOwnYdJL: mergeOwnYdJL, buildGroups: buildGroups, volRatioCalc: volRatioCalc }; /* jl-gate: 买入闸只读调用 */ /* jl-1077: 纯函数暴露, 便于回测校准 */

  function smallOf(h) { var m0 = /<small>([\s\S]*)<\/small>/.exec(h || ""); return m0 ? m0[1] : ""; }
  function innerSum(x) { return String(x || "").replace("点标题展开", "").replace(/^<span class="jsum">/, "").replace(/<\/span>$/, ""); }
  /* ===== 11-13 用户: 国家队 ETF 资金曲线(设计稿 v2 定稿, 放市场情绪卡·国家队页签, 原红绿柱明细保留在下面) =====
     五灯: ①份额申赎(本机份额快照 jlv2_etf_share_v1, 近5日合计 vs 日均|申赎|×5) ②主力净额(300ETF×4 今日÷近20日均|净额|, 同现有A卡口径)
           ③成交放量(300ETF×4 成交额量比≥1.5, 按主力方向定红绿) ④折溢价(IOPV 未接, 灰) ⑤指数位置(沪深300 60日区间 ≤30%绿/≥70%红)
     曲线: 日线=沪深300收盘 + 主力净额累计(300×4) + 份额申赎累计 + 成交额/20日均; 分时=沪深300分时 + 300×4 分钟主力净额累计. 只显示, 不进任何买卖/闸门判断 */
  var GC_SIDS = ["1.510300", "1.510310", "1.510330", "0.159919"];
  var GC = { d: null, dAt: 0, dBusy: false, m: null, mAt: 0, mBusy: false, per: lsGet("jlv2_gc_per_v1", "60"), show: lsGet("jlv2_gc_show_v1", { px: 1, mf: 1, sh: 1 }), hi: "" };
  function gcTxD(cb) {   /* 腾讯 fqkline(允许跨域): 沪深300 收盘 + 4只300ETF 成交额(量×收 近似, 只用来算 ÷20日均 的倍数) */
    var syms = ["sh000300"].concat(GC_SIDS.map(function (s) { return (s.charAt(0) === "1" ? "sh" : "sz") + s.slice(2); })), res = [], left = syms.length;
    syms.forEach(function (sy, j) {
      fetch("https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + sy + ",day,,,140,qfq&_t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
        var k = d && d.data && d.data[sy]; res[j] = k ? (k.qfqday || k.day || null) : null;
      }).catch(function () { res[j] = null; }).then(function () {
        if (--left > 0) return;
        var px = res[0] ? res[0].map(function (r) { return { d: r[0], c: +r[2] }; }) : null;
        var am = res.slice(1).every(Boolean) ? res.slice(1).map(function (rows) { return rows.map(function (r) { return r[0] + "," + (+r[5] * 100 * +r[2]); }); }) : null;
        cb(px, am);
      });
    });
  }
  function gcLoadD() {
    if (GC.dBusy || (GC.d && Date.now() - GC.dAt < 300000)) return;
    GC.dBusy = true;
    var left = 1 + GC_SIDS.length * 2, px = null, flow = [], amt = [];
    var done = function () {
      if (--left > 0) return;
      if ((!px || !px.length || amt.filter(Boolean).length < GC_SIDS.length) && !GC._txTried) { GC._txTried = 1; left = 1; gcTxD(function (tp, ta) { if (!px || !px.length) px = tp; if (ta && ta.length) { amt = ta; GC.amtSrc = "tx"; } done(); }); return; }   /* 11-13: 东财不通 → 腾讯日K兜底(价/量), 主力净额只有东财 */
      GC._txTried = 0; GC.dBusy = false; GC.dAt = Date.now(); GC.mfOk = flow.filter(Boolean).length === GC_SIDS.length;
      if (!px || !px.length) { GC.d = GC.d || null; GC.err = "行情通道不通"; try { paint(); } catch (e) { } return; }
      GC.err = "";
      var fm = {}, am = {};
      flow.forEach(function (kl) { (kl || []).forEach(function (r) { var p = r.split(","), o = fm[p[0]] || (fm[p[0]] = { n: 0, v: 0 }); o.n++; o.v += +p[1]; }); });
      amt.forEach(function (kl) { (kl || []).forEach(function (r) { var p = r.split(","), o = am[p[0]] || (am[p[0]] = { n: 0, v: 0 }); o.n++; o.v += +p[1]; }); });
      var nF = flow.filter(Boolean).length, nA = amt.filter(Boolean).length;
      GC.d = px.map(function (r) { var f = fm[r.d], a = am[r.d]; return { d: r.d, c: r.c, mf: f && f.n === nF ? f.v : null, a: a && a.n === nA ? a.v : null }; });
      try { paint(); } catch (e) { }
    };
    jsonp(P2H, "/api/qt/stock/kline/get?secid=1.000300&klt=101&fqt=1&lmt=140&end=20500101&fields1=f1&fields2=f51,f53&ut=" + UT, function (e, d) {
      try { px = d.data.klines.map(function (r) { var p = r.split(","); return { d: p[0], c: +p[1] }; }); } catch (e2) { px = null; }
      done();
    });
    GC_SIDS.forEach(function (sid, j) {
      jsonp(P2H, "/api/qt/stock/fflow/daykline/get?secid=" + sid + "&lmt=140&end=20500101&fields1=f1,f2,f3,f7&fields2=f51,f52&ut=" + UT, function (e, d) { flow[j] = !e && d && d.data && d.data.klines ? d.data.klines : null; done(); });
      jsonp(P2H, "/api/qt/stock/kline/get?secid=" + sid + "&klt=101&fqt=0&lmt=140&end=20500101&fields1=f1&fields2=f51,f57&ut=" + UT, function (e, d) { amt[j] = !e && d && d.data && d.data.klines ? d.data.klines : null; done(); });
    });
  }
  function gcLoadM() {
    var live = nowMin() >= 925 && nowMin() <= 1505;
    if (GC.mBusy || (GC.m && Date.now() - GC.mAt < (live ? 60000 : 600000))) return;
    GC.mBusy = true;
    var left = 1 + GC_SIDS.length, px = null, fl = [];
    var done = function () {
      if (--left > 0) return;
      GC.mBusy = false; GC.mAt = Date.now();
      if (!px || !px.length) return;
      var fm = {}, nF = fl.filter(Boolean).length;
      fl.forEach(function (kl) { (kl || []).forEach(function (r) { var p = r.split(","), t = p[0].slice(11, 16), o = fm[t] || (fm[t] = { n: 0, v: 0 }); o.n++; o.v += +p[1]; }); });
      GC.m = px.map(function (r) { var f = fm[r.t]; return { d: r.t, c: r.c, mf: f && f.n === nF ? f.v : null, a: r.a }; });
      try { paint(); } catch (e) { }
    };
    jsonp(P2H, "/api/qt/stock/trends2/get?secid=1.000300&ndays=1&iscr=0&fields1=f1,f2&fields2=f51,f53,f57&ut=" + UT, function (e, d) {
      try { px = d.data.trends.map(function (r) { var p = r.split(","); return { t: p[0].slice(11, 16), c: +p[1], a: +p[2] }; }).filter(function (r) { return r.t >= "09:30" && r.t <= "15:00"; }); } catch (e2) { px = null; }
      done();
    });
    GC_SIDS.forEach(function (sid, j) {
      jsonp(P2, "/api/qt/stock/fflow/kline/get?secid=" + sid + "&klt=1&lmt=0&fields1=f1,f2,f3,f7&fields2=f51,f52&ut=" + UT, function (e, d) { fl[j] = !e && d && d.data && d.data.klines ? d.data.klines : null; done(); });
    });
  }
  /* 11-13 用户导出 jl_etf_hist.js(7只 近140日 份额/收盘价/收盘折溢价) 当历史底, 之后的日子接本机每日快照 jlv2_etf_share_v1.
     份额只有沪市5只(深市159919/159915 交易所不给), 申赎口径统一按这5只, 前后不混. */
  var GC_SH5 = ["510300", "510310", "510330", "510050", "588000"], GC_P4 = ["510300", "510310", "510330", "159919"];
  function gcHistLoad() {
    if (window.JL_ETF_HIST || GC.hLd) return; GC.hLd = 1;
    try { var sc = document.createElement("script"); sc.src = "jl_etf_hist.js?v=1"; sc.onload = function () { try { paint(); } catch (e) { } }; document.head.appendChild(sc); } catch (e) { }
  }
  function gcShares() { /* → [{d, v(元)}] 每日申赎额 = Σ(份额差 × 当日收盘价) */
    var H = window.JL_ETF_HIST, M = {}, last = "", h = lsGet("jlv2_etf_share_v1", {});
    if (H && H.d) {
      last = H.d[H.d.length - 1];
      H.d.forEach(function (d, i) { var o = {}; GC_SH5.forEach(function (c) { var z = H.c[c]; if (z && z.sh && z.sh[i] > 0) o[c] = [z.sh[i], z.px[i]]; }); M[d] = o; });
      var ref = M[last] && M[last]["510300"], loc = null; Object.keys(h).sort().forEach(function (d) { if (h[d] && h[d]["510300"]) loc = h[d]["510300"]; });
      var k = 0;   /* 本机快照单位不确定(东财 f38): 和历史末日比, 挑 1/1e4/1e8 里最接近的倍数; 差太远就不接 */
      if (ref && loc && loc[0] > 0) { var r0 = ref[0] / loc[0]; [1, 1e4, 1e8, 1e-4].forEach(function (m) { if (!k || Math.abs(Math.log(r0 / m)) < Math.abs(Math.log(r0 / k))) k = m; }); if (Math.abs(Math.log(r0 / k)) > 0.25) k = 0; }
      if (k) Object.keys(h).forEach(function (d) { if (d <= last) return; var o = {}; GC_SH5.forEach(function (c) { if (h[d][c] && h[d][c][0] > 0) o[c] = [h[d][c][0] * k, h[d][c][1]]; }); M[d] = o; });
    } else Object.keys(h).forEach(function (d) { M[d] = h[d]; });
    var ks = Object.keys(M).sort(), out = [];
    for (var i = 1; i < ks.length; i++) {
      var a = M[ks[i - 1]], b = M[ks[i]], s2 = 0, n = 0;
      for (var c in b) if (a[c]) { s2 += (b[c][0] - a[c][0]) * b[c][1]; n++; }
      if (n) out.push({ d: ks[i], v: s2 });
    }
    return out;
  }
  function gcPrem() { /* → {d: 4只300ETF 收盘折溢价均值(%)} */
    var H = window.JL_ETF_HIST, o = {}; if (!H || !H.d) return o;
    H.d.forEach(function (d, i) { var s2 = 0, n = 0; GC_P4.forEach(function (c) { var z = H.c[c]; if (z && z.pr && isFinite(z.pr[i])) { s2 += z.pr[i]; n++; } }); if (n) o[d] = s2 / n; });
    return o;
  }
  function gcLamps() {
    var E = S.etf && S.etf[0], L = [];
    var sh = gcShares(), s5 = sh.slice(-5).reduce(function (x, r) { return x + r.v; }, 0), ab = sh.length ? sh.reduce(function (x, r) { return x + Math.abs(r.v); }, 0) / sh.length : 0;
    if (sh.length >= 3 && ab > 0) { var k1 = s5 / (ab * Math.min(5, sh.length)); L.push(["份额申赎", (s5 >= 0 ? "+" : "−") + (Math.abs(s5) / 1e8).toFixed(0) + "亿", k1 >= 0.6 ? "g" : k1 <= -0.6 ? "r" : "x", Math.min(1, Math.abs(k1)), "sh"]); }
    else L.push(["份额申赎", "攒数据", "x", 0, "sh"]);
    if (E && isFinite(E.rel)) L.push(["主力净额", E.rel.toFixed(1) + "倍", E.rel >= 1.5 ? "g" : E.rel <= -1.5 ? "r" : "x", Math.min(1, Math.abs(E.rel) / 3), "mf"]);
    else L.push(["主力净额", "—", "x", 0, "mf"]);
    var vr = E && E.vr && isFinite(E.vr.vr) ? E.vr.vr : NaN;
    if (isFinite(vr)) L.push(["成交放量", vr.toFixed(1) + "倍", vr >= 1.5 ? (E.today >= 0 ? "g" : "r") : "x", Math.min(1, vr / 2.5), "vo"]);
    else L.push(["成交放量", "—", "x", 0, "vo"]);
    var PR = gcPrem(), pk = Object.keys(PR).sort();
    if (pk.length >= 20) { var pv = PR[pk[pk.length - 1]], w = pk.slice(-60).map(function (d) { return PR[d]; }), pq = w.filter(function (v) { return v <= pv; }).length / w.length;   /* 和自己近60日比: 溢价偏高=资金抢着买 */
      L.push(["折溢价", (pv >= 0 ? "+" : "") + pv.toFixed(2) + "%", pq >= 0.8 ? "g" : pq <= 0.2 ? "r" : "x", pq >= 0.8 ? pq : pq <= 0.2 ? 1 - pq : 0.3, "pr"]); }
    else L.push(["折溢价", "—", "x", 0, ""]);
    var D = GC.d ? GC.d.slice(-60) : null;
    if (D && D.length >= 20) { var cs = D.map(function (r) { return r.c; }), lo = Math.min.apply(null, cs), hi = Math.max.apply(null, cs), pos = hi > lo ? (cs[cs.length - 1] - lo) / (hi - lo) : 0.5;
      L.push(["指数位置", Math.round(pos * 100) + "%" + (pos <= 0.3 ? "低" : pos >= 0.7 ? "高" : ""), pos <= 0.3 ? "g" : pos >= 0.7 ? "r" : "x", pos <= 0.3 ? 1 - pos : pos >= 0.7 ? pos : 0.3, "px"]); }
    else L.push(["指数位置", "—", "x", 0, "px"]);
    return L;
  }
  function gcHtml() {
    gcHistLoad(); gcLoadD(); if (GC.per === "m") gcLoadM();
    var L = gcLamps(), ng = L.filter(function (l) { return l[2] === "g"; }).length, nr = L.filter(function (l) { return l[2] === "r"; }).length;
    var st = ng >= 3 ? ["吸筹 · 托底", "#1fdc93"] : nr >= 3 ? ["出货 · 撤退", "#ff5459"] : ["观望", "#ffffff"];
    var sc = Math.max(ng, nr), col = ng >= nr ? "#1fdc93" : "#ff5459", r = 26, cc = 2 * Math.PI * r;
    var asOf = GC.d && GC.d.length ? GC.d[GC.d.length - 1].d.slice(5) : "";
    var h = '<div class="gcW"><div class="gcTop"><div class="gcRing"><svg viewBox="0 0 62 62"><circle cx="31" cy="31" r="' + r + '" fill="none" stroke="#ffffff1a" stroke-width="5"/>' + (sc ? '<circle cx="31" cy="31" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (cc * sc / 5).toFixed(1) + " " + cc.toFixed(1) + '" transform="rotate(-90 31 31)"/>' : "") + '</svg><b>' + sc + '<small>/5</small></b></div>' +
      '<div class="gcTt"><div class="gcS" style="color:' + st[1] + '">' + st[0] + '</div><div class="gcM">300ETF×4' + (asOf ? " · " + asOf : "") + (window.JL_ETF_HIST ? " · 份额/折溢价至 " + JL_ETF_HIST.asOf.slice(5) : "") + '</div></div></div>';
    h += '<div class="gcL">' + L.map(function (l) { return '<div class="gcLp ' + l[2] + (GC.hi && GC.hi === l[4] ? " on" : "") + '" data-gch="' + l[4] + '"><i></i><div class="n">' + l[0] + '</div><div class="v">' + l[1] + '</div><div class="bar"><u style="width:' + Math.round(l[3] * 100) + '%"></u></div></div>'; }).join("") + "</div>";
    h += '<div class="gcRow"><div class="gcSeg">' + [["20", "20日"], ["60", "60日"], ["120", "120日"], ["m", "分时"]].map(function (p) { return '<button data-gcp="' + p[0] + '"' + (GC.per === p[0] ? ' class="on"' : "") + ">" + p[1] + "</button>"; }).join("") + '</div><div class="gcLg">' +
      [["px", "沪深300", "#fff"], ["mf", "主力", "#ffb347"], ["sh", "申赎", "#40d0e0"]].map(function (l) { return '<button data-gcl="' + l[0] + '"' + (GC.show[l[0]] ? "" : ' class="off"') + ' style="--c:' + l[2] + '"><i></i>' + l[1] + "</button>"; }).join("") + "</div></div>";
    h += '<div class="gcCw" id="gcCwJL">' + gcSvg() + '<div class="gcTip" id="gcTipJL"></div></div></div>';
    if (!document.getElementById("gcCssJL")) { var cs = document.createElement("style"); cs.id = "gcCssJL"; cs.textContent =
      ".gcW{margin:2px 0 10px;color:#fff}.gcTop{display:flex;align-items:center;gap:12px}.gcRing{position:relative;width:54px;height:54px;flex:none}.gcRing svg{width:54px;height:54px;display:block}.gcRing b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 16px ui-monospace,Menlo,monospace}.gcRing b small{font:600 9.5px -apple-system}" +
      ".gcS{font-size:15px;font-weight:800}.gcM{font-size:10.5px;margin-top:2px}.gcL{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:10px 0 6px}" +
      ".gcLp{border:1px solid #ffffff22;border-radius:10px;padding:6px 2px 5px;text-align:center;cursor:pointer}.gcLp.on{border-color:#81e6d9}.gcLp i{display:block;width:8px;height:8px;border-radius:50%;margin:0 auto 4px;background:#ffffff40}" +
      ".gcLp .n{font-size:10px;white-space:nowrap}.gcLp .v{font:700 10.5px ui-monospace,Menlo,monospace;margin-top:2px;white-space:nowrap}.gcLp .bar{height:3px;border-radius:2px;background:#ffffff1a;margin:4px 4px 0;overflow:hidden}.gcLp .bar u{display:block;height:100%;background:#ffffff40}" +
      ".gcLp.g i{background:#1fdc93;box-shadow:0 0 7px #1fdc93}.gcLp.g .v{color:#1fdc93}.gcLp.g .bar u{background:#1fdc93}.gcLp.r i{background:#ff5459;box-shadow:0 0 7px #ff5459}.gcLp.r .v{color:#ff5459}.gcLp.r .bar u{background:#ff5459}" +
      ".gcRow{display:flex;align-items:center;gap:6px;margin:8px 0 4px}.gcSeg{display:flex;border:1px solid #ffffff26;border-radius:9px;overflow:hidden}.gcSeg button{background:transparent;border:0;color:#fff;font-size:11px;padding:4px 8px}.gcSeg button.on{background:#81e6d933}" +
      ".gcLg{margin-left:auto;display:flex;gap:4px}.gcLg button{background:transparent;border:1px solid #ffffff22;border-radius:7px;color:#fff;font-size:10px;padding:2px 5px;display:flex;align-items:center;gap:3px}.gcLg button i{width:9px;height:2px;background:var(--c)}.gcLg button.off{opacity:.35}" +
      ".gcCw{position:relative;touch-action:pan-y}.gcCw svg{display:block;width:100%}.gcTip{position:absolute;top:12px;pointer-events:none;background:rgba(9,16,36,.85);border:1px solid #ffffff2e;border-radius:9px;padding:6px 8px;font:11px/1.55 ui-monospace,Menlo,monospace;display:none;white-space:nowrap}";
      document.head.appendChild(cs); }
    return h;
  }
  var GCV = null;   /* 当前曲线视图(十字线用) */
  function gcSvg() {
    var m = GC.per === "m", src = m ? GC.m : GC.d;
    if (!src || src.length < 2) return '<div style="padding:30px 0;text-align:center;font-size:11px">' + (m ? "分时" : "日线") + (GC.err && !m ? " · " + GC.err + " · 5分钟后自动重试" : "数据加载中…") + "</div>";
    var R = m ? src : src.slice(-(+GC.per));
    var shM = {}, prM = m ? {} : gcPrem(); if (!m) gcShares().forEach(function (r) { shM[r.d] = r.v; });
    var mf = [], sh = [], vo = [], cm = 0, cs = 0, hasSh = false;
    var amts = m ? null : (GC.d || []).map(function (r) { return r.a; });
    var off = m ? 0 : GC.d.length - R.length;
    R.forEach(function (r, i) {
      if (m) mf.push(r.mf); else { if (r.mf != null) cm += r.mf; mf.push(r.mf != null ? cm : null); }
      if (!m) { if (shM[r.d] != null) { cs += shM[r.d]; hasSh = true; sh.push(cs); } else sh.push(hasSh ? cs : null); }
      if (m) vo.push(r.a || 0);
      else { var k = off + i, base = amts.slice(Math.max(0, k - 20), k).filter(function (v) { return v > 0; }), av = base.length ? base.reduce(function (a, b) { return a + b; }, 0) / base.length : 0; vo.push(av > 0 && r.a > 0 ? r.a / av : 0); }
    });
    var n = R.length, W = 360, Lp = 4, Rp = 44, A = [10, 96], B = [106, 184], V = [198, 236];
    var X = function (i) { return Lp + (n > 1 ? i / (n - 1) : 0) * (W - Lp - Rp); };
    var px = R.map(function (r) { return r.c; }), pl = Math.min.apply(null, px), ph = Math.max.apply(null, px), pp = (ph - pl) * 0.08 || 1;
    var Yp = function (v) { return A[1] - (v - pl + pp) / (ph - pl + 2 * pp) * (A[1] - A[0]); };
    /* 11-13: 主力净额(几十亿)和份额申赎(上千亿)量级差太多 → 各用各的刻度, 零轴共用在中间; 右侧标各自最新值 */
    var amx = function (a) { var x = 0; a.forEach(function (v) { if (v != null) x = Math.max(x, Math.abs(v)); }); return x || 1; };
    var midB = (B[0] + B[1]) / 2, hB = (B[1] - B[0]) / 2 - 2, kM = amx(mf) * 1.05, kS = amx(sh) * 1.05;
    var Yf = function (v) { return midB - v / kM * hB; }, Ys = function (v) { return midB - v / kS * hB; }, y0 = midB;
    var vm = Math.max.apply(null, vo.concat([m ? 1 : 1.6])), Yv = function (v) { return V[1] - v / vm * (V[1] - V[0]); };
    var pth = function (a, Y) { var s = "", pen = false; a.forEach(function (v, i) { if (v == null) { pen = false; return; } s += (pen ? "L" : "M") + X(i).toFixed(1) + "," + Y(v).toFixed(1); pen = true; }); return s; };
    var yi = function (v) { return v == null ? "—" : (v >= 0 ? "+" : "−") + (Math.abs(v) / 1e8).toFixed(Math.abs(v) >= 1e10 ? 0 : 1) + "亿"; };
    var t = function (x, y, s, c, a) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + (c || "#fff") + '" font-size="9" font-family="Menlo,monospace"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + s + "</text>"; };
    var s = '<svg viewBox="0 0 360 250" id="gcSvJL"><defs><linearGradient id="gcU" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5459" stop-opacity=".35"/><stop offset="1" stop-color="#ff5459" stop-opacity="0"/></linearGradient><linearGradient id="gcD" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1fdc93" stop-opacity=".35"/><stop offset="1" stop-color="#1fdc93" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="gcCa"><rect x="0" y="' + (B[0] - 2) + '" width="360" height="' + Math.max(0, y0 - B[0] + 2).toFixed(1) + '"/></clipPath><clipPath id="gcCb"><rect x="0" y="' + y0.toFixed(1) + '" width="360" height="' + Math.max(0, B[1] - y0 + 2).toFixed(1) + '"/></clipPath></defs>';
    [A, B].forEach(function (r) { for (var k = 0; k <= 3; k++) { var y = r[0] + k * (r[1] - r[0]) / 3; s += '<line x1="' + Lp + '" x2="' + (W - Rp) + '" y1="' + y + '" y2="' + y + '" stroke="#ffffff0e" stroke-dasharray="1 3"/>'; } });
    var hw = function (k) { return GC.hi === k ? 1.9 : 1.25; };
    if (GC.show.px) {
      s += '<path d="' + pth(px, Yp) + '" fill="none" stroke="#fff" stroke-width="' + hw("px") + '"/>' + t(W - Rp + 4, A[0] + 8, ph.toFixed(0)) + t(W - Rp + 4, A[1] - 6, pl.toFixed(0));
      if (!m) { var sd = R.map(function (r) { return shM[r.d]; }).filter(function (v) { return v != null; }), sa = sd.length ? sd.reduce(function (a, b) { return a + Math.abs(b); }, 0) / sd.length : 0;
        if (sa > 0) R.forEach(function (r, i) { var v = shM[r.d]; if (v == null) return; if (v >= 2 * sa || v <= -2 * sa) s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Yp(px[i]).toFixed(1) + '" r="2.2" fill="' + (v > 0 ? "#40d0e0" : "#ff5459") + '" stroke="#0d1730" stroke-width=".8"/>';   /* 11-13 用户嫌三角丑 → 大额申赎日=线上一个小圆点(青申购/红赎回) */ }); }
    }
    s += '<text x="' + (Lp + 2) + '" y="' + (A[0] + 8) + '" fill="#fff" font-size="9.5" font-weight="600">沪深300</text>';
    s += '<line x1="' + Lp + '" x2="' + (W - Rp) + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="#ffffff40" stroke-width=".6" stroke-dasharray="3 3"/>';
    var lastI = function (a) { for (var i = a.length - 1; i >= 0; i--) if (a[i] != null) return i; return -1; };
    if (GC.show.mf) { var pm = pth(mf, Yf), i1 = lastI(mf), i0 = mf.findIndex(function (v) { return v != null; });
      if (pm && i1 > i0) { var ar = pm + "L" + X(i1).toFixed(1) + "," + y0.toFixed(1) + "L" + X(i0).toFixed(1) + "," + y0.toFixed(1) + "Z";
        s += '<path d="' + ar + '" fill="url(#gcU)" clip-path="url(#gcCa)"/><path d="' + ar + '" fill="url(#gcD)" clip-path="url(#gcCb)"/><path d="' + pm + '" fill="none" stroke="#ffb347" stroke-width="' + hw("mf") + '"/>' +
          '<circle cx="' + X(i1).toFixed(1) + '" cy="' + Yf(mf[i1]).toFixed(1) + '" r="2.6" fill="#ffb347"/>' + t(W - Rp + 4, Yf(mf[i1]) + 3, yi(mf[i1]), "#ffb347"); } }
    /* 11-13 用户定 v2 设计稿: 份额申赎 = 累计青线(各用各的刻度); 左上一行补 昨日/近N日 合计 */
    var dS = R.map(function (r) { return m ? null : shM[r.d] != null ? shM[r.d] : null; }), sumS = 0, nS = 0, lastS = null;
    dS.forEach(function (v) { if (v != null) { sumS += v; nS++; lastS = v; } });
    if (GC.show.sh && !m) { var ps = pth(sh, Ys), i2 = lastI(sh);
      if (ps && i2 >= 0) { var ySl = Ys(sh[i2]), yMl = GC.show.mf && lastI(mf) >= 0 ? Yf(mf[lastI(mf)]) : -99; if (Math.abs(ySl - yMl) < 10) ySl = yMl + (ySl >= yMl ? 10 : -10);
        s += '<path d="' + ps + '" fill="none" stroke="#40d0e0" stroke-width="' + hw("sh") + '"/><circle cx="' + X(i2).toFixed(1) + '" cy="' + Ys(sh[i2]).toFixed(1) + '" r="2.6" fill="#40d0e0"/>' + t(W - Rp + 4, ySl + 3, yi(sh[i2]), "#40d0e0"); } }
    s += '<text x="' + (Lp + 2) + '" y="' + (B[0] + 8) + '" font-size="9.5" font-weight="600"><tspan fill="#ffb347">主力累计</tspan>' + (m ? '<tspan fill="#fff"> · 分钟</tspan>' : "") + (!m && GC.mfOk === false ? '<tspan fill="#fff"> · 东财主力通道不通</tspan>' : "") +
      (!m && nS ? '<tspan fill="#40d0e0" dx="8">申赎</tspan><tspan fill="#fff"> 昨日 </tspan><tspan fill="' + (lastS >= 0 ? "#ff5459" : "#1fdc93") + '">' + yi(lastS) + '</tspan><tspan fill="#fff"> · 近' + nS + '日 </tspan><tspan fill="' + (sumS >= 0 ? "#ff5459" : "#1fdc93") + '">' + yi(sumS) + "</tspan>" : !m ? '<tspan fill="#fff"> · 申赎攒数据中</tspan>' : "") + "</text>";
    var bw = Math.max(0.8, (W - Lp - Rp) / n * 0.68);
    vo.forEach(function (v, i) { if (!(v > 0)) return; var y = Yv(v); s += '<rect x="' + (X(i) - bw / 2).toFixed(2) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(2) + '" height="' + (V[1] - y).toFixed(1) + '" fill="' + (!m && v >= 1.5 ? "#ff5459" : "#ffffff3a") + '" opacity="' + (GC.hi === "vo" || !GC.hi ? 1 : 0.6) + '"/>'; });
    if (!m) s += '<line x1="' + Lp + '" x2="' + (W - Rp) + '" y1="' + Yv(1.5).toFixed(1) + '" y2="' + Yv(1.5).toFixed(1) + '" stroke="#ffd21f" stroke-width=".7" stroke-dasharray="3 3"/>' + t(W - Rp + 4, Yv(1.5) + 3, "1.5×", "#ffd21f");
    s += '<text x="' + (Lp + 2) + '" y="' + (V[0] - 2) + '" fill="#fff" font-size="9.5" font-weight="600">' + (m ? "沪深300 成交额" : "300ETF×4 成交额 / 20日均") + "</text>";
    var lb = function (r) { return m ? r.d : r.d.slice(5); };
    s += t(Lp, 248, lb(R[0])) + t((Lp + W - Rp) / 2, 248, lb(R[n >> 1]), null, "middle") + t(W - Rp, 248, lb(R[n - 1]), null, "end");
    s += '<g id="gcXhJL"></g></svg>';
    GCV = { m: m, R: R, px: px, mf: mf, sh: sh, vo: vo, shM: shM, prM: prM, X: X, Yp: Yp, Yf: Yf, Ys: Ys, n: n, W: W, Lp: Lp, Rp: Rp, A: A, V: V, yi: yi };
    return s;
  }
  function gcCross(ev, root) {
    var cw = root.querySelector("#gcCwJL"), tb = root.querySelector("#gcTipJL"), g = root.querySelector("#gcXhJL"); if (!cw || !tb || !g || !GCV) return;
    var e = ev.touches ? ev.touches[0] : ev, r = cw.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * GCV.W, V = GCV;
    var i = Math.round((x - V.Lp) / (V.W - V.Lp - V.Rp) * (V.n - 1)); i = Math.max(0, Math.min(V.n - 1, i));
    var xx = V.X(i), h = '<line x1="' + xx + '" x2="' + xx + '" y1="' + V.A[0] + '" y2="' + V.V[1] + '" stroke="#fff" stroke-width=".6" stroke-dasharray="3 3"/>';
    if (GC.show.px) h += '<circle cx="' + xx + '" cy="' + V.Yp(V.px[i]) + '" r="3" fill="#fff"/>';
    if (GC.show.mf && V.mf[i] != null) h += '<circle cx="' + xx + '" cy="' + V.Yf(V.mf[i]) + '" r="3" fill="#ffb347"/>';
    if (GC.show.sh && !V.m && V.sh[i] != null) h += '<circle cx="' + xx + '" cy="' + V.Ys(V.sh[i]) + '" r="3" fill="#40d0e0"/>';
    
    g.innerHTML = h;
    var dp = i ? (V.px[i] / V.px[i - 1] - 1) * 100 : 0;
    tb.innerHTML = "<b>" + V.R[i].d + "</b><br>沪深300 " + V.px[i].toFixed(1) + (V.m ? "" : ' <span style="color:' + (dp >= 0 ? "#ff5459" : "#1fdc93") + '">' + (dp >= 0 ? "+" : "") + dp.toFixed(2) + "%</span>") +
      '<br><span style="color:#ffb347">主力累计 ' + V.yi(V.mf[i]) + "</span>" + (V.m ? "" : '<br><span style="color:#40d0e0">申赎 当日 ' + V.yi(V.shM[V.R[i].d]) + " · 累计 " + V.yi(V.sh[i]) + "</span>" + (V.prM[V.R[i].d] != null ? "<br>折溢价 " + (V.prM[V.R[i].d] >= 0 ? "+" : "") + V.prM[V.R[i].d].toFixed(2) + "%" : "") + "<br>成交 " + (V.vo[i] > 0 ? V.vo[i].toFixed(2) + "×" : "—"));
    tb.style.display = "block"; var pxl = xx / V.W * r.width; tb.style.left = (pxl > r.width / 2 ? pxl - tb.offsetWidth - 10 : pxl + 10) + "px";
  }
  function gcOff(root) { var tb = root.querySelector("#gcTipJL"), g = root.querySelector("#gcXhJL"); if (tb) tb.style.display = "none"; if (g) g.innerHTML = ""; }
  function renderMood(t, g) { /* 11-10 用户选A: 「大盘情绪」= 温度/涨停情绪/国家队 三格并排, 点哪格下面展开哪格(原明细原样), 下面一行今天主线 */
    var W = null; try { W = window.jlZtWeatherJL && window.jlZtWeatherJL.stage(); } catch (e) { W = null; }
    var Q = S.__tq, G2 = S.__gq, tab = S.mtab === "g" || S.mtab === "z" ? S.mtab : "t", op = !!S.open.m;
    var pill = function (txt, col) { return '<span class="mtS" style="background:' + col + '">' + txt + "</span>"; };
    var yi = function (v) { return isFinite(v) ? (v >= 0 ? "+" : "−") + (Math.abs(v) / 1e8).toFixed(1) + "亿" : "—"; };
    var cell = function (k, inner) { return '<div class="mtT' + (op && tab === k ? " on" : "") + '" data-jlmt="' + k + '">' + inner + "</div>"; };
    var tT = '<div class="mtK">温度</div>';
    if (Q && Q.t != null) {
      var f = Math.max(0, Math.min(100, Q.t)) / 100;
      tT += '<div class="mtD"><svg viewBox="0 0 62 34"><path d="M5 31 A26 26 0 0 1 57 31" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6" stroke-linecap="round"/><path d="M5 31 A26 26 0 0 1 57 31" fill="none" stroke="' + Q.zc + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="81.7" stroke-dashoffset="' + (81.7 * (1 - f)).toFixed(1) + '"/></svg><b style="color:' + Q.zc + '">' + Q.t + "</b></div>" +
        pill(esc(Q.st), "rgba(255,255,255,.14);color:" + Q.sc) + '<div class="mtM">' + (Q.p != null ? "20日分位 " + Q.p + "%" : Q.dt2 != null ? "比昨天 " + (Q.dt2 > 0 ? "▲" : Q.dt2 < 0 ? "▼" : "") + Math.abs(Q.dt2) : "") + "</div>";
    } else tT += '<div class="mtV">—</div><div class="mtM">采样中</div>';
    var tZ = '<div class="mtK">涨停情绪</div>' + (W ? '<div class="mtV" style="color:#ff5459">' + W.n + "</div>" + pill(esc(W.st), W.col) + '<div class="mtM">最高 ' + W.mx + " 板 · 晋级 " + (W.adv == null ? "—" : W.adv + "%") + "</div>" : '<div class="mtV">—</div><div class="mtM">涨停池未到</div>');
    var tG = '<div class="mtK">国家队</div>';
    if (G2 && isFinite(G2.v)) {
      var gc = G2.v >= 0 ? "#ff5459" : "#1fdc93", r = G2.run;
      tG += '<div class="mtV" style="color:' + gc + '">' + yi(G2.v) + "</div>" + (r && r.n ? pill("连" + (r.sg > 0 ? "入" : "出") + " " + r.n + " 天", r.sg > 0 ? "#e0383e" : "#109a68") : pill(G2.v >= 0 ? "流入" : "流出", G2.v >= 0 ? "#e0383e" : "#109a68")) + '<div class="mtM">' + esc(G2.vt || G2.lab) + (G2.asOf ? " · " + (String(G2.asOf) === today() ? "今日 " : "截至 ") + String(G2.asOf).slice(5) : "") + "</div>";
    } else tG += '<div class="mtV">—</div><div class="mtM">ETF资金未到</div>';
    var ml = Q && Q.ml && Q.ml.list && Q.ml.list.length ? Q.ml.list : null;
    var mainRow = ml ? '<div class="mtMain" data-jlmain="' + esc(ml[0].sec) + '">今天主线 <i>' + ml.slice(0, 3).map(function (o) { return esc(o.sec); }).join(" · ") + "</i><span>›</span></div>" : (Q && Q.ml && Q.ml.review ? '<div class="mtMain">今天主线 <i>待今日强度样本确认</i>' + (Q.ml.reviewDay ? '<small>最近复盘 ' + esc(String(Q.ml.reviewDay).slice(5)) + '</small>' : '') + '</div>' : "");
    var sum = '<div class="mtTs">' + cell("t", tT) + cell("z", tZ) + cell("g", tG) + "</div>" + mainRow;
    var bd = "";
    if (tab === "t") bd = t.body || '<div style="opacity:.7">采样中…</div>';
    else if (tab === "z") { try { bd = window.jlZtWeatherJL ? window.jlZtWeatherJL.html(S.wxk || "") : ""; } catch (e) { bd = ""; } bd = bd || '<div style="opacity:.7">涨停池未到</div>'; }
    else { var gch = ""; try { if (op) gch = gcHtml(); } catch (eGc) { gch = ""; } bd = gch + (g.body || ""); }   /* 11-13: 国家队页签上面加资金曲线, 原明细照旧在下面 */
    if (!document.getElementById("mtCssJL")) { var cs = document.createElement("style"); cs.id = "mtCssJL"; cs.textContent =
      ".mtTs{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:8px}.mtT{border-radius:13px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);padding:7px 5px 6px;text-align:center;cursor:pointer;color:#fff}" +
      ".mtT.on{border-color:rgba(255,210,31,.75);box-shadow:inset 0 0 0 1px rgba(255,210,31,.35)}.mtK{font-size:10.5px;font-weight:700}.mtV{font:800 19px/1.2 ui-monospace,Menlo,monospace;margin-top:3px}" +
      ".mtS{display:inline-block;font-size:10px;font-weight:800;border-radius:6px;padding:0 6px;margin-top:3px;color:#fff}.mtM{font-size:9.5px;margin-top:4px;line-height:1.35;font-weight:600}" +
      ".mtD{position:relative;width:60px;height:33px;margin:2px auto 0}.mtD svg{width:60px;height:33px;display:block}.mtD b{position:absolute;left:0;right:0;bottom:-3px;font:800 16px/1 ui-monospace,Menlo,monospace}" +
      ".mtMain{margin-top:7px;display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,.05);color:#fff;cursor:pointer}.mtMain i{font-style:normal;font-weight:800;color:#ff8a8e}.mtMain small{font-size:10px}.mtMain span{margin-left:auto}";
      document.head.appendChild(cs); }
    return { head: "<b>大盘情绪</b><small>" + (Q && Q.at ? esc(Q.at) + " 更新" : "") + "</small>", sum: sum, body: bd };
  }
  var moodBound = false;
  function bindMood(root) {
    if (moodBound) return; moodBound = true;
    var gcIn = function (ev) { return ev.target && ev.target.closest && ev.target.closest("#gcCwJL"); };
    root.addEventListener("mousemove", function (ev) { if (gcIn(ev)) gcCross(ev, root); });
    root.addEventListener("mouseleave", function () { gcOff(root); }, true);
    root.addEventListener("touchstart", function (ev) { if (gcIn(ev)) gcCross(ev, root); }, { passive: true });
    root.addEventListener("touchmove", function (ev) { if (gcIn(ev)) gcCross(ev, root); }, { passive: true });
    root.addEventListener("touchend", function () { gcOff(root); });
    root.addEventListener("click", function (ev) {
      var ml = ev.target && ev.target.closest ? ev.target.closest("[data-jlmain]") : null;
      if (ml && root.contains(ml)) { ev.stopPropagation(); try { window.jlOpenRecJL && window.jlOpenRecJL(ml.getAttribute("data-jlmain")); } catch (eML) {} return; }
      var gq = ev.target && ev.target.closest ? ev.target.closest("[data-gcp],[data-gcl],[data-gch]") : null;
      if (gq && root.contains(gq)) { ev.stopPropagation();
        if (gq.hasAttribute("data-gcp")) { GC.per = gq.getAttribute("data-gcp"); lsSet("jlv2_gc_per_v1", GC.per); }
        else if (gq.hasAttribute("data-gcl")) { var lk = gq.getAttribute("data-gcl"); GC.show[lk] = GC.show[lk] ? 0 : 1; lsSet("jlv2_gc_show_v1", GC.show); }
        else { var hk = gq.getAttribute("data-gch"); if (!hk) return; GC.hi = GC.hi === hk ? "" : hk; }
        paint(); return; }
      var el = ev.target && ev.target.closest ? ev.target.closest("[data-jlmt],[data-jlwx],[data-jlstk]") : null;
      if (!el || !root.contains(el)) return;
      ev.stopPropagation();
      if (el.hasAttribute("data-jlmt")) { var _k = el.getAttribute("data-jlmt"); if (S.open.m && S.mtab === _k) S.open.m = 0; else { S.open.m = 1; S.mtab = _k; } lsSet("jlv2_mtab_v1", S.mtab); lsSet("jlv2_open_v1", S.open); paint(); return; } /* 11-10: 点格子=开这格, 再点同格=收起 */
      if (el.hasAttribute("data-jlwx")) { var k = el.getAttribute("data-jlwx"); S.wxk = S.wxk === k ? "zt" : k; paint(); return; }
      if (el.getAttribute("data-jlstk") === "open" && typeof window.ydOpenStockJL === "function") window.ydOpenStockJL(el.getAttribute("data-c"), el.getAttribute("data-n"), +el.getAttribute("data-pc") || 0);
    });
  }
  function paint() {
    var root = ensureRoot();
    bindMood(root);
    var t = renderTemp(), g = renderGjd(), y = renderYd();
    /* 11-06 用户: 温度/国家队/情绪(涨停梯队)在首页多处重复→合成一张「市场情绪」总卡: 头三行摘要(闸灯+温度 / 情绪阶段 / 国家队), 展开分页签; 原温度v2/国家队B卡内容原样放进页签, 旧温度v1卡+国家队A卡隐藏(CSS, 代码不动) */
    var m = renderMood(t, g);
    var defs = [
      { k: "m", h: m.head, s: m.sum, b: m.body, tip: "点标题展开/收起" }
    ]; /* jl-home1108: 「大盘异动·分组」卡删(只一行计数+跳转, 与上证图上方「大盘异动」页重复); renderYd()照跑——分组计算事件日志依赖 */
    root.innerHTML = defs.map(function (d0) {
      var on = S.open[d0.k] ? " open" : "";
      return '<section class="jlv2' + on + '" data-k="' + d0.k + '"><h3>' + d0.h + '<span class="jchev">▸</span></h3>' + d0.s + '<div class="jbody">' + d0.b + '</div></section>';
    }).join("");
    Array.prototype.forEach.call(root.querySelectorAll("h3"), function (h) {
      h.onclick = function () {
        var sec = h.parentElement, k = sec.getAttribute("data-k");
        sec.classList.toggle("open");
        S.open[k] = sec.classList.contains("open") ? 1 : 0;
        lsSet("jlv2_open_v1", S.open);
      };
    });
  }

  /* ---------- 调度 ---------- */
  function onceDaily(fn) { fn(function () { }); }
  function boot() {
    try { paint(); } catch (eB0) {} /* jl-1084: 防爆盾——渲染任何异常不再杀死boot后续9个抓取调度(单卡bug不再放大成整模块消失) */
    fetchSnap(function () { paint(); });
    setTimeout(function () { fetchIdx(function () { paint(); }); }, 400);
    setTimeout(function () { fetchAtr(function () { paint(); fetchPremium(function () { paint(); }); }); }, 900);
    setTimeout(function () { fetchPools(function () { paint(); }); }, 1500);
    setTimeout(function () { fetchEtfs(function () { paint(); }); }, 2200);
    setTimeout(function () { fetchShares(function () { paint(); }); }, 3200);
    setTimeout(function () { fetchHot(function () { paint(); }); }, 3000);
    setTimeout(function () { fetchOwnYd(function () { paint(); }); }, 3600);
    setTimeout(function () { fetchTxMin(function () { paint(); }); }, 4200); /* jl-1077: 指数/成交额自算 */
  }
  var lastTick = 0;
  setInterval(function () {
    var n = Date.now();
    if (!mktLive()) {
      /* 12-07: 日间关闭轮询后，ETF日线可能在收盘后补发；前台页面若仍展示旧交易日，每5分钟补拉一次，拿到当日即停。
         仅补拉既有fetchEtfs，不改金额算法/四只300ETF合计口径；后台标签页不加请求。 */
      var _nd = new Date(n), _nw = _nd.getDay(), _nm = _nd.getHours() * 100 + _nd.getMinutes();
      var _e0 = S.etf && S.etf[0], _etfMissing = !(S.etf && S.etf.some(Boolean)), _etfStale = !!(_e0 && _e0.asOf && _e0.asOf < today());
      var _sn0 = lsGet("jlv2_snap_v1", null), _snapStale = !!(_sn0 && _sn0.td && _sn0.td < today());
      var _mt0 = lsGet("jinlin_mtemp_v1", null), _md0 = _mt0 && _mt0.data;
      var _rowsStale = !!(_md0 && _md0.td && (!Array.isArray(_md0.rows) || !_md0.rows.length || _md0.rowsTd !== today()));
      var _po0 = lsGet("jlv2_pool_v1", null), _poolDay = String(_po0 && _po0.qd || "").replace(/-/g, ""), _poolStale = !!(_poolDay && _poolDay < ymd());
      if (!document.hidden && _nw >= 1 && _nw <= 5 && _nm > 1505 && _nm <= 2300 && (_etfMissing || _etfStale || _snapStale || _poolStale || _rowsStale) && n - (S.etfNightTry || 0) > 5 * 60e3) {
        S.etfNightTry = n;
        if (_etfMissing || _etfStale) { ETF_HIST.flow = {}; fetchEtfs(function () { paint(); }); } /* 缺失/旧日期都补拉，并越过同阶段旧日线缓存 */
        if (_snapStale || _rowsStale) fetchSnap(function () { paint(); }); /* rows旧时也发当前快照，由index既有jl:mtsnap链补全A明细；rows到当日即停 */
        if (_poolStale) fetchPools(function () { paint(); }); /* fetchPools按ymd()实查，不用旧curTd；qd返回当日后板块强度下轮自动换日 */
      }
      return;
    }
    fetchSnap(function () { paint(); });
    if (n - lastTick > CFG.refrEtf) { lastTick = n; fetchIdx(function () { paint(); }); fetchEtfs(function () { paint(); }); fetchShares(function () { paint(); }); }
    fetchPools(function () { paint(); });
    if (nowMin() >= 931 && (!S.prem || S.prem.sess !== ymd()) && n - (S.premTryAt || 0) > 5 * 60e3 && (S.premTryD !== ymd() || (S.premTryN || 0) < 6)) { /* jl-B1-T1: 开盘后溢价仍属旧交易日→每5分钟补算一次(先刷日K拿到今天这根), 追上今天即停; 原只在boot算一次, 盘前打开整天停在错值 */
      S.premTryAt = n; if (S.premTryD !== ymd()) { S.premTryD = ymd(); S.premTryN = 0; } S.premTryN++; /* 节假日工作日sess追不上今天, 每天最多补6次 */
      fetchAtr(function () { fetchPremium(function () { paint(); }); });
    }
    fetchTxMin(function () { paint(); }); /* jl-1077: 分钟级自算(60s), 休市时mktLive闸住=冻结 */
    paint();
  }, CFG.refrLive);
  var visAt = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { visAt = Date.now(); return; }
    if (Date.now() - visAt > 2 * 60e3) boot(); // 回前台>2分钟全量补拉（沿用金粲节奏）
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

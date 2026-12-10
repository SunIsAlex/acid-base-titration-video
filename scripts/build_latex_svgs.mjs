#!/usr/bin/env node
/**
 * Offline Dual-Bank MathJax Pre-Renderer (TeX -> SVG, fontCache: "none")
 * Ivory Academic Editorial Palette:
 *   - window.__LATEX_SVGS__ (display: true, primary ink #1C2230, preserves \textcolor highlights)
 *   - window.__DIAG_SVGS__  (display: false, preserves currentColor for dynamic CSS inheritance)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);

const tex = new TeX({ packages: AllPackages });
const svg = new SVG({ fontCache: "none" });
const html = mathjax.document("", { InputJax: tex, OutputJax: svg });

const TEXT_PRIMARY = "#1C2230";

const DISPLAY_SPECS = {
  // Beat 1: Hero core principle
  hero_core: String.raw`\textcolor{#1A589E}{\mathrm{H}^+} + \textcolor{#CC363A}{\mathrm{OH}^-} = \mathrm{H_2O} \quad\Longrightarrow\quad \textcolor{#12865C}{c_{\text{待}} = \frac{c_{\text{标}} \cdot V_{\text{标}}}{V_{\text{待}}}}`,

  // Beat 2: Apparatus precision & flask rule
  burette_spec: String.raw`\text{滴定管精度：}\textcolor{#1A589E}{0.01\;\mathrm{mL}}\qquad \text{（}0\text{ 刻度在上，尖嘴无刻度）}`,
  flask_rule: String.raw`n_{\text{待}} = c_{\text{待}} \cdot V_{\text{待}} \quad\Longrightarrow\quad \text{锥形瓶}\textcolor{#CC363A}{\text{不可润洗}}\text{（留水不影响 } n_{\text{待}}\text{）}`,

  // Beat 3: Acid vs Alkali burette chemical reactions
  glass_corrosion: String.raw`\mathrm{SiO_2} + 2\textcolor{#CC363A}{\mathrm{OH}^-} = \mathrm{SiO_3^{2-}} + \mathrm{H_2O}\quad\textcolor{#CC363A}{\text{（黏结玻璃活塞！）}}`,
  acid_allowed: String.raw`\text{酸式管盛装：}\textcolor{#1A589E}{\mathrm{HCl},\;\mathrm{HNO_3},\;\mathrm{KMnO_4},\;\mathrm{Br_2}\text{水},\;\mathrm{FeCl_3}}`,
  alkali_allowed: String.raw`\text{碱式管盛装：}\textcolor{#12865C}{\mathrm{NaOH},\;\mathrm{KOH},\;\mathrm{Na_2CO_3}}\quad\text{（忌酸与强氧化剂）}`,

  // Beat 4: Prep & Rinse quantitative impact
  rinse_error: String.raw`\text{未润洗滴定管} \implies c_{\text{标}}\downarrow \implies V_{\text{标}}\uparrow \implies \textcolor{#CC363A}{c_{\text{待}}\text{ 偏高}}`,
  flask_rinse_error: String.raw`\text{误润洗锥形瓶} \implies n_{\text{待}}\uparrow \implies V_{\text{标}}\uparrow \implies \textcolor{#CC363A}{c_{\text{待}}\text{ 偏高}}`,

  // Beat 5: Operation formula & half-drop
  half_drop_val: String.raw`1\text{ 滴} \approx 0.04\;\mathrm{mL},\qquad \text{半滴} \approx \textcolor{#12865C}{0.02\;\mathrm{mL}}\;\text{（靠壁+洗瓶冲洗）}`,

  // Beat 6: Reading & parallax
  read_diff: String.raw`V_{\text{消耗}} = \textcolor{#1A589E}{V_{\text{终}}} - \textcolor{#C67810}{V_{\text{初}}}\qquad \text{（均需估读至 } 0.01\;\mathrm{mL}\text{）}`,
  parallax_rule: String.raw`\text{刻度上小下大：}\quad \textcolor{#CC363A}{\text{俯视读数偏小}},\quad \textcolor{#12865C}{\text{平视准确}},\quad \textcolor{#CC363A}{\text{仰视读数偏大}}`,

  // Beat 7: Error analysis cases
  err_master: String.raw`c_{\text{待}} = \frac{c_{\text{标}} \cdot (V_{\text{终}} - V_{\text{初}})}{V_{\text{待}}} \;\propto\; \textcolor{#1A589E}{V_{\text{标}}}`,
  err_case1: String.raw`\text{初俯终仰：}\; V_{\text{初}}\downarrow,\; V_{\text{终}}\uparrow \;\Longrightarrow\; V_{\text{标}}\uparrow \;\Longrightarrow\; \textcolor{#CC363A}{c_{\text{待}}\text{ 偏高}}`,
  err_case2: String.raw`\text{初仰终俯：}\; V_{\text{初}}\uparrow,\; V_{\text{终}}\downarrow \;\Longrightarrow\; V_{\text{标}}\downarrow \;\Longrightarrow\; \textcolor{#1A589E}{c_{\text{待}}\text{ 偏低}}`,
  err_case3: String.raw`\text{初有气泡、终消失：}\; V_{\text{标}}\text{ 计入气泡体积} \implies V_{\text{标}}\uparrow \implies \textcolor{#CC363A}{c_{\text{待}}\text{ 偏高}}`,

  // Beat 8: pH jump calculation
  ph_jump_eq: String.raw`0.1000\;\mathrm{mol\cdot L^{-1}}\;\mathrm{NaOH} \;\longrightarrow\; 20.00\;\mathrm{mL}\; 0.1000\;\mathrm{mol\cdot L^{-1}}\;\mathrm{HCl}`,
  ph_jump_val: String.raw`V:\; 19.98 \to 20.02\;\mathrm{mL}\;(\pm 0.1\%) \;\Longrightarrow\; \textcolor{#12865C}{\mathrm{pH}:\; 4.30 \longrightarrow 9.70}`,

  // Beat 9: Indicators ranges
  ind_mo: String.raw`\text{甲基橙：}\; \textcolor{#CC363A}{\text{红}}\;\xleftarrow{\;3.1\;}\;\textcolor{#C67810}{\text{橙}}\;\xrightarrow{\;4.4\;}\;\textcolor{#B58900}{\text{黄}}`,
  ind_ph: String.raw`\text{酚酞：}\; \textcolor{#64748B}{\text{无色}}\;\xleftarrow{\;8.2\;}\;\textcolor{#D93B6B}{\text{浅粉红}}\;\xrightarrow{\;10.0\;}\;\textcolor{#CC363A}{\text{红}}`,
  ind_lit: String.raw`\text{石蕊：}\; \textcolor{#CC363A}{\text{红}}\;\xleftarrow{\;5.0\;}\;\textcolor{#6C48A6}{\text{紫}}\;\xrightarrow{\;8.0\;}\;\textcolor{#1A589E}{\text{蓝}}\quad\textcolor{#CC363A}{\text{（范围宽，不用）}}`,

  // Beat 10: Salt hydrolysis & selection
  sel_weak_acid: String.raw`\mathrm{CH_3COOH} + \mathrm{NaOH} = \mathrm{CH_3COONa} + \mathrm{H_2O} \;\;(\mathrm{pH}\approx 8.7) \implies \textcolor{#D93B6B}{\text{选酚酞}}`,
  sel_weak_base: String.raw`\mathrm{NH_3\cdot H_2O} + \mathrm{HCl} = \mathrm{NH_4Cl} + \mathrm{H_2O} \;\;(\mathrm{pH}\approx 5.3) \implies \textcolor{#C67810}{\text{选甲基橙}}`,

  // Beat 11: Synthesis compact formulas
  syn_f1: String.raw`\mathrm{SiO_2} + 2\mathrm{OH}^- = \mathrm{SiO_3^{2-}} + \mathrm{H_2O}`,
  syn_f2: String.raw`c_{\text{待}} = \frac{c_{\text{标}}(V_{\text{终}} - V_{\text{初}})}{V_{\text{待}}}`,
  syn_f3: String.raw`\text{甲基橙 } 3.1\text{–}4.4 \quad|\quad \text{酚酞 } 8.2\text{–}10.0`,
  syn_f4: String.raw`\Delta V = \pm 0.02\;\mathrm{mL} \implies \Delta\mathrm{pH} = 5.4`,

  // Practice Part (Beats 12-17: Real Crawled GaoKao & Beijing High School Questions)
  ex1_ans: String.raw`\textcolor{#CC363A}{\text{① 锥形瓶禁润洗}}\;|\;\textcolor{#CC363A}{\text{③ 禁用石蕊}}\;|\;\textcolor{#CC363A}{\text{⑤ 滴定管必润洗}}\;|\;\textcolor{#CC363A}{\text{⑦ 眼盯锥形瓶}} \implies \textcolor{#12865C}{\mathbf{D}}`,
  ex2_hint: String.raw`V_{\text{放出}} = (25.00 - 5.00)\;\mathrm{mL} + \textcolor{#CC363A}{V_{\text{尖嘴无刻度}}}`,
  ex2_ans: String.raw`V_{\text{总}} = 20.00\;\mathrm{mL} + V_{\text{尖嘴}} \;\textcolor{#12865C}{>\; 20.00\;\mathrm{mL}} \implies \textcolor{#12865C}{\mathbf{C}}`,
  ex3_hint: String.raw`\text{终俯视} \implies V_{\text{终}}\downarrow \implies V_{\text{标}} = V_{\text{终}} - V_{\text{初}}\downarrow`,
  ex3_ans: String.raw`c(\mathrm{HCl}) = \frac{c_{\text{标}}\cdot V_{\text{标}}\downarrow}{V_{\text{待}}} \implies \textcolor{#1A589E}{\text{偏低}} \implies \textcolor{#12865C}{\mathbf{C}}`,
  ex4_hint: String.raw`\mathrm{B_4O_7^{2-}} + 2\mathrm{H^+} + 5\mathrm{H_2O} = 4\mathrm{H_3BO_3}\quad(\text{弱酸性终点})`,
  ex4_ans: String.raw`\text{终点显弱酸性} \implies \text{选}\textcolor{#C67810}{\text{甲基橙 }(3.1\text{–}4.4)}\;(\text{黄}\to\text{橙}) \implies \textcolor{#12865C}{\mathbf{C}}`,
  ex5_hint: String.raw`\text{舍弃第 3 组 }(24.10\;\mathrm{mL})\implies \bar{V} = \frac{20.00 + 19.99 + 20.01}{3} = \textcolor{#12865C}{20.00\;\mathrm{mL}}`,
  ex5_ans: String.raw`c(\mathrm{NaOH}) = \frac{0.1000 \times 20.00}{25.00} = \textcolor{#12865C}{0.0800\;\mathrm{mol\cdot L^{-1}}}\;(\text{4位有效数字}) \implies \textcolor{#12865C}{\mathbf{B}}`,
  ex6_hint: String.raw`c(\mathrm{HA}) = \frac{0.10 \times 20.00}{10.00} = 0.20\;\mathrm{mol\cdot L^{-1}},\quad K_a \approx \frac{(10^{-3})^2}{0.20} = \textcolor{#1A589E}{5\times 10^{-6}}`,
  ex6_ans: String.raw`\text{终点生成 }\mathrm{NaA}\text{ 水解显}\textcolor{#D93B6B}{\text{碱性}}\implies \text{必选}\textcolor{#D93B6B}{\text{酚酞}}\text{（非甲基橙）}\implies \textcolor{#12865C}{\mathbf{D}}`,
};

const DIAG_SPECS = {
  // Ions & formulas for canvas overlays and inline text
  H_plus: String.raw`\mathrm{H}^+`,
  OH_minus: String.raw`\mathrm{OH}^-`,
  H2O: String.raw`\mathrm{H_2O}`,
  HCl: String.raw`\mathrm{HCl}`,
  NaOH: String.raw`\mathrm{NaOH}`,
  KMnO4: String.raw`\mathrm{KMnO_4}`,
  HNO3: String.raw`\mathrm{HNO_3}`,
  SiO2: String.raw`\mathrm{SiO_2}`,
  SiO3_2m: String.raw`\mathrm{SiO_3^{2-}}`,
  MnO4_m: String.raw`\mathrm{MnO_4^-}`,
  Na2CO3: String.raw`\mathrm{Na_2CO_3}`,
  CH3COOH: String.raw`\mathrm{CH_3COOH}`,
  CH3COONa: String.raw`\mathrm{CH_3COONa}`,
  NH3H2O: String.raw`\mathrm{NH_3\cdot H_2O}`,
  NH4Cl: String.raw`\mathrm{NH_4Cl}`,

  // Quantities & units
  pH: String.raw`\mathrm{pH}`,
  pH_eq7: String.raw`\mathrm{pH}=7.00`,
  pH_jump_badge: String.raw`\mathrm{pH}:\;4.30 \to 9.70`,
  vol_axis: String.raw`V(\mathrm{NaOH})\;/\;\mathrm{mL}`,
  vol_axis_gen: String.raw`V_{\text{标}}\;/\;\mathrm{mL}`,
  prec_001: String.raw`0.01\;\mathrm{mL}`,
  half_drop: String.raw`\pm 0.02\;\mathrm{mL}`,
  conc_01: String.raw`0.1000\;\mathrm{mol\cdot L^{-1}}`,
  v_init: String.raw`V_{\text{初}}`,
  v_final: String.raw`V_{\text{终}}`,
  v_std: String.raw`V_{\text{标}}`,
  v_diff: String.raw`\Delta V = V_{\text{终}} - V_{\text{初}}`,
  c_unk: String.raw`c_{\text{待}}`,
  c_std: String.raw`c_{\text{标}}`,
  n_unk: String.raw`n_{\text{待}}`,
  deg_180: String.raw`180^\circ`,
  deg_45: String.raw`45^\circ\text{–}60^\circ`,
  sec_30: String.raw`30\;\mathrm{s}`,
  range_mo: String.raw`3.1\text{–}4.4`,
  range_lit: String.raw`5.0\text{–}8.0`,
  range_ph: String.raw`8.2\text{–}10.0`,
  jump_wa: String.raw`7.7\text{–}9.7`,
  jump_wb: String.raw`4.3\text{–}6.3`,
  jump_ss: String.raw`4.3\text{–}9.7`,

  // Curve badges
  curve_ss: String.raw`\mathrm{NaOH} \to \mathrm{HCl}`,
  curve_wa: String.raw`\mathrm{NaOH} \to \mathrm{CH_3COOH}`,
  curve_wb: String.raw`\mathrm{HCl} \to \mathrm{NH_3\cdot H_2O}`,
  read_1840: String.raw`18.40\;\mathrm{mL}`,
  read_1810: String.raw`18.10\;\mathrm{mL}`,
  read_1875: String.raw`18.75\;\mathrm{mL}`,
  borax: String.raw`\mathrm{Na_2B_4O_7}`,
  H3BO3: String.raw`\mathrm{H_3BO_3}`,
  HA: String.raw`\mathrm{HA}`,
  NaA: String.raw`\mathrm{NaA}`,
  Ka_val: String.raw`K_a \approx 5\times 10^{-6}`,
  charge_bal: String.raw`c(\mathrm{A^-})+c(\mathrm{OH^-})=c(\mathrm{Na^+})+c(\mathrm{H^+})`,
  ml_20: String.raw`20.00\;\mathrm{mL}`,
  ml_25: String.raw`25.00\;\mathrm{mL}`,
  ml_10: String.raw`10.00\;\mathrm{mL}`,
  ml_5: String.raw`5.00\;\mathrm{mL}`,
  c_00800: String.raw`0.0800\;\mathrm{mol\cdot L^{-1}}`,
  c_020: String.raw`0.20\;\mathrm{mol\cdot L^{-1}}`,
  c_010: String.raw`0.10\;\mathrm{mol\cdot L^{-1}}`,
  v_bar: String.raw`\bar{V} = 20.00\;\mathrm{mL}`,
};

function renderLatex(formula, display, rewritePrimary) {
  const node = html.convert(formula, { display });
  const raw = adaptor.innerHTML(node);
  const m = raw.match(/<svg[\s\S]*<\/svg>/);
  if (!m) throw new Error(`No SVG generated for: ${formula}`);
  let svgStr = m[0];
  if (rewritePrimary) {
    svgStr = svgStr.replace(/stroke="currentColor"/g, `stroke="${TEXT_PRIMARY}"`);
    svgStr = svgStr.replace(/fill="currentColor"/g, `fill="${TEXT_PRIMARY}"`);
  }
  return svgStr;
}

const displayOut = {};
for (const [k, f] of Object.entries(DISPLAY_SPECS)) {
  displayOut[k] = renderLatex(f, true, true);
}

const diagOut = {};
for (const [k, f] of Object.entries(DIAG_SPECS)) {
  diagOut[k] = renderLatex(f, false, false);
}

const js =
  `// Auto-generated by scripts/build_latex_svgs.mjs (Offline MathJax SVG, fontCache: "none")\n` +
  `window.__LATEX_SVGS__ = ${JSON.stringify(displayOut, null, 2)};\n` +
  `window.__DIAG_SVGS__ = ${JSON.stringify(diagOut, null, 2)};\n`;

const outPath = path.join(ROOT, "latex_svgs.js");
fs.writeFileSync(outPath, js, "utf8");
console.log(
  `Compiled ${Object.keys(displayOut).length} display SVGs + ${Object.keys(diagOut).length} diagram SVGs -> ${outPath} (${(js.length / 1024).toFixed(1)} KB)`
);

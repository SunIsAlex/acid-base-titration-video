#!/usr/bin/env python3
"""
Generate SHA1-cached per-segment Chinese chemistry narration (edge-tts zh-CN-YunyangNeural),
studio-EQ voice track, warm Ivory Academic Editorial ambient pad (Fmaj7-Cmaj7-Dm7-Bbmaj7),
exact-synced beats.json, beats_data.js, and acid_base_titration.srt.
"""
import asyncio
import hashlib
import json
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
CACHE = BUILD / "tts_cache"
BUILD.mkdir(parents=True, exist_ok=True)
CACHE.mkdir(parents=True, exist_ok=True)

SR = 48000
VOICE = "zh-CN-YunyangNeural"
RATE = "-2%"
PITCH = "-2Hz"
VOCAL_EQ = "highpass=f=80,equalizer=f=220:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.5:g=-1.4"

LEAD = 0.55
SEG_GAP = 0.34
TAIL = 0.85

# Each segment: (subtitle_display_zh, spoken_tts_zh)
RAW_BEATS = [
    {
        "id": "hook_precision",
        "act": "PART 01 · 滴定的精度奇迹",
        "title": "半滴之差，如何让 pH 瞬间跨越五个单位？",
        "view": "view-hero",
        "segments": [
            (
                "一滴标准液大约只有 0.04 毫升，但在酸碱中和滴定中，仅仅多滴半滴，溶液 pH 就能瞬间暴涨五个单位。",
                "一滴标准液大约只有零点零四毫升，但在酸碱中和滴定中，仅仅多滴半滴，溶液pH就能瞬间暴涨五个单位。",
            ),
            (
                "借助这一陡峭突跃，我们只需用已知浓度的标准液，就能把未知酸碱的浓度精确测到小数点后四位。",
                "借助这一陡峭突跃，我们只需用已知浓度的标准液，就能把未知酸碱的浓度精确测到小数点后四位。",
            ),
            (
                "今天，我们用清晰动画拆解高中化学酸碱滴定：实验器材、酸碱滴定管操作、读数误差与指示剂选择。",
                "今天，我们用清晰动画拆解高中化学酸碱滴定：实验器材、酸碱滴定管操作、读数误差与指示剂选择。",
            ),
        ],
        "sfx_rel": [(0.05, "chime", 0.36), (0.36, "pop", 0.32), (0.72, "whoosh", 0.30)],
    },
    {
        "id": "apparatus_overview",
        "act": "PART 02 · 实验器材总览",
        "title": "滴定台上的精密仪器：从滴定管到锥形瓶",
        "view": "view-split",
        "segments": [
            (
                "一套标准酸碱中和滴定装置，由铁架台、滴定管夹、酸式与碱式滴定管、锥形瓶、白纸与洗瓶组成。",
                "一套标准酸碱中和滴定装置，由铁架台、滴定管夹、酸式与碱式滴定管、锥形瓶、白纸与洗瓶组成。",
            ),
            (
                "核心主角是滴定管：它的零刻度在最上方，常见规格为 25 毫升或 50 毫升，最小分度 0.1 毫升，可估读至 0.01 毫升。",
                "核心主角是滴定管：它的零刻度在最上方，常见规格为二十五毫升或五十毫升，最小分度零点一毫升，可估读至零点零一毫升。",
            ),
            (
                "特别注意：最下方刻度线到尖嘴之间没有刻度，因此滴定管的实际容积大于标称容积，绝不能放空来计量。",
                "特别注意：最下方刻度线到尖嘴之间没有刻度，因此滴定管的实际容积大于标称容积，绝不能放空来计量。",
            ),
            (
                "下方锥形瓶用来盛放待测液，瓶底垫一张白纸，能让终点瞬间的微弱变色一目了然。",
                "下方锥形瓶用来盛放待测液，瓶底垫一张白纸，能让终点瞬间的微弱变色一目了然。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.30, "pop", 0.30), (0.60, "tick", 0.28), (0.84, "pop", 0.28)],
    },
    {
        "id": "acid_vs_alkali_burette",
        "act": "PART 02 · 酸式与碱式滴定管",
        "title": "玻璃活塞 vs 橡胶玻璃珠：为何绝对不能混用？",
        "view": "view-split",
        "segments": [
            (
                "滴定管分为酸式和碱式两种，区别全在下端控液结构：酸式是磨砂玻璃活塞，碱式是橡胶管内嵌玻璃珠。",
                "滴定管分为酸式和碱式两种，区别全在下端控液结构：酸式是磨砂玻璃活塞，碱式是橡胶管内嵌玻璃珠。",
            ),
            (
                "酸式滴定管专门盛装酸性溶液，以及高锰酸钾、溴水、硝酸、氯化铁等强氧化性溶液。",
                "酸式滴定管专门盛装酸性溶液，以及高锰酸钾、溴水、硝酸、氯化铁等强氧化性溶液。",
            ),
            (
                "但它绝不能装碱液！因为玻璃中的二氧化硅会与氢氧根反应生成黏性硅酸钠，把磨砂活塞牢牢黏死。",
                "但它绝不能装碱液！因为玻璃中的二氧化硅会与氢氧根反应生成黏性硅酸钠，把磨砂活塞牢牢黏死。",
            ),
            (
                "碱式滴定管则盛装氢氧化钠、碳酸钠等碱性溶液；若装入酸或强氧化剂，橡胶管会迅速老化腐蚀漏液。",
                "碱式滴定管则盛装氢氧化钠、碳酸钠等碱性溶液；若装入酸或强氧化剂，橡胶管会迅速老化腐蚀漏液。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.28, "pop", 0.30), (0.56, "tick", 0.34), (0.82, "pop", 0.30)],
    },
    {
        "id": "burette_prep_rinse",
        "act": "PART 03 · 装液前五步规范",
        "title": "检漏、水洗、润洗：为什么锥形瓶严禁润洗？",
        "view": "view-split",
        "segments": [
            (
                "正式滴定前必须牢记五步口诀：检漏、水洗、润洗、装液、排气泡调零。",
                "正式滴定前必须牢记五步口诀：检漏、水洗、润洗、装液、排气泡调零。",
            ),
            (
                "第一步检漏：注入少量水直立静置，观察活塞或橡胶管是否渗漏；酸式活塞还要旋转 180 度复检一次。",
                "第一步检漏：注入少量水直立静置，观察活塞或橡胶管是否渗漏；酸式活塞还要旋转一百八十度复检一次。",
            ),
            (
                "蒸馏水洗净后，必须用待装标准液润洗滴定管二至三次：倾斜转动润湿内壁，再从下端尖嘴全部放出。",
                "蒸馏水洗净后，必须用待装标准液润洗滴定管二至三次：倾斜转动润湿内壁，再从下端尖嘴全部放出。",
            ),
            (
                "若漏掉润洗，残留水膜会稀释标准液，导致消耗体积偏大；但锥形瓶严禁润洗，留有少量蒸馏水对结果毫无影响！",
                "若漏掉润洗，残留水膜会稀释标准液，导致消耗体积偏大；但锥形瓶严禁润洗，留有少量蒸馏水对结果毫无影响！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.30), (0.26, "tick", 0.28), (0.55, "pop", 0.30), (0.84, "chime", 0.36)],
    },
    {
        "id": "burette_bubbles_operation",
        "act": "PART 03 · 排气泡与滴定手势",
        "title": "排气泡神技与标准手势：左手控液、右手摇瓶、眼看瓶内",
        "view": "view-split",
        "segments": [
            (
                "装液后必须排尽尖嘴气泡。酸式管只需快速打开活塞，借急流把气泡冲出；碱式管则大有讲究。",
                "装液后必须排尽尖嘴气泡。酸式管只需快速打开活塞，借急流把气泡冲出；碱式管则大有讲究。",
            ),
            (
                "排碱式管气泡时，要把尖嘴向上弯曲 45 到 60 度，轻轻挤压玻璃珠稍上方的橡胶管，让气泡随液流向上冲出。",
                "排碱式管气泡时，要把尖嘴向上弯曲四十五到六十度，轻轻挤压玻璃珠稍上方的橡胶管，让气泡随液流向上冲出。",
            ),
            (
                "滴定时遵循黄金配合：左手控制滴定管——酸式左手绕管握柄防拉出，碱式轻捏玻璃珠上方留缝，切忌下拉玻璃珠。",
                "滴定时遵循黄金配合：左手控制滴定管——酸式左手绕管握柄防拉出，碱式轻捏玻璃珠上方留缝，切忌下拉玻璃珠。",
            ),
            (
                "右手平稳做圆周摇动锥形瓶，双眼始终紧盯瓶内溶液颜色！临近终点改逐滴滴加，甚至靠壁加半滴并用洗瓶冲下。",
                "右手平稳做圆周摇动锥形瓶，双眼始终紧盯瓶内溶液颜色！临近终点改逐滴滴加，甚至靠壁加半滴并用洗瓶冲下。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.28, "pop", 0.34), (0.60, "tick", 0.30), (0.86, "chime", 0.34)],
    },
    {
        "id": "reading_meniscus_parallax",
        "act": "PART 04 · 读数规范与光路原理",
        "title": "凹液面与仰俯视：看懂光路，再也不用死记口诀",
        "view": "view-split",
        "segments": [
            (
                "读数前先让滴定管垂直静置一两分钟，待内壁附着液流净，并将初液面调至零刻度或零刻度以下某一刻度。",
                "读数前先让滴定管垂直静置一两分钟，待内壁附着液流净，并将初液面调至零刻度或零刻度以下某一刻度。",
            ),
            (
                "读数时视线必须与无色凹液面最低处相切，并估读到小数点后两位，例如 18.40 毫升，末位零绝不能省略。",
                "读数时视线必须与无色凹液面最低处相切，并估读到小数点后两位，例如十八点四零毫升，末位零绝不能省略。",
            ),
            (
                "因为滴定管刻度上小下大，俯视时视线斜向下穿过液面最低点，打在管壁更靠上的刻度，读数必然偏小。",
                "因为滴定管刻度上小下大，俯视时视线斜向下穿过液面最低点，打在管壁更靠上的刻度，读数必然偏小。",
            ),
            (
                "相反，仰视时视线斜向上穿过液面最低点，落在更靠下的刻度，读数必然偏大——记作：俯小、平准、仰大！",
                "相反，仰视时视线斜向上穿过液面最低点，落在更靠下的刻度，读数必然偏大——记作：俯小、平准、仰大！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.30), (0.30, "tick", 0.32), (0.56, "pop", 0.32), (0.82, "chime", 0.38)],
    },
    {
        "id": "reading_error_analysis",
        "act": "PART 04 · 高考高频误差分析",
        "title": "一切误差归于一点：消耗体积 V 标是变大还是变小？",
        "view": "view-split",
        "segments": [
            (
                "高考误差分析万变不离其宗：看 c 待等于 c 标乘 V 标除以 V 待，所有操作失误最终都转化为 V 标的偏大或偏小。",
                "高考误差分析万变不离其宗：看c待等于c标乘V标除以V待，所有操作失误最终都转化为V标的偏大或偏小。",
            ),
            (
                "情况一：滴定前俯视、滴定后仰视。初读数偏小、终读数偏大，两者相减使 V 标偏大，测定浓度偏高。",
                "情况一：滴定前俯视、滴定后仰视。初读数偏小、终读数偏大，两者相减使V标偏大，测定浓度偏高。",
            ),
            (
                "情况二：滴定前仰视、滴定后俯视。初读数偏大、终读数偏小，差值 V 标偏小，测定浓度偏低。",
                "情况二：滴定前仰视、滴定后俯视。初读数偏大、终读数偏小，差值V标偏小，测定浓度偏低。",
            ),
            (
                "情况三：滴定前尖嘴留有气泡、终点时气泡消失，气泡体积被算进消耗液里，导致 V 标偏大，浓度同样偏高。",
                "情况三：滴定前尖嘴留有气泡、终点时气泡消失，气泡体积被算进消耗液里，导致V标偏大，浓度同样偏高。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.30), (0.28, "pop", 0.32), (0.56, "pop", 0.32), (0.82, "tick", 0.34)],
    },
    {
        "id": "ph_jump_curve",
        "act": "PART 05 · 滴定曲线与 pH 突跃",
        "title": "为什么指示剂不需要恰好在 pH = 7 变色？",
        "view": "view-split",
        "segments": [
            (
                "我们用 0.1000 摩尔每升氢氧化钠，滴定 20.00 毫升同浓度盐酸，画出实时 pH 滴定曲线。",
                "我们用零点一零零零摩尔每升氢氧化钠，滴定二十点零零毫升同浓度盐酸，画出实时pH滴定曲线。",
            ),
            (
                "前 19.98 毫升，溶液 pH 上升极为平缓，从 1.00 才缓缓走到 4.30。",
                "前十九点九八毫升，溶液pH上升极为平缓，从一点零零才缓缓走到四点三零。",
            ),
            (
                "但就在 19.98 到 20.02 毫升这仅仅一滴的窗口内，pH 如火箭般从 4.30 垂直拉升到 9.70，跨度高达 5.4！",
                "但就在十九点九八到二十点零二毫升这仅仅一滴的窗口内，pH如火箭般从四点三零垂直拉升到九点七零，跨度高达五点四！",
            ),
            (
                "这就是 pH 突跃范围。只要指示剂的变色区间落入突跃内，终点体积误差就在千分之一以内，精准可靠！",
                "这就是pH突跃范围。只要指示剂的变色区间落入突跃内，终点体积误差就在千分之一以内，精准可靠！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.30), (0.35, "tick", 0.28), (0.58, "chime", 0.42), (0.85, "pop", 0.30)],
    },
    {
        "id": "indicators_ranges",
        "act": "PART 05 · 指示剂与变色范围",
        "title": "三大酸碱指示剂变色谱图与终点判定金句",
        "view": "view-split",
        "segments": [
            (
                "高中酸碱滴定必须牢记三种指示剂的精确变色范围。首先是甲基橙：3.1 到 4.4，由红变橙再变黄，落在酸性区。",
                "高中酸碱滴定必须牢记三种指示剂的精确变色范围。首先是甲基橙：三点一到四点四，由红变橙再变黄，落在酸性区。",
            ),
            (
                "其次是酚酞：8.2 到 10.0，由无色变浅粉红再变深红，落在碱性区，从无色到浅红肉眼极易捕捉。",
                "其次是酚酞：八点二到十点零，由无色变浅粉红再变深红，落在碱性区，从无色到浅红肉眼极易捕捉。",
            ),
            (
                "至于石蕊，变色范围宽达 5.0 到 8.0，红紫蓝过渡模糊，因此中和滴定一般绝不选用石蕊！",
                "至于石蕊，变色范围宽达五点零到八点零，红紫蓝过渡模糊，因此中和滴定一般绝不选用石蕊！",
            ),
            (
                "终点判定模板必背：滴入最后半滴标准液，溶液变色且半分钟内不褪色，即为达到滴定终点。",
                "终点判定模板必背：滴入最后半滴标准液，溶液变色且半分钟内不褪色，即为达到滴定终点。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.30), (0.25, "pop", 0.32), (0.52, "tick", 0.30), (0.82, "chime", 0.38)],
    },
    {
        "id": "indicator_selection_rules",
        "act": "PART 05 · 指示剂选型铁律",
        "title": "看终点盐类水解：强碱弱酸选酚酞，强酸弱碱甲基橙",
        "view": "view-split",
        "segments": [
            (
                "强酸强碱互滴时，突跃宽达 4.3 到 9.7，同时覆盖甲基橙和酚酞，因此两者任选其一都可以。",
                "强酸强碱互滴时，突跃宽达四点三到九点七，同时覆盖甲基橙和酚酞，因此两者任选其一都可以。",
            ),
            (
                "若用氢氧化钠滴定醋酸，终点生成醋酸钠水解显碱性，pH 约 8.7，突跃上移至 7.7 到 9.7，必须选用酚酞！",
                "若用氢氧化钠滴定醋酸，终点生成醋酸钠水解显碱性，pH约八点七，突跃上移至七点七到九点七，必须选用酚酞！",
            ),
            (
                "若用盐酸滴定氨水，终点生成氯化铵水解显酸性，pH 约 5.3，突跃下移至 4.3 到 6.3，必须选用甲基橙！",
                "若用盐酸滴定氨水，终点生成氯化铵水解显酸性，pH约五点三，突跃下移至四点三到六点三，必须选用甲基橙！",
            ),
            (
                "而弱酸与弱碱互滴没有明显突跃，不能用指示剂直接滴定。牢记：强碱弱酸选酚酞，强酸弱碱甲基橙！",
                "而弱酸与弱碱互滴没有明显突跃，不能用指示剂直接滴定。牢记：强碱弱酸选酚酞，强酸弱碱甲基橙！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.30), (0.30, "pop", 0.32), (0.58, "pop", 0.32), (0.86, "chime", 0.42)],
    },
    {
        "id": "synthesis_cheat_sheet",
        "act": "PART 06 · 知识全景复盘",
        "title": "酸碱中和滴定 · 四大核心模块一图掌握",
        "view": "view-synthesis",
        "segments": [
            (
                "一图复盘酸碱中和滴定四大模块：器材上，酸管玻璃活塞忌碱，碱管橡胶玻璃珠忌酸与强氧化剂。",
                "一图复盘酸碱中和滴定四大模块：器材上，酸管玻璃活塞忌碱，碱管橡胶玻璃珠忌酸与强氧化剂。",
            ),
            (
                "操作上，检漏水洗润洗装液排气泡，滴定管必润洗而锥形瓶严禁润洗；左手控管，右手摇瓶，双眼盯色。",
                "操作上，检漏水洗润洗装液排气泡，滴定管必润洗而锥形瓶严禁润洗；左手控管，右手摇瓶，双眼盯色。",
            ),
            (
                "读数上，估读至 0.01 毫升，俯小平准仰大，一切误差回归消耗体积；指示剂看突跃，甲基橙 3.1 到 4.4，酚酞 8.2 到 10.0。",
                "读数上，估读至零点零一毫升，俯小平准仰大，一切误差回归消耗体积；指示剂看突跃，甲基橙三点一到四点四，酚酞八点二到十点零。",
            ),
            (
                "掌握了全部理论后，现在进入真题实战演练：用六道精选全国高考与北京重点校真题，检验你的实战功底！",
                "掌握了全部理论后，现在进入真题实战演练：用六道精选全国高考与北京重点校真题，检验你的实战功底！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.32, "pop", 0.28), (0.64, "pop", 0.28), (0.90, "chime", 0.46)],
    },
    {
        "id": "practice_q1_ops",
        "act": "PART 07 · 真题实战 Q1 / 06",
        "title": "真题演练 1：中和滴定四大操作雷区一次排净",
        "view": "view-exercise",
        "segments": [
            (
                "第一题来自鲁科版经典题库：用标准盐酸滴定未知氢氧化钠，请先暂停五秒，找出存在错误的步骤组合。",
                "第一题来自鲁科版经典题库：用标准盐酸滴定未知氢氧化钠，请先暂停五秒，找出存在错误的步骤组合。",
            ),
            (
                "思路点拨：逐一核对四大铁律——锥形瓶严禁润洗，滴定管必须用标准液润洗，指示剂禁用石蕊，双眼要盯瓶内颜色。",
                "思路点拨：逐一核对四大铁律——锥形瓶严禁润洗，滴定管必须用标准液润洗，指示剂禁用石蕊，双眼要盯瓶内颜色。",
            ),
            (
                "答案揭晓：选 D！步骤一、三、五、七全踩了经典雷区，只有步骤六左手控活塞、右手摇锥形瓶完全正确。",
                "答案揭晓：选D！步骤一、三、五、七全踩了经典雷区，只有步骤六左手控活塞、右手摇锥形瓶完全正确。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.38, "tick", 0.34), (0.66, "chime", 0.44)],
    },
    {
        "id": "practice_q2_ungraduated",
        "act": "PART 07 · 真题实战 Q2 / 06",
        "title": "真题演练 2：25 mL 滴定管从 5.00 mL 全部放出是多少？",
        "view": "view-exercise",
        "segments": [
            (
                "第二题考查滴定管结构陷阱：25 毫升酸式滴定管液面在 5.00 毫升处，若把溶液全部放出收集，体积是多少？先暂停思考。",
                "第二题考查滴定管结构陷阱：二十五毫升酸式滴定管液面在五点零零毫升处，若把溶液全部放出收集，体积是多少？先暂停思考。",
            ),
            (
                "思路点拨：千万别直接二十五减五等于二十！别忘了 25.00 刻度线下方到尖嘴之间没有刻度，但里面全装着盐酸！",
                "思路点拨：千万别直接二十五减五等于二十！别忘了二十五点零零刻度线下方到尖嘴之间没有刻度，但里面全装着盐酸！",
            ),
            (
                "答案揭晓：选 C！刻度段已有 20.00 毫升，加上尖嘴无刻度段的液体，全部放出总体积必然大于 20.00 毫升。",
                "答案揭晓：选C！刻度段已有二十点零零毫升，加上尖嘴无刻度段的液体，全部放出总体积必然大于二十点零零毫升。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.38, "tick", 0.34), (0.66, "chime", 0.44)],
    },
    {
        "id": "practice_q3_error",
        "act": "PART 07 · 真题实战 Q3 / 06",
        "title": "真题演练 3：哪种操作会让测得的盐酸浓度偏低？",
        "view": "view-exercise",
        "segments": [
            (
                "第三题来自北京重点校期中汇编：用标准氢氧化钠滴定未知盐酸，哪项操作会导致测得浓度偏低？请暂停作答。",
                "第三题来自北京重点校期中汇编：用标准氢氧化钠滴定未知盐酸，哪项操作会导致测得浓度偏低？请暂停作答。",
            ),
            (
                "思路点拨：全部转化成消耗体积 V 标！A 未润洗稀释标准碱、B 尖嘴气泡消失，都使 V 标偏大偏高；D 锥形瓶留水无影响。",
                "思路点拨：全部转化成消耗体积V标！A未润洗稀释标准碱、B尖嘴气泡消失，都使V标偏大偏高；D锥形瓶留水无影响。",
            ),
            (
                "答案揭晓：选 C！滴定前平视、滴定后俯视，视线交前壁靠上刻度使终读数偏小，V 标偏小，测得盐酸浓度偏低。",
                "答案揭晓：选C！滴定前平视、滴定后俯视，视线交前壁靠上刻度使终读数偏小，V标偏小，测得盐酸浓度偏低。",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.38, "tick", 0.34), (0.66, "chime", 0.44)],
    },
    {
        "id": "practice_q4_gaokao2026",
        "act": "PART 07 · 真题实战 Q4 / 06",
        "title": "真题演练 4（2026·江西高考）：盐酸滴定硼砂选什么指示剂？",
        "view": "view-exercise",
        "segments": [
            (
                "第四题是 2026 年江西高考真题：用盐酸滴定硼砂标准溶液，终点生成弱酸硼酸。下列四个说法哪项正确？请暂停思考。",
                "第四题是二零二六年江西高考真题：用盐酸滴定硼砂标准溶液，终点生成弱酸硼酸。下列四个说法哪项正确？请暂停思考。",
            ),
            (
                "思路点拨：这是强酸滴弱碱盐，等当点产物硼酸呈弱酸性，瞬间联想到口诀——强酸弱碱必须选酸性变色区的指示剂！",
                "思路点拨：这是强酸滴弱碱盐，等当点产物硼酸呈弱酸性，瞬间联想到口诀——强酸弱碱必须选酸性变色区的指示剂！",
            ),
            (
                "答案揭晓：选 C！A 锥形瓶禁润洗，B 酚酞不覆盖酸性终点，D 盐酸严禁用碱式管；只有 C 选用甲基橙 3.1 到 4.4 完全正确！",
                "答案揭晓：选C！A锥形瓶禁润洗，B酚酞不覆盖酸性终点，D盐酸严禁用碱式管；只有C选用甲基橙三点一到四点四完全正确！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.38, "tick", 0.34), (0.66, "chime", 0.44)],
    },
    {
        "id": "practice_q5_data_calc",
        "act": "PART 07 · 真题实战 Q5 / 06",
        "title": "真题演练 5：实验数据异常值舍弃与四位有效数字精算",
        "view": "view-exercise",
        "segments": [
            (
                "第五题是高考实验大题必考计算：0.1000 摩尔每升盐酸滴定 25.00 毫升烧碱，四次体积见左图，求烧碱浓度！",
                "第五题是高考实验大题必考计算：零点一零零零摩尔每升盐酸滴定二十五点零零毫升烧碱，四次体积见左图，求烧碱浓度！",
            ),
            (
                "思路点拨：千万别直接四组求平均！第 3 次 24.10 毫升明显离群，必须果断舍弃，再对第 1、2、4 次取平均得 20.00 毫升。",
                "思路点拨：千万别直接四组求平均！第三次二十四点一零毫升明显离群，必须果断舍弃，再对第一、二、四次取平均得二十点零零毫升。",
            ),
            (
                "答案揭晓：选 B！代入公式算出 0.0800 摩尔每升，注意保持四位有效数字，不能误选三位有效数字的 D！",
                "答案揭晓：选B！代入公式算出零点零八零零摩尔每升，注意保持四位有效数字，不能误选三位有效数字的D！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.38, "tick", 0.34), (0.66, "chime", 0.44)],
    },
    {
        "id": "practice_q6_curve_ka",
        "act": "PART 07 · 真题实战 Q6 / 06",
        "title": "真题演练 6（2026·北师大实验期末）：弱酸曲线、Ka 与指示剂综合",
        "view": "view-exercise",
        "segments": [
            (
                "压轴第六题来自 2026 北京北师大实验中学期末：0.10 摩尔每升氢氧化钠滴定 10 毫升弱酸 HA，20 毫升恰好中和，选出不正确项。",
                "压轴第六题来自二零二六北京北师大实验中学期末：零点一零摩尔每升氢氧化钠滴定十毫升弱酸HA，二十毫升恰好中和，选出不正确项。",
            ),
            (
                "思路点拨：等当点直接算出 HA 浓度 0.20，起点 pH 约 3 算出 Ka 约 5 乘 10 的负六次方，电荷守恒全过程成立——关键看指示剂！",
                "思路点拨：等当点直接算出HA浓度零点二零，起点pH约三算出Ka约五乘十的负六次方，电荷守恒全过程成立——关键看指示剂！",
            ),
            (
                "答案揭晓：选 D！强碱滴弱酸终点生成 NaA 水解显碱性，pH 约 8.9，必须选酚酞而非甲基橙。恭喜你通关全部六道真题，祝高考化学稳拿满分！",
                "答案揭晓：选D！强碱滴弱酸终点生成NaA水解显碱性，pH约八点九，必须选酚酞而非甲基橙。恭喜你通关全部六道真题，祝高考化学稳拿满分！",
            ),
        ],
        "sfx_rel": [(0.04, "whoosh", 0.32), (0.38, "tick", 0.34), (0.66, "chime", 0.50)],
    },
]


def tts_cache_path(spoken: str) -> Path:
    key = hashlib.sha1(f"{VOICE}|{RATE}|{PITCH}|{spoken}".encode("utf-8")).hexdigest()[:16]
    return CACHE / f"{key}.mp3"


async def synth_one(spoken: str, out_mp3: Path, sem: asyncio.Semaphore):
    async with sem:
        if out_mp3.exists() and out_mp3.stat().st_size > 200:
            return
        for attempt in range(5):
            tmp = out_mp3.with_suffix(".tmp.mp3")
            try:
                comm = edge_tts.Communicate(spoken, VOICE, rate=RATE, pitch=PITCH)
                await comm.save(str(tmp))
                if tmp.exists() and tmp.stat().st_size > 200:
                    tmp.replace(out_mp3)
                    await asyncio.sleep(0.12)
                    return
            except Exception as exc:
                if tmp.exists():
                    tmp.unlink()
                if attempt == 4:
                    raise RuntimeError(f"TTS failed after 5 attempts: {spoken}") from exc
                await asyncio.sleep(1.0 + attempt * 0.8)


def decode_eq_mono(mp3_path: Path) -> np.ndarray:
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(mp3_path),
        "-af", VOCAL_EQ,
        "-f", "f32le", "-ac", "1", "-ar", str(SR), "-",
    ]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32).copy()


def write_wav_stereo(path: Path, stereo: np.ndarray):
    clipped = np.clip(stereo, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def generate_warm_bgm(duration_sec: float) -> np.ndarray:
    """Warm Ivory Academic Editorial ambient pad (Fmaj7 - Cmaj7 - Dm7 - Bbmaj7), FFmpeg double lowpass."""
    n = int(np.ceil(duration_sec * SR))
    t = np.arange(n, dtype=np.float32) / SR
    chords = [
        (87.31, 130.81, 164.81, 220.00),  # Fmaj7
        (65.41, 130.81, 164.81, 246.94),  # Cmaj7
        (73.42, 146.83, 174.61, 261.63),  # Dm7
        (58.27, 146.83, 174.61, 220.00),  # Bbmaj7
    ]
    bar = 9.0
    pad_l = np.zeros(n, dtype=np.float32)
    pad_r = np.zeros(n, dtype=np.float32)
    for k, ch in enumerate(chords):
        w = np.clip(1.0 - np.abs(((t / bar - k + 0.5) % len(chords)) - 0.5) * 1.35, 0.0, 1.0)
        for idx, f0 in enumerate(ch):
            ph = idx * 0.45
            s_l = np.sin(2.0 * np.pi * f0 * 0.999 * t + ph) + 0.16 * np.sin(4.0 * np.pi * f0 * t + ph)
            s_r = np.sin(2.0 * np.pi * f0 * 1.001 * t + ph + 0.3) + 0.16 * np.sin(4.0 * np.pi * f0 * t + ph + 0.2)
            pad_l += w * s_l
            pad_r += w * s_r

    stereo = np.stack([pad_l, pad_r], axis=1)
    # Fast FFmpeg double lowpass at 850 Hz
    proc = subprocess.run(
        [
            "ffmpeg", "-v", "error",
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
            "-af", "lowpass=f=850,lowpass=f=850",
            "-f", "f32le", "-",
        ],
        input=stereo.astype(np.float32).tobytes(),
        capture_output=True,
        check=True,
    )
    filtered = np.frombuffer(proc.stdout, dtype=np.float32).reshape(-1, 2)[:n].copy()
    breath = (0.82 + 0.18 * np.sin(2.0 * np.pi * t / 14.0))[:, None]
    fade_in = np.clip(t / 2.0, 0.0, 1.0)[:, None]
    fade_out = np.clip((duration_sec - t) / 2.8, 0.0, 1.0)[:, None]
    filtered *= breath * fade_in * fade_out
    peak = float(np.max(np.abs(filtered)))
    if peak > 1e-6:
        filtered *= 0.68 / peak
    return filtered


def ts_srt(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


async def main():
    sem = asyncio.Semaphore(3)
    jobs = []
    for b in RAW_BEATS:
        for _, spoken in b["segments"]:
            jobs.append(synth_one(spoken, tts_cache_path(spoken), sem))
    print(f"Synthesizing / checking {len(jobs)} TTS segments via {VOICE}...")
    await asyncio.gather(*jobs)

    # Measure exact audio arrays and assemble timeline
    beats_out = []
    voice_placements = []
    srt_entries = []
    t_cur = 0.0

    for bi, b in enumerate(RAW_BEATS):
        b_start = t_cur
        cur = t_cur + LEAD
        subs = []
        for zh_sub, spoken in b["segments"]:
            arr = decode_eq_mono(tts_cache_path(spoken))
            dur = len(arr) / SR
            s_start = cur
            s_end = cur + dur
            voice_placements.append((s_start, arr))
            subs.append({
                "start": round(s_start, 3),
                "end": round(s_end, 3),
                "zh": zh_sub,
            })
            srt_entries.append((s_start, s_end + 0.16, zh_sub))
            cur = s_end + SEG_GAP

        b_end = cur - SEG_GAP + TAIL
        b_dur = b_end - b_start
        sfx_abs = [
            {
                "time": round(b_start + rel * b_dur, 3),
                "type": stype,
                "gain": gain,
            }
            for rel, stype, gain in b["sfx_rel"]
        ]
        beats_out.append({
            "id": b["id"],
            "act": b["act"],
            "title": b["title"],
            "view": b["view"],
            "start": round(b_start, 3),
            "end": round(b_end, 3),
            "subtitles": subs,
            "sfx": sfx_abs,
        })
        print(f"  Beat {bi+1:02d} [{b['id']:26s}]: {b_dur:5.2f}s  ({b_start:6.2f}s -> {b_end:6.2f}s)")
        t_cur = b_end

    total_dur = round(t_cur + 0.5, 3)
    print(f"Total timeline duration: {total_dur:.2f}s ({total_dur / 60:.2f} min)")

    # Assemble stereo voice WAV
    n_total = int(np.ceil(total_dur * SR))
    voice = np.zeros(n_total, dtype=np.float32)
    for start_sec, arr in voice_placements:
        i0 = int(round(start_sec * SR))
        i1 = min(n_total, i0 + len(arr))
        voice[i0:i1] += arr[: i1 - i0]

    active = np.abs(voice) > 0.005
    if np.any(active):
        rms = float(np.sqrt(np.mean(voice[active] ** 2)))
        if rms > 1e-6:
            voice *= min(1.8, 0.16 / rms)
    voice_stereo = np.stack([voice, voice], axis=1)
    write_wav_stereo(BUILD / "voice.wav", voice_stereo)
    print(f"Wrote {BUILD / 'voice.wav'}")

    # Generate warm BGM
    bgm = generate_warm_bgm(total_dur)
    write_wav_stereo(BUILD / "bgm.wav", bgm)
    print(f"Wrote {BUILD / 'bgm.wav'}")

    # Write beats.json & beats_data.js
    doc = {
        "title": "高中化学 · 酸碱中和滴定全解析",
        "preset": "ivory-editorial",
        "width": 1920,
        "height": 1080,
        "fps": 30,
        "duration": total_dur,
        "beats": beats_out,
    }
    (ROOT / "beats.json").write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    (ROOT / "beats_data.js").write_text(
        "// Auto-generated by scripts/generate_audio.py\nwindow.__BEATS_DATA__ = "
        + json.dumps(doc, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )

    # Write clean UTF-8 SRT
    with open(ROOT / "acid_base_titration.srt", "w", encoding="utf-8") as f:
        for idx, (s0, s1, txt) in enumerate(srt_entries, 1):
            f.write(f"{idx}\n{ts_srt(s0)} --> {ts_srt(s1)}\n{txt}\n\n")
    print(f"Wrote beats.json, beats_data.js, and acid_base_titration.srt ({len(srt_entries)} cues)")


if __name__ == "__main__":
    asyncio.run(main())

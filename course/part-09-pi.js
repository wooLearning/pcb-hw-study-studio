import {
  checkpointBlock,
  conceptLesson,
  failureBlock,
  formulaBlock,
  measurementBlock,
  narrative,
  part,
  pcbBlock,
} from "./helpers.js";

const ADI_DECOUPLING = {
  title: "Analog Devices MT-101 — Decoupling Techniques",
  url: "https://www.analog.com/media/en/training-seminars/tutorials/MT-101.pdf",
  kind: "manufacturer-tutorial",
};
const TI_PDN_REQUIREMENTS = {
  title: "Texas Instruments — PCB Design Requirements for VDD_MPU_IVA Power Distribution Network for TI OMAP3630, AM37xx and DM37xx Microprocessors",
  url: "https://www.ti.com/lit/an/sprabj7/sprabj7.pdf",
  kind: "manufacturer-application-note",
};
const TI_PDN_ANALYSIS = {
  title: "Texas Instruments SWPA222A — Power Delivery Network Analysis (OMAP4430 Blaze PCB example)",
  url: "https://www.ti.com/lit/pdf/swpa222",
  kind: "manufacturer-application-note",
};
const KEYSIGHT_PDN = {
  title: "Keysight — How to Perform Power Integrity Analysis",
  url: "https://www.keysight.com/us/en/use-cases/perform-power-integrity-analysis.html",
  kind: "instrument-vendor-use-case",
};
const KEYSIGHT_FLAT_PDN = {
  title: "Keysight — Optimize Power Distribution Networks for Flat Impedance",
  url: "https://www.keysight.com/us/en/assets/3119-1097/application-notes/5992-4272.pdf",
  kind: "instrument-vendor-application-note",
};
const TI_DCS_CONTROL_LOOP = {
  title: "Texas Instruments SLVA465A — How to Measure the Control Loop of DCS-Control Devices (TPS62130 example and family-specific setup)",
  url: "https://www.ti.com/lit/an/slva465a/slva465a.pdf",
  kind: "regulator-manufacturer-application-note",
};
const TI_LOOP_TRANSFER = {
  title: "Texas Instruments AN-1889 — How to Measure the Loop Transfer Function of Power Supplies",
  url: "https://www.ti.com/lit/an/snva364a/snva364a.pdf",
  kind: "regulator-manufacturer-application-note",
};
const TI_LOOP_GAIN_SERIES = {
  title: "Texas Instruments — Considerations for measuring loop gain in power supplies",
  url: "https://www.ti.com/video/series/considerations-for-measuring-loop-gain-in-power-supplies.html",
  kind: "regulator-manufacturer-training-series",
};

const lessons = [
  conceptLesson({
    id: "pdn-target-impedance",
    title: "PDN과 목표 임피던스",
    summary: "VRM에서 die까지의 분포 전원망을 시간·주파수·공간별 허용 전압 편차로 설계한다.",
    duration: 42,
    tags: ["PDN", "목표임피던스", "load transient"],
    lab: "pdn-target",
    learningObjectives: [
      "VRM–board–package–die가 서로 다른 시간대의 load current를 공급하는 계층을 설명한다.",
      "Z_target≈ΔV_allowed/ΔI_step를 engineering bound로 유도하고 전압·전류 step 정의 convention을 명시한다.",
      "load-current spectrum과 observation location으로 target bandwidth와 spatial validity를 정한다.",
      "time-domain load step과 frequency-domain impedance peak를 같은 energy network의 두 관측으로 연결한다.",
      "port/reference/fixture 조건을 기록해 PDN simulation과 impedance measurement를 비교한다.",
    ],
    sources: [TI_PDN_REQUIREMENTS, TI_PDN_ANALYSIS, KEYSIGHT_PDN],
    safety: [
      "저전압 레일도 큰 단락전류와 과열을 만들 수 있다. 전류 제한 전원, 퓨즈·보호회로와 온도 감시를 사용하고 probe를 옮길 때 전원을 차단한다.",
    ],
    question: narrative(
      "DC meter로 1.0 V인 rail이 processor load edge에서 왜 수십 mV droop·overshoot와 ground bounce를 보일까?",
      "VRM부터 die까지의 finite impedance에 시간에 따라 변하는 current가 흐르며, 각 위치의 voltage가 convolution 관계로 달라지기 때문이다.",
    ),
    answer: narrative(
      "PDN은 VRM control, bulk capacitor, board planes와 MLCC, package·on-die capacitance가 이어진 distributed network다. 낮은 주파수와 높은 주파수를 담당하는 물리 경로가 다르다.",
      "Z_target=allowed ΔV/current step은 복잡한 requirement를 하나의 공학적 상한으로 바꾸는 출발점이다. 하지만 current waveform, spatial port와 허용 voltage convention을 명시하지 않으면 같은 숫자가 다른 설계를 뜻한다.",
    ),
    intuition: narrative(
      "긴 배관의 펌프, 저장탱크와 말단 작은 reservoir가 서로 다른 속도의 물 사용을 담당한다. 말단에서 급히 열면 먼 펌프는 즉시 반응할 수 없다.",
      "평평한 impedance는 resonance로 energy가 한 대역에 과도하게 쌓이지 않게 하는 방향이다. 목표선 아래라는 사실만큼 peak의 Q와 spatial transfer impedance도 중요하다.",
    ),
    principle: narrative(
      "주파수 관점에서 rail voltage spectrum은 Z_PDN(f)와 load-current spectrum의 곱으로 연결된다. 목표 대역은 반드시 공간상의 관측 위치와 함께 정의한다. load edge가 빠를수록 package/die 쪽 high-frequency path가 중요하고 VRM은 loop bandwidth 안의 느린 변화만 적극 보상한다.",
      "전류 level을 I_low와 I_high(I_high>I_low)로 두면 full transition은 ΔI_full=I_high−I_low다. 평균 I_mean을 원점으로 바꾼 −ΔI_full/2 → +ΔI_full/2 표기는 같은 full transition이며 half step이 아니다. 예를 들어 0 → 2 A와 −1 A → +1 A는 모두 ΔI_full=2 A다.",
    ),
    formula: formulaBlock({
      body: "같은 event의 전압·전류 metric을 짝지어 Z_target≈ΔV_event/ΔI_event를 쓴다. 대칭 양측 규격에서는 ΔV_pp/ΔI_full=ΔV_one-sided/ΔI_one-sided이고 ΔI_one-sided=ΔI_full/2다.",
      expression: "ΔI_full=I_high−I_low,  Z_target≈ΔV_event/ΔI_event,  ΔV_pp/ΔI_full=ΔV_one-sided/(ΔI_full/2)",
      label: "일관된 event convention으로 정의한 목표 임피던스 상한",
      conditions: [
        "I_low와 I_high는 실제 load-current level이고 ΔI_full=I_high−I_low다. ±ΔI_full/2는 평균에서 본 두 level의 deviation이지 step magnitude가 아니다.",
        "ΔV_pp=V_max−V_min이고 ΔV_one-sided는 nominal 또는 평균에서 한쪽 허용 경계까지의 편차다. 대칭 선형 규격에서만 ΔV_pp=2ΔV_one-sided로 둔다.",
        "ΔI_one-sided=ΔI_full/2는 평균에서 한쪽 level로 가는 별도 perturbation metric이다. 반드시 그 event의 ΔV_one-sided와 짝지으며 full current transition에 one-sided voltage를 임의로 섞지 않는다.",
        "Z_target은 linear small-signal 설계 경계이며 current limit, nonlinear VRM mode change, package switching와 simultaneous rails에는 time-domain model을 병행한다.",
        "target bandwidth는 load-current spectrum·edge, VRM/package/die model validity와 측정 noise floor로 제한되고 한 위치의 driving-point Z가 다른 die pin의 voltage를 보장하지 않는다.",
      ],
      notes: [
        "I_low=0 A, I_high=2 A이면 ΔI_full=2 A이고 centered level은 −1 A와 +1 A다. 대칭 허용창이 ΔV_pp=40 mV이면 40 mV / 2 A = 20 mΩ이며, 같은 규격의 ΔV_one-sided=20 mV와 ΔI_one-sided=1 A도 20 mV / 1 A = 20 mΩ다.",
        "40 mV/1 A 또는 20 mV/2 A를 쓰면 서로 다른 numerator·denominator convention을 섞어 각각 2배 또는 절반의 값을 만든다. 별도 실제 event를 뜻하지 않는 한 이런 비를 사용하지 않는다.",
        "모든 주파수에서 완전히 flat하고 target 이하인 이상선은 목표 방향이다. 실제 acceptance는 spatial port, resonant peak, transient와 device tolerance를 함께 둔다.",
      ],
    }),
    pcb: pcbBlock(
      "target-impedance worksheet는 rail별 load event, frequency owner와 physical current path를 stackup·placement 요구로 바꾼다.",
      [
        "VRM output–bulk–plane–local MLCC–BGA/package–die 경로마다 model boundary와 observation port를 그림으로 정의한다.",
        "각 rail의 nominal, allowed droop/overshoot convention, ΔI waveform·edge와 simultaneous switching scenario를 device vendor data와 system mode에서 정한다.",
        "plane neck, via field, connector와 shared return의 transfer impedance를 포함하고 rail마다 같은 capacitor recipe를 복사하지 않는다.",
        "simulation impedance sweep, VNA/2-port measurement와 electronic-load transient의 reference plane·temperature·population revision을 연결한다.",
      ],
    ),
    measure: measurementBlock(
      "driving-point impedance sweep과 load-step voltage를 같은 DUT 위치에서 비교하면 model의 frequency/time correspondence를 검증할 수 있다.",
      {
        connection: "연결: DUT rail에 low-impedance injection/2-port fixture를 짧게 연결하고 별도 programmable load를 target package 근처에 두며 voltage sense를 같은 local power-ground pair에서 취한다.",
        settings: "설정: instrument source power와 DC bias를 rail linear 범위에 두고 low-frequency loop부터 target high-frequency limit까지 sweep하며 load-step amplitude·edge·duty를 requirement와 일치시킨다.",
        observation: "관찰: |Z| peak와 phase, load-step droop·overshoot·settling을 기록하고 predicted V=Z·I spectrum 및 target convention과 비교한다.",
        uncertainty: "오차: fixture/contact inductance, receiver dynamic range, DC bias, probe loop, load cable/edge calibration, operating mode·temperature와 spatial port 차이를 기록한다.",
      },
    ),
    failure: failureBlock(
      "target impedance 한 줄을 모든 주파수·보드 위치에 적용하면 VRM nonlinear transient, package isolation과 transfer impedance를 숨긴다.",
      [
        "0→2 A와 mean-centered −1 A→+1 A를 서로 다른 step으로 취급한다. ±1 A는 level deviation이고 둘 다 ΔI_full=2 A인 같은 transition이다.",
        "ΔV_pp를 ΔI_one-sided로 나누거나 ΔV_one-sided를 ΔI_full로 나눠 convention만으로 2× 또는 1/2× 오류를 만든다.",
        "capacitor total C로 |Z|가 낮을 것이라 추정하고 resonance/anti-resonance와 mounting L을 계산하지 않는다.",
        "connector 근처 driving-point Z를 die pin voltage guarantee로 사용한다.",
        "frequency sweep은 통과했지만 load edge·mode·simultaneous rails가 다른 transient를 비교한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "목표 숫자의 convention, bandwidth와 공간 port를 명확히 정의한다.",
      {
        concept: "0→2 A와 −1 A→+1 A가 모두 ΔI_full=2 A인 이유와 ΔI_one-sided=1 A가 어떤 별도 event를 뜻하는지 설명하라.",
        calculation: "I_low=0 A, I_high=2 A, ΔV_pp=40 mV인 대칭 규격에서 full ratio와 ΔV_one-sided=20 mV인 one-sided ratio를 각각 계산해 둘 다 20 mΩ임을 확인하라.",
        judgment: "목표 임피던스가 갑자기 2배 달라졌다면 물리 PDN을 바꾸기 전에 ΔV_pp/ΔV_one-sided와 ΔI_full/ΔI_one-sided가 같은 event끼리 짝지어졌는지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "real-capacitor",
    title: "실제 커패시터의 ESR·ESL·DC bias",
    summary: "명목 C가 주파수·전압·온도·공차·노화와 mounting geometry에 따라 달라지는 실제 임피던스를 이해한다.",
    duration: 40,
    tags: ["ESR", "ESL", "MLCC", "DC bias"],
    lab: "capacitor-impedance",
    learningObjectives: [
      "series RLC equivalent로 capacitive, SRF와 inductive 영역을 구분한다.",
      "ESR·ESL·mounting inductance가 impedance minimum과 high-frequency slope에 주는 영향을 계산한다.",
      "Class II MLCC의 DC bias·temperature·tolerance·aging으로 effective C를 budget한다.",
      "병렬 capacitor 조합이 resonance와 anti-resonance peak를 만들 수 있음을 설명한다.",
      "vendor impedance/bias data와 biased fixture 측정으로 실제 operating-point model을 만든다.",
    ],
    sources: [ADI_DECOUPLING, TI_PDN_REQUIREMENTS],
    safety: [
      "polarized·high-capacitance 부품은 reverse voltage, surge와 잔류에너지를 확인한다. 교체 전 방전하고 정격 전압·ripple current·온도를 넘기지 않는다.",
    ],
    question: narrative(
      "BOM에 10 µF라고 적힌 MLCC가 실제 rail에서 몇 µF만 보이거나 high frequency에서 inductor처럼 보이는 이유는 무엇일까?",
      "dielectric의 voltage/temperature dependence와 package·termination·mounting path의 ESR/ESL이 명목 C 밖의 impedance를 만들기 때문이다.",
    ),
    answer: narrative(
      "low frequency에서는 C가, self-resonant frequency 부근에서는 ESR이 minimum을, 그 위에서는 ESL과 mounting inductance가 impedance를 지배한다.",
      "Class II ceramic의 effective C는 DC bias, temperature, tolerance와 aging을 함께 적용해야 한다. capacitance value 하나는 PDN bandwidth를 말해 주지 않는다.",
    ),
    intuition: narrative(
      "실제 capacitor는 저장탱크에 좁은 관과 마찰이 직렬로 붙은 구조다. 빠른 current는 관의 inertia 때문에 즉시 tank에 도달하지 못한다.",
      "서로 다른 tank를 다른 관으로 병렬 연결하면 한 branch의 inductive energy와 다른 branch의 capacitance가 교환해 anti-resonance peak를 만들 수 있다.",
    ),
    principle: narrative(
      "series RLC model의 reactance가 상쇄되는 SRF에서 |Z| minimum은 대략 ESR로 제한된다. PCB pad·via·plane spreading이 더한 L_mount는 component-only datasheet SRF를 board에서 낮출 수 있다.",
      "여러 capacitor의 parallel admittance 합은 개별 |Z|의 단순 minimum envelope가 아니다. ESR·loss와 connection impedance가 damping을 제공하거나 high-Q anti-resonance를 만든다.",
    ),
    formula: formulaBlock({
      body: "1차 series model은 Z_C(ω)=ESR+jω(ESL+L_mount)+1/(jωC_eff), SRF≈1/(2π√((ESL+L_mount)C_eff))다.",
      expression: "Z_C=ESR+jωL_total+1/(jωC_eff),  f_SRF≈1/(2π√(L_totalC_eff))",
      label: "실장된 실제 커패시터의 1차 RLC 모델",
      conditions: [
        "단일 series RLC는 첫 SRF 주변의 1차 model이며 multiple internal resonances, frequency-dependent ESR와 distributed electrodes는 vendor broadband model/S-parameter가 필요하다.",
        "C_eff는 applied DC bias, AC amplitude, temperature, tolerance와 aging 조건을 반영한 값이고 특히 Class II MLCC 명목값과 같다고 두지 않는다.",
        "L_total은 component ESL뿐 아니라 pad, via, plane spreading과 measurement fixture를 포함하며 connection geometry가 바뀌면 SRF도 바뀐다.",
      ],
      notes: [
        "Z·ESR 단위 Ω, L H, C F, f Hz다. SRF에서 reactance 상쇄가 되어도 ESR과 parallel network 때문에 정확한 |Z|는 0이 아니다.",
        "전해·polymer·tantalum·ceramic은 bias, ESR, surge와 failure mode가 다르므로 같은 RLC 숫자만으로 대체하지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "capacitor selection은 nominal C 목록이 아니라 operating point의 impedance와 pin-to-plane loop를 조합하는 일이다.",
      [
        "vendor DC-bias/temperature/aging curve로 minimum C_eff를 계산하고 voltage rating margin을 reliability 요구와 함께 둔다.",
        "package size·termination orientation, pad neck, power/ground via distance·count로 L_mount를 줄이고 current loop를 그림으로 검토한다.",
        "서로 다른 value/package 병렬 조합의 anti-resonance를 full PDN model에서 확인하고 ESR, intentional damping 또는 topology로 Q를 제어한다.",
        "BOM alternate는 C_eff, ESR/ESL, ripple/current·failure mode와 vendor data revision까지 electrical qualification한다.",
      ],
    ),
    measure: measurementBlock(
      "component-only curve와 populated board impedance를 DC bias·fixture 조건별로 비교해야 실제 capacitor 역할을 알 수 있다.",
      {
        connection: "연결: impedance analyzer/VNA fixture에 capacitor를 low-inductance 방식으로 장착하고 bias tee 또는 정격 DC bias fixture를 사용하며 board에서는 local rail-ground 2-port를 짧게 연결한다.",
        settings: "설정: small-signal AC amplitude, DC voltage, frequency span과 temperature를 실제 동작 범위에 맞추고 open/short/load 또는 fixture de-embedding을 수행한다.",
        observation: "관찰: low-frequency C_eff, |Z| minimum·SRF, high-frequency inductive slope와 병렬 population의 anti-resonance peak·Q를 기록한다.",
        uncertainty: "오차: fixture/contact L, calibration plane, bias source impedance, self-heating, sample tolerance·aging history와 instrument noise floor를 포함한다.",
      },
    ),
    failure: failureBlock(
      "BOM의 µF 합이 크다는 이유로 PDN이 좋아졌다고 결론 내리면 bias derating, mounting L와 anti-resonance를 놓친다.",
      [
        "0 V vendor capacitance를 rated voltage 근처 C_eff로 사용한다.",
        "component datasheet ESL을 pad/via/plane inductance까지 포함한 board ESL로 해석한다.",
        "서로 다른 value를 촘촘히 뿌리면 모든 주파수에서 impedance가 자동 감소한다고 믿는다.",
        "ESR를 무조건 나쁜 손실로 제거해 high-Q resonance damping도 함께 없앤다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "명목 부품을 operating-point RLC와 mounting network로 바꿔 읽는다.",
      {
        concept: "실제 capacitor impedance의 capacitive–minimum–inductive 세 구간과 DC bias가 곡선에 주는 영향을 설명하라.",
        calculation: "C_eff=4.7 µF, L_total=0.8 nH인 branch의 1차 SRF를 구하고 ESR=8 mΩ가 minimum에 주는 의미를 적어라.",
        judgment: "병렬 capacitor 추가 후 30 MHz peak가 커졌을 때 value 제거, ESR/damping, via geometry 중 어떤 A/B 실험으로 원인을 찾을지 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "decoupling-layout",
    title: "디커플링은 국소 전류 루프를 닫는 일",
    summary: "용량값 뿌리기 대신 pad·via·plane·package가 만든 loop inductance와 resonance를 설계한다.",
    duration: 42,
    tags: ["디커플링", "루프 인덕턴스", "안티레조넌스"],
    diagram: "assets/diagrams/decoupling-loop.svg",
    learningObjectives: [
      "load step 직후 local capacitor가 current를 공급하고 상위 source가 재충전하는 시간 순서를 설명한다.",
      "ESR·L_loop·C가 droop의 서로 다른 구간에 주는 항을 계산한다.",
      "pad–via 위치·orientation과 power/ground plane 접근이 loop inductance를 바꾸는 방향을 판단한다.",
      "parallel capacitor·plane/package가 만드는 resonance/anti-resonance와 damping을 설계한다.",
      "IC pin 가까이의 low-inductance measurement로 layout A/B를 검증한다.",
    ],
    sources: [ADI_DECOUPLING, TI_PDN_REQUIREMENTS, KEYSIGHT_FLAT_PDN],
    safety: [
      "powered rail에서 capacitor를 hot-plug하거나 probe로 pad를 단락시키지 않는다. 전원을 끄고 잔류전압을 확인한 뒤 population을 변경한다.",
    ],
    question: narrative(
      "100 nF capacitor가 IC 바로 옆에 있는데도 supply pin에 빠른 bounce가 남는 이유는 무엇일까?",
      "몸체까지의 직선거리보다 power pin–pad–via–plane–capacitor–ground pin이 닫는 전체 current loop의 inductance가 첫 순간 voltage를 정하기 때문이다.",
    ),
    answer: narrative(
      "edge 직후에는 L_loop·di/dt가, 그 다음 ESR·ΔI가, 더 긴 구간에는 ΔQ/C가 droop를 만든다. 상위 VRM은 loop bandwidth와 interconnect delay 때문에 나중에 current를 보충한다.",
      "좋은 decoupling은 값별 capacitor를 습관적으로 뿌리는 일이 아니라 필요한 frequency/time band에서 low-Q current path를 load 가까이에 만드는 일이다.",
    ),
    intuition: narrative(
      "소화기가 가까워도 문과 긴 복도를 돌아야 하면 즉시 쓸 수 없다. capacitor는 pin 가까운 위치와 함께 짧고 넓은 forward/return 통로가 필요하다.",
      "여러 spring–mass branch를 연결하면 서로 energy를 교환해 anti-resonance가 생긴다. 적절한 ESR·loss나 intentional damping이 peak를 낮춘다.",
    ),
    principle: narrative(
      "capacitor와 load 사이 loop flux가 작을수록 L_loop가 낮다. power와 ground via를 capacitor pads에 가깝고 서로 가까이 두면 opposing fields가 결합해 loop inductance를 줄이는 경향이 있다.",
      "parallel capacitors와 plane/package inductance의 impedance zeros/poles는 anti-resonance를 만든다. 낮은 ESR만 추구하면 Q가 커질 수 있으므로 target bandwidth에서 peak와 damping을 함께 설계한다.",
    ),
    formula: formulaBlock({
      body: "load step의 1차 droop budget은 ΔV≈L_loop·di/dt+ESR·ΔI+ΔI·Δt/C_eff로 나눌 수 있다.",
      expression: "ΔV≈L_loop·di/dt + ESR·ΔI + ΔI·Δt/C_eff",
      label: "디커플링 루프의 초기·중간·전하 droop 항",
      conditions: [
        "각 항을 단순 합하는 식은 short linear current step과 1차 series RLC branch의 engineering estimate이며 full PDN resonance·VRM response는 convolution/time simulation이 필요하다.",
        "di/dt와 Δt는 실제 package/load current waveform의 정의를 쓰고 capacitor C_eff·ESR은 DC bias·temperature·frequency operating point에서 취한다.",
        "L_loop는 component ESL만이 아니라 pad/via/plane/package와 forward/return geometry를 포함하며 layout마다 solver 또는 measurement로 확인한다.",
      ],
      notes: [
        "L 단위 H, di/dt A/s, ESR Ω, ΔI A, Δt s, C F, 각 항의 결과는 V다.",
        "항들이 지배하는 시간대는 겹칠 수 있으며 anti-resonance에서 단순 monotonic droop 그림이 깨진다.",
      ],
    }),
    pcb: pcbBlock(
      "decoupling placement는 capacitor-to-pin 거리보다 실제 power/ground loop, escape와 package pin map으로 평가한다.",
      [
        "capacitor pads에서 power/ground via까지 neck를 짧고 넓게 하고 via pair를 서로 가까이 두며 plane에 직접 접근시킨다.",
        "BGA underside·via-in-pad와 backside option은 loop 이득을 정량화한 뒤 fill/cap·assembly·rework 비용과 비교한다.",
        "여러 value/package의 anti-resonance를 PDN model에서 sweep하고 higher-ESR part, small series R 또는 controlled plane loss 등 damping option을 검토한다.",
        "값 뿌리기 규칙 대신 rail별 target Z, package model과 placement priority 표로 capacitor 수량·위치를 정한다.",
      ],
    ),
    measure: measurementBlock(
      "local pin voltage와 rail impedance를 capacitor population·via layout별로 A/B하면 capacitance와 connection inductance를 분리할 수 있다.",
      {
        connection: "연결: IC power-ground pin 또는 가장 가까운 sense pads에 coax pigtail/low-inductance probe를 연결하고 load step source도 package 근처에서 local return으로 닫는다.",
        settings: "설정: scope bandwidth·sample rate와 probe attenuation을 target transient에 맞추고 동일 current step·edge·trigger로 capacitor/via population을 바꾼다.",
        observation: "관찰: initial spike, ESR step, slower droop·ring frequency와 2-port |Z| anti-resonance peak를 layout A/B별로 기록한다.",
        uncertainty: "오차: probe loop L, soldered coax perturbation, load edge calibration, rail operating mode, capacitor tolerance/bias와 board-to-board variation을 기록한다.",
      },
    ),
    failure: failureBlock(
      "capacitor 값과 몸체 거리만 최적화하면 pin loop L와 parallel anti-resonance 때문에 고주파 PDN이 악화될 수 있다.",
      [
        "100 nF·1 µF·10 µF를 관습적으로 뿌리고 impedance peak와 package model을 확인하지 않는다.",
        "via를 pad에서 멀리 두고 얇은 neck로 연결해 component ESL보다 큰 mounting L을 만든다.",
        "낮은 ESR 부품으로만 교체해 anti-resonance Q가 커지는 것을 놓친다.",
        "긴 ground lead probe의 ring을 PDN resonance로 오진한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "decoupling을 current loop·time scale·damping으로 설명한다.",
      {
        concept: "왜 ‘가장 가까운 capacitor’보다 pin–capacitor–return의 전체 loop가 중요하며 anti-resonance에 damping이 필요한지 설명하라.",
        calculation: "L_loop=1 nH, di/dt=0.5 A/ns, ESR=10 mΩ, ΔI=0.5 A일 때 초기 L과 ESR 항을 구하라.",
        judgment: "C를 추가했더니 initial spike는 같고 20 MHz ringing만 커졌을 때 loop L, total C와 damping을 어떤 순서로 수정할지 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "plane-package",
    title: "평면·비아·패키지까지의 전원 경로",
    summary: "plane spreading, BGA breakout·package·die와 DC IR/current density를 포함해 관측 위치별 PDN을 본다.",
    duration: 40,
    tags: ["평면", "패키지", "spreading inductance", "IR drop"],
    learningObjectives: [
      "plane pair capacitance와 spreading inductance가 board current path에 주는 역할을 구분한다.",
      "BGA power/ground via field와 package/bump가 board capacitor 이후에 더하는 impedance를 설명한다.",
      "DC IR drop·current density와 AC transient impedance를 각각 계산하고 연결한다.",
      "여러 via/pin의 parallel 효과가 geometry와 current sharing에 의존함을 판단한다.",
      "board-accessible measurement와 package/die model 사이의 경계를 명시한다.",
    ],
    sources: [
      TI_PDN_ANALYSIS,
      TI_PDN_REQUIREMENTS,
      KEYSIGHT_PDN,
    ],
    safety: [
      "high-current plane·via test는 connector와 copper가 과열될 수 있다. 전류를 단계적으로 올리고 thermal camera/센서와 current limit를 사용하며 정격을 넘기지 않는다.",
    ],
    question: narrative(
      "connector와 board plane에서 rail이 깨끗해도 silicon die에서 더 큰 droop가 생길 수 있는 이유는 무엇일까?",
      "BGA escape via, plane spreading, package trace·bump가 observation point 이후에 추가 impedance를 만들고 가장 빠른 current는 on-package/on-die storage에서만 공급되기 때문이다.",
    ),
    answer: narrative(
      "PDN voltage는 위치별이다. VRM port의 driving-point impedance, BGA port의 transfer impedance와 die pin impedance는 같지 않으며 package resonance가 board capacitor와 결합한다.",
      "DC에서는 copper resistance와 current sharing이 IR drop·heating을, 빠른 transient에서는 spreading·via/package inductance가 droop를 지배할 수 있다.",
    ),
    intuition: narrative(
      "큰 저수지 수위가 일정해도 건물 입구·수직 배관·세대 내부의 좁은 관에서 순간 압력과 평균 압력이 각각 떨어질 수 있다.",
      "plane current는 점 source에서 넓게 퍼졌다가 BGA via field로 모인다. 이 spreading geometry가 단순한 straight wire length 밖의 inductance와 resistance를 만든다.",
    ),
    principle: narrative(
      "가까운 power-ground plane pair는 εA/d의 분포 capacitance와 낮은 loop height를 제공하지만 antipad void, finite plane edge와 cavity resonance가 있다. 단일 lumped C로 모든 대역을 설명하지 않는다.",
      "parallel via는 유효 L/R을 줄이지만 mutual coupling, unequal path와 plane access 때문에 1/N 법칙에서 벗어날 수 있다. package vendor model은 pin grouping, die capacitance와 valid frequency를 함께 확인한다.",
    ),
    formula: formulaBlock({
      body: "평행 plane의 저주파 근사는 C_plane≈εA/d, DC rail drop은 ΔV_DC≈I·R_path, 빠른 직렬 경로의 1차 droop는 ΔV_L≈L_path·di/dt다.",
      expression: "C_plane≈εA/d,  ΔV_DC≈I·R_path,  ΔV_L≈L_path·di/dt",
      label: "plane pair 저장, DC 저항과 빠른 경로 인덕턴스",
      conditions: [
        "C≈εA/d는 plane lateral size가 spacing보다 크고 fringing, antipad, cavity mode와 dielectric dispersion을 무시할 수 있는 저주파 정전 근사다.",
        "I·R은 steady current와 온도에서의 copper/plating/contact resistance를 사용하며 current crowding·temperature coefficient를 포함해야 한다.",
        "L·di/dt lumped 식은 해당 path가 edge에 비해 전기적으로 짧을 때의 1차 근사이고 package/plane distributed resonance는 vendor model 또는 EM/circuit co-simulation으로 확인한다.",
      ],
      notes: [
        "C 단위 F, ε F/m, A m², d m, R Ω, I A, L H, di/dt A/s, ΔV V다.",
        "board measurement는 probe가 닿은 port의 voltage다. die 내부 droop는 package/die model이나 on-die monitor 없이는 직접 동일시할 수 없다.",
      ],
    }),
    pcb: pcbBlock(
      "power route는 connector에서 BGA balls까지의 DC copper와 capacitor에서 package까지의 AC loop를 별도 layer로 검토한다.",
      [
        "BGA pin map에 power/ground via를 분산하고 narrow neck·antipad overlap과 reference return void를 줄여 current crowding과 spreading L을 관리한다.",
        "rail별 DC current map·copper temperature rise와 voltage drop을 worst ambient, plating/etch tolerance에서 확인한다.",
        "plane pair spacing·area는 capacitance 이득뿐 아니라 fabrication thickness, controlled impedance, cavity mode와 isolation 요구를 함께 본다.",
        "package/die model이 없는 대역은 sensitivity bound로 표시하고 board C를 무한히 늘리면 package 뒤 droop가 사라진다는 가정을 피한다.",
      ],
    ),
    measure: measurementBlock(
      "connector–VRM–BGA 주변의 여러 port에서 DC와 transient를 동시에 보면 spatial PDN drop을 분리할 수 있다.",
      {
        connection: "연결: Kelvin sense로 connector·VRM output·BGA 근처 test pad의 power-ground를 각각 잡고 local electronic load 또는 on-board workload를 구동한다.",
        settings: "설정: DC current step과 fast transient를 분리하고 scope channels를 deskew하며 thermal steady state 전후, workload mode별로 동일 위치를 측정한다.",
        observation: "관찰: port별 DC IR drop, initial droop·ringing·settling과 thermal hotspot을 기록하고 package-aware simulation의 board-side port voltage와 비교한다.",
        uncertainty: "오차: sense trace shared current, probe reference location, inaccessible die node, package model tolerance, workload current estimate와 temperature-dependent copper R를 포함한다.",
      },
    ),
    failure: failureBlock(
      "connector 근처의 rail만 보고 die supply가 안정하다고 결론 내리면 BGA/package 이후의 spatial droop와 ground bounce를 놓친다.",
      [
        "via 수를 늘리면 L과 R이 정확히 1/N로 줄어든다고 가정한다.",
        "plane capacitance만 계산하고 point-to-plane spreading inductance와 antipad void를 생략한다.",
        "DC IR solver 통과를 high-frequency transient 합격으로 또는 그 반대로 해석한다.",
        "package model의 pin map·revision·valid band를 확인하지 않고 다른 device option에 재사용한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "PDN의 위치별 DC·AC 경로와 model boundary를 분명히 한다.",
      {
        concept: "plane pair C, spreading L, BGA via와 package가 서로 다른 시간대의 die voltage에 어떻게 기여하는지 설명하라.",
        calculation: "ε_r=4, A=25 cm², d=0.1 mm인 ideal plane pair의 C를 추정하고 fringing·antipad 때문에 왜 근사인지 적어라.",
        judgment: "BGA 근처 droop는 크지만 connector IR drop은 작을 때 via/plane spreading, package와 probe reference를 구분할 측정 계획을 세워라.",
      },
    ),
  }),
  conceptLesson({
    id: "control-loop",
    title: "레귤레이터 제어루프와 과도응답",
    summary: "VRM loop bandwidth·phase margin과 output network, load-step 및 broadband PDN 목표를 구분해 검증한다.",
    duration: 44,
    tags: ["VRM", "루프 안정도", "위상여유", "remote sense"],
    learningObjectives: [
      "loop gain T와 crossover·phase margin이 regulation과 안정도에 주는 의미를 설명한다.",
      "output C·ESR/ESL, load와 control topology가 device-specific 안정 조건을 바꾸는 이유를 판단한다.",
      "load-step droop·overshoot·settling을 current slew, loop response와 nonlinear limits로 나눈다.",
      "remote sense/Kelvin routing이 DC accuracy를 높이면서 noise pickup·fault risk를 만들 수 있음을 설명한다.",
      "Middlebrook injection의 연결·amplitude·isolation 조건을 지키고 broadband PDN impedance와 control-loop stability를 구분한다.",
    ],
    sources: [
      TI_PDN_ANALYSIS,
      TI_PDN_REQUIREMENTS,
      KEYSIGHT_PDN,
      TI_DCS_CONTROL_LOOP,
      TI_LOOP_TRANSFER,
      TI_LOOP_GAIN_SERIES,
    ],
    safety: [
      "powered VRM loop injection은 접지형 발생기로 임의 연결하지 않는다. 정격 isolation transformer/injector와 current limit를 사용하고 loop를 끊기 전 DC bias·fault response를 확인한다.",
    ],
    question: narrative(
      "output capacitor를 늘렸는데 transient가 좋아지기는커녕 oscillation하거나 startup이 실패할 수 있는 이유는 무엇일까?",
      "C·ESR과 load가 power stage의 poles/zeros와 control-loop crossover·phase를 바꾸며 device의 compensation·mode transition 조건과 상호작용하기 때문이다.",
    ),
    answer: narrative(
      "negative feedback는 loop gain이 큰 대역에서 error를 줄이지만 crossover에서 누적 phase가 −180°에 가까우면 ringing·oscillation 위험이 커진다. phase margin은 그 여유의 한 지표다.",
      "control-loop stability와 flat broadband PDN target impedance는 연결되지만 같은 요구가 아니다. 제어루프 안정도와 광대역 PDN 목표 임피던스는 구분해 검증한다. 안정한 VRM도 package resonance 때문에 high-frequency target을 실패할 수 있고, 낮은 board |Z|도 regulator loop stability를 보장하지 않는다.",
    ),
    intuition: narrative(
      "조절기가 상태를 보고 수정하는 데 지연이 있는데 무거운 저장소와 다른 마찰을 붙이면 correction timing이 달라진다. 너무 늦은 correction은 흔들림을 키운다.",
      "load step 첫 순간은 capacitor/inductance가, 이후는 control loop가, 아주 긴 시간은 thermal/current limit와 upstream supply가 결정한다.",
    ),
    principle: narrative(
      "loop T=Aβ의 magnitude가 1이 되는 crossover에서 phase margin은 −180°까지 남은 각이다. gain/phase margin만으로 모든 nonlinear·sampled-data mode를 보장하지 않지만 small-signal robustness의 핵심 관측이다.",
      "buck, LDO, current-mode/voltage-mode, internally compensated device마다 허용 output C/ESR, minimum load와 layout가 다르다. 소자와 제어 토폴로지별 안정 조건은 제조사 datasheet/EVM guideline과 measured corner를 우선한다.",
    ),
    formula: formulaBlock({
      body: "negative-feedback closed-loop 전달은 H_cl=A/(1+Aβ)=A/(1+T)이고 phase margin은 |T(jω_c)|=1에서 PM=180°+∠T(jω_c)로 정의한다.",
      expression: "T=Aβ,  H_cl=A/(1+T),  PM=180°+∠T(jω_c), |T(jω_c)|=1",
      label: "루프이득·폐루프 응답과 위상여유",
      conditions: [
        "식은 정의한 operating point의 linear small-signal loop에 적용하며 saturation, current limit, pulse skipping, digital sampling과 startup은 별도 large-signal/mode analysis가 필요하다.",
        "Middlebrook-style injection은 DC operating point를 유지하는 suitable low-impedance break point, isolation과 small perturbation을 사용하고 injection transformer/receiver 대역·정격을 확인한다.",
        "허용 C/ESR, crossover와 PM 목표는 regulator 소자·control topology·input/output/load/PVT별이므로 보편 minimum PM 숫자나 capacitor 범위를 임의로 적용하지 않는다.",
      ],
      notes: [
        "T와 H는 complex ratio, ω_c rad/s 또는 f_c Hz, PM 단위 degree다.",
        "broadband PDN |Z|와 loop T는 서로 다른 transfer function이다. 두 곡선을 같은 y축 목표로 혼동하지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "VRM layout은 high-current switching loop와 quiet feedback/sense loop의 경계를 동시에 보존해야 한다.",
      [
        "feedback divider·compensation은 FB pin 가까이에 두고 switch node·inductor와 멀리하며 quiet ground로 manufacturer reference layout를 따른다.",
        "remote sense는 load의 intended regulation point를 Kelvin으로 가져오되 plane fault, connector disconnect, common-mode range와 picked-up noise를 보호한다.",
        "output capacitor population은 datasheet의 C_eff/ESR/ESL·minimum/maximum 범위를 DC bias·temperature와 worst load에서 검증한다.",
        "loop-injection footprint와 local output/load test pads를 설계해 probe ground가 switching current와 공유되지 않게 한다.",
      ],
    ),
    measure: measurementBlock(
      "small-signal loop sweep과 calibrated load step을 함께 보면 stability, bandwidth와 nonlinear transient를 분리할 수 있다.",
      {
        connection: "연결: manufacturer가 허용하는 injection point의 small series element 양단에 isolated injection transformer를 연결하고 output/return은 differential receiver로 측정하며 local electronic load를 별도로 둔다.",
        settings: "설정: perturbation은 loop를 선형 범위에 두되 noise floor보다 크게 하고 transformer band 안에서 sweep한다. load step은 amplitude·slew·duty와 remote-sense point를 명시한다.",
        observation: "관찰: crossover, PM/GM, gain peaking과 load-step initial droop, overshoot, ring frequency·settling 및 mode transition을 line/load/PVT별로 기록한다.",
        uncertainty: "오차: injection fixture loading, transformer roll-off, channel ratio/phase accuracy, switch ripple·aliasing, load cable inductance와 nonlinear operating-point drift를 포함한다.",
      },
    ),
    failure: failureBlock(
      "load-step ringing을 바로 작은 phase margin으로 단정하거나 flat PDN curve를 loop stability 증거로 쓰면 output LC·fixture·mode transition을 혼동한다.",
      [
        "접지형 source를 floating switcher loop에 직접 연결해 회로를 단락하거나 ground path를 바꾼다.",
        "injection amplitude가 커서 duty/current-limit operating point를 움직인 응답을 small-signal Bode plot으로 해석한다.",
        "typical C만 보고 DC bias·temperature에서 manufacturer stability range를 벗어난다.",
        "remote sense를 noisy switch current와 나란히 배선하거나 open-sense fault를 고려하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "control-loop 안정도, output transient와 broadband PDN impedance를 관련 있지만 별도인 검증으로 다룬다.",
      {
        concept: "안정한 VRM loop가 high-frequency PDN target을 실패할 수 있고 낮은 board impedance가 loop 안정도를 보장하지 않는 이유를 설명하라.",
        calculation: "|T|=1에서 ∠T=−135°이면 PM을 구하고 이 한 숫자만으로 nonlinear mode 안정성을 보장할 수 없는 이유를 적어라.",
        judgment: "load step에 200 kHz ringing이 보일 때 loop gain, output LC, load fixture와 mode transition을 구분할 A/B 측정을 설계하라.",
      },
    ),
  }),
];

export const part09 = part(
  9,
  "power-integrity",
  "전원 무결성",
  "전류의 시간 척도마다 공급 경로를 설계한다",
  lessons,
  "yellow",
);

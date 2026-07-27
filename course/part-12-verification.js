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

const NXP_IMX93_HDG = {
  title: "NXP — i.MX 93 Hardware Design Guide",
  url: "https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/imx-processors/225641/1/IMX93HDG.pdf",
  kind: "processor-manufacturer-hardware-design-guide",
};
const ADI_AN932 = {
  title: "Analog Devices AN-932 — Power Supply Sequencing",
  url: "https://www.analog.com/en/resources/app-notes/an-932.html",
  kind: "manufacturer-application-note",
};
const INTEL_BRINGUP = {
  title: "Intel — Board Bring-Up and Verification",
  url: "https://www.intel.com/content/www/us/en/docs/programmable/683819/25-1/board-bring-up-and-verification.html",
  kind: "programmable-device-manufacturer-user-guide",
};
const TI_ESD = {
  title: "Texas Instruments SLAA530B — MSP430 System-Level ESD Considerations",
  url: "https://www.ti.com/lit/an/slaa530b/slaa530b.pdf",
  kind: "manufacturer-application-note",
};
const TI_EOS = {
  title: "Texas Instruments SPRACE7 — Common EOS Pitfalls in Board Design",
  url: "https://www.ti.com/lit/an/sprace7/sprace7.pdf",
  kind: "manufacturer-application-note",
};
const TI_THERMAL = {
  title: "Texas Instruments SLUA844B — How to Evaluate Junction Temperature Properly with Thermal Metrics (Rev. B)",
  url: "https://www.ti.com/lit/an/slua844b/slua844b.pdf",
  kind: "manufacturer-application-note",
};
const NASA_DERATING = {
  title: "NASA NEPP — EEE-INST-002 Instructions for EEE Parts Selection, Screening, Qualification, and Derating",
  url: "https://nepp.nasa.gov/pages/EEE-INST-002.cfm",
  kind: "government-reliability-standard-home",
};

const lessons = [
  conceptLesson({
    id: "pre-power",
    title: "전원 인가 전 검증",
    summary: "문서·조립·극성·저항·절연 검사를 통해 첫 전원 인가의 위험과 불확실성을 줄인다.",
    duration: 44,
    tags: ["보드검증", "Pre-power", "무전원검사"],
    learningObjectives: [
      "회로도, layout, BOM, assembly drawing과 변경 이력의 일관성을 확인한다.",
      "극성·orientation·미실장 option과 solder defect를 electrical inspection에 연결한다.",
      "rail-to-ground resistance가 capacitor charging과 semiconductor path로 시간·극성에 따라 달라짐을 설명한다.",
      "universal resistance threshold 대신 known-good·design estimate와 rail-specific stop criterion을 만든다.",
    ],
    sources: [NXP_IMX93_HDG, INTEL_BRINGUP],
    safety: [
      "전원을 분리해 무전원 상태로 만든 뒤 battery·대용량 capacitor·boost rail의 잔류에너지를 계측기로 확인하고 0 V가 아닐 때는 지정 resistor로 방전한다. ESD 보호구역에서 polarity를 지켜 작업하며 임의 단락 방전은 피한다.",
      "DMM A/mA 단자는 직렬 전류 측정에만 사용한다. 전압·저항·다이오드·연속성 측정 또는 rail 양단 연결 전에는 리드를 COM과 V/Ω 단자로 복귀했는지 확인하고 올바른 mode와 range를 선택한다. A/mA에 남긴 리드를 rail 양단에 병렬로 대면 저임피던스 단락이 되어 퓨즈 단선·아크, 보드·계측기 손상과 부상을 일으킬 수 있다.",
    ],
    question: narrative(
      "새 board의 rail-to-ground가 수 Ω로 보이면 바로 short라고 결론내릴 수 있을까?",
      "아니다. core rail의 정상 load, capacitor charging, protection diode와 meter polarity·test voltage가 값을 바꿀 수 있어 rail별 증거가 필요하다.",
    ),
    answer: narrative(
      "pre-power verification은 문서 review, visual inspection, continuity/isolation, resistance/diode-mode와 expected power tree를 결합한다. 각 결과에는 reference point, polarity와 time history를 남긴다.",
      "단일 보편 resistance threshold는 없다. 같은 design의 known-good population, device model과 예상 static path를 비교하고 갑작스러운 revision 차이를 찾는다.",
    ),
    intuition: narrative(
      "닫힌 valve 뒤의 큰 tank를 ohmmeter로 보면 처음에는 물이 흐르다가 채워지며 멈춘다. capacitor가 있는 rail resistance도 시간에 따라 올라갈 수 있다.",
      "semiconductor diode·ESD clamp는 meter direction과 voltage에 따라 다른 path를 열어 두 probe 방향에서 값이 달라진다.",
    ),
    principle: narrative(
      "커패시터 충전 때문에 rail-to-ground 저항은 시간에 따라 증가할 수 있고 diode path 때문에 polarity에 따라 달라진다. meter가 인가하는 current/voltage가 IC 내부 path를 어느 정도 turn-on하는지도 확인한다.",
      "continuity beep는 낮은 resistance threshold만 알려 주며 net isolation, wrong component, intermittent solder와 under-BGA defect를 보장하지 않는다. expected netlist와 검사 목적별 instrument를 사용한다.",
    ),
    formula: formulaBlock({
      body: "단순 R_charge–C rail을 ohmmeter voltage V_m로 구동하면 v_C(t)=V_m(1−e^(−t/(R_chargeC))) 형태로 변하지만 실제 board에는 diode·regulator·IC path가 병렬로 존재한다.",
      expression: "v_C(t)=V_m(1−e^(−t/(R_chargeC))),  τ=R_chargeC",
      label: "무전원 resistance reading의 capacitor charging 직관",
      conditions: [
        "single linear R–C, initially discharged capacitor와 constant meter source의 이상화다. autoranging meter와 multiple rails/diodes에서는 apparent resistance가 이 식을 그대로 따르지 않는다.",
        "meter test voltage/current가 ESD diode, MOSFET body diode, regulator output와 unpowered IC injection path를 켤 수 있으므로 device absolute limits를 확인한다.",
        "R 또는 current의 pass/fail은 rail architecture, expected load, population·temperature와 test elapsed time을 정의한 project-specific 기준이어야 한다.",
      ],
      notes: [
        "τ 단위 s, R Ω, C F다. one-shot 숫자 대신 0 s, 1 s, 10 s 등 reading trend와 probe polarity를 함께 기록한다.",
        "low resistance rail에 external voltage를 주입하는 fault isolation은 별도 controlled-current 절차이며 unpowered device backfeed 위험을 검토한다.",
      ],
    }),
    pcb: pcbBlock(
      "inspection 가능성은 schematic·silkscreen·test access와 rail isolation option을 설계할 때 만들어진다.",
      [
        "pin 1, diode/electrolytic polarity, connector key와 voltage-domain label을 assembly drawing·silkscreen에서 서로 확인한다.",
        "rail별 signal/ground test point, isolation jumper 또는 0 Ω link를 두어 short domain을 단계적으로 나눈다.",
        "BGA escape, fine-pitch connector, exposed pad와 option DNI 주변에 inspection/AXI 가능성과 test coverage를 DFM/DFT review한다.",
        "BOM alternate와 assembly deviation은 package marking, polarity, rating·pin compatibility까지 electrical review하고 기록한다.",
      ],
    ),
    measure: measurementBlock(
      "무전원 상태를 동일한 meter 조건과 시간축으로 기록하면 ‘낮다’는 인상을 comparison data로 바꿀 수 있다.",
      {
        connection: "연결: 모든 external source를 제거하고 residual voltage 0 V를 확인한 뒤 COM을 defined ground, probe를 rail/test point에 연결하며 reverse polarity도 별도 측정한다.",
        settings: "설정: DMM resistance/diode mode, range, test voltage/current와 reading time을 고정하고 continuity는 net-specific threshold가 맞을 때만 사용한다.",
        observation: "관찰: rail-to-ground resistance trend, forward/reverse diode drop, adjacent-net isolation과 known-good/revision distribution을 사진·좌표와 함께 기록한다.",
        uncertainty: "오차: residual charge, finger/contact resistance, autorange, temperature, parallel loads, ESD diode conduction과 instrument test current를 포함한다.",
      },
    ),
    failure: failureBlock(
      "단일·보편 resistance threshold는 rail마다 다른 정상 load와 meter 조건을 무시하므로 short 판정 기준이 될 수 없다.",
      [
        "continuity beep 하나로 power-ground isolation과 모든 net 연결을 합격 처리한다.",
        "capacitor charging trend와 diode path polarity를 무시해 정상 rail을 intermittent short로 분류한다.",
        "residual energy를 확인하지 않고 tweezers나 wire로 capacitor를 임의 단락 방전한다.",
        "visual inspection에서 BOM·assembly revision과 approved deviation를 대조하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "전원 없이 얻을 수 있는 증거와 조건을 정한다.",
      {
        concept: "rail resistance가 시간과 probe polarity에 따라 달라지는 capacitor·diode 경로를 설명하라.",
        calculation: "R=100 Ω, C=1000 µF의 τ와 1τ에서 capacitor voltage fraction을 계산하고 DMM reading이 왜 단순하지 않은지 적어라.",
        judgment: "1.0 Ω core rail과 100 Ω I/O rail 중 어느 것이 short인지 숫자만으로 정할 수 없는 이유와 추가 비교를 설계하라.",
      },
    ),
  }),
  conceptLesson({
    id: "controlled-bringup",
    title: "제한된 에너지로 첫 전원 인가",
    summary: "current-limited supply와 staged rail을 사용해 정상 inrush는 허용하고 fault energy는 제한한다.",
    duration: 48,
    tags: ["Bring-up", "전류제한", "전원시퀀스"],
    learningObjectives: [
      "known-safe configuration과 rail isolation으로 first-power scope를 단계화한다.",
      "legitimate inrush보다 높고 destructive fault energy를 제한할 만큼 낮은 current limit을 정한다.",
      "rail sequence, power-good, reset, clock와 baseline current signature를 time-correlate한다.",
      "reverse powering/backfeed, thermal hotspot와 repeated auto-retry risk를 조기에 발견한다.",
    ],
    sources: [NXP_IMX93_HDG, ADI_AN932, INTEL_BRINGUP],
    safety: [
      "첫 전원은 비가연 작업면에서 전류 제한·즉시 차단 수단과 eye protection을 준비해 실시한다. 뜨거운 부품을 손으로 찾지 말고 thermal camera를 사용하며 잔류에너지 후 방전한다.",
    ],
    question: narrative(
      "current limit을 아주 낮게 두면 가장 안전한 bring-up이 될까?",
      "너무 낮으면 정상 inrush에서 rail이 collapse하고 device가 brownout/retry를 반복해 오히려 원인을 숨기므로 정상 event와 fault energy 사이에 설정해야 한다.",
    ),
    answer: narrative(
      "first power는 minimum configuration, isolated rails와 known straps에서 시작해 input current, rail voltage, sequence, reset·clock을 한 단계씩 확장한다.",
      "baseline current signature와 stop criteria를 전원 전 정하고 current limit/actual voltage를 동시에 본다. current-limited source는 set voltage를 유지하지 못할 수 있다.",
    ),
    intuition: narrative(
      "구역별 valve와 breaker를 순서대로 열면 누설 지점을 작게 격리하고 공급 energy를 제한할 수 있다.",
      "큰 capacitor는 정상적으로 짧은 inrush를 요구하지만 hard short는 energy를 계속 소비한다. amplitude뿐 아니라 duration과 temperature response가 다르다.",
    ),
    principle: narrative(
      "current limit은 legitimate inrush peak·duration과 normal load보다 높게 두되 fault energy와 손상을 낮게 제한한다. fixed 숫자가 아니라 supply foldback, soft-start와 auto-retry behavior를 포함한 단계별 bound다.",
      "unpowered rail의 I/O가 먼저 high가 되면 ESD diode·level shifter를 통해 reverse powering/backfeed가 생길 수 있다. power sequence와 interface state를 함께 통제한다.",
    ),
    formula: formulaBlock({
      body: "ideal capacitor inrush는 i=C·dv/dt이고 fault energy upper estimate는 E=∫v(t)i(t)dt다. current-limited constant V·I 구간이면 E≈VI_limitΔt다.",
      expression: "i_C=C·dv/dt,  E=∫v(t)i(t)dt≈V·I_limit·Δt",
      label: "정상 돌입전류와 제한된 fault energy",
      conditions: [
        "i=C·dv/dt는 effective C와 rail ramp에 대한 관계이며 ESR, upstream impedance, load turn-on과 regulator soft-start가 actual inrush를 바꾼다.",
        "E≈VIΔt는 voltage/current가 거의 constant인 상한 근사다. supply foldback, pulsed retry와 local capacitor discharge waveform은 계측값을 적분한다.",
        "current limit은 legitimate inrush를 통과할 만큼 높고 fault energy를 제한할 만큼 낮아야 하며 board stage·temperature와 stop time을 함께 정한다.",
      ],
      notes: [
        "C F, dv/dt V/s, i A, E J다. supply display average가 short transient를 놓칠 수 있으므로 current waveform 또는 shunt를 캡처한다.",
        "current limit에 걸리면 actual DUT voltage가 낮아진다. 이 상태의 firmware failure를 정상-voltage functional defect로 분류하지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "bring-up 가능한 board는 energy domain과 observation point를 layout에서 나눌 수 있다.",
      [
        "input·major rail에 isolation jumper/0 Ω link와 current-measurement option을 두어 stage별로 energize한다.",
        "enable, power-good, reset, clock와 boot-mode strap에 safe default와 accessible test point를 제공한다.",
        "I/O connector에는 unpowered-state series resistance, level shifter/OE와 backfeed path를 검토한다.",
        "thermal camera가 볼 수 있도록 high-power component와 exposed pad 위치를 drawing에 표시하고 enclosure 전 worst-case를 확인한다.",
      ],
    ),
    measure: measurementBlock(
      "한 번의 time-correlated capture와 current log가 rail sequence·brownout·backfeed를 연결한다.",
      {
        connection: "연결: current-limited bench supply와 fuse/quick disconnect를 input에, current monitor와 probes를 input·major rails·enable/PG/reset에 연결한다.",
        settings: "설정: known-safe voltage, staged current limit, ramp/OVP, stop time와 minimum firmware/configuration을 사전 worksheet 값으로 고정한다.",
        observation: "관찰: inrush peak/duration, steady current, actual rail, sequence, reset/clock와 thermal hotspot을 baseline·known-good와 비교한다.",
        uncertainty: "오차: supply cable drop/remote sense, display averaging, current shunt bandwidth, probe ground, capacitor tolerance, temperature와 auto-retry duty를 기록한다.",
      },
    ),
    failure: failureBlock(
      "current-limit 값만 보고 actual rail과 inrush duration을 보지 않으면 정상 ramp, short와 brownout retry를 혼동한다.",
      [
        "legitimate inrush보다 current limit을 낮게 두어 rail collapse와 repeated reset을 만든다.",
        "fault energy를 제한하기에는 current limit이 너무 높고 stop time도 정하지 않는다.",
        "전원을 끈 peripheral/interface가 I/O를 통해 역전원(backfeed)되는 상태를 허용한다.",
        "thermal hotspot을 손가락으로 찾아 화상·단락 위험을 만들거나 auto-retry로 누적 손상을 키운다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "정상 event와 fault 사이의 energy window를 만든다.",
      {
        concept: "current limit이 너무 낮거나 너무 높을 때 각각 bring-up 증거가 왜 왜곡되는지 설명하라.",
        calculation: "1000 µF rail을 5 ms에 5 V로 올릴 때 capacitor current와 5 V·0.5 A를 100 ms 허용한 energy 상한을 계산하라.",
        judgment: "rail이 0.8 V에서 pulsing할 때 hard short, current-limit foldback와 boot auto-retry를 구분할 capture를 설계하라.",
      },
    ),
  }),
  conceptLesson({
    id: "interfaces",
    title: "인터페이스 검증: 전기층부터 프로토콜까지",
    summary: "두 endpoint의 rail·threshold·edge·timing을 확인한 뒤 transaction과 protocol 상태를 해석한다.",
    duration: 48,
    tags: ["I2C", "SPI", "UART", "CAN", "USB"],
    learningObjectives: [
      "전원·level·threshold·termination·edge의 electrical layer를 protocol decode보다 먼저 검증한다.",
      "clock/reset/transaction/protocol 순서로 fault hypothesis를 좁힌다.",
      "양 endpoint에서 waveform을 비교해 channel·receiver·ground 문제를 분리한다.",
      "UART/I²C/SPI/CAN/USB 예를 topology·rate·probe 조건에 맞게 선택한다.",
    ],
    sources: [NXP_IMX93_HDG, INTEL_BRINGUP],
    safety: [
      "interface probe를 연결할 때 두 장비의 ground 관계와 voltage domain을 확인하고 전원을 통제한다. powered/unpowered 장치 사이 backfeed와 입력 정격 초과를 피한다.",
    ],
    question: narrative(
      "logic analyzer가 NACK나 framing error를 표시하면 protocol부터 고치면 될까?",
      "decoder는 threshold를 통과한 sample만 보므로 rail·level·edge·ringing·reference와 timing margin을 먼저 확인해야 한다.",
    ),
    answer: narrative(
      "검증 순서는 power/domain→input/output level·threshold→edge/termination→clock/reset→bit timing→transaction→protocol/state다. 아래 층의 오류는 위 층에서 여러 code로 나타난다.",
      "source와 receiver 양 endpoint에서 analog waveform을 보고 known-good와 비교한다. probe loading과 서로 다른 system ground가 signal을 바꾸지 않는지 포함한다.",
    ),
    intuition: narrative(
      "잘못된 자막을 고치기 전에 microphone power, signal level, cable과 timing을 확인한다. 상위 해석은 아래 층이 신뢰될 때 의미가 있다.",
      "I²C open-drain, push-pull SPI/UART, differential CAN/USB는 source·termination·threshold와 topology가 다르므로 한 checklist를 그대로 복사할 수 없다.",
    ),
    principle: narrative(
      "VOH/VOL은 specified load에서 보장되고 VIH/VIL은 receiver guarantee다. observed switching point는 sample characteristic일 뿐 datasheet limit을 대체하지 않는다. shared ground offset도 receiver가 보는 differential voltage에 포함된다.",
      "UART는 baud/idle polarity, I²C는 pull-up RC/arbitration, SPI는 clock phase/polarity와 setup/hold, CAN·USB는 differential termination/common mode와 protocol-specific physical requirements를 conditional로 검증한다.",
    ),
    formula: formulaBlock({
      body: "passive pull-up I²C를 lumped RC로 볼 수 있을 때 30–70% rise time은 t_r≈0.8473R_pullupC_bus이고 timing margin은 available valid window에서 delay·skew·jitter와 setup/hold를 뺀다.",
      expression: "t_r,30–70≈0.8473R_pullupC_bus,  margin=t_valid−Σt_error",
      label: "조건부 open-drain rise time과 timing budget",
      conditions: [
        "I²C 식은 passive R pull-up과 concentrated C의 single-exponential response다. active pull-up, accelerator, nonlinear level shifter와 distributed cable에는 waveform/model을 쓴다.",
        "timing terms는 같은 reference point·edge threshold·worst-case sign convention으로 합성한다. independent random jitter와 bounded deterministic delay를 무조건 산술 합하지 않는다.",
        "CAN/USB 등 controlled-impedance differential interface는 해당 transceiver·protocol specification과 compliance fixture를 따르며 I²C RC 식을 적용하지 않는다.",
      ],
      notes: [
        "R Ω, C F, tr s다. pull-up을 낮추면 rise는 빨라지지만 VOL sink current, power와 device rating이 증가한다.",
        "protocol decoder threshold·sample point와 actual receiver guarantee가 다를 수 있어 analog capture와 receiver-side observation을 병행한다.",
      ],
    }),
    pcb: pcbBlock(
      "interface는 source-to-receiver와 return path 전체를 한 연결로 review한다.",
      [
        "voltage domain, pull-up rail, level shifter direction/OE와 unpowered state를 net마다 표기한다.",
        "source·receiver 가까이에 probe point를 두고 series termination, differential termination과 stub/branch topology를 기록한다.",
        "connector마다 signal-return pin adjacency, shield/chassis와 external cable impedance를 확인한다.",
        "UART/I²C/SPI/CAN/USB용 default strap·test mode와 known-good loopback/fixture를 설계한다.",
      ],
    ),
    measure: measurementBlock(
      "두 endpoint의 analog·digital evidence를 같은 transaction에 정렬하면 어디서 margin이 사라지는지 보인다.",
      {
        connection: "연결: source와 receiver pin에 low-loading probes를 local reference로 두고 logic analyzer/decoder는 병렬 loading을 확인한 뒤 연결한다.",
        settings: "설정: rail/threshold, analog bandwidth·sample rate, decoder protocol/rate/polarity와 trigger를 expected transaction에 맞춘다.",
        observation: "관찰: VOH/VOL, VIH/VIL margin, rise/fall/ringing, clock/reset, setup/hold와 packet/error counter를 양 endpoint·known-good와 비교한다.",
        uncertainty: "오차: probe capacitance, channel skew, decoder sample threshold, shared/independent ground offset, cable/termination tolerance와 asynchronous jitter를 포함한다.",
      },
    ),
    failure: failureBlock(
      "protocol error string을 원인으로 취급하면 electrical layer의 threshold·backfeed·timing 문제를 놓친다.",
      [
        "logic analyzer decode만 보고 analog VIH/VIL margin과 ringing을 확인하지 않는다.",
        "source pin만 보고 receiver endpoint의 ground offset·termination·threshold를 보지 않는다.",
        "UART/I²C/SPI/CAN/USB에 같은 probe·termination·rise-time 기준을 적용한다.",
        "unpowered device가 I/O clamp로 reverse powered되는 상태에서 protocol debugging을 계속한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "아래 층에서 위 층으로 evidence를 쌓는다.",
      {
        concept: "I²C NACK를 power, electrical, timing, transaction과 protocol 가설로 나누고 각 unique observation을 적어라.",
        calculation: "Rpullup=4.7 kΩ, Cbus=100 pF의 30–70% rise time과 3.3 V에서 low일 때 pull-up current 상한을 계산하라.",
        judgment: "source에서는 정상인데 receiver에서만 overshoot와 error가 보일 때 termination, return, probe loading을 구분할 시험을 고르라.",
      },
    ),
  }),
  conceptLesson({
    id: "esd-eos",
    title: "ESD·EOS와 보호 경로",
    summary: "component HBM/CDM, system IEC ESD와 더 긴 EOS를 구분하고 evidence를 보존한다.",
    duration: 52,
    tags: ["ESD", "EOS", "TVS", "고장분석"],
    learningObjectives: [
      "component-level HBM/CDM qualification과 system-level IEC 61000-4-2 immunity를 구분한다.",
      "ESD를 fast EOS subset으로 보고 longer EOS·overcurrent·thermal stress와 구분한다.",
      "TVS·clamp·ground inductance가 만든 transient current path와 residual voltage를 계산한다.",
      "powered/unpowered injection·reverse power를 검토하고 failure-analysis evidence를 보존한다.",
    ],
    sources: [TI_ESD, TI_EOS],
    safety: [
      "ESD gun과 고전압 pulse 시험은 지정 접지판·보호구역·interlock·방전 절차에서 훈련된 인원만 수행한다. DUT와 cable을 만지기 전 잔류전압을 확인한다.",
    ],
    question: narrative(
      "IC가 HBM/CDM rating을 갖고 TVS도 있는데 system ESD test에서 reset 또는 손상이 생기는 이유는 무엇일까?",
      "component qualification과 assembled product의 IEC stress 경로가 다르고 TVS까지의 inductance·clamp residual과 return이 victim에 disturbance를 남기기 때문이다.",
    ),
    answer: narrative(
      "HBM/CDM은 component handling robustness model이고 IEC 61000-4-2는 enclosure·port·cable을 포함한 system immunity test다. 서로 pulse·coupling·acceptance 목적이 달라 숫자를 직접 등치하지 않는다.",
      "ESD는 매우 빠른 EOS의 부분집합으로 볼 수 있지만 EOS는 supply overvoltage, latch-up, hot-plug와 longer current/thermal event까지 포함한다. ESD와 EOS는 같지 않으며 evidence pattern도 다르다.",
    ),
    intuition: narrative(
      "건물 안 부품 하나의 낙뢰 내성과 완성 건물의 피뢰 경로는 다르다. 전류가 보호소자로 가기 전에 내부 배선을 지나면 보호가 늦다.",
      "짧은 spike는 field와 parasitic L이, 긴 overload는 energy·temperature가 지배한다. 같은 burn mark가 원 waveform을 말해 주지는 않는다.",
    ),
    principle: narrative(
      "ESD는 EOS의 매우 빠른 부분집합으로 볼 수 있지만 longer EOS와는 duration·thermal stress로 구분한다. protection은 connector→TVS/clamp→chassis/return의 low-inductance path를 victim path보다 먼저 만들며 L_path·di/dt와 ground bounce가 clamp datasheet voltage에 추가된다.",
      "absolute maximum과 injection current rating은 정상 동작점이 아니다. powered/unpowered I/O, rail clamp와 reverse-power path를 포함하고 failure 후에는 log·waveform·board state 증거를 보존해 destructive rework 전 분석한다.",
    ),
    formula: formulaBlock({
      body: "victim residual voltage는 V_victim≈V_clamp(I,t)+L_path·di/dt+I·R_path로, delivered energy는 E=∫v(t)i(t)dt로 1차 비교한다.",
      expression: "V_victim≈V_clamp+L_path·di/dt+I·R_path,  E=∫v(t)i(t)dt",
      label: "보호 경로의 residual voltage와 pulse energy",
      conditions: [
        "V_clamp는 동일 pulse current·waveform·temperature에서의 dynamic value다. stand-off, breakdown와 다른 datasheet pulse의 clamp voltage를 혼동하지 않는다.",
        "single L/R path 근사이며 distributed chassis, arc, mutual coupling과 nonlinear current sharing은 layout/measurement 또는 field/network model이 필요하다.",
        "energy 하나만으로 failure를 예측하지 않는다. peak voltage/current, pulse duration, repetition, thermal impedance와 device-specific abs-max/injection current를 함께 본다.",
      ],
      notes: [
        "L H, di/dt A/s, voltage V, energy J다. 5 nH에서도 10 A/ns이면 Ldi/dt가 50 V가 될 수 있다.",
        "TVS capacitance와 leakage가 high-speed signal을 왜곡할 수 있어 protection와 SI를 같은 fixture에서 검증한다.",
      ],
    }),
    pcb: pcbBlock(
      "external energy가 sensitive copper를 지나지 않고 boundary에서 빠져나가는 physical path를 만든다.",
      [
        "connector pin에서 TVS까지 trace와 TVS-to-chassis/return을 짧고 넓게 두며 protected/unprotected copper를 분리한다.",
        "TVS 뒤 series impedance와 local clamp를 활용하되 rail injection·reverse power와 current capacity를 검토한다.",
        "shield/chassis stitching과 enclosure seam을 포함해 contact/air discharge current가 흐를 실제 path를 layout 위에 표시한다.",
        "powered/unpowered states, cable combinations와 accessible surfaces를 ESD test matrix에 포함한다.",
      ],
    ),
    measure: measurementBlock(
      "standardized stress와 low-energy diagnostic를 분리하고 failure evidence를 보존하면 ESD/EOS label guessing을 줄인다.",
      {
        connection: "연결: compliant ESD generator·ground reference plane과 specified coupling geometry를 쓰고 rated HV/current probe로 protection path를 안전거리 밖에서 관측한다.",
        settings: "설정: contact/air discharge, polarity, level, repetition, powered state와 DUT mode를 적용 계획에 따라 단계적으로 올리고 stop criteria를 정한다.",
        observation: "관찰: reset/data corruption, recovery, leakage/current change, clamp residual, rail bounce와 permanent/latent damage를 port·location별로 기록한다.",
        uncertainty: "오차: gun tip/contact, humidity, ground strap/plane, cable routing, probe bandwidth/loading, sample variation와 prior stress history를 포함한다.",
      },
    ),
    failure: failureBlock(
      "손상 흔적만으로 ESD나 EOS root cause를 단정하면 source waveform·path·powered state 증거를 잃는다.",
      [
        "HBM/CDM component rating을 IEC 61000-4-2 system-level immunity 보증으로 사용한다.",
        "ESD와 longer-duration EOS를 같은 event로 보고 pulse duration·energy·thermal evidence를 수집하지 않는다.",
        "absolute maximum 또는 injection current 한계 가까이를 반복 가능한 정상 동작점으로 사용한다.",
        "고장 board를 즉시 세척·rework해 log, 사진, waveform과 failure-analysis 증거 보존을 하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "stress model과 current path를 구분한다.",
      {
        concept: "HBM/CDM과 IEC system ESD, ESD와 EOS가 각각 같지 않은 이유를 설명하라.",
        calculation: "Lpath=5 nH, di/dt=10 A/ns, I=10 A, Rpath=0.2 Ω, Vclamp=20 V의 residual upper estimate를 구하라.",
        judgment: "unpowered input에서 IC가 손상됐을 때 TVS path, rail injection과 reverse powering 증거를 어떤 순서로 보존·측정할지 적어라.",
      },
    ),
  }),
  conceptLesson({
    id: "thermal-derating",
    title: "열·정격저감·신뢰성",
    summary: "junction temperature 추정의 θ/ψ 한계와 mission-specific derating을 실제 board 환경에 연결한다.",
    duration: 50,
    tags: ["열", "Derating", "신뢰성"],
    learningObjectives: [
      "recommended operating condition과 absolute maximum의 설계 의미를 구분한다.",
      "θJA·θJC와 ΨJT·ΨJB의 정의·시험조건·사용 한계를 설명한다.",
      "surface hotspot와 junction temperature가 다를 수 있음을 계산·측정으로 확인한다.",
      "voltage/current/power/temperature derating을 product mission·environment·lifetime에 맞춘다.",
    ],
    sources: [TI_THERMAL, NASA_DERATING],
    safety: [
      "powered board의 hot surface를 손으로 찾지 말고 thermal camera·rated sensor를 사용한다. 전원을 차단하고 잔류에너지를 확인한 뒤 thermocouple을 부착한다.",
    ],
    question: narrative(
      "case top이 70 °C이고 absolute maximum 아래면 junction과 lifetime도 안전하다고 할 수 있을까?",
      "표면과 junction의 temperature gradient, board·airflow 환경, transient와 recommended operating margin이 별도이므로 그렇지 않다.",
    ),
    answer: narrative(
      "recommended operating은 기능·성능이 보장되는 범위이고 absolute maximum은 넘으면 손상이 가능하다는 stress 한계다. absolute maximum 가까이는 정상 설계점이 아니다.",
      "θ와 Ψ thermal metric은 특정 package, JEDEC test board·environment와 heat-flow condition에서 특성화된다. actual board copper, enclosure·airflow와 adjacent heat가 달라지면 온도 관계도 달라진다.",
    ),
    intuition: narrative(
      "난로 외벽 온도는 내부 coil 최고온도와 같지 않고 방열판·바람·주변 벽이 바뀌면 같은 power에서도 달라진다.",
      "derating은 모든 제품에 같은 비율을 적용하는 의식이 아니라 mission duration, consequence, environment와 uncertainty에 맞춘 stress margin이다.",
    ),
    principle: narrative(
      "θJA는 특정 test condition에서 junction-to-ambient temperature rise를 power로 나눈 system-level metric이며 board/environment 의존적이다. ΨJT·ΨJB는 top/board measured temperature로 junction을 추정하는 characterization parameter이고 thermal resistance와 같지 않다.",
      "voltage, current, power와 temperature derating은 제품·프로젝트·임무(mission)-특정 요구다. NASA EEE-INST-002 값은 해당 high-reliability program context의 출발점이지 모든 commercial design의 universal 값이 아니다.",
    ),
    formula: formulaBlock({
      body: "조건이 유사한 1차 steady-state 근사는 T_J≈T_A+Pθ_JA이고, measured top에서의 estimate는 T_J≈T_top+PΨ_JT지만 실제 heat-flow partition을 검증해야 한다.",
      expression: "T_J≈T_A+Pθ_JA,  T_J≈T_top+PΨ_JT",
      label: "조건부 junction-temperature 추정",
      conditions: [
        "θJA 식은 datasheet characterization board, airflow·orientation와 power distribution이 실제 system과 충분히 유사할 때의 coarse estimate다.",
        "ΨJT/ΨJB는 지정 measurement location·package·board의 characterization parameter이며 θJC처럼 controlled heat path를 뜻하지 않는다.",
        "transient power에는 thermal impedance Zθ(t) 또는 validated thermal model을 쓰고 neighboring heat, interface material와 radiation/convection boundary를 포함한다.",
      ],
      notes: [
        "T 단위 °C 또는 K difference, P W, θ/Ψ °C/W다. infrared surface map은 emissivity·reflection 보정 없이 junction 값이 아니다.",
        "component tolerance, worst load, ambient, airflow failure, enclosure, aging·dust와 production variation을 thermal margin에 포함한다.",
      ],
    }),
    pcb: pcbBlock(
      "heat path는 exposed pad와 copper부터 enclosure·air까지 geometry로 설계하고 measurement access를 남긴다.",
      [
        "exposed pad void, thermal via 수·fill, copper spreading와 plane connection을 assembly capability와 함께 최적화한다.",
        "airflow inlet/outlet, tall component와 enclosure recirculation을 확인하고 heat-sensitive capacitor·connector를 hotspot에서 분리한다.",
        "high-current trace, inductor, MOSFET와 regulator loss를 mode별 계산해 coupled heat source로 thermal model에 넣는다.",
        "thermocouple land/attachment 위치와 IR line-of-sight를 마련하고 worst-case population·ambient test plan을 설계한다.",
      ],
    ),
    measure: measurementBlock(
      "electrical loss, surface temperature와 vendor thermal metric을 교차하면 잘못된 θJA 복사를 줄인다.",
      {
        connection: "연결: calibrated thermocouple을 specified package point에 fine attachment하고 IR camera로 board map을 보며 input/output electrical power를 동시 측정한다.",
        settings: "설정: ambient, airflow, enclosure, orientation, load mode와 soak/steady-state criterion을 고정하고 emissivity correction을 적용한다.",
        observation: "관찰: Ttop/Tboard/hotspot, electrical loss, warm-up transient와 Ψ-based Tj estimate를 device telemetry 또는 validated model과 비교한다.",
        uncertainty: "오차: emissivity/reflection, sensor conduction/contact, ambient gradient, θ/Ψ applicability, power calculation, sample tolerance와 non-steady state를 budget한다.",
      },
    ),
    failure: failureBlock(
      "recommended operating과 absolute maximum을 같은 의미로 쓰거나 datasheet θJA를 실제 board의 고정 상수로 쓰면 margin을 과대평가한다.",
      [
        "surface hotspot를 silicon junction temperature와 동일하다고 둔다.",
        "θ와 Ψ를 board·환경·시험 조건과 분리해 package 고유 상수처럼 사용한다.",
        "NASA 등 한 기관의 derating table을 제품·프로젝트·mission 조건 없이 universal rule로 복사한다.",
        "airflow failure, enclosure, adjacent heat, tolerance와 aging 없는 nominal room test만 통과시킨다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "thermal metric의 조건과 mission margin을 함께 말한다.",
      {
        concept: "recommended operating, absolute maximum, θJA와 ΨJT가 각각 무엇을 보장하거나 보장하지 않는지 설명하라.",
        calculation: "TA=60 °C, P=2 W, θJA=30 °C/W의 1차 Tj를 구하고 이 결과를 쓰기 전에 확인할 board/environment 조건을 적어라.",
        judgment: "IR top 75 °C와 Tj telemetry 100 °C가 다를 때 emissivity, Ψ applicability와 internal heat path를 구분할 검증을 설계하라.",
      },
    ),
  }),
  conceptLesson({
    id: "debug-loop",
    title: "가설 기반 디버깅과 검증 보고",
    summary: "관찰–가설–구별 실험–결과–갱신 루프로 원인과 회귀 증거를 보존한다.",
    duration: 52,
    tags: ["디버깅", "검증보고", "추적성"],
    lab: "debug-tree",
    learningObjectives: [
      "관찰과 해석을 분리하고 경쟁 hypothesis별 unique prediction을 작성한다.",
      "한 변수만 바꾸는 discriminating test로 가설 간 likelihood를 크게 가른다.",
      "intermittent fault의 재현률·환경·pretrigger evidence와 known-good control을 보존한다.",
      "requirement–test–result–revision traceability와 stop/reopen criterion을 검증 보고서로 만든다.",
    ],
    sources: [INTEL_BRINGUP, NXP_IMX93_HDG],
    safety: [
      "fault injection과 반복 시험은 전류·온도·전압 limit과 즉시 중단 조건을 둔다. probe·부품 변경은 전원을 통제하고 잔류에너지·ESD 보호를 확인한 뒤 수행한다.",
    ],
    question: narrative(
      "여러 부품을 한꺼번에 바꾼 뒤 증상이 사라지면 root cause를 찾았다고 할 수 있을까?",
      "아니다. 어떤 변화가 결과를 만들었는지 식별되지 않아 재현·양산 전파·회귀 방지가 불가능하다.",
    ),
    answer: narrative(
      "디버그 루프는 관찰→가설→구별 실험→결과→갱신 순서다. 각 가설이 맞을 때만 나타날 prediction이 가장 다른 저비용 시험을 먼저 고른다.",
      "한 번에 한 변수와 known-good control을 사용하고 원시 evidence를 보존한다. 상관(correlation)은 timing clue일 수 있지만 그 자체가 root cause를 증명하지 않는다.",
    ),
    intuition: narrative(
      "서로 다른 질병에 같은 열 증상이 있을 때 체온만 반복해서 재지 않고 결과가 갈리는 검사를 선택한다.",
      "간헐 fault는 사라지는 순간이 아니라 발생 확률과 환경을 controlled하게 바꾸며 evidence window를 잡을 때 원인에 가까워진다.",
    ),
    principle: narrative(
      "관찰, 가설, 구별 실험, 결과, 갱신을 한 cycle로 기록한다. result가 예상과 다르면 가설을 버리거나 boundary를 바꾸며 성공한 patch를 사후 원인으로 고정하지 않는다.",
      "fault tree는 공통원인과 mutually exclusive branch를 명시하고 stop criterion은 safety limit, evidence sufficiency와 schedule을 구분한다. fix 후 원래 failing condition과 adjacent worst cases를 회귀한다.",
    ),
    formula: formulaBlock({
      body: "intermittent fault probability p를 독립 trial N회에서 한 번 이상 관찰할 확률은 P_seen=1−(1−p)^N이며, zero failures도 p=0을 증명하지 않는다.",
      expression: "P_seen=1−(1−p)^N",
      label: "간헐 fault 관찰 확률의 단순 모델",
      conditions: [
        "trial이 독립이고 동일 p를 가질 때의 binomial model이다. temperature drift, aging, correlated burst와 recovery state가 있으면 독립 trial이 아니다.",
        "reproduction rate는 firmware, board revision, sample, environment와 exact stimulus를 고정해 정의한다.",
        "pass/fail threshold와 confidence 목표는 test 전에 정하며 zero observed failure를 ‘완전 해결’로 표현하지 않는다.",
      ],
      notes: [
        "p와 P는 무차원, N은 trial 수다. p=1%이면 95% 이상 한 번 보기 위해 약 299 independent trials가 필요하다.",
        "정보량이 높은 test는 단순 반복 횟수보다 competing hypotheses가 서로 다른 결과를 예측하게 만든다.",
      ],
    }),
    pcb: pcbBlock(
      "재현 가능한 hardware state를 board와 evidence artifact에 고유하게 연결한다.",
      [
        "net name·좌표, 보드 리비전, BOM/assembly lot, rework wire와 component marking을 annotated 사진에 남긴다.",
        "firmware hash/configuration, programmer·power supply version과 calibration을 test run ID에 연결한다.",
        "source/victim test point와 probe orientation을 fixture drawing에 고정하고 known-good board 비교 port를 동일하게 둔다.",
        "temporary fix는 schematic/layout ECO와 regression requirement로 전환하고 production escape 여부를 추적한다.",
      ],
    ),
    measure: measurementBlock(
      "증상 전후의 원시 파형과 상태를 보존하면 상관과 인과를 분리할 다음 실험을 설계할 수 있다.",
      {
        connection: "연결: 최소 loading으로 symptom indicator, suspected cause와 rail/reset/clock reference를 동시에 관측하고 known-good를 같은 fixture에 교체 가능하게 둔다.",
        settings: "설정: pretrigger, acquisition mode, environment/load, board·firmware revision과 fault-injection amplitude를 test ID별로 고정한다.",
        observation: "관찰: 발생률, first divergent event, raw waveform/log, thermal/location evidence와 hypothesis prediction match를 변경 전후 저장한다.",
        uncertainty: "오차: probe/fixture intrusion, correlated trials, uncontrolled firmware timing, sample variation와 operator selection bias를 기록하고 repeatability를 confidence와 함께 보고한다.",
      },
    ),
    failure: failureBlock(
      "증상과 함께 움직인 signal을 곧바로 원인으로 부르면 correlation이 root cause를 증명하지 않는다는 원칙을 어긴다.",
      [
        "여러 component·setting을 동시에 바꾸어 discriminating evidence를 없앤다.",
        "보드 리비전, firmware hash와 원시 파형(raw waveform) 증거를 연결하지 않아 재현 상태를 잃는다.",
        "‘노이즈 같다’ 같은 이름만 붙이고 경쟁 가설의 반증 결과를 정의하지 않는다.",
        "증상이 사라진 조건만 반복하고 원래 failure 및 adjacent worst-case regression과 reopen 기준을 두지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "관측을 판별 실험과 추적 가능한 보고로 바꾼다.",
      {
        concept: "간헐 reset에 대해 관찰, 세 가설, 각 가설의 unique prediction, 구별 실험과 result update를 표로 적어라.",
        calculation: "trial당 fault 확률 1%에서 적어도 한 번 관찰할 확률이 95% 이상이 되도록 필요한 N을 계산하라.",
        judgment: "capacitor 추가 후 reset이 사라졌을 때 supply noise root cause, probe artifact와 timing shift를 구분할 one-variable test와 stop criterion을 설계하라.",
      },
    ),
  }),
];

export const part12 = part(
  12,
  "verification",
  "보드 검증과 디버깅",
  "안전한 에너지에서 증거 중심으로 기능을 확장한다",
  lessons,
  "red",
);

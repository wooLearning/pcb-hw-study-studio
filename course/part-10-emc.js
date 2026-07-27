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

const TI_HIGH_SPEED_LAYOUT = {
  title: "Texas Instruments SCAA082A — High-Speed Layout Guidelines",
  url: "https://www.ti.com/lit/an/scaa082a/scaa082a.pdf",
  kind: "manufacturer-application-note",
};
const ADI_MT095 = {
  title: "Analog Devices MT-095 — EMI, RFI, and Shielding Concepts",
  url: "https://www.analog.com/media/en/training-seminars/tutorials/MT-095.pdf",
  kind: "manufacturer-tutorial",
};
const ADI_AN1349 = {
  title: "Analog Devices AN-1349 — PCB Implementation Guidelines to Minimize Radiated Emissions on the ADM2582E/ADM2587E RS-485/RS-422 Transceivers",
  url: "https://www.analog.com/en/resources/app-notes/an-1349.html",
  kind: "device-specific-manufacturer-application-note",
};
const FCC_KDB_300643 = {
  title: "FCC KDB 300643 — Part 15 Intentional and Unintentional Radiator Measurement Procedures",
  url: "https://apps.fcc.gov/oetcf/kdb/forms/FTSSearchResultPage.cfm?id=21079&switch=P",
  kind: "regulator-measurement-guidance",
};
const IEC_61000_6_3 = {
  title: "IEC 61000-6-3:2026 — Emission standard for equipment in residential environments",
  url: "https://webstore.iec.ch/en/publication/71262",
  kind: "standards-body-publication",
};
const IEC_61000_4_3 = {
  title: "IEC 61000-4-3:2020 — Radiated, radio-frequency, electromagnetic field immunity test",
  url: "https://webstore.iec.ch/en/publication/59849",
  kind: "standards-body-publication",
};
const IEC_61000_4_6 = {
  title: "IEC 61000-4-6:2023 — Immunity to conducted disturbances induced by radio-frequency fields",
  url: "https://webstore.iec.ch/en/publication/65586",
  kind: "standards-body-publication",
};
const IEC_61000_4_2 = {
  title: "IEC 61000-4-2:2025 — Electrostatic discharge immunity test",
  url: "https://webstore.iec.ch/en/publication/68954",
  kind: "standards-body-publication",
};

const lessons = [
  conceptLesson({
    id: "source-path-victim",
    title: "EMC의 세 요소: 소스·경로·피해원",
    summary: "방출과 내성 문제를 소스–결합 경로–피해원 사슬과 차동·공통모드로 분해한다.",
    duration: 40,
    tags: ["EMC", "결합경로", "방출", "내성"],
    lab: "debug-tree",
    learningObjectives: [
      "방출과 내성을 같은 결합 사슬의 반대 관측으로 설명한다.",
      "차동모드와 공통모드 전류의 루프·케이블 방사 차이를 구분한다.",
      "주파수별 source spectrum, coupling transfer와 victim susceptibility를 가설로 만든다.",
      "소스·경로·피해원 중 효과가 큰 경계에서 완화책을 선택하고 A/B 검증한다.",
    ],
    sources: [TI_HIGH_SPEED_LAYOUT, ADI_MT095],
    question: narrative(
      "EMI 피크나 오동작을 보았을 때 페라이트부터 붙이지 않고 무엇을 먼저 분리해야 할까?",
      "문제를 만드는 물리 사슬을 소스, 결합 경로와 피해원으로 나누고 각 고리의 주파수·모드·동작 조건을 관측해야 한다.",
    ),
    answer: narrative(
      "방출은 내부 에너지가 외부 포트나 장으로 새는 결과이고 내성은 외부 교란이 내부 피해원에 도달하는 결과다. 방향은 달라도 source–path–victim 모델과 선형·비선형 한계를 함께 쓴다.",
      "차동 전류의 작은 루프와 공통모드 전류의 케이블·섀시 귀환은 방사 효율이 매우 다르다. 차동 source가 구조 불균형을 만나 common mode로 바뀔 수 있다.",
    ),
    intuition: narrative(
      "화재를 불씨, 번지는 통로, 타기 쉬운 대상에 나누면 방화벽을 어디에 둘지 보인다. 전자파도 에너지 생성, 전달, 감응을 분리해야 한다.",
      "같은 스위칭 edge라도 작은 local loop에 갇히면 약한 방출이지만 케이블 공통모드 전류로 변환되면 큰 구조가 안테나가 된다.",
    ),
    principle: narrative(
      "방출과 내성은 주파수별 소스 크기와 임피던스, 결합 경로의 transfer, 피해원의 민감도를 곱한 결과로 본다. edge의 반복주파수는 line spacing을, rise/fall time과 current-loop geometry는 spectral envelope와 coupling을 정한다.",
      "차동모드와 공통모드는 전류 귀환 구조가 다르다. 소스에서 edge를 완만하게 하거나 loop를 줄이고, 외부 경계에서 filter로 결합을 차단·완화하며, 피해원 threshold를 강화하는 방법은 서로 다른 고리를 약화한다.",
    ),
    formula: formulaBlock({
      body: "작은 교란의 1차 진단 모델은 V_victim(f)=S(f)H_coupling(f)H_victim(f)이며, 주기 edge의 harmonic envelope는 rise/fall time이 짧을수록 넓어진다.",
      expression: "V_victim(f)=S(f)·H_c(f)·H_v(f)",
      label: "소스–결합 경로–피해원 주파수 모델",
      conditions: [
        "S는 source의 voltage 또는 current spectrum, H_c는 같은 포트·모드로 정의한 coupling transfer, H_v는 victim 입력에서 관측량까지의 민감도이며 단위를 일관되게 둔다.",
        "선형 small-signal 근사다. clamp 도통, receiver threshold, saturation, reset 같은 비선형 event는 time-domain waveform과 상태 의존성을 별도로 확인한다.",
        "반복주파수만으로 최고 관련 주파수를 정하지 않는다. rise/fall time, ringing, modulation과 current-loop·cable geometry가 실제 spectrum과 방사 효율을 바꾼다.",
      ],
      notes: [
        "S 하나를 줄여도 다른 경로가 지배하면 최종 V_victim은 거의 바뀌지 않는다. 변경 전후에 같은 동작 모드와 fixture로 각 고리를 다시 측정한다.",
        "방출 규격 통과와 immunity margin은 서로 자동으로 보장되지 않는다. 적용 제품 표준의 두 요구를 각각 검증한다.",
      ],
    }),
    pcb: pcbBlock(
      "PCB에서는 current loop와 외부 경계가 보이도록 소스·경로·피해원을 회로도와 배치도에 겹쳐 표시한다.",
      [
        "DC/DC switch node, clock driver와 large di/dt loop를 source 후보로 표시하고 edge rate·current mode를 기록한다.",
        "plane slot, shared return impedance, cable shield termination과 connector entry를 coupling path 후보로 표시한다.",
        "reset, reference, crystal, high-impedance sensor와 protection clamp를 victim 후보로 두고 threshold·bandwidth를 기록한다.",
        "source slew·loop area, 경계 filter·shield, victim RC·hysteresis 중 예상 효과가 큰 경계에서 한 번에 한 변수만 바꾼다.",
      ],
    ),
    measure: measurementBlock(
      "동작 상태와 문제 주파수를 고정하고 각 고리의 관측량을 순서대로 바꾸면 우연한 개선과 원인 규명을 구분할 수 있다.",
      {
        connection: "연결: source node에는 저용량 probe, suspected loop에는 H-field probe, cable에는 current clamp, victim에는 local reference를 둔 differential probe를 사용한다.",
        settings: "설정: firmware mode·load·cable routing을 고정하고 time waveform, spectrum RBW와 detector, trigger를 baseline과 동일하게 둔다.",
        observation: "관찰: source harmonic, cable common-mode current와 victim disturbance가 같은 frequency·event에서 함께 변하는지 기록한다.",
        uncertainty: "오차: probe orientation·height, cable placement, ambient signal, instrument noise floor와 변경으로 생긴 load/temperature 차이를 uncertainty log에 남긴다.",
      },
    ),
    failure: failureBlock(
      "보드 전체에 부품을 무작위로 추가하면 피크가 줄어도 지배 경로와 재현 가능한 설계 규칙이 남지 않는다.",
      [
        "emissions가 낮으면 immunity도 자동으로 좋다고 결론낸다.",
        "회로도 differential current만 보고 cable common-mode return을 그리지 않는다.",
        "clock frequency만 보고 fast edge와 ringing harmonic을 제외한다.",
        "피해원에서 증상만 가리고 source나 boundary leakage가 다른 port로 이동했는지 확인하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "증상 하나를 세 고리와 두 모드로 분해한다.",
      {
        concept: "케이블 연결 때만 reset되는 보드의 source, coupling path, victim과 differential/common-mode 후보를 각각 설명하라.",
        calculation: "측정한 source spectrum 0.2 V, coupling 0.01 V/V, victim gain 5 V/V일 때 1차 victim disturbance를 구하고 threshold와 비교하라.",
        judgment: "source slew 감소와 connector common-mode shunt 중 어느 변경이 지배 경로를 더 잘 판별하는지 필요한 관측량과 함께 고르라.",
      },
    ),
  }),
  conceptLesson({
    id: "coupling-mechanisms",
    title: "전도·용량·유도·방사 결합",
    summary: "공통 임피던스, C·dv/dt, M·di/dt와 근접장·원거리장 조건으로 지배 결합을 고른다.",
    duration: 44,
    tags: ["전도결합", "용량결합", "유도결합", "근접장"],
    learningObjectives: [
      "공통 임피던스 결합과 capacitive·inductive coupling의 source·victim 조건을 구분한다.",
      "C_m dv/dt와 M di/dt로 geometry 또는 edge 변경의 1차 효과를 계산한다.",
      "near field와 far field를 거리·파장·source geometry·field impedance로 구분한다.",
      "return path, cable current와 E/H probe 결과를 조합해 지배 경로를 판별한다.",
    ],
    sources: [ADI_MT095, TI_HIGH_SPEED_LAYOUT],
    question: narrative(
      "같은 간격의 두 배선에서 어떤 경우에는 guard·shield가, 다른 경우에는 loop area 축소가 더 효과적인 이유는 무엇일까?",
      "피해원 임피던스와 source geometry에 따라 electric-field, magnetic-field 또는 shared-impedance coupling의 비중이 달라지기 때문이다.",
    ),
    answer: narrative(
      "공통 임피던스는 shared return에 흐르는 전류가 Z_common을 통해 voltage를 만들고, capacitive coupling은 mutual C와 dv/dt가 displacement current를, inductive coupling은 mutual M과 di/dt가 induced voltage를 만든다.",
      "원거리 평면파의 E/H≈377 Ω는 near field에 적용할 보편값이 아니다. small electric dipole과 magnetic loop 주변의 field impedance는 source geometry, 거리와 주파수에 따라 크게 다르다.",
    ),
    intuition: narrative(
      "두 회로가 같은 좁은 배수관을 쓰면 압력 변화가 공유되고, 가까운 금속판은 전기장으로, 서로 포개진 루프는 자기장으로 영향을 준다.",
      "소스 가까이에서는 어느 장이 지배하는지가 구조에 달려 있지만 여러 파장 멀어지면 E와 H가 결합된 travelling wave 관계로 수렴한다.",
    ),
    principle: narrative(
      "high-impedance victim은 작은 displacement current도 큰 voltage로 만들기 쉬워 E-field coupling에 민감하고, low-impedance large loop는 magnetic flux 변화에 민감한 경향이 있다. 이것은 경향이지 회로를 보지 않는 절대 규칙이 아니다.",
      "near field(근접장)와 far field(원거리장)의 경계는 단일 r=λ/2π 숫자만으로 끝나지 않는다. field impedance는 source 기하, 거리와 주파수에 따라 달라지므로 최대 치수 D, observation distance r, wavelength λ와 reactive/radiating component를 함께 해석한다.",
    ),
    formula: formulaBlock({
      body: "1차 lumped coupling은 i_C=C_m·dv_aggressor/dt, v_M=M·di_aggressor/dt, v_common=Z_common(i_1+i_2)로 비교한다.",
      expression: "i_C=C_m·dv/dt,  v_M=M·di/dt,  v_common=Z_commonΣi",
      label: "세 가지 근접 결합의 1차식",
      conditions: [
        "C_m과 M은 geometry·reference·frequency에 의존하며 conductor가 electrically small하고 distributed propagation을 무시할 수 있는 범위의 lumped 근사다.",
        "i_C가 만드는 victim voltage는 victim impedance와 clamp를 포함해 계산하고, v_M의 부호는 loop orientation과 dot convention으로 정한다.",
        "E/H≈377 Ω는 균일 매질의 far-field plane wave 근사다. reactive near field에서는 source가 electric dipole인지 magnetic loop인지에 따라 field impedance가 달라진다.",
      ],
      notes: [
        "C_m 단위 F, dv/dt V/s, i_C A, M H, di/dt A/s, v_M V, Z_common Ω다.",
        "rise time을 2배 느리게 해도 ringing이 남으면 peak dv/dt·di/dt가 예상처럼 줄지 않을 수 있으므로 실제 waveform을 사용한다.",
      ],
    }),
    pcb: pcbBlock(
      "결합을 줄이는 layout 변경은 current path와 victim impedance를 함께 바꿔야 한다.",
      [
        "aggressor와 victim의 평행 길이·상호 facing area를 줄이고 연속 reference plane으로 field를 가깝게 닫는다.",
        "switching hot loop와 피해 loop의 면적·중첩을 줄이며 sensitive trace를 inductor·transformer fringing field에서 멀리 둔다.",
        "shared return neck·connector pin·plane slot의 common impedance를 줄이고 noisy current와 reference/sense current 경로를 분리한다.",
        "external cable로 이어지는 node는 boundary에서 common-mode current path를 제공하고 filter가 돌아갈 chassis/reference를 명시한다.",
      ],
    ),
    measure: measurementBlock(
      "E/H near-field probe, cable current probe와 conducted port 측정을 교차하면 한 프로브의 peak를 결합 원인으로 과대해석하지 않는다.",
      {
        connection: "연결: LISN 또는 defined impedance network로 power port를 고정하고 cable current clamp, E-field probe와 H-field probe를 같은 동작 상태에서 순차 배치한다.",
        settings: "설정: spectrum RBW·detector·span, probe orientation·height와 scan grid를 고정하고 source edge/current waveform을 scope로 동기 캡처한다.",
        observation: "관찰: shared current, electric hotspot, magnetic loop hotspot와 cable current의 frequency correlation을 기록하고 geometry A/B 변경의 slope를 비교한다.",
        uncertainty: "오차: probe transfer factor, near-field loading, position repeatability, LISN impedance 범위, ambient pickup과 cable resonance를 포함한다.",
      },
    ),
    failure: failureBlock(
      "‘고임피던스는 E, 저임피던스는 H’라는 경향만으로 실제 return과 distributed structure를 생략하면 잘못된 대책을 고른다.",
      [
        "near field의 E/H를 377 Ω로 두고 probe amplitude를 직접 복사한다.",
        "trace 간격만 늘리고 두 trace가 공유하는 plane slot·return neck을 남긴다.",
        "cable current를 보지 않고 board top near-field peak만 낮춘다.",
        "C_m·dv/dt와 M·di/dt 식을 wavelength와 propagation이 중요한 긴 구조까지 그대로 확장한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "source geometry와 victim impedance로 첫 측정을 고른다.",
      {
        concept: "high-impedance reset trace와 low-impedance current-sense loop가 같은 switch node 옆에 있을 때 각 지배 coupling 후보를 설명하라.",
        calculation: "C_m=0.2 pF, dv/dt=2 V/ns일 때 displacement current와 10 kΩ victim의 unclamped voltage 상한을 계산하라.",
        judgment: "H-probe peak는 줄었지만 cable current가 그대로라면 다음으로 common impedance, E-field와 connector boundary 중 무엇을 측정할지 근거를 적어라.",
      },
    ),
  }),
  conceptLesson({
    id: "common-differential",
    title: "차동모드와 공통모드",
    summary: "두 선의 모드 분해와 불균형에 의한 mode conversion, 케이블 공통모드 방사를 연결한다.",
    duration: 42,
    tags: ["공통모드", "차동모드", "모드변환"],
    lab: "common-mode",
    diagram: "assets/diagrams/common-mode.svg",
    learningObjectives: [
      "V_diff, V_cm과 두 conductor current의 differential/common-mode convention을 명시한다.",
      "delay·impedance·return 불균형이 differential energy를 common mode로 변환하는 과정을 설명한다.",
      "작은 common-mode current가 큰 cable structure에서 효율적으로 방사할 수 있음을 계산한다.",
      "matched channels, current probe와 near-field 측정으로 mode conversion 위치를 찾는다.",
    ],
    sources: [TI_HIGH_SPEED_LAYOUT, ADI_AN1349, ADI_MT095],
    question: narrative(
      "차동쌍의 전류가 내부에서 상쇄되는데 왜 connector에 연결한 cable이 강한 EMI 안테나가 될 수 있을까?",
      "두 경로의 아주 작은 불균형이 differential energy 일부를 common mode로 바꾸고, 그 current가 넓은 external return을 통해 흐르기 때문이다.",
    ),
    answer: narrative(
      "V_diff는 두 선의 차이고 V_cm은 평균이다. 이상적인 differential path에서는 외부 field가 크게 상쇄되지만 package, via, reference plane, connector와 cable 불균형이 mode conversion을 만든다.",
      "differential signaling은 noise tolerance와 field cancellation에 유리하지만 EMI를 제거한다고 보장하지 않는다. common-mode current의 귀환과 cable electrical length가 radiation을 지배할 수 있다.",
    ),
    intuition: narrative(
      "두 사람이 정확히 반대 방향으로 같은 힘을 주면 구조 전체는 움직이지 않는다. 힘의 크기나 도착 시각이 조금만 달라져도 공통 방향 운동이 생긴다.",
      "미세한 불균형 전류라도 긴 cable에 올라가면 local pair보다 훨씬 큰 effective antenna를 구동할 수 있다.",
    ),
    principle: narrative(
      "두 single-ended voltage를 V_p=V_cm+V_diff/2, V_n=V_cm−V_diff/2로 분해할 수 있다. current convention은 reference direction을 먼저 정해 common/differential 성분을 동일하게 계산한다.",
      "impedance, capacitance, propagation delay와 return-path 불균형은 모드 변환으로 공통모드를 만든다. common-mode choke는 common current impedance를 높이지만 differential leakage L·C, saturation와 insertion loss가 신호를 바꿀 수 있다.",
    ),
    formula: formulaBlock({
      body: "두 voltage의 모드 분해는 V_diff=V_p−V_n, V_cm=(V_p+V_n)/2이며 inverse는 V_p=V_cm+V_diff/2, V_n=V_cm−V_diff/2다.",
      expression: "V_diff=V_p−V_n,  V_cm=(V_p+V_n)/2",
      label: "두 선 전압의 differential/common-mode 분해",
      conditions: [
        "두 channel은 동일한 reference, attenuation, bandwidth와 time alignment를 가져야 하며 probe mismatch 자체가 false common mode를 만든다.",
        "current mode 분해에서는 두 conductor의 positive current direction convention을 명시한다. voltage 식의 계수를 current에 무비판적으로 복사하지 않는다.",
        "common-mode antenna efficiency는 cable length, return structure, frequency와 termination에 의존한다. V_cm 하나만으로 radiated field를 결정하지 않는다.",
      ],
      notes: [
        "V_p=0.55 V, V_n=−0.45 V이면 V_diff=1.0 V, V_cm=50 mV다. 작은 V_cm도 cable current가 크면 EMI를 만들 수 있다.",
        "channel deskew 뒤에도 probe capacitance imbalance가 DUT mode conversion을 증가시킬 수 있으므로 probe swap 검사를 병행한다.",
      ],
    }),
    pcb: pcbBlock(
      "pair spacing·length match 외에 두 conductor가 보는 전체 electromagnetic environment를 대칭으로 만든다.",
      [
        "pad, via antipad, layer transition, reference plane와 connector pin/return pin geometry를 두 선에 대칭으로 둔다.",
        "plane split·void와 one-sided stubs를 피하고 layer transition 옆에 적절한 return stitching path를 제공한다.",
        "cable shield와 chassis termination, common-mode filter를 connector boundary에 배치해 common current가 board 안쪽으로 퍼지지 않게 한다.",
        "common-mode choke는 rated current, common impedance curve, differential insertion loss·mode conversion과 saturation을 interface 조건에서 검증한다.",
      ],
    ),
    measure: measurementBlock(
      "동일 channel로 Vdiff/Vcm를 계산하고 cable common current와 연결하면 mode conversion source와 antenna path를 분리할 수 있다.",
      {
        connection: "연결: 두 conductor에 matched probes를 같은 local reference로 연결하고 cable을 current clamp에 통과시키며 connector 전후 test point를 둔다.",
        settings: "설정: channel attenuation·bandwidth·sample rate를 같게 하고 deskew·gain correction을 실시하며 scope math와 spectrum span을 고정한다.",
        observation: "관찰: Vdiff eye/edge, Vcm transient, cable current peak와 near-field hotspot이 connector·via 변경 때 함께 움직이는지 본다.",
        uncertainty: "오차: probe gain/phase mismatch, channel noise subtraction, current-probe transfer impedance, cable placement와 ambient resonance를 기록한다.",
      },
    ),
    failure: failureBlock(
      "differential pair라는 이름만으로 field cancellation과 EMC 합격을 가정하면 실제 mode conversion과 cable antenna를 놓친다.",
      [
        "차동 signaling은 EMI 방사를 제거하거나 EMC를 보장하지 않는다.",
        "length match만 맞추고 via/return/connector impedance imbalance를 무시한다.",
        "Vcm math trace를 channel deskew·gain calibration 없이 정량 해석한다.",
        "common-mode choke를 추가하고 differential eye, transient와 DC saturation을 재검증하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "small imbalance가 외부 current가 되는 경로를 추적한다.",
      {
        concept: "차동쌍이 이상적으로 조용해도 connector에서 common mode로 변환될 수 있는 세 가지 비대칭을 설명하라.",
        calculation: "V_p=0.55 V, V_n=−0.45 V의 Vdiff와 Vcm를 구하고 channel gain error 1%가 Vcm에 줄 수 있는 영향을 논하라.",
        judgment: "Vcm는 줄었지만 cable current가 안 줄었다면 unmeasured return, probe artifact와 cable resonance 중 구별 실험을 설계하라.",
      },
    ),
  }),
  conceptLesson({
    id: "shielding-filtering",
    title: "실드·필터·접지의 경계 설계",
    summary: "aperture·seam·cable 경계에서 shield current와 filter current를 끊김 없이 우회시킨다.",
    duration: 46,
    tags: ["실드", "필터", "섀시", "경계"],
    learningObjectives: [
      "shield reflection/absorption과 aperture·seam leakage가 주파수·geometry에 의존함을 설명한다.",
      "cable shield를 chassis boundary에 연결하고 circuit reference와 chassis의 역할을 구분한다.",
      "feedthrough/filter를 경계에 배치해 dirty/clean current path를 분리한다.",
      "common-mode choke, X/Y capacitor와 TVS의 impedance·safety·signal tradeoff를 평가한다.",
    ],
    sources: [ADI_MT095, ADI_AN1349],
    safety: [
      "mains의 X/Y capacitor와 보호접지·섀시 연결은 누설전류, 감전, 화재와 절연 협조에 관계된다. 임의 용량이나 비안전인증 부품을 쓰지 말고 적용 제품 안전규격과 정격을 확인한다.",
    ],
    question: narrative(
      "좋은 filter 부품과 금속 enclosure가 있어도 connector·seam 부근에서 방출이 남는 이유는 무엇일까?",
      "shield surface current가 aperture와 high-inductance termination에서 끊기고 filter 전후 current가 경계를 우회하기 때문이다.",
    ),
    answer: narrative(
      "shield는 장을 반사·흡수하는 재료이면서 표면 current가 흐르는 구조다. seam, aperture, cable penetration과 접속 inductance가 enclosure 성능을 결정할 수 있다.",
      "filter는 dirty side에서 들어온 current를 경계의 chassis/reference로 우회하거나 series impedance로 막아 clean side와 분리한다. schematic component보다 physical boundary placement가 중요하다.",
    ),
    intuition: narrative(
      "방수벽이 튼튼해도 문틈과 배관 관통부가 열려 있으면 물이 샌다. 배수구도 경계 밖과 안을 가로지르는 우회로가 있으면 소용이 없다.",
      "짧고 넓은 접속은 고주파 surface current에 낮은 inductance를 제공하지만 긴 pigtail은 wire inductance 때문에 점점 열린 회로처럼 보인다.",
    ),
    principle: narrative(
      "shielding effectiveness는 material conductivity·permeability·thickness와 incident field impedance, frequency에 의존한다. aperture 최대 치수와 seam contact impedance가 wavelength에 비해 커질수록 leakage가 증가한다.",
      "360° shield termination은 high frequency에서 pigtail보다 보통 낮은 transfer impedance를 제공하지만 장착 구조·부식·low-frequency ground-loop 요구가 달라 보편적 절대 규칙은 아니다. 사용 주파수와 return current 경로로 판단한다.",
    ),
    formula: formulaBlock({
      body: "lossless lumped LC의 f_0=1/(2π√LC)는 무감쇠 고유·공진 주파수이지 generic filter corner가 아니다. 실제 -3 dB corner는 topology, source/load impedance, damping/ESR와 component parasitic에 달려 있다.",
      expression: "f_0=1/(2π√(LC)),  Z_L=jωL,  Z_C=1/(jωC)",
      label: "경계 필터 LC의 무감쇠 고유주파수와 임피던스",
      conditions: [
        "f_0 식은 lossless lumped L·C의 natural resonance다. 실제 inductor/capacitor self-resonance, distributed trace, tolerance와 DC bias를 포함하지 않는다.",
        "actual -3 dB corner와 insertion loss는 filter topology, source/load impedance, ESR/ESL·mounting parasitic과 damping을 포함해 mode별 network에서 구한다.",
        "X/Y capacitor와 line-to-chassis path는 leakage current, hipot/impulse와 safety approval 요구를 만족해야 하며 일반 MLCC로 임의 대체하지 않는다.",
      ],
      notes: [
        "common-mode choke의 common impedance와 differential leakage inductance·capacitance를 구분하고 rated current와 saturation 조건을 확인한다.",
        "TVS는 transient current를 안전한 return으로 우회하지만 capacitance·clamp voltage·dynamic resistance와 path inductance가 신호·보호 성능을 제한한다.",
      ],
    }),
    pcb: pcbBlock(
      "connector plane을 physical EMC boundary로 정하고 shield·filter·TVS가 만든 current loop를 그린다.",
      [
        "cable shield는 가능하면 enclosure entry에서 넓고 짧게 chassis에 종단하고 seam·gasket contact를 유지보수 조건까지 설계한다.",
        "feedthrough capacitor, common-mode choke, TVS와 series element를 connector 경계에 배치해 dirty copper가 clean region 아래로 지나지 않게 한다.",
        "chassis reference와 circuit 0 V의 DC·low-frequency·high-frequency 연결 목적을 분리하고 return path를 frequency별로 표시한다.",
        "aperture, display window, fan vent와 seam은 최대 dimension·slot orientation·contact spacing을 relevant wavelength와 비교한다.",
      ],
    ),
    measure: measurementBlock(
      "filter 전후 port와 shield seam을 동시에 보면 schematic insertion loss와 enclosure leakage를 분리할 수 있다.",
      {
        connection: "연결: defined source/load 또는 network analyzer fixture로 filter 양쪽을 연결하고 seam에는 near-field probe, cable에는 current clamp를 둔다.",
        settings: "설정: common/differential mode fixture, DC bias/current, frequency span과 source level을 실제 interface 조건에 맞추고 shield bonding 상태를 고정한다.",
        observation: "관찰: insertion loss, resonance peak, cable current와 seam hotspot을 기록하고 pigtail/360° termination을 관심 주파수에서 비교한다.",
        uncertainty: "오차: fixture parasitic, contact pressure·oxidation, cable routing, probe position와 source/load impedance mismatch를 포함한다.",
      },
    ),
    failure: failureBlock(
      "‘항상 one-point ground’, ‘항상 360°’, ‘pigtail은 항상 실패’ 같은 문장을 주파수·기계 조건 없이 적용하면 다른 대역의 return을 끊을 수 있다.",
      [
        "filter를 connector에서 멀리 두어 noisy current가 clean board를 지나 filter로 돌아가게 한다.",
        "shield를 회로 signal return처럼 사용하거나 circuit 0 V와 chassis 역할을 구분하지 않는다.",
        "50 Ω insertion-loss curve만으로 실제 high-impedance port 성능을 보장한다.",
        "X/Y 커패시터의 안전규격·인증, leakage와 surge를 확인하지 않고 TVS의 signal capacitance도 검토하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "부품이 아니라 경계를 통과하는 current를 설계한다.",
      {
        concept: "cable shield, chassis와 circuit reference의 역할을 high-frequency common current 경로로 설명하라.",
        calculation: "L=100 nH, C=1 nF lossless LC의 무감쇠 f0를 구하고 20 nH mounting inductance가 추가될 때 변화와 실제 -3 dB corner에 필요한 topology·source/load·damping 조건을 적어라.",
        judgment: "10 MHz와 500 MHz에서 pigtail과 360° clamp 선택이 달라질 수 있는 이유를 접속 inductance·구조·접지루프로 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "precompliance",
    title: "EMC 프리컴플라이언스",
    summary: "적용 표준을 먼저 고르고 반복 가능한 방출·내성 셋업으로 위험을 줄이되 인증과 구분한다.",
    duration: 46,
    tags: ["프리컴플라이언스", "방출", "내성", "ESD"],
    learningObjectives: [
      "제품 기능, port, 판매 환경과 지역으로 적용 EMC 표준·class를 선택한다.",
      "conducted/radiated emissions와 RF/ESD immunity 시험 목적·경계를 구분한다.",
      "detector, RBW, dwell, antenna distance와 cable setup이 결과에 주는 영향을 설명한다.",
      "ambient·fixture uncertainty를 기록하고 pre-compliance 결과를 formal certification과 구분한다.",
    ],
    sources: [
      FCC_KDB_300643,
      IEC_61000_6_3,
      IEC_61000_4_3,
      IEC_61000_4_6,
      IEC_61000_4_2,
    ],
    safety: [
      "ESD gun, RF power amplifier, CDN·clamp와 mains LISN은 고전압·고주파 에너지를 만든다. 훈련된 인원, 접지된 시험구역, interlock·방전 절차와 장비별 안전거리를 적용한다.",
    ],
    question: narrative(
      "사내 스캔에서 margin이 보이면 정식 인증을 통과한다고 말할 수 있을까?",
      "아니다. pre-compliance는 위험을 찾는 engineering screen이고 formal compliance는 지정 표준·시설·교정·setup·판정 절차의 증거다.",
    ),
    answer: narrative(
      "먼저 제품·판매 환경에 맞는 현재 표준과 지역 요구를 선정한다. intentional/unintentional radiator 구분, 주거·산업 환경과 AC/DC·telecom port, cable scope가 선택 근거다.",
      "그 뒤 conducted/radiated emission과 radiated/conducted RF immunity, ESD 같은 필요한 현상을 표준 setup에 가깝게 재현한다. 근접장 probe는 debug 도구이지 법정 field-strength 측정의 대체물이 아니다.",
    ),
    intuition: narrative(
      "연습경기는 약점과 변경 효과를 찾지만 공식 경기의 심판·장소·규칙을 대신하지 않는다. 두 결과는 목적과 uncertainty가 다르다.",
      "같은 DUT도 cable table layout, antenna distance, detector와 dwell이 달라지면 숫자가 바뀐다. 재현 가능한 사진과 설정이 측정값만큼 중요하다.",
    ),
    principle: narrative(
      "emissions에서는 line/port voltage·current 또는 specified distance의 field를 detector와 RBW 조건으로 제한값에 비교한다. immunity에서는 정의된 RF field/conducted disturbance/ESD stress 동안 performance criterion과 recovery를 본다.",
      "pre-scan은 peak detector와 빠른 sweep으로 후보를 찾고 필요 주파수에서 quasi-peak/average 등 요구 detector와 dwell을 적용한다. ambient subtraction은 단순 산술이 아닐 수 있어 DUT off/on, polarization·height와 site noise를 증거로 남긴다.",
    ),
    formula: formulaBlock({
      body: "전압·전류 level은 dBµV=20log10(V/1 µV), dBµA=20log10(I/1 µA), 자유공간 파장은 λ=c/f로 표현한다.",
      expression: "L_V=20log10(V/1 µV),  L_I=20log10(I/1 µA),  λ=c/f",
      label: "EMC level과 wavelength의 기본 환산",
      conditions: [
        "dBµV와 dBµA는 지정 detector·RBW에서의 amplitude level이다. spectrum density나 broadband integrated RMS와 혼동하지 않는다.",
        "λ=c/f는 자유공간 근사다. cable·PCB·chamber material에서는 propagation velocity와 antenna electrical length가 달라진다.",
        "limit, detector, RBW/VBW, dwell, antenna distance·height·polarization과 cable setup은 선택한 최신 적용 표준 절차를 따른다. 이 교재는 normative table을 복제하지 않는다.",
      ],
      notes: [
        "60 dBµV는 1 mV다. limit margin은 instrument/site/fixture uncertainty와 production variation을 고려해 project 기준으로 정한다.",
        "near-field amplitude를 distance field limit로 직접 환산하지 않는다. source localization 후 compliant geometry에 가까운 measurement로 확인한다.",
      ],
    }),
    pcb: pcbBlock(
      "pre-compliance 계획은 board revision 초기에 test mode, cable과 boundary 수정 option을 준비하는 설계 활동이다.",
      [
        "worst-case clock, load, communication, display와 power mode를 firmware로 고정하고 각 mode의 duty cycle을 문서화한다.",
        "connector별 cable type·length·shield termination, unused port termination과 table routing을 golden setup 사진으로 남긴다.",
        "near-field scan, cable current와 LISN result로 source/path를 찾고 source slew, stitching, filter population option을 A/B 비교한다.",
        "radiated immunity·conducted immunity·ESD 중 적용 stress를 product enclosure와 accessible port 상태에서 수행할 test point와 log를 둔다.",
      ],
    ),
    measure: measurementBlock(
      "정식 시험에 가까운 설정과 debug 관측을 구분해 기록하면 상대 개선과 규격 margin을 모두 해석할 수 있다.",
      {
        connection: "연결: emissions는 applicable LISN/antenna/current clamp geometry, immunity는 calibrated field/CDN/ESD coupling path를 사용하고 DUT cable·ground plane을 표준 계획에 맞춘다.",
        settings: "설정: frequency range, RBW/VBW, peak/quasi-peak/average detector, dwell, antenna distance·height·polarization과 DUT mode를 시험계획에 고정한다.",
        observation: "관찰: limit margin, ambient line, cable current, functional performance criterion, upset/recovery와 permanent damage를 frequency·stress별로 기록한다.",
        uncertainty: "오차: site VSWR/ambient, antenna/cable factor, LISN/CDN tolerance, ESD contact repeatability, fixture placement와 instrument calibration uncertainty를 budget한다.",
      },
    ),
    failure: failureBlock(
      "프리컴플라이언스는 인증·적합성 판정을 보증하거나 formal test를 대체하지 않는다.",
      [
        "제품·환경 표준과 port scope를 정하지 않고 임의 limit line 하나를 적용한다.",
        "RBW, detector, dwell, antenna distance와 cable arrangement가 다른 결과를 dB 숫자만으로 비교한다.",
        "근접장 probe peak를 radiated field strength로 직접 해석한다.",
        "ambient/fixture uncertainty와 worst-case operating mode를 제외한 채 margin을 인증 보증으로 표현한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "screening과 formal evidence의 경계를 명시한다.",
      {
        concept: "conducted/radiated emissions, radiated/conducted RF immunity와 ESD가 서로 다른 port·현상을 보는 이유를 설명하라.",
        calculation: "1 mV와 10 µA를 각각 dBµV, dBµA로 환산하고 서로 다른 단위 level을 직접 비교할 수 없는 이유를 적어라.",
        judgment: "pre-scan에서 limit 아래 3 dB인 제품을 인증 준비 완료로 볼 수 있는지 site uncertainty, mode와 detector 차이를 포함해 판단하라.",
      },
    ),
  }),
];

export const part10 = part(
  10,
  "emc",
  "EMC 원리와 대책",
  "노이즈의 소스·경로·피해원을 분리한다",
  lessons,
  "orange",
);

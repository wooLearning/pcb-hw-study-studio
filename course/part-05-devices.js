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

const MIT_DEVICES = {
  title: "MIT OCW 6.012 Microelectronic Devices and Circuits — Lecture Notes",
  url: "https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2005/pages/lecture-notes/",
  kind: "university-lecture-notes",
};
const MIT_CIRCUITS = {
  title: "MIT OCW 6.002 Circuits and Electronics",
  url: "https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/",
  kind: "university-open-course",
};
const TI_OP_AMPS = {
  title: "TI Precision Labs — Op Amps",
  url: "https://www.ti.com/video/series/precision-labs/ti-precision-labs-op-amps.html",
  kind: "manufacturer-training",
};
const TI_OP_AMP_MANUAL = {
  title: "TI Precision Labs Op Amps — Lecture Manual",
  url: "https://www.ti.com/lit/ug/sbou173/sbou173.pdf",
  kind: "manufacturer-training-manual",
};
const TI_LOGIC = {
  title: "TI Understanding and Interpreting Standard-Logic Data Sheets",
  url: "https://www.ti.com/lit/an/szza036c/szza036c.pdf",
  kind: "manufacturer-application-note",
};
const IPC_DESIGN_STANDARDS = {
  title: "IPC — PCB Design Standards",
  url: "https://www.ipc.org/ipc-design-standards",
  kind: "standards-body-catalog",
};
const NASA_DERATING = {
  title: "NASA NEPP — EEE-INST-002 Instructions for EEE Parts Selection, Screening, Qualification, and Derating",
  url: "https://nepp.nasa.gov/pages/EEE-INST-002.cfm",
  kind: "government-reliability-standard-home",
};

const lessons = [
  conceptLesson({
    id: "diode-junction",
    title: "다이오드와 PN 접합",
    summary: "접합의 장벽·전하 저장·항복을 I–V와 동적 커패시턴스로 이해한다.",
    duration: 32,
    tags: ["다이오드", "PN접합", "클램프"],
    learningObjectives: [
      "공핍영역과 내장 전기장이 평형 확산·드리프트를 맞추는 과정을 설명한다.",
      "Shockley 식의 전압·온도 의존성과 고전류·항복 영역의 한계를 구분한다.",
      "접합 커패시턴스와 확산 커패시턴스가 스위칭 파형에 주는 영향을 설명한다.",
      "클램프 전압뿐 아니라 전류의 완전한 귀환 경로와 열 스트레스를 판단한다.",
      "전류 제한 I–V 측정에서 회로와 계측기 불확도를 분리한다.",
    ],
    sources: [MIT_DEVICES],
    safety: [
      "다이오드 I–V와 항복 시험은 전류 제한 저항·전원 제한·부품 정격 안에서만 수행한다. 일반 신호 다이오드에 임의의 고전압을 인가하지 않는다.",
      "TVS·ESD 펄스 시험은 큰 순간 에너지와 방사를 만들 수 있으므로 승인된 발생기·fixture·보호구와 제조사 절차를 사용한다.",
    ],
    question: narrative(
      "실리콘 다이오드는 왜 0.7 V에서 갑자기 켜지는 이상 스위치처럼 보이면서 실제로는 온도와 전류마다 다른 전압을 가질까?",
      "0.7 V는 특정 전류와 온도에서 보이는 한 동작점일 뿐이다. PN 접합 전류는 장벽을 넘는 캐리어 수와 직렬저항·재결합·전하 저장에 의해 연속적으로 변한다.",
    ),
    answer: narrative(
      "순방향 바이어스가 공핍장벽을 낮추면 소수 캐리어 주입이 지수적으로 늘고, 역방향은 공핍층을 넓혀 작은 누설만 흐르게 하다가 충분한 전계에서 항복한다.",
      "저전류 지수영역, 고전류 직렬저항 영역, 역항복과 스위칭 과도는 서로 다른 모델을 요구한다.",
    ),
    intuition: narrative(
      "접합은 양쪽 캐리어 확산이 만든 공간전하 장벽이다. 외부 전압은 언덕을 없애는 스위치가 아니라 높이를 조금씩 바꾸며 넘어가는 캐리어 비율을 크게 바꾼다.",
      "역바이어스가 바뀌면 공핍층 폭이 달라져 접합 커패시턴스가 변하고, 순방향에 저장된 소수 캐리어는 전압을 뒤집은 뒤에도 빠져나갈 시간이 필요하다.",
    ),
    principle: narrative(
      "이상 Shockley 식은 준중성영역 확산이 지배하는 제한된 전류 범위를 설명한다. 매우 작은 전류의 재결합, 큰 전류의 직렬저항·고준위 주입, 역방향 항복은 식 밖의 효과다.",
      "역바이어스 공핍영역은 전압 의존 접합 커패시턴스 C_j를 만들고 순방향 저장전하는 확산 커패시턴스 C_d와 역회복을 만든다. Schottky는 소수 캐리어 저장이 작지만 누설·정격·접합 C의 trade-off가 있다.",
    ),
    formula: formulaBlock({
      body: "이상 PN 접합의 제한된 순방향 영역에서 I_D=I_S[exp(V_D/(nV_T))−1]이고 V_T=kT/q다.",
      expression: "I_D = I_S(e^(V_D/(nV_T))−1),  V_T=kT/q",
      label: "Shockley 다이오드 전류식과 열전압",
      conditions: [
        "접합 온도 T가 정의되고 정상상태이며 직렬저항·고준위 주입·항복이 지배하지 않는 전류 범위에 적용한다.",
        "n은 소자와 동작영역에 따른 이상계수이고 I_S는 온도·접합 구조에 강하게 의존하므로 한 전형값을 모든 온도에 고정하지 않는다.",
        "역항복, 역회복과 큰신호 스위칭은 정적 Shockley 식만으로 예측하지 않고 데이터시트 C–V·Q_rr·펄스 정격을 사용한다.",
      ],
      notes: [
        "300 K에서 V_T≈25.85 mV다. V_D는 V, I_D와 I_S는 A, k는 J/K, q는 C다.",
        "같은 전류에서 일반 실리콘 PN 다이오드의 순방향 전압은 보통 접합 온도가 오르면 낮아지지만 정확한 계수는 전류와 소자에 따라 달라진다.",
      ],
    }),
    pcb: pcbBlock(
      "다이오드는 전류가 빠져나갈 경로이므로 기호 하나보다 소스–클램프–레일–귀환의 닫힌 루프와 열경로를 먼저 본다.",
      [
        "플라이백 다이오드는 스위치와 인덕터 가까이 두어 turn-off 전류 루프와 기생 L을 줄인다.",
        "TVS는 커넥터 진입점과 섀시·귀환 경로에 가깝게 두고 보호 대상 뒤로 펄스 전류가 흐르지 않게 배치한다.",
        "입력 보호 다이오드로 들어간 주입 전류가 전원 레일을 들어 올리는지 레귤레이터 sink 능력과 rail clamp를 확인한다.",
        "고전류 정류기는 평균전류뿐 아니라 RMS, 서지, 역회복 손실과 패키지–구리 열저항을 검토한다.",
      ],
    ),
    measure: measurementBlock(
      "전류 제한된 DC I–V와 작은신호 C–V·스위칭 파형은 서로 다른 측정이므로 목적과 기준면을 구분한다.",
      {
        connection: "연결: 전원–제한저항–다이오드를 직렬로 두고 다이오드 전압과 센스 저항 전압을 각각 차동 또는 공통 기준으로 안전하게 측정한다.",
        settings: "설정: 낮은 전류에서 시작해 대수 간격으로 올리고 접합 온도가 안정될 시간을 주며, 스위칭은 정격 펄스와 반복률 안에서 측정한다.",
        observation: "관찰: I–V 기울기 변화, 온도별 같은 전류의 V_F, 역회복 전류의 피크·시간과 clamp 후 rail 전압 상승을 기록한다.",
        uncertainty: "오차: 센스 저항 공차·자체 발열, 리드 전압강하, 접합 온도, 프로브 C와 회로 기생 L이 측정값에 주는 영향을 기록한다.",
      },
    ),
    failure: failureBlock(
      "0.7 V 고정강하 모델만 쓰면 저전류 센서, 고전류 손실, 온도와 과도 보호에서 서로 다른 방향의 오류가 생긴다.",
      [
        "TVS의 이름표 항복전압만 보고 실제 펄스전류에서의 clamp 전압과 동적저항을 확인하지 않는다.",
        "입력 clamp 전류가 전원 레일과 다른 IC로 흐르는 경로를 생략해 back-powering을 만든다.",
        "정적 순방향 전압만 보고 Q_rr·C_j가 스위칭 손실과 EMI에 주는 영향을 놓친다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "정적 I–V, 전하 저장과 실제 보호 경로를 하나의 다이오드 모델에서 구분한다.",
      {
        concept: "접합 커패시턴스와 확산 커패시턴스가 각각 어느 바이어스와 물리적 전하에서 생기는지 설명하라.",
        calculation: "n=1, 300 K 근사에서 전류가 10배 증가할 때 이상 순방향 전압 증가량을 계산하라.",
        judgment: "입력 핀이 전원보다 0.5 V 높아졌을 때 내부 clamp만 믿을 수 있는지 데이터시트 주입전류·rail sink 경로로 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "mosfet-switching",
    title: "MOSFET: 전하로 제어하는 스위치",
    summary: "동작영역, body diode, 게이트 전하와 실제 스위칭 에너지를 레이아웃에 연결한다.",
    duration: 38,
    tags: ["MOSFET", "게이트전하", "스위칭"],
    learningObjectives: [
      "MOSFET의 차단·선형(삼극)·포화 영역을 V_GS와 V_DS 조건으로 구분한다.",
      "V_GS(th)가 완전 도통 조건이 아닌 이유를 데이터시트 시험전류로 설명한다.",
      "게이트 전하와 Miller plateau가 드레인 전압 전환시간을 정하는 과정을 설명한다.",
      "도통·스위칭·게이트 구동·body diode 손실을 구분해 에너지를 추정한다.",
      "게이트 루프와 전력 루프의 기생 인덕턴스를 측정 파형과 연결한다.",
    ],
    sources: [MIT_DEVICES],
    safety: [
      "전력 MOSFET의 drain 파형은 높은 dv/dt와 에너지를 포함한다. 정격 차동 프로브·절연·방전 절차를 사용하고 일반 접지 클립으로 고측 노드를 단락하지 않는다.",
      "double-pulse 또는 유도성 스위칭 시험은 전류 제한, 비상 차단, 클램프와 안전 차폐를 갖춘 승인된 장비에서 수행한다.",
    ],
    question: narrative(
      "MOSFET 게이트는 정상 DC 전류를 거의 먹지 않는데 왜 낮은 임피던스의 강한 게이트 드라이버가 필요할까?",
      "게이트를 한 전압으로 유지하는 전류와 전환 중 여러 커패시턴스의 전하를 빠르게 옮기는 순간 전류는 다른 문제다.",
    ),
    answer: narrative(
      "드라이버는 매 주기 Q_g를 넣고 빼며, 특히 Miller 구간에 C_gd 전하를 이동시켜 V_DS를 바꾼다. 이 시간이 길면 V_DS와 I_D가 겹쳐 스위칭 에너지가 커진다.",
      "빠르게만 구동하면 끝나는 것도 아니다. 루프 L과 C가 링잉을 만들고 과도한 dv/dt·di/dt가 turn-on, EMI와 정격 초과를 일으킬 수 있어 저항과 레이아웃으로 trade-off를 잡는다.",
    ),
    intuition: narrative(
      "게이트는 절연된 손잡이지만 채널과 드레인에 연결된 전기용량을 가진다. 무거운 문을 같은 위치에 유지하는 힘은 작아도 빨리 여닫으려면 큰 순간 힘이 필요하다.",
      "Miller plateau 동안 게이트 전압이 잠시 멈춘 것처럼 보이는 이유는 드라이버 전류가 주로 드레인 전압을 움직이는 C_gd 전하에 쓰이기 때문이다.",
    ),
    principle: narrative(
      "n채널 enhancement MOSFET에서 이상 장채널 기준으로 V_GS<V_th는 차단, V_GS>V_th이고 V_DS<V_GS−V_th는 선형 영역, V_DS≥V_GS−V_th는 포화 영역이다. 실제 전력 소자는 기생저항·속도·온도 효과를 데이터시트 모델로 보정한다.",
      "V_GS(th)는 작은 지정 drain 전류가 막 흐르기 시작하는 시험값이지 완전 도통 또는 낮은 온 상태 저항을 보증하는 전압이 아니다. R_DS(on)은 별도로 명시된 V_GS·I_D·접합온도 조건에서 확인한다.",
      "게이트 전하의 Miller plateau 구간에는 드라이버 전류가 주로 C_gd 전하를 옮겨 V_DS를 전환한다. intrinsic body diode는 반대 방향 전류 경로를 제공하지만 순방향강하와 역회복이 있어 동기정류 dead time과 제3사분면 전류에서 채널과 diode의 분담을 함께 본다.",
    ),
    formula: formulaBlock({
      body: "1차 손실 예산은 P_cond≈I_rms²R_DS(on), E_sw≈½V_DS I_D(t_r+t_f), P_gate≈Q_gV_drive f_s로 나누어 본다.",
      expression: "P_cond≈I_rms²R_DS(on),  P_sw≈½V_DS I_D(t_r+t_f)f_s,  P_gate≈Q_gV_drive f_s",
      label: "MOSFET 도통·스위칭·게이트 구동 손실의 1차 근사",
      conditions: [
        "도통식은 관심 접합온도와 V_GS에서의 R_DS(on), 실제 전류 RMS를 사용하고 current sharing·동적 R_DS(on)은 별도 확인한다.",
        "삼각형 겹침식은 V_DS와 I_D가 대략 선형으로 교차하는 hard-switching 근사이며 C_oss 에너지·Q_rr·Miller 비선형을 별도로 더한다.",
        "Q_g는 해당 V_DS·I_D·V_drive 조건의 gate-charge 곡선에서 읽고 드라이버 내부 손실과 gate 저항 손실의 분배를 구분한다.",
      ],
      notes: [
        "P 단위 W, E 단위 J, Q_g 단위 C, f_s 단위 Hz다. t≈ΔQ/I_driver는 일정 게이트 전류 구간의 1차 시간 추정이다.",
        "MOSFET의 SOA, avalanche, 최대 V_GS와 transient thermal impedance는 평균 손실식과 별개의 절대 경계다.",
      ],
    }),
    pcb: pcbBlock(
      "스위칭 성능은 게이트 루프, commutation 전력 루프와 열 경로가 정하며 회로도상 같은 연결도 배치에 따라 다른 소자가 된다.",
      [
        "드라이버–gate–Kelvin source 귀환을 짧고 조밀하게 두어 공통 source 인덕턴스의 음·양 피드백을 줄인다.",
        "입력 커패시터–high/low switch–귀환 커패시터의 고 di/dt 루프를 최소화한다.",
        "drain 스위치 노드 구리 면적은 열과 저항에 필요한 만큼만 쓰고 민감 신호 아래·주변의 capacitive coupling을 줄인다.",
        "gate 저항은 MOSFET 핀 가까이 두고 turn-on/off 저항, Miller clamp와 negative gate 필요성을 실제 파형으로 결정한다.",
      ],
    ),
    measure: measurementBlock(
      "V_GS와 V_DS, drain 전류를 같은 시간축에서 관찰하면 Miller plateau, 겹침 에너지와 기생 ringing을 구분할 수 있다.",
      {
        connection: "연결: V_GS는 gate–Kelvin source 바로 사이를 짧은 저인덕턴스 프로브로, V_DS는 충분한 공통모드 정격의 차동 프로브로, 전류는 보정된 shunt 또는 current probe로 측정한다.",
        settings: "설정: 단발 트리거와 충분한 샘플률·대역폭을 사용하되 프로브 정격을 우선하고, 처음에는 낮은 bus 전압·전류 제한에서 시작한다.",
        observation: "관찰: gate current 구간, Miller plateau 전압·기간, V_DS와 I_D 겹침, overshoot, body-diode 역회복과 반복주기별 온도를 기록한다.",
        uncertainty: "오차: 프로브 loop L/C, 채널 deskew, shunt 기생 L, CMRR, 소자 온도와 데이터시트 Q_g 조건 차이가 계산한 에너지에 주는 영향을 기록한다.",
      },
    ),
    failure: failureBlock(
      "V_GS(th)를 on 전압으로 사용하거나 R_DS(on) 전형값 하나만 보면 미완전 도통, 과열과 느린 스위칭을 동시에 만들 수 있다.",
      [
        "gate loop와 전력 loop를 같은 긴 source 경로로 공유해 공통 source 인덕턴스와 false turn-on을 만든다.",
        "C_oss 저장에너지와 body-diode Q_rr를 ½VIΔt 손실 밖에서 누락한다.",
        "평균 손실은 작지만 SOA·avalanche·V_DS/V_GS overshoot의 순간 정격을 넘긴다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "정적 동작영역과 전하 기반 스위칭 과도를 구분해 부품과 레이아웃을 함께 판단한다.",
      {
        concept: "Miller plateau 동안 게이트 전류가 어디에 쓰이며 V_DS가 왜 그때 변하는지 설명하라.",
        calculation: "Q_g=40 nC, V_drive=10 V, f_s=500 kHz일 때 총 게이트 충방전 전력의 1차 값을 구하라.",
        judgment: "V_GS가 4.5 V인 설계에 V_GS(th) 최대 3 V 소자를 선택할 수 있는지 R_DS(on) 보증 조건과 gate-charge 곡선으로 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "bjt-bias",
    title: "BJT와 바이어스",
    summary: "동작영역, 가변 전류이득과 온도 피드백을 안정한 증폭·스위칭 설계로 연결한다.",
    duration: 32,
    tags: ["BJT", "바이어스", "열안정"],
    learningObjectives: [
      "NPN BJT의 차단·forward-active·포화 영역을 두 접합의 바이어스로 구분한다.",
      "기준 전류 방향에서 I_E=I_C+I_B와 β의 의미를 설명한다.",
      "β가 소자·전류·온도마다 바뀌므로 고정 설계상수가 될 수 없음을 판단한다.",
      "V_BE의 온도 의존성과 전력 피드백이 열폭주를 만드는 과정을 설명한다.",
      "emitter degeneration과 강제 β가 동작점 편차를 줄이는 방법을 계산한다.",
    ],
    sources: [MIT_DEVICES],
    safety: [
      "BJT SOA와 접합온도 한계를 지키고 전원을 끈 뒤 배선을 변경한다. 작은 패키지도 포화·선형 운전에서 빠르게 뜨거워질 수 있다.",
    ],
    question: narrative(
      "BJT를 단순히 ‘베이스 전류의 β배가 컬렉터에 흐른다’고 외우면 왜 실제 동작점을 보증하기 어려울까?",
      "β는 정해진 기어비가 아니라 소자, I_C, V_CE와 온도에 따라 넓게 변하는 결과값이기 때문이다.",
    ),
    answer: narrative(
      "forward-active 영역의 핵심 제어는 V_BE가 정하는 캐리어 주입이고 β는 그 컬렉터 전류를 유지하는 데 필요한 베이스 전류의 비다.",
      "스위치에서는 포화를 보장할 충분한 베이스 전류를 강제 β로 정하고, 증폭기에서는 emitter 저항·귀환과 기준 전류로 동작점의 β 의존성을 줄인다.",
    ),
    intuition: narrative(
      "베이스는 작은 수도꼭지가 정확한 고정 비율로 큰 물을 복제하는 장치라기보다, 접합 장벽과 내부 재결합을 조절하는 단자다.",
      "온도가 오르면 같은 전류에 필요한 V_BE가 낮아진다. 고정 전압 바이어스에서는 전류와 발열이 더 증가하는 양의 피드백이 생길 수 있다.",
    ),
    principle: narrative(
      "NPN의 conventional current를 소자 안으로 들어가는 I_B·I_C와 emitter에서 나가는 I_E로 두면 KCL은 I_E=I_C+I_B다. forward-active에서는 BE가 순바이어스, BC가 역바이어스이고 포화에서는 두 접합이 모두 순바이어스다.",
      "I_C≈I_S exp(V_BE/V_T)는 forward-active의 기본 온도 민감성을 보여 준다. emitter degeneration은 전류가 늘 때 emitter 전압을 올려 V_BE 증가를 억제하는 국부 음귀환을 만든다.",
    ),
    formula: formulaBlock({
      body: "forward-active 근사에서 I_C≈I_S exp(V_BE/V_T), g_m=I_C/V_T, r_π≈β/g_m이며 항상 I_E=I_C+I_B다.",
      expression: "I_C≈I_S e^(V_BE/V_T),  g_m=I_C/V_T,  r_π≈β/g_m,  I_E=I_C+I_B",
      label: "BJT forward-active 대·소신호 관계",
      conditions: [
        "BE 접합이 순바이어스, BC 접합이 역바이어스인 forward-active 영역이며 Early effect·고준위 주입·직렬저항을 1차로 무시한다.",
        "β는 해당 I_C·V_CE·온도에서의 값이며 설계에는 데이터시트 최소·분포를 사용하고 고정 상수로 보지 않는다.",
        "g_m과 r_π는 정한 DC 동작점 주변의 작은신호 파라미터로 포화·큰 진폭 스위칭에는 그대로 적용하지 않는다.",
      ],
      notes: [
        "g_m 단위 S, r_π 단위 Ω, V_T 단위 V, β는 무차원이다.",
        "포화 스위치에서는 I_C/I_B를 강제 β로 정의해 충분한 베이스 구동을 주되 저장전하가 turn-off 시간을 늘릴 수 있다.",
      ],
    }),
    pcb: pcbBlock(
      "BJT 회로는 작은 베이스 신호뿐 아니라 emitter 귀환, collector 전력과 저장전하가 닫히는 경로를 배치해야 한다.",
      [
        "emitter 저항의 힘 경로와 감지·귀환 기준점을 분리해 공통 구리 전압강하가 동작점을 흔들지 않게 한다.",
        "collector 손실과 패키지 열저항을 실제 구리 면적·주변 온도에서 derating하고 열결합이 필요한 쌍은 가깝게 둔다.",
        "스위치의 base pull-down과 turn-off 방전 경로를 짧게 두고 깊은 포화의 저장시간이 허용되는지 확인한다.",
        "차동쌍과 current mirror는 온도·기하 대칭을 맞추되 고전력 소자의 열구배와 분리한다.",
      ],
    ),
    measure: measurementBlock(
      "V_BE·V_CE와 실제 가지 전류를 함께 측정해야 동작영역과 β를 구분할 수 있다.",
      {
        connection: "연결: base·collector 전류는 알려진 센스 저항 전압으로 간접 측정하고 V_BE와 V_CE는 같은 emitter 기준 또는 안전한 차동 방식으로 잡는다.",
        settings: "설정: 전류 제한 전원에서 base 구동을 단계적으로 바꾸고 각 점의 열평형 전·후를 구분하며 소자 SOA 안에 머문다.",
        observation: "관찰: I_C/I_B, V_CE, V_BE와 패키지 온도를 기록해 차단·forward-active·포화 경계를 분류한다.",
        uncertainty: "오차: 센스 저항 공차, self-heating, 접합–표면 온도차, 계측기 로딩과 소자 간 β 분포를 기록한다.",
      },
    ),
    failure: failureBlock(
      "전형 β 하나로 base 저항을 계산하면 로트·전류·온도에 따라 포화가 풀리거나 불필요한 저장전하가 늘어난다.",
      [
        "forward-active 소신호 식을 포화 스위치에 적용해 V_CE(sat)와 저장시간을 놓친다.",
        "고정 V_BE 바이어스에서 온도 상승–전류 증가–발열 증가의 열폭주 경로를 막지 않는다.",
        "I_E, I_C, I_B 기준 방향을 섞어 KCL과 전력 부호를 임의로 고친다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "영역·β 편차·열 피드백을 사용해 BJT 동작점을 보증한다.",
      {
        concept: "forward-active와 포화에서 BE·BC 두 접합의 바이어스 상태를 설명하라.",
        calculation: "I_C=100 mA 스위치에 강제 β=10을 쓸 때 필요한 I_B와 3.3 V 구동, V_BE=0.9 V일 때 base 저항을 구하라.",
        judgment: "전형 β=200, 최소 β=60 소자를 증폭기 동작점에 직접 사용할지 emitter 귀환으로 민감도를 낮출지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "opamp-feedback",
    title: "연산증폭기와 음귀환",
    summary: "가상단락의 조건, 유한 이득·속도·입출력 한계와 루프 안정성을 함께 다룬다.",
    duration: 40,
    tags: ["연산증폭기", "음귀환", "안정도"],
    learningObjectives: [
      "가상단락이 음귀환·선형 동작·충분한 루프이득 조건에서만 성립함을 설명한다.",
      "유한 A_OL·GBW·slew rate가 정확도와 시간응답에 주는 영향을 구분한다.",
      "입력 공통모드·출력 swing·출력전류·입력 bias의 데이터시트 한계를 확인한다.",
      "노이즈이득과 loop gain의 이득교차·위상여유로 안정성을 판단한다.",
      "계단·정현파 측정에서 대역폭 제한, slew와 clipping을 분리한다.",
    ],
    sources: [TI_OP_AMPS, TI_OP_AMP_MANUAL],
    safety: [
      "전원 rail과 입력·출력 절대최대, 단락전류와 패키지 열정격을 지킨다. ±전원 또는 고전압 op amp 회로는 전원을 끄고 저장전압을 확인한 뒤 연결한다.",
    ],
    question: narrative(
      "두 입력 전압이 같고 입력 전류가 0이라는 이상 op amp 규칙은 언제 강력한 도구이고 언제 위험한 가정일까?",
      "그 규칙은 소자 법칙이 아니라 안정한 음귀환이 오차를 작게 만든 결과다. 출력이 움직일 수 없거나 루프 위상이 뒤집히면 가정의 원인이 사라진다.",
    ),
    answer: narrative(
      "op amp가 입력 공통모드·출력 swing·전류·속도 범위 안의 선형 영역에 있고, 관심 주파수에서 충분한 A_OL을 가진 안정한 음귀환이 닫혔을 때만 v+≈v−를 사용할 수 있다.",
      "포화, slew limit, phase reversal, 출력 current limit 또는 양귀환에서는 가상단락을 먼저 가정하지 말고 실제 제한과 회복 경로를 분석한다.",
    ),
    intuition: narrative(
      "큰 이득의 제어자가 목표와 현재값 차이를 계속 줄여 출력이 필요한 곳으로 움직인다. 차이가 0이어서 움직이는 것이 아니라 많이 움직인 결과 차이가 작아진다.",
      "제어자가 늦게 반응하면 보정이 도착할 때 이미 오차 방향이 바뀌어 overshoot나 발진이 생긴다. 위상여유는 그 지연 여유를 나타낸다.",
    ),
    principle: narrative(
      "V_o=A_OL(s)(v+−v−)와 피드백 β(s)를 결합하면 닫힌루프 분모는 1+A_OLβ다. loop gain T=A_OLβ가 크면 이득 정확도가 좋아지지만 0 dB 교차에서 위상여유가 작으면 ringing·발진 위험이 커진다.",
      "유니티 이득 대역폭은 작은신호 선형 응답의 척도이고 slew rate는 큰신호 dv/dt 제한이다. 노이즈이득은 입력 신호이득과 다를 수 있으며 안정성·대역폭을 정하는 것은 noise gain이다.",
      "rail-to-rail 표시는 입력과 출력에서 각각 조건부다. 공통모드 범위, 부하 전류에 따른 output swing, 입력 보호와 출력단 회복 시간을 실제 전원·온도에서 읽는다.",
    ),
    formula: formulaBlock({
      body: "음귀환의 단순 모델에서 A_CL=A_OL/(1+A_OLβ)이고 |A_OLβ|≫1이면 A_CL≈1/β지만 오차와 안정성은 복소 loop gain에 달린다.",
      expression: "A_CL(s)=A_OL(s)/(1+A_OL(s)β(s)),  T(s)=A_OL(s)β(s)",
      label: "op amp 음귀환의 닫힌루프 이득과 loop gain",
      conditions: [
        "op amp가 선형 영역에 있고 feedback 부호가 음이며 입력 공통모드·출력 swing·출력전류와 slew 한계를 넘지 않는다.",
        "A_CL≈1/β 근사는 관심 주파수에서 |T|≫1이고 안정한 닫힌루프가 형성될 때만 사용한다.",
        "GBW/노이즈이득 대역폭 근사는 dominant single-pole, unity-gain stable에 가까운 소신호 조건이며 추가 극·용량성 부하는 별도 안정도 해석이 필요하다.",
      ],
      notes: [
        "이득과 β는 무차원, GBW는 Hz, slew rate는 V/s 또는 V/µs다.",
        "정현파가 slew rate로 제한되지 않으려면 최대 기울기 2πfV_peak가 데이터시트 최소 slew rate보다 충분히 작아야 한다.",
      ],
    }),
    pcb: pcbBlock(
      "op amp PCB는 작은 입력오차 경로, 피드백 루프와 전원 전류 루프를 서로 겹치지 않게 짧게 닫는 작업이다.",
      [
        "고주파 bypass를 각 전원 핀–귀환면에 가깝게 두고 전원 전류 루프의 비아·배선 L을 줄인다.",
        "inverting node와 feedback 부품을 핀 가까이 배치하고 스위치 노드·클록 구리와 멀리 둔다.",
        "고임피던스 입력 주변의 오염·guard·누설과 input bias current가 만드는 offset을 검토한다.",
        "용량성 부하·긴 케이블에는 isolation 저항 또는 권장 보상망을 두고 noise gain 곡선을 확인한다.",
      ],
    ),
    measure: measurementBlock(
      "작은 정현파와 큰 정현파·계단을 나누어 측정하면 소신호 대역폭, slew rate, 출력 제한과 안정성을 분리할 수 있다.",
      {
        connection: "연결: 입력과 출력에 고임피던스 저용량 프로브를 짧게 연결하고, 고임피던스 summing node에는 직접 프로브를 대지 않거나 active probe를 사용한다.",
        settings: "설정: 작은 진폭 주파수 스윕으로 −3 dB 대역을, 큰 진폭 저주파부터 올려 slew와 swing을 확인하고 step edge는 회로 대역에 맞춘다.",
        observation: "관찰: closed-loop gain·위상, rise time, slew 기울기, overshoot/ringing, clipping·current limit과 포화 회복시간을 기록한다.",
        uncertainty: "오차: 프로브 C가 phase margin에 주는 영향, 발생기 50 Ω, 채널 deskew, 입력·출력 offset, 온도와 부하 변화가 측정에 주는 영향을 기록한다.",
      },
    ),
    failure: failureBlock(
      "가상단락을 무조건 적용하면 포화한 출력으로부터 존재하지 않는 입력 관계를 도출하고 불안정한 루프를 정상으로 계산한다.",
      [
        "signal gain만 보고 noise gain과 입력·피드백 capacitance가 만든 고주파 교차를 놓친다.",
        "GBW 제한과 slew rate 제한을 같은 현상으로 보고 진폭 의존성을 확인하지 않는다.",
        "rail-to-rail이라는 이름만 믿고 공통모드·부하별 output swing 보증표를 읽지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "가상단락을 결론으로 사용하기 전에 그 결론을 만드는 선형 음귀환 조건을 확인한다.",
      {
        concept: "v+≈v−가 op amp 내부 단락이 아니라 loop gain의 결과인 이유를 설명하라.",
        calculation: "noise gain 10, GBW 10 MHz인 dominant-pole op amp의 소신호 대역폭과 5 V_peak, 100 kHz에 필요한 최소 slew rate를 근사하라.",
        judgment: "계단응답 ringing이 프로브를 댈 때만 커진다면 회로 phase margin과 프로브 C 중 무엇을 어떻게 분리 검증할지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "digital-io",
    title: "디지털 I/O도 아날로그 회로다",
    summary: "보증 논리레벨, 유한 출력 드라이버, 보호구조와 에지의 연속 파형을 해석한다.",
    duration: 36,
    tags: ["GPIO", "논리레벨", "노이즈마진"],
    learningObjectives: [
      "V_IL(max)·V_IH(min) 보증범위와 실제 스위칭 임계값을 구분한다.",
      "VOH(min)·VOL(max)이 지정 부하전류·전원·온도 조건에 묶인 값임을 설명한다.",
      "정적 노이즈마진과 RC 에지의 임계 통과시간을 계산한다.",
      "CMOS 동적 공급전류와 입력 전이시간·부하 C의 관계를 설명한다.",
      "ESD clamp·주입전류·미전원 입력이 back-powering을 만드는 경로를 판단한다.",
    ],
    sources: [TI_LOGIC, MIT_CIRCUITS],
    safety: [
      "GPIO 절대최대와 주입전류 한계는 정상 동작 규격이 아니다. 외부 전압을 인가하기 전 전원 상태와 전류 제한을 확인한다.",
    ],
    question: narrative(
      "0과 1만 전달하는 선에서 왜 출력저항, 임계값, 기생 C와 에지율을 아날로그 양으로 계산해야 할까?",
      "수신기는 연속적인 핀 전압을 특정 시간과 임계 영역에서 논리로 판정한다. 그 전압을 만드는 드라이버와 PCB는 유한 임피던스의 아날로그 회로다.",
    ),
    answer: narrative(
      "V_IL과 V_IH는 송신 파형이 들어가야 할 보증 영역의 경계이고 실제 스위칭 임계값의 최소·최대를 직접 뜻하지 않는다. VOH와 VOL도 지정 부하에서 보증되는 출력 결과다.",
      "에지가 전송선을 왕복할 만큼 빠르면 반사와 return path가, 느리면 임계영역 체류·잡음·단락전류가 문제가 될 수 있어 필요한 만큼의 edge rate를 설계한다.",
    ),
    intuition: narrative(
      "심판은 경계선을 넘었는지만 판정하지만 선수가 어디서 판정될지는 규정의 안전구역과 다르다. V_IL/V_IH 사이 영역은 임의 한 점의 실제 threshold가 아니라 보증되지 않는 구간이다.",
      "CMOS 입력은 거의 DC 전류를 먹지 않아도 매 에지마다 입력·배선 C를 충방전한다. 두 출력 트랜지스터가 전환 중 잠시 동시에 켜지는 shoot-through 전류도 공급 rail을 흔든다.",
    ),
    principle: narrative(
      "송신기 VOH(min)·VOL(max)와 수신기 VIH(min)·VIL(max)의 간격이 DC noise margin이다. 모든 값은 같은 V_CC·온도와 호환되는 I_OH/I_OL 부하 조건에서 비교한다.",
      "실제 스위칭 임계는 공정·전압·온도와 에지에 따라 V_IL/V_IH 사이 어디든 있을 수 있다. Schmitt 입력은 서로 다른 상승·하강 임계를 가져 느린 입력의 다중 전환을 억제한다.",
      "입력이 rail 밖으로 나가면 내부 ESD clamp 또는 기생경로로 주입 전류가 흐를 수 있다. 전원이 꺼진 IC에 신호가 먼저 들어오면 rail이 올라가 back-powering·latch-up·비정상 시퀀스가 생길 수 있다.",
    ),
    formula: formulaBlock({
      body: "호환 조건에서 NM_H=VOH(min)−VIH(min), NM_L=VIL(max)−VOL(max)이고 CMOS 용량성 부하의 1차 동적 전력은 P≈αC_LV_CC²f다.",
      expression: "NM_H=V_OH(min)−V_IH(min),  NM_L=V_IL(max)−V_OL(max),  P_dyn≈αC_LV_CC²f",
      label: "디지털 I/O의 정적 노이즈마진과 동적 충방전 전력",
      conditions: [
        "VOH/VOL과 VIH/VIL은 호환되는 전원·온도·부하전류 보증값이며 실제 스위칭 임계값으로 대체하지 않는다.",
        "동적 전력식은 activity α로 rail-to-rail 충방전하는 등가 C_L의 1차 평균이며 내부 단락전류·누설·I/O termination 손실은 별도다.",
        "RC 10–90% rise time≈2.2R_eqC_L은 단일극 선형 등가에 적용하며 전송선 반사·비선형 드라이버에서는 파형 또는 IBIS 모델을 사용한다.",
      ],
      notes: [
        "noise margin 단위는 V, C_L은 F, f는 Hz, P는 W, α는 무차원이다.",
        "VOH(min)과 VOL(max)은 흔히 특정 I_OH/I_OL에서 보증되므로 무부하 전압을 대신 넣으면 최악 noise margin이 아니다.",
      ],
    }),
    pcb: pcbBlock(
      "디지털 배선은 논리 이름보다 송수신 전압도메인, return path, source impedance와 edge rate를 기준으로 배치한다.",
      [
        "source 직렬저항은 드라이버 핀 가까이 두고 실제 R_out과 합쳐 전송선 Z₀ 및 원하는 edge rate를 맞춘다.",
        "수신 핀에서 연속 기준면과 인접 귀환 비아를 확보하고 분할면·긴 stub를 피한다.",
        "레벨시프터의 양쪽 전원 시퀀스, OE 상태, pull-up 위치와 미전원 I/O 허용을 진리표로 검토한다.",
        "커넥터 입력의 ESD clamp와 series impedance를 진입점에 두고 주입 전류가 rail을 통해 흐르는 경로를 설계한다.",
      ],
    ),
    measure: measurementBlock(
      "송신기 핀과 실제 수신기 핀을 구분해 측정하고 임계 교차, noise margin과 rail 전류를 같은 사건에 맞춰 본다.",
      {
        connection: "연결: 저용량 프로브를 수신 핀과 인접 귀환에 짧게 연결하고, 공급전류는 저인덕턴스 shunt 또는 current probe로 관찰한다.",
        settings: "설정: 대역폭은 edge의 고조파를 충분히 포함하되 노이즈 목적이면 제한값도 함께 비교하고, 실제 부하·패턴·전원·온도를 재현한다.",
        observation: "관찰: VOH/VOL, rise/fall time, overshoot·undershoot, V_IL/V_IH 보증선 체류시간, setup/hold 기준 임계 교차와 동적 공급전류를 기록한다.",
        uncertainty: "오차: 프로브 C와 ground L, threshold 정의, 채널 deskew, pattern activity, package/trace 위치 차이가 측정값에 주는 영향을 기록한다.",
      },
    ),
    failure: failureBlock(
      "절대최대 전압을 정상 논리 규격으로 쓰거나 V_IL/V_IH를 실제 스위칭 임계값으로 보면 동작 보증과 측정 결과를 혼동한다.",
      [
        "VOH/VOL의 지정 부하전류를 무시해 정적 noise margin을 과대평가한다.",
        "미전원 입력의 ESD clamp 주입 전류와 rail 상승을 무시해 back-powering을 만든다.",
        "기능 주파수만 낮다는 이유로 빠른 edge의 반사·crosstalk와 동적 rail current를 생략한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "보증 논리레벨, 실제 연속 파형과 보호 전류 경로를 서로 다른 층으로 판단한다.",
      {
        concept: "V_IL(max)·V_IH(min)과 한 샘플의 실제 스위칭 임계값이 왜 같은 양이 아닌지 설명하라.",
        calculation: "VOH(min)=2.4 V, VIH(min)=2.0 V, VIL(max)=0.8 V, VOL(max)=0.4 V일 때 두 noise margin을 구하라.",
        judgment: "전원이 꺼진 1.8 V IC 입력에 3.3 V 신호가 들어올 때 단순 전압 호환 외에 주입 전류·OE·시퀀스를 어떻게 검증할지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "design-handoff",
    title: "회로설계 업무 흐름과 인수물",
    summary: "요구사항을 회로도·BOM·layout constraint와 검증 evidence로 연결한다.",
    duration: 38,
    tags: ["회로설계", "BOM", "ERC", "인수물"],
    diagram: "assets/diagrams/design-handoff.svg",
    learningObjectives: [
      "동작 상태·환경·interface 요구를 정량 acceptance 기준으로 바꾼다.",
      "block diagram과 power tree로 전압 도메인·clock/reset·보호 경계를 정의한다.",
      "부품 정격·공차·온도·aging을 worst case와 derating으로 검토한다.",
      "회로도 계산·simulation과 ERC의 역할 및 보장 한계를 구분한다.",
      "BOM·layout constraint·test point·검증 evidence를 revision-controlled 인수물로 묶는다.",
    ],
    sources: [TI_LOGIC, IPC_DESIGN_STANDARDS, NASA_DERATING],
    safety: [
      "전원·고전압·배터리·대용량 capacitor가 포함된 설계 review에서는 저장에너지, 방전, 절연, current limit과 측정 category를 제품별 안전 절차로 먼저 고정한다.",
    ],
    question: narrative(
      "회로도가 ERC를 통과했는데도 Artwork·시제품·양산 단계에서 같은 설계 문제가 반복되는 이유는 무엇일까?",
      "연결 규칙만 전달되고 요구사항의 조건, worst-case 판단, 물리 배치 제약과 합격 evidence가 다음 담당자에게 revision-controlled 인수물로 넘어가지 않았기 때문이다.",
    ),
    answer: narrative(
      "요구사항 → 블록도와 power tree → 부품 선정 → 회로도·계산·simulation·ERC → BOM과 대체품 → net class·layout constraint·test point → 검증 acceptance evidence 순서로 설계 근거를 연결한다.",
      "각 단계는 파일 목록이 아니라 다음 검토자가 같은 조건과 revision으로 판단을 재현할 수 있는 계약이다.",
    ),
    intuition: narrative(
      "회로설계는 도면을 벽 너머로 던지는 relay가 아니라 판단 근거를 이어 붙이는 traceability chain이다. 한 고리가 오래된 revision이면 뒤의 검증 결과도 다른 설계를 증명하게 된다.",
      "power tree는 전원의 의존성과 에너지 경계를, block diagram은 interface 책임을 드러낸다. 이 두 지도가 있어야 상세 회로의 숫자와 layout 제약이 시스템 요구로 되돌아간다.",
    ),
    principle: narrative(
      "요구사항에는 정상·startup·shutdown·fault 상태, 전압·전류·timing·온도·수명 조건과 측정 가능한 acceptance를 둔다. 부품은 recommended operating range, tolerance, PVT, aging과 승인 대체품까지 같은 조건에서 비교한다.",
      "ERC 통과는 연결 규칙을 확인할 뿐 정격·안정도·SI/PI margin·안전·layout 품질을 보장하지 않는다. 계산과 simulation도 모델·경계조건·corner와 evidence revision이 기록될 때 검토 가능한 근거가 된다.",
      "회로도 net 이름은 BOM, net class, placement keepout, return-path 요구, test point와 검증 항목에 추적된다. 변경은 영향받는 owner와 acceptance를 식별한 뒤 같은 release revision으로 닫는다.",
    ),
    formula: formulaBlock({
      body: "설계 margin M은 같은 물리량과 기준 방향에서 허용 limit에서 worst-case prediction을 뺀 값으로 정의한다.",
      expression: "M = limit − worst-case prediction",
      label: "조건이 고정된 설계 여유",
      conditions: [
        "limit과 prediction은 전압·전류·온도·시간 등 같은 물리량, 단위와 reference direction을 사용한다.",
        "normal·startup·shutdown·fault 중 같은 operating state와 같은 load·source 상태를 비교한다.",
        "PVT와 환경, 부품·제조 tolerance, 온도·aging 및 measurement uncertainty를 worst case에 포함한다.",
        "계산·simulation·datasheet와 acceptance evidence는 회로도·BOM·firmware와 같은 release revision을 가리킨다.",
      ],
      notes: [
        "상한 규격에서는 M>0이 여유를 뜻한다. 하한 규격은 부호와 reference direction을 먼저 정의해 같은 형태로 바꾼다.",
        "typical curve만 사용한 양의 margin은 보증 margin이 아니며, 서로 다른 조건의 최대·최소를 조합할 때 물리적으로 동시에 가능한 corner인지 확인한다.",
      ],
    }),
    pcb: pcbBlock(
      "인수물의 owner와 다음 검토자를 명시하면 schematic 판단이 Artwork와 시스템 검증에서 사라지지 않는다.",
      [
        "layout owner에는 footprint/pin map, net class, placement·routing constraint, critical loop와 test point를 넘긴다.",
        "SI/PI owner에는 source/load model, stackup·impedance, return path, rail transient와 target margin 조건을 넘긴다.",
        "firmware와 mechanical owner에는 sequencing·strap·clock/reset, connector·keepout·thermal·mounting 경계를 넘긴다.",
        "procurement에는 제조사 부품번호와 qualified alternate 조건, validation에는 acceptance·instrument·test access·revision을 넘긴다.",
      ],
    ),
    measure: measurementBlock(
      "한 power rail과 한 digital interface를 골라 요구사항에서 실제 evidence까지 양방향 trace audit를 수행한다.",
      {
        connection: "연결: rail의 source–load–return과 interface의 transmitter–interconnect–receiver를 회로도에서 따라가고 지정 test point와 가까운 reference에 안전한 probe를 연결한다.",
        settings: "설정: BOM fitted option, firmware state, load, temperature, bandwidth·probe와 acceptance limit을 released revision에서 가져오며 current limit과 저장에너지 절차를 적용한다.",
        observation: "관찰: power tree 상태, rail DC/transient margin, digital threshold·timing을 기록하고 schematic net, BOM item, layout constraint, test point와 acceptance evidence ID를 함께 남긴다.",
        uncertainty: "오차: probe loading·ground loop, source/load tolerance, 온도·aging, instrument calibration과 stale revision 가능성을 uncertainty 및 deviation 기록에 포함한다.",
      },
    ),
    failure: failureBlock(
      "파일은 많아도 조건과 revision이 연결되지 않으면 인수물이 아니라 서로 다른 설계의 snapshot 모음이다.",
      [
        "회로도는 최신인데 BOM·centroid·layout constraint 또는 validation procedure가 stale revision을 가리킨다.",
        "datasheet typical 값만 사용해 PVT·tolerance·aging corner에서 margin이 사라진다.",
        "pin-compatible alternate를 정격·동특성·package·qualification 확인 없이 동일 부품으로 승인한다.",
        "ERC를 전기 성능 proof로 해석하고 stability·SI/PI·thermal·safety review를 생략한다.",
        "test point와 isolation option이 없어 시제품에서 acceptance를 관측하지 못한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "요구사항·설계 판단·물리 제약·측정 evidence를 같은 revision으로 닫는다.",
      {
        concept: "ERC가 찾는 오류와 찾지 못하는 정격·stability·SI/PI·safety·layout 위험을 각각 예로 들어 설명하라.",
        calculation: "상한 1.26 V rail에서 PVT·공차를 포함한 worst-case prediction이 1.21 V라면 M을 계산하고 측정 uncertainty 20 mV를 반영한 guardband를 판단하라.",
        judgment: "승인 대체품의 input capacitance가 달라졌을 때 BOM만 바꿀지 회로도·layout constraint·SI simulation·acceptance evidence 중 무엇을 재검토할지 정하라.",
      },
    ),
  }),
];

export const part05 = part(
  5,
  "devices",
  "능동소자와 피드백",
  "비선형 소자를 동작영역과 에너지로 읽는다",
  lessons,
  "coral",
);

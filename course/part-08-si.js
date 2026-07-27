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

const TI_HIGH_SPEED_ISSUES = {
  title: "Texas Instruments — Understanding TI's PCB Routing Rule-Based DDR Timing Specification",
  url: "https://www.ti.com/lit/an/spraav0a/spraav0a.pdf",
  kind: "manufacturer-application-note",
};
const TI_HIGH_SPEED_LAYOUT = {
  title: "Texas Instruments — High-Speed Layout Guidelines",
  url: "https://www.ti.com/lit/an/scaa082/scaa082.pdf",
  kind: "manufacturer-application-note",
};
const TI_DIFFERENTIAL_VIAS = {
  title: "Texas Instruments — Differential Pairs: Four Things You Need to Know about Vias",
  url: "https://www.ti.com/document-viewer/lit/html/SSZTCM4",
  kind: "manufacturer-technical-article",
};
const KEYSIGHT_TL_PARAMETERS = {
  title: "Keysight — Analyzing Transmission Line Parameters",
  url: "https://helpfiles.keysight.com/csg/N1930xB/Analyzing/Analyzing_Transmission_Line_Parameters.html",
  kind: "instrument-vendor-measurement-guide",
};
const KEYSIGHT_TDR_S_PARAMETERS = {
  title: "Keysight FlexDCA User Guide — S-Parameter and Time Domain Characterization License",
  url: "https://helpfiles.keysight.com/scopes/FlexDCA-UG/Content/Topics/Licenses/Licenses/202.htm",
  kind: "instrument-vendor-product-user-guide",
};
const ROHDE_SCHWARZ_DELTA_L = {
  title: "Rohde & Schwarz — Testing Insertion Loss of PCB Signal Structures with Delta-L 4.0",
  url: "https://www.rohde-schwarz.com/us/applications/testing-insertion-loss-of-pcb-signal-structures-with-delta-l-4.0_56279-1238788.html",
  kind: "instrument-vendor-application-note",
};

const lessons = [
  conceptLesson({
    id: "rise-time",
    title: "클록보다 상승시간",
    summary: "반복 주파수가 아니라 에지의 상승·하강시간으로 채널 대역과 전기적 길이를 판단한다.",
    duration: 36,
    tags: ["상승시간", "대역폭", "전기적 길이"],
    learningObjectives: [
      "clock rate와 edge spectral content가 서로 다른 설계 변수인 이유를 설명한다.",
      "10–90% rise time과 1차 저역통과 대역폭 관계를 조건과 함께 계산한다.",
      "propagation delay/rise time 비를 전송선 검토의 휴리스틱으로 사용하고 한계를 밝힌다.",
      "driver slew, channel bandwidth와 receiver threshold가 관측 파형에 미치는 영향을 분리한다.",
      "스코프·프로브 rise time을 포함해 실제 DUT 에지를 추정하고 오차를 기록한다.",
    ],
    sources: [TI_HIGH_SPEED_ISSUES, TI_HIGH_SPEED_LAYOUT],
    safety: [
      "접지형 스코프 프로브의 ground clip은 보호접지와 연결될 수 있다. 부동·고전압 노드에 직접 대지 말고 정격 차동 프로브와 안전한 기준점을 사용한다.",
    ],
    question: narrative(
      "1 MHz GPIO가 왜 100 MHz clock보다 더 심한 ringing이나 crosstalk를 만들 수 있을까?",
      "반복 횟수는 clock rate가 정하지만 한 번의 전환에 필요한 고주파 성분은 driver의 rise/fall time과 파형 모양이 정한다.",
    ),
    answer: narrative(
      "고속 여부는 클록 주파수 하나가 아니라 상승시간·하강시간, interconnect delay, channel loss·discontinuity와 receiver margin의 조합이다. 느린 protocol도 nanosecond edge면 transmission-line 문제다.",
      "t_pd/t_r 휴리스틱은 분석을 시작할 우선순위일 뿐 합격 판정식이 아니다. 반사계수, source/load impedance, topology와 허용 noise/timing을 함께 계산해야 한다.",
    ),
    intuition: narrative(
      "드물게 지나가는 차라도 벽에 순간 충격을 주면 빠른 진동을 일으킨다. pulse repetition은 사건 사이 간격이고 rise time은 충격의 날카로움이다.",
      "edge가 보드를 지나가는 동안 전체 trace가 같은 전압으로 변한다고 가정할 수 없으면 distributed wave 관점이 필요하다.",
    ),
    principle: narrative(
      "유한 rise time의 edge는 여러 주파수 성분의 합이며 높은 성분이 손실되면 edge가 느려지고 threshold crossing이 이동한다. 사각파의 harmonic 위치는 반복주파수에 놓이지만 envelope는 edge shape가 정한다.",
      "trace one-way delay가 rise time에 비해 무시할 수 없으면 부하에서 생긴 반사가 edge가 끝나기 전에 source 또는 다른 receiver에 도착해 공간별 전압이 달라진다.",
    ),
    formula: formulaBlock({
      body: "1차 단일극 저역통과의 10–90% 계단응답은 t_r≈0.35/BW이고, 전송선 검토 시작의 한 경험식은 t_pd/t_r≳1/6이다.",
      expression: "t_r≈0.35/BW,  η=t_pd/t_r",
      label: "1차 응답의 rise-time–bandwidth 관계와 전기적 길이 지표",
      conditions: [
        "0.35 관계는 단일극 RC 저역통과의 10–90% 계단응답에서 나오는 값이다. 가우시안형 계측 응답에는 비슷한 계수를 쓰지만, brick-wall·다중극·ringing 또는 비선형 slew-limited 파형에는 상수가 달라진다.",
        "t_pd/t_r≈1/6은 mismatch 영향 검토를 시작하는 휴리스틱이다. 허용 overshoot·timing, topology와 Γ가 엄격하면 더 작은 비에서도 분석하고, 정합이 좋으면 더 큰 비도 동작할 수 있다.",
        "source, scope와 probe의 독립적인 가우시안형 rise-time 기여를 t_meas²≈t_DUT²+t_inst²로 분리하는 것도 응답 모양이 유사할 때의 근사다.",
      ],
      notes: [
        "t_r와 t_pd 단위 s, BW 단위 Hz, η는 무차원이다. rise/fall time의 10–90%, 20–80% 정의를 섞지 않는다.",
        "clock frequency만으로 edge bandwidth를 정하지 말고 IBIS/datasheet 또는 실제 load 조건에서 driver slew를 확인한다.",
      ],
    }),
    pcb: pcbBlock(
      "interface 이름과 clock rate보다 실제 driver edge와 interconnect delay를 net-class 설계 입력으로 둔다.",
      [
        "MCU/FPGA의 slew-rate·drive-strength를 timing margin 안에서 가장 느린 유효 설정부터 검토해 불필요한 고주파 에너지를 줄인다.",
        "connector·via·stub를 포함한 source-to-receiver one-way delay를 stackup propagation 값으로 계산하고 fanout branch별로 비교한다.",
        "termination footprint는 receiver margin과 topology 검토로 필요성이 예상될 때 source/load 가까이에 population option으로 둔다.",
        "IBIS가 있으면 package와 nonlinear V/I·V/T를 포함해 worst PVT load를 시뮬레이션하고 실제 coupon/board 측정으로 갱신한다.",
      ],
    ),
    measure: measurementBlock(
      "송신 핀과 수신 핀의 edge를 같은 기준으로 비교하면 driver, channel과 receiver loading의 기여를 나눌 수 있다.",
      {
        connection: "연결: source pin과 far-end receiver 가까이에 짧은 ground spring 또는 저용량 차동 probe를 연결하고 reference ground 위치를 동일한 return 구조에 둔다.",
        settings: "설정: instrument bandwidth와 sample rate를 예상 edge bandwidth보다 충분히 높게 두고 10–90% 자동 측정의 threshold와 probe attenuation·deskew를 확인한다.",
        observation: "관찰: source/far-end t_r, overshoot, plateau와 threshold crossing 시각을 기록하고 line length·load·slew setting 변화에 따른 round-trip step을 비교한다.",
        uncertainty: "오차: probe C/L, scope bandwidth, trigger jitter, channel skew와 de-embedding 근사의 응답 모양 가정을 rise-time 오차와 함께 기록한다.",
      },
    ),
    failure: failureBlock(
      "‘클록이 느리니 low speed’ 또는 ‘길이가 짧으니 안전’이라고 단정하면 빠른 edge, 큰 mismatch와 작은 noise margin을 놓친다.",
      [
        "datasheet의 maximum toggle rate를 output rise time으로 오해한다.",
        "0.35/t_r를 모든 파형의 정확한 최고주파수 또는 brick-wall bandwidth로 취급한다.",
        "t_pd<t_r/6이면 termination·simulation이 절대 불필요하다고 판단한다.",
        "대역폭이 부족한 probe로 측정한 느린 edge를 DUT의 실제 slew로 사용한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "edge, delay와 허용 오차로 high-speed 여부를 설명한다.",
      {
        concept: "1 MHz GPIO의 1 ns edge가 100 MHz clock의 5 ns edge보다 SI를 어렵게 할 수 있는 이유를 주파수와 공간 관점에서 설명하라.",
        calculation: "t_r=2 ns edge의 1차 등가 BW와 t_pd=0.5 ns trace의 η를 구하고 어떤 추가 정보가 termination 판단에 필요한지 적어라.",
        judgment: "far-end edge가 느리지만 overshoot는 작을 때 channel loss, instrument bandwidth, good matching 중 원인을 구분할 측정을 고르라.",
      },
    ),
  }),
  conceptLesson({
    id: "transmission-line",
    title: "전송선로와 특성 임피던스",
    summary: "분포 R′L′G′C′와 진행파로 microstrip·stripline의 전압·전류와 지연을 이해한다.",
    duration: 42,
    tags: ["전송선", "특성임피던스", "RLGC"],
    diagram: "assets/diagrams/transmission-reflection.svg",
    learningObjectives: [
      "단위길이 R′L′G′C′로 telegrapher equation의 물리 의미를 설명한다.",
      "일반적인 Z₀와 γ 식에서 저손실 Z₀≈√(L′/C′), v≈1/√(L′C′)를 유도한다.",
      "진행파가 부하에 도달하기 전 source가 Z₀를 보는 이유를 에너지 전달로 설명한다.",
      "microstrip과 stripline의 장 분포·분산·손실 차이를 geometry와 material에 연결한다.",
      "field solver, coupon TDR와 VNA를 사용해 impedance·delay 모델의 적용 범위를 검증한다.",
    ],
    sources: [TI_HIGH_SPEED_ISSUES, TI_HIGH_SPEED_LAYOUT],
    question: narrative(
      "DC로는 끊어진 긴 trace가 edge가 시작된 순간 source에서 유한한 전류를 받는 이유는 무엇일까?",
      "source 근처의 단위길이 L′와 C′가 먼저 에너지를 저장하고 다음 구간으로 전달하기 때문에 wave가 종단에 도달하기 전에는 선로 자체가 Z₀라는 비율을 보인다.",
    ),
    answer: narrative(
      "전송선은 무한히 작은 series R′·L′와 shunt G′·C′가 이어진 분포 시스템이다. voltage/current wave는 propagation constant γ에 따라 진행·감쇠하며 local V/I ratio가 characteristic impedance Z₀다.",
      "Z₀는 DC 저항이 아니다. lossless 50 Ω line은 부하 정합 시 에너지를 계속 전달하지만 길이 방향 copper의 DC resistance는 별도 작은 값일 수 있다.",
    ),
    intuition: narrative(
      "긴 LC 사다리의 첫 칸을 충전하면 다음 칸으로 에너지가 이동한다. 아직 끝을 모르는 순간에도 각 칸의 저장 비율이 일정한 input impedance를 만든다.",
      "microstrip 장은 laminate와 공기·soldermask에 나뉘고 stripline 장은 두 plane 사이에 더 갇힌다. 그래서 같은 Dk 표라도 propagation과 dispersion이 geometry에 따라 다르다.",
    ),
    principle: narrative(
      "telegrapher equation은 ∂V/∂x=−(R′+jωL′)I, ∂I/∂x=−(G′+jωC′)V로 표현된다. 해는 e^(−γx) 진행파이고 γ=α+jβ의 α가 감쇠, β가 위상 진행을 뜻한다.",
      "low-loss limit에서 L′/C′가 wave impedance를, L′C′가 velocity를 정한다. geometry·material·frequency가 R′L′G′C′를 바꾸므로 online closed-form 식은 초기 추정이고 production 값은 solver/coupon으로 닫는다.",
    ),
    formula: formulaBlock({
      body: "균일 선로의 일반식은 Z₀=√((R′+jωL′)/(G′+jωC′)), γ=√((R′+jωL′)(G′+jωC′))이며 저손실이면 Z₀≈√(L′/C′), v_p≈1/√(L′C′)다.",
      expression: "Z₀=√((R′+jωL′)/(G′+jωC′)),  γ=√((R′+jωL′)(G′+jωC′))",
      label: "RLGC 전송선의 특성 임피던스와 전파상수",
      conditions: [
        "식은 길이 방향으로 uniform한 선형 2-conductor 또는 정의된 mode의 transmission line에 적용하며 connector/via/branch 같은 불연속은 별도 network로 처리한다.",
        "lossless 근사 Z₀≈√(L′/C′), v_p≈1/√(L′C′)는 R′≪ωL′이고 G′≪ωC′인 주파수 구간에서만 유효하다.",
        "microstrip/stripline의 RLGC는 finished width/thickness, dielectric height, Dk/Df, copper roughness, mask와 주변 copper의 주파수 의존성을 포함한 solver 또는 측정값을 사용한다.",
      ],
      notes: [
        "R′ 단위 Ω/m, L′ H/m, G′ S/m, C′ F/m, Z₀ Ω, γ 1/m, α Np/m, β rad/m다.",
        "differential Zdiff는 2×single-ended Z₀와 항상 같지 않다. odd/even-mode coupling과 uncoupled 구간을 포함해 정의한다.",
      ],
    }),
    pcb: pcbBlock(
      "controlled impedance는 trace width 하나가 아니라 trace–reference–dielectric–neighbor의 장 구조와 fabrication tolerance다.",
      [
        "microstrip/stripline별 finished width·copper thickness·dielectric height와 soldermask 조건을 stackup impedance table에 명시한다.",
        "differential pair는 pair gap뿐 아니라 reference distance, surrounding copper와 fanout/via의 uncoupled geometry를 모델에 넣는다.",
        "neck-down, test pad, connector launch와 via transition은 uniform line과 분리해 local 2D/3D model 또는 measured S-parameter로 연결한다.",
        "fabricator가 etch compensation을 적용한 최종 geometry와 impedance coupon acceptance를 사전에 합의한다.",
      ],
    ),
    measure: measurementBlock(
      "TDR은 시간·공간별 local impedance를, VNA는 주파수별 complex transmission과 reflection을 보여 준다.",
      {
        connection: "연결: line coupon을 known-impedance launch에 연결하고 far end를 calibration-quality load/open/short 중 실험 목적에 맞게 종단한다.",
        settings: "설정: TDR rise time은 필요한 spatial resolution과 coupon 대역 사이에서 정하고 VNA는 fixture에 맞는 SOLT/TRL 보정과 port impedance를 사용한다.",
        observation: "관찰: uniform plateau Z₀, one-way delay, discontinuity 위치와 S11/S21를 읽고 cross-section geometry를 solver에 넣어 Dk·loss model을 조정한다.",
        uncertainty: "오차: launch·connector, time gate, reference-plane definition, coupon/product 차이, etch·plating·Dk variation과 inverse-fit 비유일성을 기록한다.",
      },
    ),
    failure: failureBlock(
      "50 Ω를 copper DC resistance 50 Ω로 이해하거나 field-solver nominal 결과를 production guarantee로 사용하면 source current와 reflection을 잘못 예측한다.",
      [
        "lossless Z₀ 식을 dielectric loss·skin effect가 지배하는 대역까지 확장한다.",
        "microstrip의 effective Dk를 bulk datasheet Dk와 같다고 둔다.",
        "differential 100 Ω를 어떤 geometry에서도 두 개의 독립 50 Ω 선으로 취급한다.",
        "coupon의 straight line만 통과시키고 제품의 via/connector/neck-down discontinuity를 생략한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "분포 파라미터, 장 geometry와 계측값을 한 transmission-line 모델로 연결한다.",
      {
        concept: "아직 부하에 도착하지 않은 1 V 진행파가 50 Ω line에서 20 mA를 갖는 이유와 DC resistance와의 차이를 설명하라.",
        calculation: "L′=360 nH/m, C′=144 pF/m인 low-loss line의 Z₀, v_p와 150 mm one-way delay를 구하라.",
        judgment: "TDR plateau는 맞지만 VNA S21 loss가 예측보다 클 때 geometry, Df/roughness, fixture를 분리할 검증 순서를 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "reflection-termination",
    title: "반사와 종단",
    summary: "임피던스 경계의 반사계수와 lattice timing으로 source·load 파형 및 종단 trade-off를 설계한다.",
    duration: 42,
    tags: ["반사", "종단", "lattice diagram"],
    lab: "reflection-line",
    learningObjectives: [
      "Γ=(Z_term−Z₀)/(Z_term+Z₀)를 경계의 V/I 조건에서 해석한다.",
      "open·short·matched load의 반사 부호와 부하 첫 도착 전압을 계산한다.",
      "source와 load 반사가 왕복 지연마다 만드는 lattice step을 추적한다.",
      "source-series, parallel, Thevenin과 AC termination의 전력·timing·topology trade-off를 비교한다.",
      "termination 필요성을 edge, topology, Γ와 수신 margin으로 판단하고 무조건 적용하지 않는다.",
    ],
    sources: [TI_HIGH_SPEED_ISSUES, TI_HIGH_SPEED_LAYOUT],
    safety: [
      "병렬·Thevenin 종단은 DC 전력과 저항 발열을 만들 수 있다. worst-case logic state와 supply fault에서 정격·표면온도를 계산한 뒤 측정한다.",
    ],
    question: narrative(
      "open-circuit receiver에서 incident 1 V가 도착 순간 2 V로 보일 수 있는 이유는 무엇일까?",
      "부하 전류가 0이어야 하는 경계조건을 만족시키려면 같은 크기·같은 극성의 reflected voltage wave가 생겨 incident와 더해져야 한다.",
    ),
    answer: narrative(
      "reflection은 load가 나쁜 부품이라서가 아니라 Z₀와 경계 impedance가 다른 모든 곳에서 생긴다. Γ가 reflected/incident voltage ratio와 부호를 정한다.",
      "source에서도 returning wave가 source impedance 경계를 만나 다시 반사된다. source와 load에서 관측한 파형은 같은 wave 사건을 서로 다른 시간·합으로 보므로 lattice diagram이 유용하다.",
    ),
    intuition: narrative(
      "줄 끝을 자유롭게 놓으면 움직임이 같은 방향으로 되돌아오고, 벽에 고정하면 반대 방향으로 되돌아온다. open과 short의 voltage reflection 부호도 이와 비슷하다.",
      "종단은 파가 도착한 경계에서 에너지를 흡수하거나 source가 처음부터 line impedance를 보게 하는 설계다. topology마다 적절한 위치가 다르다.",
    ),
    principle: narrative(
      "load에서 V=V_i+V_r, I=(V_i−V_r)/Z₀이고 V/I=Z_L을 적용하면 Γ_L=(Z_L−Z₀)/(Z_L+Z₀)가 나온다. open Γ=+1, short Γ=−1, match Γ=0이다.",
      "source series termination은 initial divider로 half-amplitude wave를 보내고 load reflection 후 full level을 만들 수 있어 point-to-point에 적합하다. 중간 receiver는 첫 통과에서 full level을 못 볼 수 있어 distributed multi-drop에는 별도 검토가 필요하다.",
    ),
    formula: formulaBlock({
      body: "부하 반사계수는 Γ_L=(Z_L−Z₀)/(Z_L+Z₀), 반사파는 V_r=Γ_LV_i이고 부하 첫 전압은 V_L=(1+Γ_L)V_i다.",
      expression: "Γ_L=(Z_L−Z₀)/(Z_L+Z₀),  V_r=Γ_LV_i,  V_L=(1+Γ_L)V_i",
      label: "전압 반사계수와 부하 첫 도착 전압",
      conditions: [
        "Z₀와 Z_L은 같은 reference plane·mode·주파수에서 정의된 complex impedance이며 경계가 선형이고 incident/reflected wave를 분리할 수 있어야 한다.",
        "open=+1, short=−1은 이상 경계의 voltage reflection이다. 실제 package/input C, protection, connector와 loss는 Γ의 크기·위상을 주파수 의존적으로 만든다.",
        "lattice step의 간격 2t_pd는 uniform line과 뚜렷한 source/load 경계를 전제로 하며 branch, multiple loads와 dispersive loss에서는 superposition/network simulation이 필요하다.",
      ],
      notes: [
        "Γ는 무차원 complex ratio, V_i·V_r·V_L 단위 V, t_pd 단위 s다.",
        "termination은 반사로 인한 worst-case voltage/timing이 허용 margin을 넘을 때 선택한다. 모든 line에 항상 필요한 것은 아니다.",
      ],
    }),
    pcb: pcbBlock(
      "종단 선택은 placement와 topology, driver strength, DC power 및 receiver sampling 위치를 함께 결정한다.",
      [
        "source-series 저항은 driver package output resistance와 합쳐 Z₀에 가깝게 하고 source pin 가까이에 배치해 unterminated stub을 줄인다.",
        "parallel/Thevenin termination은 far-end receiver 가까이에 두고 static power, logic-level loading과 rail noise를 worst state에서 계산한다.",
        "AC termination은 DC power를 줄이지만 time constant 이후 DC match가 사라지므로 packet length·duty와 baseline wander를 확인한다.",
        "multi-drop/fly-by/star는 branch delay와 receiver 순서가 다르므로 ‘저항 하나’보다 topology simulation과 receiver threshold lattice를 먼저 본다.",
      ],
    ),
    measure: measurementBlock(
      "source와 load 두 지점의 파형을 round-trip 시간축에 맞춰 보면 reflection 원인과 termination 효과를 구분할 수 있다.",
      {
        connection: "연결: known-Z₀ coupon 또는 board channel의 source와 far-end에 low-loading probe를 두고 series/parallel/AC termination population을 교체 가능하게 한다.",
        settings: "설정: repetition period를 여러 왕복 지연보다 길게 하고 scope timebase를 t_pd steps가 보이게 맞추며 probe deskew와 threshold를 설정한다.",
        observation: "관찰: initial launched amplitude, load first step, 2t_pd source return과 settling sequence를 lattice prediction과 비교하고 receiver threshold crossing을 기록한다.",
        uncertainty: "오차: probe loading, driver nonlinear output impedance, input capacitance, line loss, source waveform와 channel skew가 ideal Γ에서 벗어나는 양을 기록한다.",
      },
    ),
    failure: failureBlock(
      "ringing을 보면 무조건 큰 capacitor나 termination을 붙이는 방식은 edge·power·timing을 악화시키고 실제 discontinuity를 숨길 수 있다.",
      [
        "open의 2× voltage를 source pin과 load pin에서 같은 시각에 보인다고 생각한다.",
        "driver output resistance를 무시하고 series resistor=Z₀로 선택한다.",
        "multi-drop 중간 receiver에 source termination의 half-amplitude first wave가 샘플될 수 있음을 놓친다.",
        "AC termination의 RC time constant와 longest consecutive-bit/run length를 비교하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "반사 부호·시간과 종단 위치를 receiver margin으로 연결한다.",
      {
        concept: "open과 short에서 voltage Γ 부호가 다른 이유를 current boundary까지 포함해 설명하라.",
        calculation: "Z₀=50 Ω, Z_L=100 Ω, V_i=0.8 V일 때 Γ, reflected wave와 load first voltage를 구하라.",
        judgment: "point-to-point는 far end에서 안정하지만 source에서 큰 step이 보일 때 정상 lattice인지 추가 source termination이 필요한지 판단할 정보를 적어라.",
      },
    ),
  }),
  conceptLesson({
    id: "loss-dispersion",
    title: "손실과 분산",
    summary: "도체·유전체 손실과 주파수별 위상속도가 에지·jitter·eye를 닫는 과정을 이해한다.",
    duration: 40,
    tags: ["삽입손실", "분산", "S-parameter"],
    learningObjectives: [
      "skin/proximity effect·copper roughness와 dielectric loss의 주파수 의존성을 구분한다.",
      "γ=α+jβ에서 attenuation·phase와 group delay를 해석한다.",
      "frequency-dependent loss와 dispersion이 pulse, deterministic jitter와 eye opening에 주는 영향을 설명한다.",
      "via stub·connector discontinuity의 reflection notch를 distributed attenuation과 구분한다.",
      "S11/S21을 port impedance, reference plane, mode와 de-embedding 조건을 포함해 읽는다.",
    ],
    sources: [
      TI_HIGH_SPEED_ISSUES,
      TI_DIFFERENTIAL_VIAS,
      KEYSIGHT_TL_PARAMETERS,
      KEYSIGHT_TDR_S_PARAMETERS,
      ROHDE_SCHWARZ_DELTA_L,
    ],
    question: narrative(
      "긴 channel에서 amplitude만 작아지는 것이 아니라 edge가 퍼지고 threshold timing까지 데이터 패턴에 따라 달라지는 이유는 무엇일까?",
      "각 주파수 성분이 서로 다른 attenuation과 phase delay를 겪어 pulse를 구성하는 harmonic의 크기와 정렬이 바뀌기 때문이다.",
    ),
    answer: narrative(
      "conductor loss는 skin/proximity effect와 roughness, dielectric loss는 polarization lag, discontinuity는 reflection/mode conversion으로 나타난다. 실제 S21은 이 효과가 합쳐진 transfer function이다.",
      "dispersion은 β가 주파수에 비례하지 않아 group delay가 변하는 현상이다. high-frequency 성분이 더 늦거나 빨라지면 edge shape와 zero crossing이 pattern-dependent하게 이동한다.",
    ),
    intuition: narrative(
      "여러 음으로 만든 짧은 박수가 통로를 지나며 높은 음은 더 약해지고 일부 음은 늦게 도착하면 둔하고 길어진 소리가 된다.",
      "매끄럽게 계속 내려가는 loss와 특정 주파수의 notch는 원인이 다를 수 있다. via stub·connector resonance는 local reflection이어서 구조 수정이 필요하다.",
    ),
    principle: narrative(
      "good conductor의 current crowding은 주파수가 오를수록 effective area를 줄이고 AC resistance를 높인다. rough copper는 field/current 경로를 바꾸며 단순 surface area 배율 이상의 model이 필요할 수 있다.",
      "VNA S21은 선택한 port와 reference impedance 사이의 transmitted power-wave ratio다. DUT insertion loss로 읽으려면 fixture de-embedding, mode conversion, mismatch와 calibration reference plane을 명시해야 한다.",
    ),
    formula: formulaBlock({
      body: "진행파는 e^(−γl), γ=α+jβ로 변하고 amplitude ratio는 e^(−αl), group delay는 τ_g=−dφ/dω=d(βl)/dω로 쓴다.",
      expression: "H(ω)=e^(−(α+jβ)l),  |H|=e^(−αl),  τ_g=−dφ/dω",
      label: "분포 채널의 attenuation·phase와 group delay",
      conditions: [
        "e^(−γl)은 uniform single-mode line의 forward propagation 표현이며 discontinuity·multiple reflection이 크면 full S-parameter network로 계산한다.",
        "group delay는 phase가 연속적으로 unwrap되고 시스템이 관심 대역에서 선형일 때 의미가 있으며 deep notch 근처는 noise와 phase 불확실성이 커진다.",
        "S21을 insertion loss로 해석할 때 port impedance, mixed-mode 변환, fixture/reference-plane과 source/load mismatch를 기록하고 필요하면 de-embed한다.",
      ],
      notes: [
        "α 단위 Np/m(또는 dB/length로 변환), β rad/m, l m, τ_g s다. 1 Np≈8.686 dB다.",
        "roughness·Dk/Df model의 validity band와 material datasheet 시험법을 확인하고 single-frequency loss 값으로 broadband eye를 보장하지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "channel loss budget은 trace 재료뿐 아니라 package, via, connector, launch와 reference transition을 cascade한 결과다.",
      [
        "길이·data rate와 equalization capability로 allowable insertion-loss mask를 정하고 laminate Df·copper profile을 그 대역에서 선택한다.",
        "via stub는 backdrill/layer reassignment, connector launch는 pad/antipad tuning과 reference via로 local notch·mode conversion을 줄인다.",
        "pre-emphasis/equalizer는 attenuation을 보상하지만 noise·crosstalk·power와 adaptation range를 소비하므로 passive channel margin을 먼저 확인한다.",
        "supplier/model S-parameter의 port order, reference impedance, frequency span, causality/passivity와 geometry revision을 확인한다.",
      ],
    ),
    measure: measurementBlock(
      "VNA 주파수응답과 TDR/TDT·PRBS eye를 같은 reference plane에서 연결하면 loss와 timing distortion을 함께 검증할 수 있다.",
      {
        connection: "연결: 2-port 또는 differential 4-port coupon을 low-loss calibrated cables/fixture에 연결하고 thru/reference 구조로 launch를 de-embed한다.",
        settings: "설정: VNA span을 저주파부터 target harmonics 이상까지 두고 IF bandwidth·averaging·power를 linear dynamic range에 맞추며 phase unwrap 조건을 확인한다.",
        observation: "관찰: S11/S21, insertion loss slope·notch, group-delay ripple와 mixed-mode Sdc를 기록하고 PRBS eye의 vertical/horizontal opening·deterministic jitter와 상관시킨다.",
        uncertainty: "오차: connector repeatability, cable flex, calibration drift, time-domain gating, noise floor와 deep-null phase 불확실성을 traceable하게 남긴다.",
      },
    ),
    failure: failureBlock(
      "한 주파수 S21 magnitude 또는 eye screenshot 하나만 보면 broadband loss, dispersion과 fixture artifact를 분리할 수 없다.",
      [
        "S21 dB를 mismatch·mode conversion과 무관한 순수 material absorption으로 해석한다.",
        "phase unwrap 오류나 deep notch의 noisy phase에서 group delay spike를 실제 propagation으로 단정한다.",
        "lossy channel의 smaller reflection만 보고 impedance discontinuity가 개선됐다고 결론 낸다.",
        "equalization으로 eye가 열렸다는 이유로 process/temperature corner와 crosstalk noise amplification을 생략한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "frequency-domain loss·phase를 time-domain edge와 eye margin으로 번역한다.",
      {
        concept: "skin effect, dielectric loss, dispersion과 local reflection notch가 S21와 pulse에 각각 어떻게 보이는지 설명하라.",
        calculation: "α=0.8 Np/m인 0.25 m uniform line의 amplitude ratio와 dB loss를 구하라.",
        judgment: "S21 notch와 group-delay spike가 같은 주파수에 있을 때 material loss와 via/connector resonance를 구분할 실험을 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "crosstalk-timing",
    title: "크로스토크와 타이밍 마진",
    summary: "상호 C·L, 근단/원단 결합과 귀환 경로를 noise·deterministic jitter·logic margin으로 연결한다.",
    duration: 42,
    tags: ["크로스토크", "NEXT", "FEXT", "타이밍"],
    lab: "crosstalk",
    learningObjectives: [
      "capacitive·inductive coupling을 C_m, M과 edge dv/dt·di/dt로 설명한다.",
      "NEXT와 FEXT의 위치·극성·지속시간이 line velocity와 termination에 의존함을 설명한다.",
      "spacing, parallel length, reference distance·continuity와 orthogonal layers가 coupling을 바꾸는 방향을 판단한다.",
      "victim noise가 threshold slope를 바꿔 deterministic jitter와 setup/hold margin을 소비하는 과정을 계산한다.",
      "3W를 보편 보장 규칙으로 쓰지 않고 solver, S-parameter/IBIS와 측정으로 worst case를 검증한다.",
    ],
    sources: [TI_HIGH_SPEED_ISSUES, TI_HIGH_SPEED_LAYOUT],
    question: narrative(
      "같은 간격의 평행 trace인데 near end와 far end에서 다른 pulse가 보이고 victim logic state에 따라 timing error가 달라지는 이유는 무엇일까?",
      "electric·magnetic coupling wave가 두 방향으로 진행하고 capacitive/inductive 성분이 위치별로 더해지거나 상쇄되며 termination reflection과 겹치기 때문이다.",
    ),
    answer: narrative(
      "mutual capacitance는 aggressor dv/dt가 displacement current를 victim에 주입하고 mutual inductance는 di/dt가 series voltage를 유도한다. return path가 멀거나 공유되면 mutual coupling과 common impedance도 커진다.",
      "NEXT는 aggressor source 쪽 victim에서, FEXT는 far end에서 정의한다. 크기·부호는 edge direction, even/odd-mode velocity, line length와 source/load impedance에 따라 달라져 단일 비율로 고정되지 않는다.",
    ),
    intuition: narrative(
      "두 가까운 파동 통로가 얇은 벽과 공통 바닥을 공유하면 옆 통로로 진동이 전달된다. 바닥을 기준면 가까이에 두면 각 통로의 귀환이 좁아져 상호 공유가 줄어든다.",
      "피해 신호가 threshold를 천천히 지날 때 작은 noise도 crossing 시간을 크게 움직인다. 같은 mV라도 edge slope와 noise phase가 timing impact를 정한다.",
    ),
    principle: narrative(
      "coupled lines는 odd/even mode의 서로 다른 Z와 velocity를 가진다. NEXT/FEXT는 이 두 mode의 superposition이며 homogeneous stripline과 inhomogeneous microstrip의 FEXT 거동이 다를 수 있다.",
      "spacing 증가는 mutual C/M을, 가까운 solid reference는 field spread와 loop inductance를, parallel length 감소는 coupling interaction time을 줄이는 경향이 있다. 그러나 geometry·frequency·termination 의존성이 있으므로 3W rule은 절대 보장이나 보편 법칙이 아니다.",
    ),
    formula: formulaBlock({
      body: "작은 lumped 결합 근사에서 i_c≈C_m·dv_a/dt, v_m≈M·di_a/dt이고 threshold 부근 timing shift는 Δt≈v_noise/(dV_v/dt)다.",
      expression: "i_c≈C_m·dv_a/dt,  v_m≈M·di_a/dt,  Δt≈v_noise/(dV_v/dt)",
      label: "상호결합과 작은 noise의 threshold timing 근사",
      conditions: [
        "C_m·M 식은 coupled section이 edge 길이에 비해 전기적으로 짧고 coupling이 작아 victim/aggressor 파형 교란을 1차로 볼 때만 쓴다.",
        "Δt 식은 noise가 작고 victim slew가 threshold 근처에서 거의 선형이며 receiver threshold·hysteresis가 알려진 local linearization이다.",
        "전기적으로 긴 coupled line의 NEXT/FEXT는 per-unit-length coupling, odd/even velocity, source/load termination과 return path를 포함한 field solver·S-parameter/IBIS model로 계산한다.",
      ],
      notes: [
        "C_m 단위 F, M H, i_c A, v_m·v_noise V, dV/dt V/s, Δt s다.",
        "3W는 특정 geometry에서 coupling을 줄이는 layout heuristic일 뿐 margin을 보장하지 않는다. spacing과 parallel length를 actual stackup에서 solve/measure한다.",
      ],
    }),
    pcb: pcbBlock(
      "crosstalk 관리는 spacing 하나가 아니라 field confinement, parallel exposure, return continuity와 receiver margin의 설계다.",
      [
        "fast aggressor와 high-impedance/clock/reset victim의 parallel length를 줄이고 가능하면 intervening solid reference 또는 다른 층의 orthogonal routing을 사용한다.",
        "trace-to-reference height를 줄이는 것이 같은 absolute spacing에서도 field를 더 국소화할 수 있으므로 spacing/height ratio를 actual stackup에서 본다.",
        "reference slot·antipad void와 sparse return via가 victim/aggressor return을 공유시키지 않도록 layer transition을 함께 설계한다.",
        "3W 같은 rule-of-thumb 결과는 2D/3D field solver, coupled S-parameter 또는 worst-case simultaneous-switching 측정으로 noise/timing budget에 검증한다.",
      ],
    ),
    measure: measurementBlock(
      "victim의 양 끝과 logic threshold에서 aggressor pattern을 바꿔 보면 NEXT/FEXT와 실제 timing impact를 분리할 수 있다.",
      {
        connection: "연결: aggressor를 representative driver/termination으로 구동하고 victim near/far end를 실제 source/load condition에 두어 두 지점에 low-loading probes 또는 4-port VNA를 연결한다.",
        settings: "설정: single transition, repeating pattern과 simultaneous-switching worst pattern을 사용하고 victim static high/low 및 switching phase를 바꾸며 channel deskew를 보정한다.",
        observation: "관찰: NEXT/FEXT peak·width·polarity, coupled S-parameters와 receiver threshold crossing jitter를 spacing/parallel length/reference 변형별로 기록한다.",
        uncertainty: "오차: probe-to-probe coupling, cabled aggressor field, channel skew, victim termination/input C, random jitter와 pattern alignment repeatability를 분리한다.",
      },
    ),
    failure: failureBlock(
      "3W를 적용했다는 사실만으로 crosstalk 합격을 선언하면 얇은 dielectric, 긴 parallel run, return slot과 작은 timing margin을 놓친다.",
      [
        "NEXT/FEXT를 측정 위치 없이 ‘crosstalk’ 한 숫자로 보고 부호·pulse width를 무시한다.",
        "adjacent signal spacing만 넓히고 distant/shared return path의 common-impedance coupling을 그대로 둔다.",
        "victim을 static low 한 조건만 측정해 opposite edge와 threshold slope worst case를 놓친다.",
        "noise amplitude만 budget하고 setup/hold와 deterministic jitter로 변환하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "결합 물리량을 receiver voltage·timing margin으로 끝까지 연결한다.",
      {
        concept: "NEXT와 FEXT가 coupled line의 어느 위치에서 정의되며 odd/even mode와 return path가 왜 영향을 주는지 설명하라.",
        calculation: "threshold slew=0.4 V/ns일 때 동상 40 mV noise가 만드는 1차 crossing shift를 계산하라.",
        judgment: "spacing을 늘렸는데 crosstalk가 거의 줄지 않을 때 parallel length, reference slot, common impedance와 probe coupling을 어떤 순서로 확인할지 정하라.",
      },
    ),
  }),
];

export const part08 = part(
  8,
  "signal-integrity",
  "신호 무결성",
  "에지를 파로 보고 채널의 경계를 설계한다",
  lessons,
  "magenta",
);

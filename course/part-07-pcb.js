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

const IPC_BOARD_DESIGN = {
  title: "IPC Board Design Standards",
  url: "https://www.ipc.org/ipc-board-design-standards",
  kind: "standards-body-overview",
};
const IPC_DESIGN_STANDARDS = {
  title: "IPC Design Standards",
  url: "https://www.ipc.org/ipc-design-standards",
  kind: "standards-body-catalog",
};
const IPC_REVISION_RESOURCES = {
  title: "IPC Standards and Revision Resources",
  url: "https://www.ipc.org/ipc-standards-related-resources",
  kind: "standards-body-revision-resource",
};
const IPC_DOCUMENT_REVISIONS = {
  title: "IPC — Document Revision Table",
  url: "https://www.ipc.org/ipc-document-revision-table",
  kind: "standards-body-revision-resource",
};
const IPC_ASSEMBLY_J_RELEASE = {
  title: "IPC — J Revisions to J-STD-001 and IPC-A-610",
  url: "https://www.ipc.org/news-release/ipc-releases-j-revisions-two-leading-standards-electronics-assembly",
  kind: "standards-body-news-release",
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
const ISOLA_370HR = {
  title: "Isola 370HR Laminate and Prepreg Data Sheet",
  url: "https://isola-group.com/wp-content/uploads/data-sheets/370hr.pdf",
  kind: "material-manufacturer-data-sheet",
};
const ROGERS_RO4835 = {
  title: "Rogers RO4835 Laminate Data Sheet",
  url: "https://www.rogerscorp.com/-/media/project/rogerscorp/documents/advanced-electronics-solutions/english/data-sheets/ro4835-laminate-data-sheet.pdf",
  kind: "material-manufacturer-data-sheet",
};
const ROGERS_WOVEN_GLASS = {
  title: "Rogers — Woven Glass Laminates in PCBs",
  url: "https://www.rogerscorp.com/blog/2017/woven-glass-laminates-in-pcbs",
  kind: "material-manufacturer-technical-article",
};
const ROGERS_MATERIALS_ROUGHNESS = {
  title: "Rogers — Selection of PCB Materials for 5G",
  url: "https://rogerscorp.com/-/media/project/rogerscorp/documents/articles/english/advanced-connectivity-solutions/selection-of-pcb-materials-for-5g.pdf",
  kind: "material-manufacturer-design-guide",
};

function withViaTransitionLab(lesson) {
  return {
    ...lesson,
    blocks: lesson.blocks.map((block) => block.type === "principle"
      ? {
          ...block,
          segments: [
            ...(block.segments ?? [{ kind: "paragraph", text: block.body }]),
            {
              kind: "lab",
              id: "via-transition-3d",
              title: "신호 비아와 리턴 비아의 층 전환",
            },
          ],
        }
      : block),
  };
}

const lessons = [
  conceptLesson({
    id: "pcb-materials",
    title: "PCB는 부품 사이의 재료 시스템이다",
    summary: "동박과 적층 유전체의 전기·열·기계 성질이 주파수와 환경에 따라 어떻게 달라지는지 익힌다.",
    duration: 36,
    tags: ["FR-4", "Dk", "Df", "신뢰성"],
    learningObjectives: [
      "동박–수지–유리직조 복합재로서 PCB의 전기·기계 구조를 설명한다.",
      "Dk·Df·동박 거칠기와 표피효과가 지연과 손실에 주는 영향을 조건과 함께 계산한다.",
      "Tg·z축 CTE·수분 흡수가 도금 비아와 절연 신뢰성에 연결되는 과정을 설명한다.",
      "재료명만으로 값을 고정하지 않고 제조사 스택업·laminate 데이터시트에서 설계값과 공차를 확인한다.",
      "쿠폰과 TDR/VNA 측정으로 완성 보드의 재료 모델을 갱신한다.",
    ],
    sources: [
      IPC_BOARD_DESIGN,
      IPC_DESIGN_STANDARDS,
      ISOLA_370HR,
      ROGERS_RO4835,
      ROGERS_WOVEN_GLASS,
      ROGERS_MATERIALS_ROUGHNESS,
    ],
    safety: [
      "PCB 절단·연마·단면 가공은 유리섬유와 수지 분진을 만든다. 국소 배기·보안경·적합한 호흡 보호구를 사용하고 맨손으로 동박 모서리를 만지지 않는다.",
    ],
    question: narrative(
      "같은 ‘FR-4’라고 적힌 두 보드가 왜 고속 손실, 임피던스와 열 사이클 수명에서 다른 결과를 낼까?",
      "FR-4는 하나의 유전율을 가진 물질명이 아니라 수지, 유리섬유, 동박과 경화 공정이 만든 재료 계열이다. 실제 성능은 적층 조합과 시험 조건에 의존한다.",
    ),
    answer: narrative(
      "Dk는 장 저장과 전파속도, Df는 유전체 손실, 동박 도전율·거칠기는 도체 손실을 좌우한다. 이 값들은 주파수와 온도, 수분, 수지 함량 및 시험법에 따라 달라진다.",
      "Tg만 높다고 신뢰성이 자동 보장되지 않는다. z축 CTE, 분해온도, 수분 흡수와 도금 두께를 실제 열 프로파일·비아 형상과 함께 보아야 한다.",
    ),
    intuition: narrative(
      "수지 속 유리직조는 균일한 액체가 아니라 서로 다른 유전율의 격자다. 가는 차동쌍 한 선이 유리 다발 위에, 다른 선이 수지 위에 놓이면 glass weave가 지연 불균형을 만들 수 있다.",
      "고주파 전류는 표피효과로 동박 표면 가까이에 몰린다. tooth가 큰 동박 거칠기는 전류 경로와 장 경계를 바꾸므로 단순한 매끈한 도체 모델보다 손실이 커질 수 있다.",
    ),
    principle: narrative(
      "복소 유전율 ε*=ε′−jε″로 보면 Dk는 ε′/ε₀, Df는 보통 tanδ=ε″/ε′로 연결된다. Dk와 Df는 주파수·온도·수분·시험 방향에 따라 변하므로 데이터시트의 조건과 설계 대역을 함께 기록한다.",
      "도체의 표피깊이 δ=√(2ρ/(ωμ))는 주파수 제곱근에 반비례한다. 도체 두께가 여러 δ보다 충분히 크면 AC 저항은 주파수와 함께 증가하며, copper roughness와 근접효과가 추가 손실을 만든다.",
    ),
    formula: formulaBlock({
      body: "저손실 TEM 근사에서 v_p≈c/√ε_eff, λ=v_p/f이고 좋은 도체의 표피깊이는 δ=√(2ρ/(ωμ))다.",
      expression: "v_p≈c/√ε_eff,  λ=v_p/f,  δ=√(2ρ/(ωμ))",
      label: "전파속도·파장과 좋은 도체의 표피깊이",
      conditions: [
        "v_p 식은 해당 모드와 주파수에서 ε_eff를 정의할 수 있는 quasi-TEM·저손실 구조의 근사이며 microstrip은 장이 여러 매질에 분포한다.",
        "δ 식은 선형·등방·좋은 도체에서 변위전류보다 도전전류가 지배하고 평면 도체가 국소 곡률보다 충분히 클 때 적용한다.",
        "재료 데이터의 Dk·Df는 시험법·방향·주파수·온도에 따라 달라지므로 제조사 laminate 데이터시트와 완성품 쿠폰의 조건을 일치시킨다.",
      ],
      notes: [
        "v_p 단위 m/s, λ와 δ 단위 m, ρ 단위 Ω·m, μ 단위 H/m, ω 단위 rad/s다.",
        "이 식은 glass weave, 동박 거칠기와 불균일 수지 분포를 직접 포함하지 않는다. 얇은 선폭·고주파 채널은 2D/3D solver와 쿠폰으로 오차를 평가한다.",
      ],
    }),
    pcb: pcbBlock(
      "재료 선택은 laminate 이름을 고르는 일이 아니라 제조사 데이터시트와 실제 적층 공정에서 설계 대역·온도에 필요한 전기·기계 성질을 합의하는 일이다.",
      [
        "stackup 문서에 core/prepreg 종류, 경화 후 두께, resin content, Dk/Df의 시험 주파수와 적용값을 남긴다.",
        "가는 차동쌍은 유리직조 style과 배선 각도·폭을 검토하고 skew 민감도가 크면 spread-glass 또는 weave-avoidance를 제조사와 논의한다.",
        "고속 채널은 동박 profile과 roughness model을 확인하고 매끈한 동박 가정의 손실 예측을 VNA coupon과 비교한다.",
        "Tg·z축 CTE·수분 흡수·CAF 요구를 리플로 횟수, 비아 aspect ratio, 운용 온습도와 연결해 fabrication note에 적는다.",
      ],
    ),
    measure: measurementBlock(
      "완성 보드의 지연·손실과 단면 치수를 함께 측정해야 nominal 재료표를 실제 공정 모델로 바꿀 수 있다.",
      {
        connection: "연결: 같은 패널의 controlled-impedance coupon을 교정 기준면이 명확한 TDR/VNA fixture에 연결하고, 별도 단면으로 선폭·동박·유전체 두께를 확인한다.",
        settings: "설정: 실제 에지 또는 채널 대역을 포함해 TDR rise time과 VNA 주파수 범위를 정하고 SOLT/TRL 등 fixture에 맞는 보정을 coupon 입구까지 수행한다.",
        observation: "관찰: 구간별 Z₀와 전파지연, S21 삽입손실을 기록하고 단면 형상으로 solver의 Dk·roughness 값을 역조정하되 유일한 물성값이라고 단정하지 않는다.",
        uncertainty: "오차: connector/launch de-embedding, 유전체 두께·선폭 공차, 수분·온도, weave 위치와 역산 파라미터 사이 상관을 오차 예산에 넣는다.",
      },
    ),
    failure: failureBlock(
      "온라인 계산기의 ‘FR-4=4.2’ 하나를 모든 층과 주파수에 쓰면 임피던스·지연·손실과 신뢰성 예측이 동시에 어긋난다.",
      [
        "datasheet Dk가 시험법에 따른 값인지 process design value인지 구분하지 않는다.",
        "Tg만 비교하고 z축 CTE와 리플로 열이력, 수분·CAF 조건을 생략한다.",
        "동박 두께는 넣으면서 copper roughness와 plating 증가분을 무시한다.",
        "coupon 결과 하나를 재료 고유값으로 확정해 panel 위치·lot·측정 fixture 변동을 숨긴다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "재료표의 숫자를 물리량·시험 조건·제조 공차로 연결한다.",
      {
        concept: "Dk, Df, glass weave, copper roughness가 각각 지연·손실·skew에 주는 경로를 설명하라.",
        calculation: "ε_eff=3.6인 선로의 전파속도와 10 GHz에서 파장을 구하고, 구리 ρ=1.72×10⁻⁸ Ω·m, μ≈μ₀에서 1 GHz 표피깊이를 추정하라.",
        judgment: "solver와 coupon 지연은 맞지만 S21 손실만 더 클 때 Df, roughness, fixture 중 무엇을 어떤 추가 측정으로 분리할지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "stackup-reference",
    title: "스택업과 기준면",
    summary: "층 구성과 인접 기준면이 임피던스·귀환·차폐·PDN을 함께 결정하는 원리를 이해한다.",
    duration: 38,
    tags: ["스택업", "기준면", "임피던스 쿠폰"],
    diagram: "assets/diagrams/pcb-stackup.svg",
    learningObjectives: [
      "signal–dielectric–reference 구조를 장의 관점에서 읽고 각 신호층의 기준면을 지정한다.",
      "연속 기준면과 plane pair가 리턴 경로·장 구속·PDN에 주는 효과를 구분한다.",
      "microstrip/stripline 임피던스가 폭·두께·간격·Dk에 의존하는 방향을 설명한다.",
      "목표 임피던스의 계산·제조·검증 책임과 허용오차를 fabrication drawing과 coupon에 연결한다.",
      "범용 ‘마법의 스택업’ 대신 보드 기능과 제조 능력에 맞는 trade-off를 작성한다.",
    ],
    sources: [IPC_BOARD_DESIGN, TI_HIGH_SPEED_LAYOUT],
    question: narrative(
      "같은 6층이라는 정보만으로 고속 신호의 임피던스와 귀환 경로를 판단할 수 없는 이유는 무엇일까?",
      "층 수는 토폴로지 이름일 뿐이다. 실제 장은 신호와 인접 기준면 사이의 유전체 두께, 재료와 구리 형상에 분포한다.",
    ),
    answer: narrative(
      "각 신호층에는 가까운 연속 도체 기준면이 필요하며, 그 면과의 결합이 Z₀·전파지연·귀환 루프를 정한다. 기준면은 반드시 ‘0 V인 이상적 땅’이 아니라 신호의 기준이 되는 도체다.",
      "전원–접지 plane pair는 분포 커패시턴스를 제공하지만 connector·via·plane spreading까지 포함한 전체 PDN을 대신하지 않는다. 층 간격이 작을수록 결합은 커지나 제조·비용·절연 요구와 함께 결정한다.",
    ),
    intuition: narrative(
      "신호 트레이스와 기준면은 따로 떨어진 도선이 아니라 그 사이 장을 안내하는 한 쌍이다. 기준면이 가까우면 장과 고주파 귀환이 좁은 공간에 모인다.",
      "스택업은 건물의 층 배치와 같다. 방 개수만 같아도 층고와 배관 샤프트 위치가 다르면 동선과 성능이 달라진다.",
    ),
    principle: narrative(
      "microstrip은 일부 장이 공기·솔더마스크와 유전체에 나뉘어 분산하고 stripline은 두 기준면 사이 유전체에 더 구속된다. Z₀는 w, t, h, ε_r와 주변 copper clearance의 함수다.",
      "signal layer가 reference plane을 바꾸면 고주파 귀환도 새 면으로 전환해야 한다. 두 GND면이면 근처 stitching via가, 전원–GND면이면 적절한 고주파 plane-to-plane 경로가 필요하며 그 유효성은 주파수와 구조에 의존한다.",
    ),
    formula: formulaBlock({
      body: "균일한 TEM 선로에서 Z₀=√(L′/C′), v_p=1/√(L′C′)이며 평행한 plane pair의 1차 정전용량 근사는 C≈εA/d다.",
      expression: "Z₀=√(L′/C′),  v_p=1/√(L′C′),  C_plane≈εA/d",
      label: "분포 선로와 평면 쌍의 1차 관계",
      conditions: [
        "Z₀와 v_p의 단순식은 R′≪ωL′, G′≪ωC′인 저손실·균일 TEM 또는 quasi-TEM 구간의 근사다.",
        "C≈εA/d는 plane 크기가 간격보다 충분히 크고 fringing, plane resonance, antipad와 cavity loss를 무시할 수 있을 때만 쓴다.",
        "실제 PCB Z₀는 완성 동박 두께·etch 형상·soldermask·유리직조와 주파수 의존 Dk를 포함한 field solver 및 coupon으로 검증한다.",
      ],
      notes: [
        "L′ 단위 H/m, C′ 단위 F/m, Z₀ 단위 Ω, v_p 단위 m/s, C_plane 단위 F다.",
        "w/h가 커지면 보통 single-ended Z₀가 내려가지만 주변 구조와 differential coupling이 강한 경우 단일 비율만으로 허용오차를 보장할 수 없다.",
      ],
    }),
    pcb: pcbBlock(
      "좋은 스택업은 모든 critical net의 기준면, layer transition, 임피던스 tolerance와 제조 검증 방법이 문서에 드러난다.",
      [
        "각 signal layer 바로 옆에 가능한 한 연속적인 solid reference plane을 두고 plane slot·antipad가 귀환 아래에 놓이지 않게 한다.",
        "high-speed, RF, switch node, sensitive analog와 power-current layer를 장 결합·열·routing density 관점에서 함께 배치한다.",
        "controlled-impedance 표에는 single/differential 목표, tolerance, 대상 layer, finished geometry, soldermask 조건과 coupon 요구를 명시한다.",
        "제조사가 실제 press thickness와 etch compensation으로 선폭을 조정할 수 있으므로 설계자–fabricator 간 impedance ownership와 승인 절차를 정한다.",
      ],
    ),
    measure: measurementBlock(
      "스택업 검증은 설계 파일의 nominal geometry와 패널 coupon의 완성 geometry·TDR 결과를 같은 표로 비교하는 일이다.",
      {
        connection: "연결: production panel의 layer별 대표 impedance coupon을 짧은 launch를 통해 TDR에 연결하고 필요하면 cross-section coupon을 같은 lot에서 채취한다.",
        settings: "설정: 목표 구조의 유효 대역을 반영한 TDR 에지를 사용하고 fixture·launch 구간을 time gate로 분리하며 온도·수분 상태를 기록한다.",
        observation: "관찰: 목표 Z₀ 대비 평균·구간 편차, layer 간 지연, 실제 선폭·dielectric thickness를 비교해 제조 조정이 specification 안인지 확인한다.",
        uncertainty: "오차: coupon과 product routing의 주변 copper 차이, TDR spatial resolution, launch 반사, panel 위치와 etch/plating 분산을 포함한다.",
      },
    ),
    failure: failureBlock(
      "‘신호–GND–신호–전원…’ 같은 층 순서를 문맥 없이 복사하면 routing density, 기준면 전환, plane resonance와 제조 공차가 새 보드에 맞지 않는다.",
      [
        "layer count만 확정하고 fabricator의 core/prepreg library와 최소 finished thickness를 뒤늦게 확인한다.",
        "차동 임피던스만 맞추고 각 선의 기준면·common-mode impedance와 uncoupled fanout 구간을 무시한다.",
        "plane pair가 모든 고주파 decoupling을 해결한다고 가정해 package와 via inductance를 생략한다.",
        "coupon은 통과했지만 제품 trace 주변 copper·mask 조건이 달라 같은 Z₀라고 단정한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "스택업을 층 목록이 아니라 신호–기준면 장 구조와 검증 계약으로 읽는다.",
      {
        concept: "microstrip과 stripline의 장 분포, 기준면 수와 방사·손실 trade-off를 설명하라.",
        calculation: "L′=400 nH/m, C′=160 pF/m인 이상 선로의 Z₀와 전파속도, 100 mm 지연을 구하라.",
        judgment: "fabricator가 목표 임피던스를 위해 선폭 변경을 제안했을 때 coupling, clearance, current capacity와 coupon 조건 중 무엇을 재검토할지 정하라.",
      },
    ),
  }),
  withViaTransitionLab(conceptLesson({
    id: "vias-discontinuities",
    title: "비아와 불연속",
    summary: "비아 배럴·패드·안티패드·스텁과 기준면 전환을 전기·열·제조 신뢰성으로 함께 본다.",
    duration: 40,
    tags: ["비아", "스텁", "백드릴", "리턴 비아"],
    diagram: "assets/diagrams/via-transition.svg",
    learningObjectives: [
      "관통·blind·buried·microvia의 구조와 제조 순서를 비교한다.",
      "배럴 L, pad/antipad C와 unused stub이 비아 불연속을 만드는 과정을 설명한다.",
      "기준면 전환 시 리턴 비아 또는 plane-to-plane 경로의 필요성을 장의 관점에서 판단한다.",
      "stub 1/4파장 공진과 TDR/VNA signature를 조건과 함께 계산한다.",
      "aspect ratio·도금·전류·열 사이클 제약을 fabricator capability와 신뢰성 요구에 연결한다.",
    ],
    sources: [TI_DIFFERENTIAL_VIAS, IPC_BOARD_DESIGN],
    safety: [
      "전류 용량·열 시험은 전류 제한과 온도 감시를 사용한다. 과열된 coupon과 도금 비아는 화상·박리 위험이 있으므로 전원 차단 후 충분히 식힌다.",
    ],
    question: narrative(
      "신호 비아를 짧은 수직 구리선으로만 보면 왜 반사·공통모드와 열 사이클 고장을 놓칠까?",
      "비아는 barrel, capture pad, antipad, unused stub과 여러 기준면이 결합한 3차원 분포 구조이며 동시에 도금된 기계 구조다.",
    ),
    answer: narrative(
      "배럴과 좁은 neck는 직렬 인덕턴스를, pad–plane 구조는 shunt capacitance를 만든다. 사용하지 않는 배럴은 open stub이 되어 특정 주파수에서 강한 notch와 반사를 만든다.",
      "signal이 층을 바꿀 때 return field도 새 reference로 이동해야 한다. 인접 stitching return via는 loop를 줄이지만 위치·개수·plane 관계가 실제 효과를 정한다.",
    ),
    intuition: narrative(
      "평면 도로에서 수직 램프로 내려가며 넓은 광장과 막힌 샛길을 통과하는 것과 같다. 각 형상 변화마다 진행파가 다른 local impedance를 본다.",
      "도금 배럴은 열을 받을 때 주변 z축 laminate 팽창에 끌려 늘어난다. aspect ratio, plating quality와 반복 열이 겹치면 barrel crack 또는 pad separation 위험이 커진다.",
    ),
    principle: narrative(
      "비아의 등가회로는 주파수와 관측 모드에 따라 달라진다. 짧은 구간에서는 series L과 shunt C로 근사하지만 stub이 전기적으로 길어지면 분포 transmission-line model이 필요하다.",
      "differential via는 두 signal via 사이 결합, 각 via와 reference/antipad의 결합 및 return-via 배열을 함께 가진다. 대칭이 깨지면 differential 에너지 일부가 common mode로 변환된다.",
    ),
    formula: formulaBlock({
      body: "한쪽이 열린 균일 stub의 첫 1/4파장 공진은 f_qw≈v_p/(4l_stub)이며 과도 전압은 1차로 ΔV≈L_via·di/dt로 본다.",
      expression: "f_qw≈v_p/(4l_stub),  ΔV≈L_via·di/dt",
      label: "open via stub 공진과 직렬 비아 인덕턴스 과도",
      conditions: [
        "1/4파장 식은 균일하고 한쪽이 open인 저손실 stub의 첫 공진 근사이며 pad, antipad, via taper와 종단 fringing이 실제 주파수를 이동시킨다.",
        "lumped L 식은 비아 구간 전기적 길이가 관심 rise time·파장에 비해 짧고 인접 C와 mutual coupling을 별도로 처리할 때 유효하다.",
        "백드릴 잔여 stub, drill registration, 최소 annular ring과 aspect ratio는 보드 두께·drill·plating 공정별 제조사 capability로 확인한다.",
      ],
      notes: [
        "f_qw 단위 Hz, v_p 단위 m/s, l_stub 단위 m, L_via 단위 H, di/dt 단위 A/s다.",
        "공식은 via current/thermal rating이나 fatigue life를 주지 않는다. 완성 hole size·도금 두께·IPC class와 supplier qualification을 별도로 적용한다.",
      ],
    }),
    pcb: pcbBlock(
      "비아 선택은 SI 개선만이 아니라 layer access, 제조 수율, 비용, 전류와 열 신뢰성을 동시에 최적화하는 일이다.",
      [
        "관통비아의 unused stub이 대역 내 문제면 layer assignment 변경, backdrill 또는 blind/microvia를 검토하고 fabrication tolerance를 포함한다.",
        "signal via가 reference를 바꾸는 곳에는 return via를 가깝게 두되 antipad와 assembly escape를 침범하지 않도록 3D 구조로 검토한다.",
        "BGA power/ground에는 current density와 spreading inductance를 고려해 여러 via를 분산하며 단순한 ampere-per-via 상수에 의존하지 않는다.",
        "stacked/staggered microvia, via-in-pad fill·cap, sequential lamination 횟수는 fabricator의 qualified 공정과 신뢰성 자료로 제한한다.",
      ],
    ),
    measure: measurementBlock(
      "비아 불연속은 TDR의 local Z 변화와 VNA의 insertion/return loss·mode conversion을 함께 보면 원인 구분이 쉬워진다.",
      {
        connection: "연결: 동일 launch와 trace를 가진 through, backdrilled, return-via 변형 coupon을 2-port 또는 differential 4-port fixture에 연결한다.",
        settings: "설정: TDR 에지는 비아를 공간적으로 분해할 만큼 빠르되 fixture 대역 안에 두고, VNA는 SOLT/TRL de-embedding 후 목표 Nyquist와 고조파 범위를 덮는다.",
        observation: "관찰: TDR의 capacitive dip/inductive peak, S21 notch, S11과 differential-to-common mode 변환을 형상별로 비교하고 stub 길이로 notch를 예측한다.",
        uncertainty: "오차: launch 차이, drill wander·plating·antipad 공차, connector repeatability, reference-plane cavity와 time gating 선택을 기록한다.",
      },
    ),
    failure: failureBlock(
      "신호 비아만 작게 만들거나 return via를 무조건 많이 넣으면 capacitance, antipad crowding, 제조 여유와 plane continuity를 악화시킬 수 있다.",
      [
        "backdrill 잔여 stub와 drill-to-copper registration tolerance를 0으로 가정한다.",
        "blind/microvia를 전기적 만능 해법으로 선택하고 sequential lamination 수율·비용·fatigue를 생략한다.",
        "differential pair 두 비아의 대칭만 보고 reference transition과 common-mode 변환을 무시한다.",
        "room-temperature continuity만 확인하고 current heating·reflow·thermal cycling 후 barrel 신뢰성을 검증하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "비아를 3차원 전자기 불연속이자 도금 신뢰성 구조로 평가한다.",
      {
        concept: "pad/antipad, barrel, stub와 return via가 각각 local impedance와 mode conversion에 주는 영향을 설명하라.",
        calculation: "v_p=1.7×10⁸ m/s, residual stub=3 mm일 때 첫 1/4파장 공진을 구하고 목표 대역과 비교하라.",
        judgment: "backdrill coupon의 notch는 사라졌지만 mode conversion이 남을 때 stub, pair symmetry, reference transition 중 다음 조사 순서를 정하라.",
      },
    ),
  })),
  conceptLesson({
    id: "placement-routing",
    title: "배치는 전류와 에너지 경로의 설계다",
    summary: "기능 흐름·고주파 루프·민감도를 기준으로 배치하고 topology를 보존해 배선한다.",
    duration: 40,
    tags: ["배치", "라우팅", "루프", "차동쌍"],
    learningObjectives: [
      "회로도의 기능 연결을 실제 source–load–return 전류 루프로 변환해 표시한다.",
      "고 dv/dt·di/dt 공격원과 고임피던스·저레벨 피해원을 물리적으로 식별한다.",
      "기능 partitioning과 연속 reference를 함께 만족시키며 불필요한 ground split을 피한다.",
      "critical net의 point-to-point, daisy-chain, star, fly-by topology를 부품 배치 단계에서 보존한다.",
      "differential pair의 coupled/uncoupled 구간, fanout, 열·조립·serviceability trade-off를 판단한다.",
    ],
    sources: [TI_HIGH_SPEED_LAYOUT, IPC_BOARD_DESIGN],
    safety: [
      "고전압·고전류 영역 배치는 접근 가능한 금속, 방전 경로와 열원을 포함해 검토한다. 시험·정비 공간은 clearance/creepage와 화상 보호 요구를 침범하지 않아야 한다.",
    ],
    question: narrative(
      "회로도가 맞고 DRC가 통과했는데도 배치 때문에 EMI·링잉·노이즈와 열 문제가 동시에 생기는 이유는 무엇일까?",
      "부품 위치가 고주파 전류의 루프 면적, 장 결합, 열 경로와 이후 라우팅 topology를 대부분 결정하기 때문이다.",
    ),
    answer: narrative(
      "에너지 흐름과 민감도 순서로 부품을 놓고, 빠른 source–storage–switch 루프를 작게 하며 각 signal의 연속 return path를 확보해야 한다.",
      "기능 블록은 결합을 관리하기 위한 지도이지 ground plane을 습관적으로 자르라는 뜻이 아니다. solid reference 위에서 위치·방향·필터 경계로 결합을 제어하는 편이 흔히 더 낫다.",
    ),
    intuition: narrative(
      "주방의 싱크대·조리대·냉장고 위치가 정해진 뒤에는 동선을 선 몇 개로 짧게 만들 수 없다. PCB도 배치가 전류 루프의 ‘방 구조’를 만든다.",
      "차동쌍은 모든 구간에서 똑같이 결합하지 않는다. BGA fanout·via·connector에서는 두 선이 기준면과 더 강하게 결합할 수 있으므로 uncoupled 구간의 길이와 대칭도 관리한다.",
    ),
    principle: narrative(
      "자기 결합·유도전압은 loop area와 di/dt, 전기 결합은 mutual capacitance와 dv/dt에 연결된다. 배치는 공격원의 장이 피해원의 감도 축과 얼마나 공유되는지를 결정한다.",
      "routing은 topology를 물리적으로 구현한다. 분기점 위치와 stub, receiver 순서, reference-plane continuity, layer transition은 길이 matching보다 먼저 신호 경계를 정할 수 있다.",
    ),
    formula: formulaBlock({
      body: "1차 결합 모델에서 유도전압 v_ind≈M·di/dt, 커패시티브 주입전류 i_c≈C_m·dv/dt이며 loop flux는 Φ=∫B·da다.",
      expression: "v_ind≈M·di/dt,  i_c≈C_m·dv/dt,  Φ=∫_A B·da",
      label: "배치가 바꾸는 상호결합과 루프 자속",
      conditions: [
        "M과 C_m을 상수로 쓰는 식은 구조가 선형이고 관심 대역에서 lumped mutual model로 표현 가능한 작은 결합 근사다.",
        "실제 coupling은 reference path, victim termination, parallel length와 주파수에 의존하므로 2D/3D solver 또는 측정으로 확인한다.",
        "열·절연·조립 제약은 전자기 루프 최소화와 독립이지 않으며 해당 제품 표준·부품 데이터시트·fabricator assembly rule을 동시에 만족한다.",
      ],
      notes: [
        "M 단위 H, C_m 단위 F, di/dt 단위 A/s, dv/dt 단위 V/s, Φ 단위 Wb다.",
        "루프 면적을 줄이면 흔히 M과 방사가 줄지만 구조·거리·orientation을 포함한 정량값은 universal spacing rule로 결정할 수 없다.",
      ],
    }),
    pcb: pcbBlock(
      "배치 리뷰에서는 부품 간 ratsnest보다 핵심 전류·에너지 루프, 장벽과 관측 접근점을 먼저 그린다.",
      [
        "커넥터에서 protection–common-mode/filter–receiver 순서를 지켜 외부 disturbance가 보호 경계를 우회하지 않게 한다.",
        "switching power의 input hot loop, switch node와 gate loop를 작게 하고 sensitive feedback/sense를 장 밖에서 Kelvin routing한다.",
        "BGA escape와 differential fanout은 pair symmetry, reference-via transition, coupled/uncoupled delay를 함께 budget한다.",
        "열 확산 copper·airflow·heatsink, pick-and-place courtyard, probe·rework 접근과 polarity visibility를 electrical placement와 함께 검토한다.",
      ],
    ),
    measure: measurementBlock(
      "placement의 품질은 layout review에서 예측한 loop와 실제 near-field·파형 변화가 같은 위치를 가리키는지 확인해 검증한다.",
      {
        connection: "연결: 회로도와 layout 위에 source–forward–return loop를 표시하고, 동작 보드에서는 작은 H/E near-field probe와 저인덕턴스 전압 probe를 동일 좌표계로 배치한다.",
        settings: "설정: 대표 worst-case slew·load mode를 재현하고 probe 높이·방향·대역폭을 고정해 A/B placement 또는 population option을 비교한다.",
        observation: "관찰: hot-loop 주변 장 상대값, victim noise, overshoot, clock/data margin과 열화상 peak가 예측한 coupling path를 따르는지 기록한다.",
        uncertainty: "오차: near-field probe는 절대 방사 인증값이 아니며 probe orientation·높이, cable routing, board mode와 population 공차가 결과를 바꾼다.",
      },
    ),
    failure: failureBlock(
      "기능 블록을 선으로 나누고 ground plane까지 잘라 버리면 signal return이 slot을 우회해 loop·공통모드와 crosstalk가 오히려 커질 수 있다.",
      [
        "decoupling capacitor의 몸체 거리만 재고 pin–pad–via–plane 전체 루프를 보지 않는다.",
        "길이 matching 숫자에 집중해 분기 topology와 receiver 순서, uncoupled fanout을 놓친다.",
        "switch node copper를 열과 전류 때문에 무조건 넓혀 E-field coupling 면적을 키운다.",
        "service probe와 rework tool 접근을 생략해 양산 고장 격리 때 긴 임시 wire를 추가한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "배치를 기능도와 전류·에너지 루프의 교집합으로 설명한다.",
      {
        concept: "기능 partitioning이 solid ground reference와 양립할 수 있는 이유와 ground split이 해로운 사례를 설명하라.",
        calculation: "C_m=0.3 pF인 인접 노드에서 1 V/ns edge가 만들 수 있는 순간 주입전류를 구하고 victim impedance와 연결하라.",
        judgment: "length match는 만족하지만 한 선만 BGA fanout에서 reference slot을 지날 때 길이, return path, pair coupling 중 무엇을 우선 수정할지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "dft-manufacturing",
    title: "제조·조립·테스트를 위한 설계",
    summary: "DFM·DFA·DFT를 공정 능력, 검사 접근성과 수명주기 데이터의 계약으로 다룬다.",
    duration: 38,
    tags: ["DFM", "DFA", "DFT", "제조도면"],
    learningObjectives: [
      "DFM·DFA·DFT가 각각 fabrication, assembly, test risk를 줄이는 방법을 구분한다.",
      "land pattern, solder mask/paste, annular ring과 공차 stack이 수율에 주는 영향을 설명한다.",
      "clearance와 creepage를 구분하고 전압·오염·고도·재료·적용 표준에 조건부로 적용한다.",
      "test point를 관측가능성·제어가능성과 fixture 수명 관점에서 설계한다.",
      "fabrication/assembly data package, coupon과 acceptance criteria를 revision-controlled 산출물로 구성한다.",
    ],
    sources: [IPC_DESIGN_STANDARDS, IPC_REVISION_RESOURCES, IPC_BOARD_DESIGN],
    safety: [
      "고전압 test point와 pogo fixture는 노출 도체 접근을 차단하고 interlock·방전·current limit를 적용한다. powered board에 손 프로브를 대기 전에 에너지와 보호접지를 확인한다.",
    ],
    question: narrative(
      "전기적으로 동작하는 prototype이 양산 수율·검사·정비에서 실패하는 이유는 무엇일까?",
      "명목 형상이 맞아도 etch, drill, mask registration, paste print, placement와 reflow는 분포를 가지며 검사 장비도 접근·기준·fixture 한계가 있기 때문이다.",
    ),
    answer: narrative(
      "DFM은 보드 제조, DFA는 조립, DFT는 결함 검출·격리 가능성을 설계 초기에 반영한다. 세 영역은 schematic/ERC/DRC 통과만으로 보장되지 않는다.",
      "규칙값은 보편 숫자가 아니다. 적용 제품 표준의 최신 revision, laminate·환경·전압과 선택 fabricator/assembler의 capability를 기준으로 fabrication notes와 acceptance를 합의한다.",
    ),
    intuition: narrative(
      "공정은 한 점을 정확히 복사하는 프린터가 아니라 평균과 분산을 가진 시스템이다. 설계 여유가 분산보다 작으면 prototype 한 장은 성공해도 lot 수율이 흔들린다.",
      "test point는 회로에 남긴 관측 창이다. 신호가 존재해도 fixture가 닿지 못하거나 reference가 멀면 측정 가능 정보가 줄어든다.",
    ),
    principle: narrative(
      "land pattern과 paste aperture는 젖음·solder volume·tombstone·void risk를, mask web과 registration은 bridge와 copper exposure를 바꾼다. annular ring은 finished hole·drill wander·pad 크기의 공차 관계다.",
      "clearance는 공기를 가로지르는 최단 거리, creepage는 절연체 표면을 따르는 거리다. 필요한 값은 working/transient voltage, pollution degree, material group, altitude, coating와 적용 safety standard에 따라 달라진다.",
    ),
    formula: formulaBlock({
      body: "독립 공차의 1σ 통계 근사는 σ_total=√(Σσ_i²), 보수적 worst-case 경계는 T_WC=Σ|T_i|로 계산한다.",
      expression: "σ_total=√(Σσ_i²),  T_WC=Σ|T_i|",
      label: "독립 정규 공차의 RSS와 worst-case 합",
      conditions: [
        "RSS는 각 오차가 대략 독립이고 중심이 관리된 통계 분포이며 허용 failure probability가 정의될 때만 쓴다.",
        "안전 절연, minimum annular ring처럼 한계 침범이 허용되지 않는 항목은 적용 표준과 supplier capability에 따라 worst-case 또는 지정 최소값을 사용한다.",
        "치수·공정 capability와 clearance/creepage 값은 현재 적용되는 IPC·안전 표준 revision 및 fabricator/assembler 문서에서 확인하며 여기서 규범 표를 대신하지 않는다.",
      ],
      notes: [
        "σ와 T는 해당 치수와 같은 단위(보통 mm 또는 µm)이며 서로 다른 기준 datum의 공차는 먼저 좌표계를 통일한다.",
        "공정이 비정규·편향·상관되어 있으면 단순 RSS가 실제 tail risk를 과소평가하므로 capability data와 first-article 측정을 사용한다.",
      ],
    }),
    pcb: pcbBlock(
      "제조 가능성은 CAD rule set, drawing note, output data와 공급업체 capability가 같은 revision을 가리킬 때 비로소 검증된다.",
      [
        "component manufacturer 권장 land pattern을 시작점으로 density level, assembly process, courtyard·polarity·pin-1와 inspection access를 조정한다.",
        "finished hole, drill size, plating, annular ring, mask/paste definition과 via fill/cap 요구를 fabrication drawing에 모호하지 않게 표기한다.",
        "clearance/creepage는 회로 net class에 working/transient voltage와 환경 조건을 연결해 적용 표준으로 계산하고 임의의 한 숫자를 재사용하지 않는다.",
        "Gerber/ODB++/IPC-2581, NC drill, stackup, netlist, BOM, centroid, assembly drawing, test/coupon acceptance를 revision 및 readme와 함께 독립 viewer로 검토한다.",
      ],
    ),
    measure: measurementBlock(
      "DFT 검증은 설계 파일 검토에서 끝나지 않고 first article과 fixture에서 접촉·관측·판정 repeatability를 확인한다.",
      {
        connection: "연결: unpowered netlist test와 powered functional test를 구분하고, pogo fixture의 signal과 가까운 return pin을 배치해 보호·current limit를 거쳐 DUT에 연결한다.",
        settings: "설정: test point pad/spacing, probe force·travel·life와 board support를 fixture 사양에 맞추고 판정 limit·settling·guard time을 revision-controlled test program에 둔다.",
        observation: "관찰: first article의 paste/placement/X-ray/AOI 결과, open/short coverage, 접촉저항·false fail와 핵심 rail/interface margin을 serial/lot별로 기록한다.",
        uncertainty: "오차: probe wear·오염, fixture flex, datum tolerance, temperature, instrument calibration과 golden-unit drift를 측정시스템 분석에 포함한다.",
      },
    ),
    failure: failureBlock(
      "DRC 통과를 제조 승인으로 해석하거나 과거 IPC 숫자를 문맥 없이 복사하면 공급업체 capability와 최신 제품 요구가 어긋난다.",
      [
        "paywalled IPC 표의 일부 숫자만 2차 자료에서 옮겨 적용 범위·revision·class를 잃는다.",
        "solder mask expansion과 paste aperture를 같은 규칙으로 취급해 bridge·insufficient solder를 만든다.",
        "test point를 신호에만 두고 가까운 return·force/sense·isolation control을 제공하지 않는다.",
        "EDA native 파일만 넘기고 drill/stackup/BOM/centroid의 revision 불일치를 independent viewer에서 확인하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "설계를 공정·조립·검사 데이터와 acceptance의 닫힌 계약으로 만든다.",
      {
        concept: "clearance와 creepage가 각각 어떤 경로이며 왜 하나의 보편 mm 값으로 정할 수 없는지 설명하라.",
        calculation: "세 독립 치수의 1σ가 25, 30, 20 µm일 때 RSS σ와 worst-case 합을 구하고 safety boundary에 어느 쪽을 쓸지 논증하라.",
        judgment: "DRC는 통과하지만 fabricator가 annular ring 부족을 경고했을 때 pad, drill, finished hole, registration과 표준 요구를 어떤 순서로 확인할지 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "smt-process-control",
    title: "SMT 공정과 품질 관리",
    summary: "Bare PCB와 부품을 paste·placement·reflow·inspection evidence로 PCBA에 연결한다.",
    duration: 42,
    tags: ["SMT", "SPI", "AOI", "reflow", "PCBA"],
    diagram: "assets/diagrams/smt-process.svg",
    learningObjectives: [
      "입고 관리에서 controlled rework까지 SMT line의 순서와 공정별 evidence를 설명한다.",
      "stencil·solder paste·aperture와 SPI 측정값이 인쇄 품질에 주는 영향을 구분한다.",
      "centroid·rotation·polarity·fiducial과 first-article placement를 검증한다.",
      "paste·부품·Bare PCB·oven에 종속된 board-specific reflow profile을 판단한다.",
      "SPI·AOI·X-ray·전기/기능 시험의 보완적 coverage와 lot/revision traceability를 설계한다.",
    ],
    sources: [IPC_DOCUMENT_REVISIONS, IPC_ASSEMBLY_J_RELEASE, IPC_DESIGN_STANDARDS],
    safety: [
      "reflow oven·hot plate·soldering iron과 방금 나온 PCBA는 화상 위험이 있고 flux·cleaner는 흄과 인화 위험이 있으므로 승인된 배기·PPE·화학물질 절차와 냉각 시간을 적용한다.",
    ],
    question: narrative(
      "Bare PCB와 정상 부품을 사용했는데도 SMT lot에서 open·bridge·극성 불량과 간헐 기능 불량이 함께 나타나는 이유는 무엇일까?",
      "paste 인쇄, placement, thermal process와 검사 measurement가 각각 분포와 기준을 가지며, release data와 feedback loop가 끊기면 서로 다른 결함 원인이 같은 최종 불량으로 보이기 때문이다.",
    ),
    answer: narrative(
      "incoming Bare PCB·component control → solder paste printing → SPI → pick-and-place → reflow → AOI → 필요 근거가 있는 X-ray → electrical/functional test → controlled rework 순서로 공정과 evidence를 연결한다.",
      "각 검사는 합격 도장만 찍는 단계가 아니라 직전 공정의 평균·분산·drift를 되돌리는 feedback이며, PCBA 판정은 released assembly data와 lot traceability에 묶인다.",
    ),
    intuition: narrative(
      "SMT line은 부품을 붙이는 한 대의 기계가 아니라 paste 양, 좌표, 열 이력과 검사 판단이 이어지는 확률적 시스템이다. 끝에서 불량만 세면 어느 공정을 조정해야 하는지 알 수 없다.",
      "Bare PCB는 부품이 없는 제작 완료 기판이고 PCBA는 부품 실장·납땜과 필요한 시험이 연결된 조립체다. fabrication data와 assembly data의 revision이 다르면 정상 공정도 틀린 제품을 정확히 만들 수 있다.",
    ),
    principle: narrative(
      "조립 입력은 BOM, approved substitutions, centroid X/Y·rotation·side, assembly drawing, paste layer, polarity/pin-1, fiducials와 inspection criteria다. first article에서 이 데이터를 실제 package marking·land pattern·좌표 원점과 대조한다.",
      "insufficient solder는 약한 joint·open, excess solder는 bridging을 만들 수 있다. pad의 젖음·thermal imbalance는 tombstone·skew, 오염·산화·profile 부적합은 open·head-in-pillow, 큰 hidden joint의 gas와 paste 상태는 void 위험을 바꾼다. polarity/orientation error는 좌표보다 library와 drawing 계약의 문제일 수 있다.",
      "SPI·AOI·X-ray는 각각 paste, 보이는 배치·접합, hidden joint 구조라는 다른 detection coverage를 가지며 어느 하나도 root cause·전기 기능·lifetime reliability를 독립적으로 보장하지 않는다. 기능시험도 관측된 동작 조건 밖의 수명을 증명하지 않는다.",
    ),
    formula: formulaBlock({
      body: "안정된 공정의 양쪽 specification 대비 capability는 평균 μ와 표준편차 σ로 Cpk를 조건부 계산한다.",
      expression: "Cpk = min((USL−μ)/(3σ), (μ−LSL)/(3σ))",
      label: "양측 규격에 대한 공정능력지수",
      conditions: [
        "공정이 관리상태로 안정되어 있고 subgroup와 시간 순서에서 special cause와 drift가 제거되지 않은 채 섞이지 않는다.",
        "데이터가 대략 정규이며 표본이 독립적이고 평균·σ를 추정하기에 충분하다. 비정규·자기상관 공정은 적합한 capability 방법을 사용한다.",
        "SPI 높이·면적·체적 등의 measurement system이 분해능·반복성·재현성 측면에서 공정 변동을 구분할 수 있다.",
        "USL·LSL은 고객·제품·공정별 승인 기준이며 보편 stencil·paste·acceptability 숫자로 재사용하지 않는다.",
      ],
      notes: [
        "Cpk는 무차원이고 μ·σ·USL·LSL은 같은 물리량과 단위를 사용한다. 한쪽 specification만 있으면 해당 방향의 capability만 계산한다.",
        "높은 Cpk도 잘못된 측정 기준, 섞인 package family 또는 전기 기능과 무관한 proxy를 보완하지 못한다.",
      ],
    }),
    pcb: pcbBlock(
      "SMT capability는 land pattern 하나가 아니라 paste release, 열 균형, 배치·검사 접근과 panel support를 함께 설계한 결과다.",
      [
        "component land pattern과 solder mask·paste aperture를 package, solder volume, stencil process와 inspection capability에 맞춘다.",
        "큰 copper·thermal via·plane connection이 양쪽 pad의 thermal mass를 다르게 만들어 tombstone이나 젖음 차이를 키우는지 검토한다.",
        "courtyard, nozzle 접근, component height와 rework/inspection access를 확보하고 polarity·pin-1 표시를 assembly drawing과 일치시킨다.",
        "global/local fiducial, panel rail·tooling hole·support 위치를 정해 placement datum, stencil registration과 board sag를 통제한다.",
      ],
    ),
    measure: measurementBlock(
      "first article은 released data에서 paste·placement·thermal profile·검사·기능 evidence까지 같은 board serial과 lot로 묶어 비교한다.",
      {
        connection: "연결: Bare PCB lot, paste lot, stencil revision, feeder/component lot와 PCBA serial을 traveler에 연결하고 profile thermocouple은 실제 package·pad·thermal mass를 대표하는 위치에 승인 방법으로 부착한다.",
        settings: "설정: SPI recipe·centroid·rotation·AOI library·X-ray view·oven recipe와 electrical/functional test program이 같은 BOM·assembly drawing·paste data revision을 가리키게 한다.",
        observation: "관찰: first-article paste 높이·면적·체적, placement offset·polarity, board-specific thermal profile, AOI/X-ray indication과 electrical/functional acceptance를 공정 순서대로 기록한다.",
        uncertainty: "오차: SPI/AOI calibration, library threshold, X-ray projection·occlusion, thermocouple attachment, board loading, sampling bias와 false call/escape를 measurement system과 판정 uncertainty에 포함한다.",
      },
    ),
    failure: failureBlock(
      "최종 AOI 불량률만 관리하면 upstream drift와 검사 recipe 변화가 섞여 공정 원인이 보이지 않는다.",
      [
        "paste volume 부족을 placement pressure나 rework로 숨겨 open과 head-in-pillow의 원인을 남긴다.",
        "centroid rotation convention·board side·origin을 확인하지 않아 polarity/orientation error가 반복된다.",
        "다른 board·paste·package에서 얻은 reflow recipe를 profile 확인 없이 복사해 void·젖음·부품 열손상을 만든다.",
        "AOI가 보지 못하는 BGA hidden joint를 합격으로 간주하거나 X-ray indication만으로 전기 기능과 root cause를 단정한다.",
        "승인되지 않은 rework가 pad·intermetallic·열 이력을 바꾸지만 횟수·operator·결과를 serial에 남기지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "공정별 입력·측정·판정·feedback을 하나의 traceable PCBA evidence chain으로 만든다.",
      {
        concept: "SPI·AOI·X-ray·electrical/functional test가 각각 무엇을 직접 보고 무엇을 보장하지 못하는지 설명하라.",
        calculation: "paste volume의 LSL=0.80, USL=1.20, μ=0.95, σ=0.04일 때 Cpk를 계산하고 평균 이동과 분산 중 먼저 확인할 항목을 판단하라.",
        judgment: "BGA에서 X-ray void indication과 간헐 open이 함께 보일 때 paste·placement·profile·land pattern·test evidence를 어떤 순서로 분리할지 정하라.",
      },
    ),
  }),
];

export const part07 = part(
  7,
  "pcb",
  "PCB 구조와 설계",
  "회로도를 제조 가능한 장 구조로 바꾼다",
  lessons,
  "lime",
);

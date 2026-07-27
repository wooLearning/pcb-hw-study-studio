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

const MIT_EM = {
  title: "MIT OCW 6.013 Electromagnetics and Applications — Open Textbook",
  url: "https://ocw.mit.edu/courses/6-013-electromagnetics-and-applications-spring-2009/d3be4ea78b036a6362230fb41780cf54_MIT6_013S09_notes.pdf",
  kind: "university-open-textbook",
};
const MIT_EM_COURSE = {
  title: "MIT OCW 6.013 Electromagnetics and Applications",
  url: "https://ocw.mit.edu/courses/6-013-electromagnetics-and-applications-spring-2009/",
  kind: "university-open-course",
};
const ADI_HIGH_SPEED = {
  title: "Analog Devices High-Speed System Applications — Section 4: Grounding and Board Layout",
  url: "https://www.analog.com/media/en/training-seminars/design-handbooks/High-Speed-System-Applications/Section4.pdf",
  kind: "manufacturer-design-handbook",
};

function appendLab(lesson, lab) {
  return {
    ...lesson,
    blocks: lesson.blocks.map((block) => block.type === "principle"
      ? {
          ...block,
          segments: [
            ...(block.segments ?? [{ kind: "paragraph", text: block.body }]),
            lab,
          ],
        }
      : block),
  };
}

const lessons = [
  conceptLesson({
    id: "electric-field",
    title: "전기장·전속밀도와 전위",
    summary: "전압을 공간의 장과 경계값으로 확장해 정전용량·결합·절연을 이해한다.",
    duration: 38,
    tags: ["전기장", "전위", "Gauss법칙"],
    diagram: "assets/diagrams/field-energy.svg",
    learningObjectives: [
      "E와 D를 힘·전하·물질 관계와 단위까지 포함해 정의한다.",
      "전기력선과 Gaussian surface로 전하가 만드는 장의 방향과 flux를 설명한다.",
      "Gauss 법칙의 적분형과 미분형을 대칭성과 국소 전하밀도에 연결한다.",
      "정전기에서 전위차와 E=−∇V를 사용하고 시간변화 장에서의 한계를 구분한다.",
      "도체–유전체 경계조건을 PCB의 기생 C·절연 스트레스·측정 가능량에 적용한다.",
    ],
    sources: [MIT_EM, MIT_EM_COURSE],
    safety: [
      "고전압 전기장·절연 시험은 승인된 장비, 방전봉, interlock와 접근거리 절차를 사용한다. 전원을 끈 뒤에도 커패시터 잔류전압을 직접 확인한다.",
    ],
    question: narrative(
      "회로도에 5 V라고 적힌 두 노드 사이의 실제 공간에는 무엇이 존재하며, 주변 구리와 유전체는 왜 영향을 받을까?",
      "전압차는 공간 전기장과 분리해 존재하는 숫자가 아니다. 도체 표면전하가 경계조건을 만들고 그 사이 유전체에 전기장과 에너지가 분포한다.",
    ),
    answer: narrative(
      "전기장 E는 단위 양전하에 작용하는 힘이고 전속밀도 D는 물질의 분극을 포함해 자유전하와 연결하는 장이다. 선형 등방 유전체에서는 D=εE다.",
      "정전기에서 두 점의 전위차는 E의 선적분으로 정의되고 경로와 무관하지만, 시간변화 자기선속이 있는 일반 상황에서는 ∮E·dl가 0이 아니므로 전역 스칼라 전위 하나만으로 E 전체를 표현할 수 없다.",
    ),
    intuition: narrative(
      "전기력선은 양전하에서 나와 음전하 또는 무한대로 향하고, 선의 접선이 E 방향을 나타낸다. 선이 빽빽한 곳은 장이 강하다는 학습 그림이지 실제 실선이 공간에 놓인 것은 아니다.",
      "도체 표면은 장의 종착 경계를 만들고 유전율이 큰 물질은 같은 자유전하에서 D와 E의 관계를 바꾼다. 모서리와 작은 간격에 등전위면이 몰리면 E가 집중된다.",
    ),
    principle: narrative(
      "Gauss 법칙 적분형 ∮_S D·da=Q_free,enclosed는 닫힌 면을 지나는 flux를 내부 자유전하와 연결한다. 발산정리를 쓰면 국소형 ∇·D=ρ_free가 된다. 대칭이 충분할 때 적분형은 E를 빠르게 계산하지만 임의 PCB 형상에서는 경계값 문제가 된다.",
      "정전평형 완전도체 내부 E=0이고 표면은 등전위다. 경계에서 접선 E의 연속성과 법선 D의 도약 n·(D₂−D₁)=ρ_s,free를 적용한다. 서로 다른 유전체를 지나는 장은 ε와 자유 표면전하 조건에 따라 방향과 크기가 바뀐다.",
    ),
    formula: formulaBlock({
      body: "E=F/q, D=εE이고 Gauss 법칙은 ∮D·da=Q_free, 정전기 전위차는 V_b−V_a=−∫_a^b E·dl로 쓴다.",
      expression: "∮_S D·da=Q_free,  ∇·D=ρ_free,  V_b−V_a=−∫_a^b E·dl",
      label: "전기장 Gauss 법칙과 정전기 전위차",
      conditions: [
        "D=εE는 선형·등방·균질에 가까운 매질의 국소 관계이며 비선형·이방성·분산 물질에서는 텐서·주파수 의존성을 고려한다.",
        "전위차의 경로 독립성과 E=−∇V는 ∂B/∂t=0인 electrostatic 또는 해당 유도 성분을 분리한 조건에서 성립한다.",
        "평행판 C≈εA/d는 판 크기에 비해 간격이 작고 가장자리 fringing과 도체 두께를 무시할 수 있을 때의 근사다.",
      ],
      notes: [
        "E 단위 V/m=N/C, D 단위 C/m², ε 단위 F/m, ρ 단위 C/m³다.",
        "전기장 에너지 밀도 u_E=½E·D는 선형 nondispersive 매질의 준정적 에너지 해석에 사용한다.",
      ],
    }),
    pcb: pcbBlock(
      "PCB의 모든 인접 도체 쌍은 전기장으로 결합하며 면적·간격·유전체와 경계 형상이 기생 C와 전계 집중을 정한다.",
      [
        "고임피던스 감지 노드는 공격 신호와 겹치는 면적을 줄이고 연속 기준면·guard로 경계를 제어한다.",
        "고전압 구리의 clearance·creepage와 모서리 곡률을 실제 전압·오염·고도·재료 조건에 맞춘다.",
        "차동쌍과 기준면의 stackup은 목표 C와 Z₀뿐 아니라 솔더마스크·수지·공극의 유전율까지 포함해 해석한다.",
        "패드·비아·커넥터가 만든 fringe field를 lumped C로 근사할 수 있는 주파수와 구조 크기 범위를 표시한다.",
      ],
    ),
    measure: measurementBlock(
      "E 자체를 한 점에서 완벽히 읽기보다 구조의 C, 결합 전류와 전위를 경계가 정의된 계측으로 간접 확인한다.",
      {
        connection: "연결: 알려진 소스저항으로 공격 노드를 구동하고 피해 노드를 고임피던스 저용량 probe로 인접 귀환에 연결하거나, 보정된 fixture로 두 도체의 C/S-parameter를 측정한다.",
        settings: "설정: 작은신호 주파수·진폭을 유전체의 선형 범위에 두고 open/short 보정면을 DUT 가까이 옮기며 시간영역에서는 dv/dt를 단계적으로 바꾼다.",
        observation: "관찰: 결합 전류 i≈C_m dv/dt, 피해 노드 과도전압, 추정 C와 위치별 E-field probe 상대값을 구조 변화 전후로 기록한다.",
        uncertainty: "오차: probe 자체 C, fixture fringe field, 유전율·두께 공차, 습도·오염과 근처 손·케이블이 경계조건을 바꾸는 영향을 기록한다.",
      },
    ),
    failure: failureBlock(
      "전압을 구리 안에만 있는 양으로 생각하면 인접 도체의 변위전류, 절연 스트레스와 측정 프로브의 장 교란을 설명하지 못한다.",
      [
        "정전기 전위식을 시간변화 자기장이 큰 루프에 그대로 적용해 유도 전기장을 생략한다.",
        "Gauss 면의 대칭이 없는 PCB 형상에서 flux 법칙만으로 E가 균일하다고 가정한다.",
        "field line 시각화를 정량 field solver 결과로 오해하고 재료·경계·mesh 조건 없이 절대값을 읽는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "정의–장선–법칙–경계–PCB–측정의 순서로 전기장을 설명한다.",
      {
        concept: "E와 D가 각각 힘과 자유전하·물질 관계에서 어떤 역할을 하는지 설명하라.",
        calculation: "fringing을 무시한 A=100 mm², d=0.2 mm, ε_r=4 평행판 C를 계산하라.",
        judgment: "두 고임피던스 trace 사이 결합이 문제일 때 간격, 겹침 길이, 기준면 중 무엇을 바꿀지 E 경계와 C 관점에서 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "magnetic-field",
    title: "전류와 자기장",
    summary: "H·B, Ampère–Maxwell 법칙과 경계조건으로 루프 인덕턴스와 근접 결합을 이해한다.",
    duration: 38,
    tags: ["자기장", "Ampère법칙", "인덕턴스"],
    learningObjectives: [
      "H와 B를 전류원·물질 반응·힘의 관점에서 정의하고 단위를 구분한다.",
      "오른손 법칙으로 직선 전류와 전류 루프의 자기장 방향을 그린다.",
      "Ampère–Maxwell 법칙의 적분형과 미분형을 전류 연속성에 연결한다.",
      "B 법선과 H 접선 경계조건을 PCB 도체·자성재료 경계에 적용한다.",
      "근접 H-field 측정으로 전류 루프 위치를 찾되 정량 한계를 설명한다.",
    ],
    sources: [MIT_EM, MIT_EM_COURSE],
    safety: [
      "근접장 프로브로 전력회로를 스캔할 때 노출 고전압과 회전체·뜨거운 자성부품에 접촉하지 않도록 절연 거리와 fixture를 확보한다.",
    ],
    question: narrative(
      "왜 ‘트레이스 한 가닥의 인덕턴스’보다 ‘나가는 전류와 돌아오는 전류가 이루는 루프 인덕턴스’라고 말하는 편이 물리적으로 정확할까?",
      "자기장은 닫힌 전류 경로와 연결되고 저장 자속은 나가는 경로와 귀환 경로의 상대 기하에 의해 정해진다.",
    ),
    answer: narrative(
      "H는 자유전류가 만드는 자화력, B는 물질 자화까지 포함한 자기 flux density다. 선형 등방 매질에서 B=μH이며 힘·유도와 직접 연결되는 양은 B다.",
      "전류 경로가 가까이 붙으면 멀리서 두 장이 상쇄되고 저장되는 자기장 부피가 줄어 루프 L과 방사 결합이 작아진다.",
    ),
    intuition: narrative(
      "긴 직선 도선의 conventional current 방향으로 오른손 엄지를 두면 감긴 손가락이 H와 B의 순환 방향이다. 나가는 전류와 가까운 귀환 전류는 반대 방향 장을 만들어 바깥쪽 장을 줄인다.",
      "자기력선은 닫힌 곡선이며 시작점이나 끝점이 없다. B의 선이 항상 닫힌다는 그림은 ∇·B=0, 즉 자기 단극이 관찰되지 않는다는 법칙과 연결된다.",
    ),
    principle: narrative(
      "Ampère–Maxwell 적분형 ∮H·dl=I_free,enclosed+d/dt∫D·da는 선택한 면을 지나는 전도전류와 변위전류를 함께 센다. 국소형은 ∇×H=J_free+∂D/∂t다.",
      "경계에서 B의 법선 성분은 연속이고 n·(B₂−B₁)=0이다. 표면 자유전류 K_free가 있으면 n×(H₂−H₁)=K_free로 H 접선 성분이 도약한다. 고주파 도체 표면전류는 바로 이 경계와 skin effect에 의해 분포한다.",
    ),
    formula: formulaBlock({
      body: "Ampère–Maxwell 법칙은 ∮H·dl=I_free+d/dt∫D·da, ∇×H=J_free+∂D/∂t이고 선형 매질에서 B=μH다.",
      expression: "∮_C H·dl=I_free+∂/∂t∫_S D·da,  ∇×H=J_free+∂D/∂t",
      label: "Ampère–Maxwell 법칙의 적분형과 미분형",
      conditions: [
        "폐곡선 C의 진행방향과 면 S의 법선은 오른손 규칙으로 일관되게 정하고 모든 관통 전류의 부호를 그 법선에 맞춘다.",
        "B=μH는 선형·등방·비분산 근사이며 강자성체의 포화·히스테리시스·주파수 손실에는 B–H 곡선과 복소 μ를 사용한다.",
        "긴 직선 도선 H=I/(2πr)는 도선 길이가 r보다 충분히 길고 다른 전류·경계의 영향이 작은 원통대칭 근사다.",
      ],
      notes: [
        "H 단위 A/m, B 단위 T=Wb/m², μ 단위 H/m, K 단위 A/m다.",
        "인덕턴스 L=λ/I는 정한 전체 전류 루프와 flux linkage λ에 대한 값이며 귀환 경로를 바꾸면 같은 신호 trace의 L도 바뀐다.",
      ],
    }),
    pcb: pcbBlock(
      "고주파 인덕턴스와 H-field를 줄이는 가장 직접적인 방법은 신호·전력 전류와 귀환의 공간 간격 및 loop 면적을 줄이는 것이다.",
      [
        "신호 trace 아래 연속 기준면을 두어 고주파 귀환을 가까이 만들고 slot·plane edge를 피한다.",
        "전원–GND 비아, switch–diode–input capacitor의 commutation loop를 붙여 partial inductance 합을 줄인다.",
        "공통 impedance를 공유하는 high-current 귀환과 민감 기준을 분리하고 한 점이 아니라 실제 주파수별 경로를 검토한다.",
        "inductor·transformer의 air gap fringe field와 winding orientation을 고임피던스·센서 회로에서 멀리 둔다.",
      ],
    ),
    measure: measurementBlock(
      "H-field probe는 절대 자속밀도보다 위치·방향·주파수에 따른 상대 hot spot을 찾는 데 특히 유용하다.",
      {
        connection: "연결: 작은 shielded loop probe를 spectrum analyzer 또는 50 Ω 수신기에 연결하고 DUT 위에서 일정 높이·방향으로 비접촉 스캔한다.",
        settings: "설정: 예상 switching harmonic 대역, RBW/VBW와 preamp를 일정하게 두고 overload 없이 reference trace를 저장한다.",
        observation: "관찰: loop 방향을 90° 돌려 성분을 비교하고 trace–return 간격, 비아·slot·inductor 주변의 상대 레벨과 harmonic 주파수를 지도화한다.",
        uncertainty: "오차: probe factor·높이·각도, 케이블 common-mode, analyzer 대역과 probe가 장을 교란하는 영향을 기록하며 보정 없이는 절대 H로 단정하지 않는다.",
      },
    ),
    failure: failureBlock(
      "GND 구리를 넓히는 것만으로 모든 고주파 L을 줄였다고 판단하면 신호와 귀환 사이 loop 기하와 표면전류 분포를 놓친다.",
      [
        "오른손 방향을 전자 이동 방향과 conventional current 방향 사이에서 바꿔 장 극성을 반대로 그린다.",
        "Ampère 경로에 포함된 변위전류를 빼서 커패시터 틈에서 전류 연속성이 깨진다고 설명한다.",
        "근접 H probe의 한 위치 절대값을 보정·높이·방향 없이 방사 규격으로 직접 환산한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "H/B 정의에서 출발해 장선, 법칙, 경계와 PCB 루프를 측정으로 연결한다.",
      {
        concept: "H와 B의 차이, 그리고 전류 루프의 귀환 경로가 L을 바꾸는 이유를 설명하라.",
        calculation: "다른 경계가 없는 긴 직선 도선에서 I=1 A, r=5 mm일 때 H를 구하라.",
        judgment: "H-field hot spot이 connector return pin에서 강할 때 trace 폭과 signal–return pin 배치 중 무엇을 먼저 바꿀지 판단하라.",
      },
    ),
  }),
  conceptLesson({
    id: "induction-displacement",
    title: "시간변화 장, 유도와 변위전류",
    summary: "Faraday와 Ampère–Maxwell 법칙으로 L·C·근접 결합의 연속성을 이해한다.",
    duration: 40,
    tags: ["Faraday법칙", "변위전류", "전자유도"],
    learningObjectives: [
      "Faraday 법칙의 폐곡선 방향·면 법선과 Lenz 부호를 일관되게 정한다.",
      "적분형과 미분형 Faraday 법칙을 유도 전기장의 회전과 연결한다.",
      "변위전류 항이 커패시터 틈에서 전류 연속성을 보존하는 이유를 설명한다.",
      "시간변화 E·B의 경계조건을 capacitive·inductive PCB 결합에 적용한다.",
      "dv/dt와 di/dt를 독립적으로 바꿔 지배 결합을 실측으로 판별한다.",
    ],
    sources: [MIT_EM, MIT_EM_COURSE],
    safety: [
      "inductive kick와 고 dv/dt 노드는 프로브 정격을 순간적으로 넘길 수 있다. 전류 제한, clamp와 정격 차동 프로브를 확보한 뒤 측정한다.",
    ],
    question: narrative(
      "커패시터 유전체를 전하가 통과하지 않는데도 직렬 회로 전류가 끊기지 않고, 인덕터 근처의 닫히지 않은 피해 trace에도 펄스가 생기는 이유는 무엇일까?",
      "시간변화 전기장은 변위전류로 자기장을 이어 주고, 시간변화 자기 flux는 공간에 회전하는 전기장을 만든다.",
    ),
    answer: narrative(
      "Faraday 법칙은 변하는 B flux가 폐곡선 둘레에 비보존 전기장을 만든다고 말한다. Ampère–Maxwell 법칙의 ∂D/∂t는 전도전류가 없는 유전체에서도 같은 경계 전류가 계속되게 한다.",
      "이 두 결합은 서로 배타적 잡음 이름이 아니다. 빠른 edge는 dv/dt와 di/dt를 함께 가지므로 실제 PCB에서는 capacitive와 inductive coupling이 동시에 생긴다.",
    ),
    intuition: narrative(
      "Faraday 법칙의 minus 부호는 선택한 양의 loop 방향에서 유도장이 원래 flux 변화를 줄이는 방향임을 뜻한다. 먼저 오른손으로 loop 진행방향과 면 법선을 묶은 뒤 부호를 판정한다.",
      "커패시터 판 사이에는 전자가 건너지 않지만 D가 시간에 따라 변한다. 다른 면을 골라도 전도전류+변위전류의 합이 같아져 H의 circulation이 모순 없이 이어진다.",
    ),
    principle: narrative(
      "Faraday 적분형 ∮_C E·dl=−d/dt∫_S B·da는 폐곡선과 경계가 같은 어떤 면에서도 성립하고 국소형은 ∇×E=−∂B/∂t다. 따라서 시간변화 B가 있으면 E를 전역 스칼라 전위의 gradient만으로 표현할 수 없다.",
      "Ampère–Maxwell 식에 발산을 취하면 ∇·J_free+∂ρ_free/∂t=0의 전하 연속식과 일치한다. 유한한 B와 별도 magnetic surface current가 없는 보통 재료 경계에서는 n×(E₂−E₁)=0으로 접선 E가 연속이고, 표면 자유전류가 있으면 n×(H₂−H₁)=K_free로 접선 H가 도약한다. Faraday 유도는 경계를 가로지르는 무한소 loop보다 실제 유한 loop를 관통하는 시간변화 flux에서 회로 전압으로 드러난다.",
    ),
    formula: formulaBlock({
      body: "Faraday 법칙은 ∮E·dl=−dΦ_B/dt, ∇×E=−∂B/∂t이고 Ampère–Maxwell의 변위전류 밀도는 J_d=∂D/∂t다.",
      expression: "∮_C E·dl=−d/dt∫_S B·da,  ∇×E=−∂B/∂t,  J_d=∂D/∂t",
      label: "Faraday 유도와 변위전류",
      conditions: [
        "C 진행방향과 S 법선은 오른손 규칙으로 일관되게 선택하며 minus 부호는 그 선택에 대한 Lenz 방향을 나타낸다.",
        "고정된 회로 경계를 가정한 식이며 움직이는 도체의 motional emf는 v×B 항을 포함한 Lorentz 힘으로 확장한다.",
        "i_C=C·dv/dt는 C가 일정한 lumped 근사이고 큰 구조·고주파에서는 위치에 따른 D와 전송선 경계를 사용한다.",
      ],
      notes: [
        "자기 flux Φ_B 단위 Wb, emf 단위 V, J_d 단위 A/m²다.",
        "mutual inductance의 v₂=M·di₁/dt 부호는 dot convention과 기준 전류·전압 방향에 따라 정해진다.",
      ],
    }),
    pcb: pcbBlock(
      "빠른 aggressor와 victim 사이의 상호 C·M, source/termination impedance가 결합 펄스의 크기와 극성을 함께 정한다.",
      [
        "평행 배선 길이와 loop 면적을 줄이고 연속 기준면을 가까이 두어 mutual C와 외부 mutual L을 함께 낮춘다.",
        "switch node의 dv/dt 면적을 줄이고 high-impedance victim과 겹치지 않게 배치한다.",
        "transformer·inductor·commutation loop의 di/dt 방향과 victim loop 법선을 직교시키거나 거리를 늘린다.",
        "커패시터·connector의 변위전류가 건널 인접 return via와 reference 구조를 마련한다.",
      ],
    ),
    measure: measurementBlock(
      "한 번에 한 변수를 바꾸어 dv/dt와 di/dt 민감도를 비교하면 지배 결합과 수정 레버를 찾을 수 있다.",
      {
        connection: "연결: aggressor 전압·전류와 victim 전압을 세 채널 또는 반복 측정으로 같은 기준 사건에 맞추고 victim probe loop를 최소화한다.",
        settings: "설정: gate 저항으로 dv/dt·di/dt를 단계 조절하고 부하 또는 loop L을 별도로 바꾸며 대역폭·트리거·probe 위치를 고정한다.",
        observation: "관찰: victim 펄스 극성·peak·폭이 aggressor dv/dt와 di/dt 중 어느 변화에 비례하는지, 거리·기준면 변화 전후를 기록한다.",
        uncertainty: "오차: 두 조절량이 완전히 독립적이지 않은 점, probe 간 crosstalk·deskew, victim termination과 반복 jitter를 기록한다.",
      },
    ),
    failure: failureBlock(
      "모든 근접 결합을 ‘안테나 방사’라고 부르면 C, M, source impedance와 return path 중 어떤 설계변수를 바꿀지 결정할 수 없다.",
      [
        "Faraday loop 방향과 면 법선을 따로 정해 minus 부호를 두 번 또는 전혀 뒤집지 않는다.",
        "커패시터 틈의 전도전류가 0이라는 이유로 전체 회로 전류도 그 지점에서 사라진다고 설명한다.",
        "gate 저항 변경이 dv/dt와 di/dt 모두를 바꿨는데 한 결합 메커니즘만 확정한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "시간변화 장의 두 curl 법칙과 전하 연속성을 PCB 결합 파형에서 찾는다.",
      {
        concept: "변위전류가 없으면 서로 다른 Ampère 면 선택에서 어떤 모순이 생기는지 설명하라.",
        calculation: "상호 인덕턴스 M=5 nH인 victim에 aggressor 전류가 2 ns 동안 1 A 변할 때 1차 유도전압 크기를 구하라.",
        judgment: "victim noise가 dv/dt를 절반으로 했을 때만 거의 절반이 된다면 spacing, shielding, loop reduction 중 우선 수정 방향을 판단하라.",
      },
    ),
  }),
  appendLab(conceptLesson({
    id: "energy-flow",
    title: "포인팅 벡터와 에너지 흐름",
    summary: "E×H로 순간·평균 전력의 공간 흐름과 도체 손실을 이해한다.",
    duration: 38,
    tags: ["포인팅벡터", "에너지보존", "근접장"],
    learningObjectives: [
      "포인팅 벡터 S=E×H의 방향·크기·단위를 정의한다.",
      "E·H 장선의 오른손 관계로 신호 진행방향을 그린다.",
      "Poynting 정리의 미분형과 적분형에서 저장·유출·손실 항을 해석한다.",
      "순간 S와 정현파 시간평균 ⟨S⟩를 구분한다.",
      "PCB 유전체·도체 경계의 에너지 흐름을 전압·전류·S-parameter 측정과 연결한다.",
    ],
    sources: [MIT_EM, MIT_EM_COURSE],
    safety: [
      "E/H 근접장 스캔은 DUT의 절연·온도·회전체와 프로브 정격을 확인하고, 고전력 송신기나 고전압 구조에는 승인된 비접촉 절차를 사용한다.",
    ],
    question: narrative(
      "전력이 구리 안의 전자와 함께 흐른다고만 생각하면 왜 마이크로스트립의 유전체와 기준면이 필수인 이유를 놓칠까?",
      "도체는 경계를 만들고 전하·전류를 지지하지만, 전달 에너지 밀도와 flux는 주로 도체 사이와 주변의 E·H가 함께 존재하는 공간에 놓인다.",
    ),
    answer: narrative(
      "순간 포인팅 벡터 S=E×H는 단위면적당 전자기 전력 flux의 방향과 크기다. 이상 전송선에서는 단면을 적분한 S가 단자 순간전력 vi와 일치한다.",
      "정현파 해석의 시간평균은 복소 phasor로 ⟨S⟩=½Re{E×H*}를 쓰며 순간 S와 구별한다. reactive field에서는 순간 에너지가 앞뒤로 교환되어 평균 전달이 작거나 0일 수 있다.",
    ),
    intuition: narrative(
      "E를 손가락, H를 그에 직각으로 두면 오른손 E×H가 에너지 진행방향을 가리킨다. 장선은 방향을 배우는 모형이며 실제 에너지 밀도는 연속적으로 분포한다.",
      "저항 부하 표면에서는 S가 도체 안으로 향하고 J·E 항으로 열에 전달된다. 완전도체에서는 접선 E가 0이라 내부 손실이 없지만 실제 구리에는 유한 표면저항이 있다.",
    ),
    principle: narrative(
      "S=E×H는 순간 전력 flux이고 정현파 시간평균은 ⟨S⟩=½Re{E×H*}로 구분한다. Poynting 정리 ∂u/∂t+∇·S=−J·E는 장 에너지의 국소 변화, 공간 밖으로 나가는 flux와 물질에 전달되는 전력을 보존하며 부피 적분하면 경계면을 통과한 순 전력과 내부 저장·손실의 균형이 된다.",
      "경계에서 접선 E와 H가 도체·유전체 조건을 따르므로 S도 그 경계를 따라 휘고 손실체로 들어간다. 이 페이지의 3D 화살표는 E×H 방향과 상대 분포를 설명하는 학습 모형이지 정량 field solver나 인증 결과가 아니다.",
    ),
    formula: formulaBlock({
      body: "순간 전력 flux는 S=E×H이고 선형 nondispersive 매질의 u=½(E·D+B·H)에 대해 ∂u/∂t+∇·S=−J·E가 성립한다.",
      expression: "S=E×H,  ∂u/∂t+∇·S=−J·E,  ⟨S⟩=½Re{E×H*}",
      label: "순간·시간평균 포인팅 벡터와 에너지 보존",
      conditions: [
        "S=E×H는 실시간 순간장에 대한 정의이고 phasor 평균식은 같은 주파수의 sinusoidal steady state와 peak-amplitude phasor 관례를 사용한다.",
        "u=½(E·D+B·H)는 선형·nondispersive 매질의 에너지 밀도 근사이며 손실·분산 매질은 주파수 의존 constitutive relation을 포함한다.",
        "단면 ∫S·da=vi 대응은 전송선 모드와 기준 방향이 일관되고 방사·손실·고차 모드가 적절히 포함된 경계에서 해석한다.",
      ],
      notes: [
        "S 단위 W/m², u 단위 J/m³, J·E 단위 W/m³다.",
        "복소 Poynting vector의 실수부는 평균 전달, 허수부는 reactive energy 교환과 관련되지만 관례와 경계를 함께 명시한다.",
      ],
    }),
    pcb: pcbBlock(
      "마이크로스트립과 stripline의 신호 에너지는 신호 구리와 기준면 사이 유전체에 분포하므로 stackup과 return 구조가 전송 경로다.",
      [
        "신호와 기준면 간격·유전율·trace 폭을 함께 제어해 E/H 분포와 Z₀를 결정한다.",
        "reference plane의 slot·edge는 S가 우회하거나 바깥으로 퍼지게 해 discontinuity와 방사 결합을 키운다.",
        "loss tangent와 구리 표면저항·거칠기가 field energy를 열로 바꾸는 주파수 의존 손실을 검토한다.",
        "connector와 via transition에서는 인접 return 구조로 field가 연속적으로 다음 단면에 이어지게 한다.",
      ],
    ),
    measure: measurementBlock(
      "S를 직접 한 장비로 읽기보다 E/H 스캔, 동시 v·i와 S-parameter의 전력 보존을 결합해 간접 검증한다.",
      {
        connection: "연결: 보정된 E/H probe를 일정 높이로 스캔하거나 VNA를 정의한 두 포트에 연결하고, 저주파 단자에서는 전압·전류 채널을 deskew한다.",
        settings: "설정: 동일 대역·RBW·probe 자세와 기준면을 유지하고 VNA calibration plane·port impedance·입력 전력을 기록한다.",
        observation: "관찰: E와 H hot spot의 교차 위치, 진행 방향, |S11|²+|S21|²의 손실 잔차와 vi의 순간·평균 전력을 비교한다.",
        uncertainty: "오차: probe factor·위치, near-field loading, 채널 deskew, VNA calibration·fixture de-embedding과 방사되지 않은 경계 전력을 기록한다.",
      },
    ),
    failure: failureBlock(
      "도체만 신호 경로라고 최적화하고 유전체·기준면을 부차적으로 보면 임피던스, 손실과 EMC를 만드는 에너지 경계를 잃는다.",
      [
        "순간 S와 정현파 평균 ⟨S⟩를 섞어 reactive field의 앞뒤 흐름을 순 전달전력으로 센다.",
        "3D 학습 시각화의 화살표 밀도·길이를 solver의 절대 E/H/S 값으로 읽는다.",
        "단자 vi와 면적분 S를 서로 다른 기준면·시간평균 관례로 비교한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "포인팅 벡터의 방향, 평균과 경계 적분을 실제 PCB 에너지 경로에 적용한다.",
      {
        concept: "마이크로스트립에서 E, H와 S 방향을 서로 직교하게 그려 설명하라.",
        calculation: "균일 단면에서 평균 S가 2 kW/m²이고 유효 면적이 5 mm²라면 전달 평균전력을 구하라.",
        judgment: "reference slot 주변 E/H hot spot과 insertion loss가 함께 늘었다면 return 구조와 도체저항 중 어느 원인을 먼저 확인할지 판단하라.",
      },
    ),
  }), {
    kind: "lab",
    id: "field-energy-3d",
    title: "E×H와 유전체를 통한 에너지 전달",
  }),
  appendLab(conceptLesson({
    id: "return-path",
    title: "파동·전송선로와 귀환 전류",
    summary: "전송선 장 모드와 주파수별 최소 임피던스 경로로 연속 기준면의 의미를 이해한다.",
    duration: 44,
    tags: ["전송선로", "리턴패스", "기준면"],
    diagram: "assets/diagrams/return-path.svg",
    lab: "crosstalk",
    learningObjectives: [
      "전압·전류 파동을 E/H 장과 단위길이 L′·C′ 분포모델로 연결한다.",
      "특성임피던스와 전파속도를 재료·기하 조건에서 계산한다.",
      "저주파 최소 저항과 고주파 최소 임피던스 귀환 분포를 구분한다.",
      "연속 기준면·slot·층전환이 return current와 common-mode를 바꾸는 과정을 설명한다.",
      "TDR·근접장·수신 파형으로 return discontinuity를 식별하고 측정 한계를 판단한다.",
    ],
    sources: [MIT_EM, ADI_HIGH_SPEED],
    safety: [
      "TDR/VNA 포트의 허용 DC·RF 전력과 ESD 취급을 지키고, powered DUT에는 DC block·bias tee 정격과 공통접지 경로를 확인한다.",
    ],
    question: narrative(
      "고주파 귀환 전류는 왜 가장 짧은 GND 배선이나 가장 넓은 먼 경로가 아니라 신호 바로 아래 기준면에 집중할까?",
      "전류는 한 줄을 선택하는 것이 아니라 가능한 모든 경로의 복소 어드미턴스에 따라 분포하며, 빠른 변화에서는 signal–return loop의 L과 장 에너지가 강하게 작용한다.",
    ),
    answer: narrative(
      "저주파에서는 저항 차이가 분포를 크게 정하지만 고주파 귀환은 전체 최소 임피던스 경로, 즉 대개 신호 바로 아래의 가까운 연속 기준면을 따른다. 이 경로가 loop L과 E/H field 부피를 줄이기 때문이다.",
      "신호와 귀환 도체 쌍은 분포 C′·L′를 가진 전송선이며 에지는 전압·전류와 E/H 파동으로 함께 진행한다. 전자기 에너지는 장을 통해 부하에 전달되어 열이나 유용한 일로 변환되는 반면, 전류와 전하는 닫힌 귀환 경로를 통해 소스로 이어진다. 반사나 무효 에너지 교환에서만 에너지가 소스로 되돌아갈 수 있으며 이를 정상적인 return current와 같은 것으로 보면 안 된다.",
    ),
    intuition: narrative(
      "느린 DC에서는 넓고 저항이 낮은 여러 도로로 전류가 퍼질 수 있다. 빠른 왕복에서는 신호와 나란한 회차로가 loop 면적과 자기장 에너지를 줄여 더 낮은 impedance가 된다.",
      "전송선 단면에서 E는 signal–reference 사이, H는 전류를 감싸고 S=E×H는 길이 방향이다. reference slot은 이 field 경계를 끊어 return이 slot 가장자리·stitching 구조로 우회하게 한다.",
    ),
    principle: narrative(
      "균일 저손실 TEM 근사 전송선에서 Z₀=√(L′/C′), v_p=1/√(L′C′)다. 파동이 부하에서 본 Z_L과 Z₀가 다르면 반사되고, return은 별도 부속선이 아니라 같은 모드의 H 경계를 이루는 동등한 도체다.",
      "주파수가 높아질수록 signal–return 상호 인덕턴스와 표면전류가 귀환을 trace 아래에 집중시킨다. reference split·slot, plane edge나 return via 없는 층전환은 우회 L을 늘려 differential energy 일부를 common-mode와 방사로 바꾼다.",
      "이 페이지의 3D 비교는 연속면과 분할면에서 가능한 귀환 우회와 상대 field 분포를 설명하는 모형이지 정량 full-wave field solver 결과가 아니다.",
    ),
    formula: formulaBlock({
      body: "저손실 균일 전송선은 Z₀≈√(L′/C′), v_p≈1/√(L′C′), 경로는 Z_path(f)=R(f)+jωL(f)로 1차 비교한다.",
      expression: "Z₀≈√(L′/C′),  v_p≈1/√(L′C′),  Z_path=R+jωL",
      label: "전송선 특성값과 귀환 경로의 주파수 의존 임피던스",
      conditions: [
        "Z₀와 v_p 식은 균일한 저손실 quasi-TEM 선로의 단위길이 L′·C′에 대한 근사이며 손실선은 R′·G′를 포함한 복소식이 필요하다.",
        "R+jωL 경로 비교는 집중 근사이고 실제 return은 여러 경로에 연속 분포하며 skin/proximity effect로 R과 L도 주파수에 따라 바뀐다.",
        "구조의 전기적 길이가 rise time에 비해 무시되지 않으면 단일 lumped 귀환 L 대신 전송선·discontinuity 모델을 사용한다.",
      ],
      notes: [
        "L′ 단위 H/m, C′ 단위 F/m, Z₀ 단위 Ω, v_p 단위 m/s다.",
        "propagation delay는 길이/v_p이며 FR-4 microstrip·stripline의 유효 유전율은 구조와 주파수에 따라 달라진다.",
      ],
    }),
    pcb: pcbBlock(
      "귀환은 schematic net name이 아니라 주파수별 실제 copper·plane·connector·cable의 닫힌 최소 임피던스 경로다.",
      [
        "고속 trace를 연속 기준면 위에 두고 slot·분할면을 가로지르지 않아 고주파 return이 신호 바로 아래에 머물게 한다.",
        "signal via 층전환 옆에 적절한 GND return via를 두고 reference plane이 바뀌면 가까운 stitching capacitor/via로 변위전류 경계를 잇는다.",
        "connector에서 각 고속 신호에 인접 return pin을 배치해 보드–케이블 모드 변환과 큰 loop를 줄인다.",
        "plane edge와 slot 주변에서 field가 퍼지는 거리를 줄이고 민감 trace·안테나성 케이블 결합을 피한다.",
      ],
    ),
    measure: measurementBlock(
      "TDR의 impedance 위치 정보, 수신 파형과 H-field 스캔을 결합하면 return discontinuity와 단순 signal trace 결함을 구분할 수 있다.",
      {
        connection: "연결: TDR 또는 VNA를 보정된 connector 기준면에 연결하고, 시간파형은 source와 receiver를 인접 return으로 측정하며 H probe는 slot·via 주변을 일정 높이로 스캔한다.",
        settings: "설정: 실제 또는 의도적으로 조절한 rise time, port Z₀와 충분한 time window를 사용하고 연속면/slot 또는 return via 유무만 바꾼 A/B fixture를 비교한다.",
        observation: "관찰: TDR impedance bump 위치, receiver overshoot·jitter, slot 가장자리 H-field와 common-mode cable current의 동시 변화를 기록한다.",
        uncertainty: "오차: launch·connector de-embedding, probe loop, TDR spatial resolution, dielectric tolerance와 A/B 보드 차이를 기록한다.",
      },
    ),
    failure: failureBlock(
      "모든 GND를 이상적인 0 V 한 점으로 합치거나 귀환이 ‘최단거리’를 택한다고 말하면 주파수·loop L·분포전류를 잃는다.",
      [
        "고속 신호를 분할면·slot 위로 보내고 먼 단일점 접지만 있으니 귀환이 해결됐다고 가정한다.",
        "층전환 signal via만 두고 reference 변경을 위한 가까운 return via·stitching 경로를 생략한다.",
        "3D 시각화의 한 화살표를 실제 전류가 흐르는 유일한 선으로 해석한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "파동의 장 구조와 주파수별 return 분포를 실제 PCB discontinuity에 적용한다.",
      {
        concept: "고주파 return이 신호 아래에 집중되는 이유를 최소 임피던스·상호인덕턴스·field energy로 설명하라.",
        calculation: "L′=400 nH/m, C′=160 pF/m인 저손실 선로의 Z₀와 v_p, 100 mm 편도 지연을 구하라.",
        judgment: "plane slot을 우회한 뒤 cable common-mode가 증가했다면 signal 직렬저항, return stitching, shield 중 어떤 수정을 먼저 할지 판단하라.",
      },
    ),
  }), {
    kind: "lab",
    id: "return-path-3d",
    title: "연속 기준면과 분할된 기준면 비교",
  }),
];

export const part06 = part(
  6,
  "fields",
  "전자기학의 물리 그림",
  "전압·전류를 공간의 장과 에너지로 확장한다",
  lessons,
  "blue",
);

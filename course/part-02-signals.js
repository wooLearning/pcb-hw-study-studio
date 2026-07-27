import { conceptLesson, part } from "./helpers.js";

const MIT_SIGNALS = {
  title: "MIT Unified Engineering Signals and Systems",
  url: "https://ocw.mit.edu/courses/16-01-unified-engineering-i-ii-iii-iv-fall-2005-spring-2006/pages/signals-systems/",
  kind: "university-open-course",
};
const MIT_FOURIER = {
  title: "MIT OCW Signals and Systems Lecture 7 Fourier Series",
  url: "https://ocw.mit.edu/courses/res-6-007-signals-and-systems-spring-2011/resources/lecture-7-continuous-time-fourier-series/",
  kind: "university-open-course",
};
const MIT_CIRCUITS = {
  title: "MIT OCW 6.002 Circuits and Electronics",
  url: "https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/",
  kind: "university-open-course",
};
const TEK_SCOPES = {
  title: "Tektronix Evaluating Oscilloscopes",
  url: "https://www.tek.com/en/documents/primer/evaluating-oscilloscopes",
  kind: "manufacturer-primer",
};
const TEK_PROBES = {
  title: "Tektronix ABCs of Probes",
  url: "https://www.tek.com/en/documents/whitepaper/abcs-probes-primer",
  kind: "manufacturer-white-paper",
};

const paragraph = (text, extra = {}) => ({ kind: "paragraph", text, ...extra });
const bullets = (items) => ({ kind: "bullets", items });
const equation = (expression, label) => ({ kind: "equation", expression, label });
const withVisibleBody = (body, segments) => [
  paragraph(body),
  ...segments.filter((segment) =>
    !(segment.kind === "paragraph" && segment.text === body)),
];
const narrative = (body, ...texts) => ({
  body,
  segments: withVisibleBody(body, texts.map((text) => paragraph(text))),
});
const formulaBlock = ({ body, expression, label, conditions, notes }) => ({
  body,
  conditions,
  segments: withVisibleBody(body, [
    equation(expression, label),
    ...(conditions.length > 0
      ? [bullets(conditions.map((condition) => `성립 조건 — ${condition}`))]
      : []),
    ...notes.map((text) => paragraph(text)),
  ]),
});
const pcbBlock = (body, items) => ({
  body,
  segments: [paragraph(body), bullets(items)],
});
const measurementBlock = (body, { connection, settings, observation, uncertainty }) => ({
  body,
  segments: withVisibleBody(body, [
    paragraph(connection, { measurementRole: "connection" }),
    paragraph(settings, { measurementRole: "settings" }),
    paragraph(observation, { measurementRole: "observation" }),
    paragraph(uncertainty, { measurementRole: "uncertainty" }),
  ]),
});
const failureBlock = (body, items) => ({
  body,
  segments: [paragraph(body), bullets(items)],
});
const checkpointBlock = (body, { concept, calculation, judgment }) => ({
  body,
  segments: withVisibleBody(body, [
    paragraph(`개념 — ${concept}`),
    paragraph(`계산 — ${calculation}`),
    paragraph(`판단 — ${judgment}`),
  ]),
});

const lessons = [
  conceptLesson({
    id: "log-db",
    title: "비율을 읽는 언어: 로그와 dB",
    summary: "넓은 크기 범위와 연쇄 이득을 dB로 다루되 전압비와 전력비를 구분한다.",
    duration: 20,
    tags: ["dB", "로그"],
    lab: "db-scale",
    learningObjectives: [
      "전력비와 진폭비를 각각 dB로 변환하고 선형비로 되돌린다.",
      "직렬 블록의 이득·손실을 dB 덧셈으로 계산한다.",
      "전압비에서 전력비를 추론할 때 두 지점 임피던스 조건을 확인한다.",
      "dB, dBV, dBm, dBµV의 기준량과 단위를 구분한다.",
    ],
    sources: [MIT_SIGNALS, TEK_SCOPES],
    question: narrative(
      "필터·증폭기·케이블의 효과를 왜 굳이 로그 단위로 표현할까?",
      "보드 한 경로에는 증폭, 분배, 필터와 케이블 손실이 연달아 놓인다. 선형비로는 모두 곱해야 하지만 로그비에서는 같은 기준의 값끼리 더할 수 있다.",
    ),
    answer: narrative(
      "곱셈으로 이어지는 비율을 덧셈으로 바꾸고 매우 큰 동적 범위를 한 축에서 읽기 위해서다.",
      "dB는 ‘몇 볼트’처럼 독립된 물리량이 아니라 두 양의 비를 나타낸다. 그래서 분자·분모가 무엇인지, 진폭인지 전력인지 먼저 적어야 한다.",
    ),
    intuition: narrative(
      "세 블록이 각각 절반으로 줄이면 1/2×1/2×1/2이지만 dB에서는 각 감쇠를 더하면 된다.",
      "로그 축은 큰 산과 작은 돌을 한 지도에 놓는 방법이다. 다만 좌표가 압축될 뿐, 실제 에너지 보존이나 임피던스 관계가 사라지는 것은 아니다.",
    ),
    principle: narrative(
      "dB는 절대 단위가 아니라 두 값의 비다. 전력은 10log₁₀을 쓰고, 같은 임피던스에서 전력에 비례하는 전압·전류 진폭은 20log₁₀을 쓴다.",
      "임피던스가 다르면 전압비만으로 전력비를 알 수 없다. RMS 전압을 쓴다면 P=V_rms²/R 같은 관계로 각 지점 전력을 구한 뒤 10log₁₀을 적용해야 한다.",
    ),
    formula: formulaBlock({
      body: "전력 이득은 G_P=10log₁₀(P₂/P₁), 진폭 이득은 G_V=20log₁₀(|V₂/V₁|)로 나타낸다.",
      expression: "G_P = 10 log₁₀(P₂/P₁),   G_V = 20 log₁₀|V₂/V₁|",
      label: "전력비와 전압 진폭비의 데시벨 변환",
      conditions: [
        "로그의 비 P₂/P₁과 V₂/V₁는 각각 같은 종류·같은 단위의 양으로 만든 무차원 양이다.",
        "20log₁₀ 전압비를 전력 이득으로도 해석하려면 두 지점의 실수 저항 임피던스가 같아야 한다.",
        "임피던스가 다르거나 복소수이면 각 지점의 평균 실전력을 계산해 10log₁₀(P₂/P₁)을 사용한다.",
      ],
      notes: [
        "P는 W, V는 같은 정의의 V_rms 또는 같은 진폭 관례를 쓴다. 전압 2배는 20log₁₀2≈+6.02 dB이고 전력 2배는 약 +3.01 dB다.",
        "dBV는 1 V_rms, dBm은 1 mW를 기준으로 한 레벨이다. dBm을 전압으로 바꿀 때는 부하 임피던스를 반드시 알아야 한다.",
      ],
    }),
    pcb: pcbBlock(
      "삽입손실, 리턴로스, 전원 노이즈 스펙트럼은 dB로 자주 표시된다. dBV·dBm·dBµV는 기준값이 있는 절대 레벨이므로 단순 dB와 다르다.",
      [
        "직렬 블록의 삽입손실을 dB로 더하는 계산은 같은 기준 임피던스에서 포트 정합이 충분하거나 다중 반사가 무시될 때 쓴다. 그렇지 않으면 복소 S-parameter를 네트워크 순서대로 연쇄 결합해 계산한다.",
        "수신기 입력 전압을 dBµV로 바꿀 때 측정기의 50 Ω 종단 여부와 실제 high-Z 입력을 구분한다.",
        "S-parameter의 dB 크기만 보지 말고 기준 임피던스, 포트 보정면과 위상 데이터를 함께 보존한다.",
        "전원 리플 스펙트럼은 dBV 또는 V/√Hz처럼 서로 다른 표현을 쓸 수 있으므로 축 단위를 먼저 확인한다.",
      ],
    ),
    measure: measurementBlock(
      "Lab에서 비율을 바꾸며 선형값과 dB를 왕복 변환하고, 필터 두 개를 직렬 연결한 총 감쇠를 예측한다.",
      {
        connection: "연결: db-scale Lab에서 입력과 출력 진폭을 정하고, 실제 보드에서는 소스와 부하 양단을 같은 배율의 두 채널로 연결해 기준점을 맞춘다.",
        settings: "설정: 두 채널을 같은 결합·대역폭·종단 조건으로 맞추고 사인파가 클리핑되지 않도록 수직 범위와 RMS 측정 창을 지정한다.",
        observation: "관찰: V_out/V_in의 선형비와 20log₁₀ 값을 함께 기록하고 두 감쇠 블록을 직렬로 만들었을 때 dB 합과 실제 비가 맞는지 비교한다.",
        uncertainty: "오차: 채널 이득 정확도, 노이즈 플로어, 서로 다른 입력 임피던스와 RMS 창 길이가 작은 신호의 dB 값을 크게 흔들 수 있음을 오차 예산에 넣는다.",
      },
    ),
    failure: failureBlock(
      "3 dB를 전압 절반으로 오해하거나 서로 다른 임피던스에서 20log 전압비만으로 전력 이득을 단정하면 틀린 결론이 나온다.",
      [
        "음의 dB 값을 음의 전압이나 음의 전력으로 해석한다.",
        "dBm과 dB를 더하면서 기준 레벨과 단순 비율의 차이를 기록하지 않는다.",
        "노이즈 플로어 아래 FFT bin의 비를 계산해 의미 없는 큰 감쇠값을 보고한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "-20 dB 전압비와 -20 dB 전력비를 각각 선형비로 바꾸고 차이를 설명한다.",
      {
        concept: "전압비에 20log를 쓰는 이유와 그것을 전력비로 해석할 수 있는 임피던스 조건을 설명하라.",
        calculation: "-6 dB 블록과 -12 dB 블록을 직렬로 연결했을 때 총 dB와 전압비를 구하라.",
        judgment: "50 Ω 소스의 1 V_rms와 1 kΩ 부하의 0.8 V_rms를 보고 전력 이득을 20log(0.8)로 계산해도 되는지 판정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "complex-phase",
    title: "복소수와 위상",
    summary: "사인파의 크기와 시간 이동을 하나의 페이저로 표현한다.",
    duration: 22,
    tags: ["복소수", "위상"],
    learningObjectives: [
      "복소수의 직교형과 극형을 오가며 크기와 위상을 계산한다.",
      "사인파 정상상태에서 미분·적분을 jω 연산으로 바꾼다.",
      "커패시터와 인덕터 임피던스의 크기·위상·단위를 해석한다.",
      "시간차를 위상차로 변환할 때 degree와 radian을 구분한다.",
    ],
    sources: [MIT_SIGNALS, MIT_CIRCUITS],
    safety: [
      "접지형 스코프 두 채널로 위상을 잴 때 두 접지 클립은 보호접지로 공통이다. 서로 다른 전위에 연결하지 말고 필요한 경우 정격이 맞는 차동 프로브를 사용한다.",
    ],
    question: narrative(
      "커패시터와 인덕터가 있는 회로에서 왜 허수를 쓰면 계산이 단순해질까?",
      "시간 함수로 미분방정식을 매번 풀지 않고도 한 주파수의 정상상태 크기와 위상 관계를 대수식으로 처리할 수 있기 때문이다.",
    ),
    answer: narrative(
      "미분과 적분이 사인파 정상상태에서 각각 jω의 곱셈과 나눗셈으로 바뀌기 때문이다.",
      "복소수는 실제로 허수 전압이 흐른다는 뜻이 아니다. 같은 주파수 사인파의 진폭과 시간 이동을 계산하기 위한 표현이며 마지막에는 실수 파형으로 해석한다.",
    ),
    intuition: narrative(
      "회전하는 화살표를 옆에서 본 그림자가 사인파다. 화살표 길이는 진폭, 각도는 위상이다.",
      "j를 곱하면 복소평면에서 90° 회전한다. 그래서 커패시터 전류가 전압보다 90° 앞서고 인덕터 전압이 전류보다 90° 앞서는 관계가 기호 하나에 들어간다.",
    ),
    principle: narrative(
      "선형 시불변 회로에 한 주파수의 사인파를 넣으면 과도응답이 사라진 정상상태 출력도 같은 주파수이며 크기와 위상만 달라진다.",
      "페이저에는 주파수가 암묵적으로 고정되어 있다. 서로 다른 주파수의 페이저를 직접 더하거나 비선형 소자의 고조파 생성까지 같은 한 개 페이저로 설명할 수는 없다.",
    ),
    formula: formulaBlock({
      body: "Euler 관계 e^{jθ}=cosθ+j sinθ와 Z_C=1/(jωC), Z_L=jωL로 사인파 정상상태를 계산한다.",
      expression: "eʲᶿ = cosθ + j sinθ,   Z_C = 1/(jωC),   Z_L = jωL",
      label: "복소 지수와 반응성 임피던스",
      conditions: [
        "θ와 복소 지수의 각도는 radian이며 ω=2πf의 단위는 rad/s다.",
        "C와 L은 관심 주파수·전압 범위에서 선형이고 손실·ESR·ESL을 생략한 이상 집중소자로 근사한다.",
        "Z_C와 Z_L 식은 한 주파수의 사인파 정상상태에 적용하며 스위칭 직후 과도 초기조건은 별도로 다룬다.",
      ],
      notes: [
        "C는 F, L은 H, ω는 rad/s이며 radian은 차원 없는 각도이므로 두 임피던스의 단위는 Ω가 된다.",
        "시간차 Δt를 위상으로 바꿀 때 φ_rad=ωΔt이고 φ_deg=360°Δt/T다. 360과 2π를 섞어 쓰지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "같은 클록이라도 배선 지연과 부하가 채널마다 위상 차이를 만들며, 차동쌍 스큐는 두 선의 위상 불일치로 나타난다.",
      [
        "차동쌍 두 선의 길이·비아·참조면 경로 차이를 전파 시간 차이로 바꾼다.",
        "클록과 데이터 도착 위상은 핀 위치의 파형으로 비교하고 커넥터 앞 파형과 혼동하지 않는다.",
        "커패시터와 인덕터의 실제 ESR·ESL을 포함한 복소 임피던스를 관심 주파수에서 확인한다.",
        "위상 여유를 다룰 때 측정 케이블과 프로브 지연도 보정 항목으로 남긴다.",
      ],
    ),
    measure: measurementBlock(
      "오실로스코프 두 채널의 동일 주파수 파형에서 Δt를 재고 φ=360°·Δt/T로 위상차를 계산한다.",
      {
        connection: "연결: 공통 기준을 안전하게 공유하는 두 저전압 노드에 같은 종류의 10× 프로브를 연결하고, 접지 클립은 동일한 기준점 또는 짧은 공통 귀환점에 둔다.",
        settings: "설정: 두 채널의 대역폭 제한과 샘플률을 같게 하고 여러 주기가 보이도록 시간축을 정한 뒤 한 채널의 같은 기울기 교차점에 트리거한다.",
        observation: "관찰: 두 파형의 같은 방향 50% 교차점 Δt와 주기 T를 재어 degree와 radian으로 각각 위상차를 계산하고 선행·지상 부호를 명시한다.",
        uncertainty: "오차: 채널 스큐, 프로브 케이블 길이, 잡음에 따른 교차점 흔들림과 진폭 차이를 기록하고 기준 신호로 고정 지연을 보정한다.",
      },
    ),
    failure: failureBlock(
      "위상을 단순 시간값처럼 더하거나 각도를 degree와 radian으로 혼용하면 필터·안정도 계산이 틀어진다.",
      [
        "서로 다른 주파수에서 얻은 위상각을 같은 페이저 방정식에 직접 더한다.",
        "atan의 사분면을 잃는 단일 arctan 대신 atan2가 필요한 상황을 놓친다.",
        "±180° 래핑 때문에 연속 위상 변화가 갑자기 360° 뛴 것으로 해석한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "1 MHz 사인파의 두 신호가 125 ns 어긋났을 때 위상차를 구하고 페이저로 표현한다.",
      {
        concept: "복소수 표현이 실제 파형의 무엇을 보존하고 무엇을 생략하는지 설명하라.",
        calculation: "1 MHz에서 125 ns 지연을 degree와 radian으로 구하고 지상 부호를 붙여라.",
        judgment: "두 채널 위상차가 모든 주파수에서 3°씩 일정할 때 회로 지연인지 계측기 채널 스큐인지 구분할 시험을 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "derivatives-energy",
    title: "변화율·적분·에너지",
    summary: "미분은 순간 변화, 적분은 누적이라는 물리적 뜻으로 읽는다.",
    duration: 20,
    tags: ["미분", "적분", "에너지"],
    learningObjectives: [
      "전하·전압·전류 관계에서 미분과 적분의 물리적 의미를 설명한다.",
      "C·dv/dt와 L·di/dt로 빠른 에지의 전류·전압을 계산한다.",
      "전력의 시간 적분과 저장 에너지 식의 단위를 검산한다.",
      "수치 미분·적분 결과가 잡음과 시간 해상도에 받는 영향을 판단한다.",
    ],
    sources: [MIT_CIRCUITS, MIT_SIGNALS],
    safety: [
      "활성 전원망의 스위칭 파형을 측정할 때 프로브 접지로 고측 노드를 단락하지 않는다. 전압·공통모드·과도 정격이 맞는 차동 방식인지 먼저 확인한다.",
    ],
    question: narrative(
      "왜 빠른 전압 변화가 커패시터 전류를, 빠른 전류 변화가 인덕터 전압을 크게 만들까?",
      "저장소의 상태를 짧은 시간에 크게 바꾸려면 큰 변화율이 필요하고, 그 변화율이 단자 전류 또는 전압으로 직접 나타나기 때문이다.",
    ),
    answer: narrative(
      "커패시터에 저장된 전하와 인덕터의 자속 결합을 빠르게 바꾸려면 짧은 시간에 더 큰 에너지 흐름이 필요하기 때문이다.",
      "미분은 한 순간의 기울기를, 적분은 일정 구간의 누적량을 말한다. 회로 파형의 높이만 보지 않고 폭과 변화율을 함께 봐야 에너지와 스트레스를 알 수 있다.",
    ),
    intuition: narrative(
      "물탱크 수위를 빠르게 올리려면 유량이 커야 하고, 무거운 물체의 속도를 빠르게 바꾸려면 큰 힘이 필요하다.",
      "같은 1 V 변화라도 1 s에 걸치면 작은 전류지만 1 ns에 끝나면 훨씬 큰 전류가 필요하다. 에지 속도는 단순한 모양이 아니라 회로가 요구하는 순간 전류를 정한다.",
    ),
    principle: narrative(
      "회로의 저장소는 현재 입력뿐 아니라 과거의 누적 상태를 기억한다. 이상적인 커패시터 전압과 인덕터 전류는 유한한 전력 아래에서 순간적으로 바뀔 수 없다.",
      "실제 부품에는 ESR·ESL·권선 저항과 포화가 있어 매우 빠른 변화에서는 이상식 하나로 부족하다. 미분은 고주파 잡음도 키우므로 실측 파형의 수치 미분에는 대역 제한이 필요하다.",
    ),
    formula: formulaBlock({
      body: "i_C=C·dv/dt, v_L=L·di/dt, q(t)=q(t₀)+∫i dt이며 저장 에너지는 W_C=½CV², W_L=½LI²다.",
      expression: "i_C = C dv/dt,   v_L = L di/dt,   W_C = ½CV²,   W_L = ½LI²",
      label: "저장소의 변화율과 에너지",
      conditions: [
        "C와 L이 관심 전압·전류·주파수에서 선형이고 시간에 따라 변하지 않는 집중소자다.",
        "수동 부호 규약을 사용하며 이상식에서는 ESR·ESL·누설·코어 손실과 자기 포화를 생략한다.",
        "에지 시간보다 계측 대역폭과 샘플 간격이 충분해야 수치 변화율을 의미 있게 추정할 수 있다.",
      ],
      notes: [
        "C는 F, dv/dt는 V/s이므로 i_C는 A다. L은 H, di/dt는 A/s이므로 v_L는 V이며 W_C와 W_L는 J다.",
        "유한 시간 구간의 적분은 초기조건을 포함한다. 매우 빠른 에지에서는 부품 기생성분과 분포 구조 때문에 이 단일 C·L 모델의 근사 오차가 커진다.",
      ],
    }),
    pcb: pcbBlock(
      "빠른 di/dt는 전원·접지 경로의 기생 인덕턴스에서 L·di/dt 바운스를 만들고, 빠른 dv/dt는 기생 커패시턴스를 통해 이웃 노드로 전류를 밀어 넣는다.",
      [
        "스위칭 소자-디커플링 커패시터-귀환 경로의 고 di/dt 루프 면적을 최소화한다.",
        "고 dv/dt 스위치 노드와 고임피던스 센스·클록 노드 사이의 겹침 면적을 줄인다.",
        "비아와 좁은 목의 기생 인덕턴스를 줄이도록 공급·귀환 비아를 가깝게 배치한다.",
        "펄스 에너지를 흡수하는 저항·스너버·커패시터의 순간 정격과 열 회복 시간을 확인한다.",
      ],
    ),
    measure: measurementBlock(
      "저항 양단 전압으로 전류를 추정하고, 커패시터 전압 기울기와 C·dv/dt가 일치하는지 비교한다.",
      {
        connection: "연결: 저측 전류센스 저항 양단에는 짧은 차동 연결을, 커패시터에는 바로 인접한 전압 프로브를 붙여 동일한 스위칭 이벤트를 관측한다.",
        settings: "설정: 에지보다 충분히 빠른 샘플률과 대역폭을 사용하되 잡음이 지배하면 대역폭 제한을 단계적으로 적용하고 두 채널의 시간 정렬을 확인한다.",
        observation: "관찰: v_R/R로 얻은 전류와 커패시터 파형의 Δv/Δt에서 계산한 C·Δv/Δt를 같은 시간창에서 비교하고 전력 vi를 적분해 에너지를 구한다.",
        uncertainty: "오차: 센스 저항 공차·기생 인덕턴스, 프로브 스큐, 유효 커패시턴스의 DC 바이어스 의존성과 수치 미분의 잡음 증폭을 오차 원인으로 기록한다.",
      },
    ),
    failure: failureBlock(
      "전압 파형만 보고 전류 경로와 저장 에너지를 무시하면 전원 바운스·스위칭 링잉의 원인을 놓친다.",
      [
        "샘플 두 점의 차이만 미분해 잡음을 실제 큰 전류 피크로 해석한다.",
        "명목 커패시턴스로 계산하면서 DC 바이어스·온도에서 줄어든 실제 C를 무시한다.",
        "평균 전력은 작다는 이유로 반복 펄스의 첨두 전압·전류 정격을 넘긴다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "커패시터 전압과 인덕터 전류의 연속성을 변화율과 에너지로 설명한다.",
      {
        concept: "미분과 적분이 회로에서 각각 순간 변화와 누적 기억을 나타내는 예를 하나씩 들어라.",
        calculation: "100 nF 커패시터 전압이 20 ns 동안 0 V에서 3.3 V로 선형 상승할 때 평균 충전 전류와 저장 에너지를 구하라.",
        judgment: "수치 미분한 전류에 좁고 큰 스파이크가 나타났을 때 실제 현상으로 믿기 전에 바꿔 볼 대역폭·샘플 설정을 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "sine-frequency",
    title: "시간과 주파수는 같은 신호의 두 얼굴",
    summary: "주기·주파수·위상·대역폭을 시간 파형과 연결한다.",
    duration: 18,
    tags: ["주파수", "주기"],
    learningObjectives: [
      "주기·주파수·각주파수와 위상의 관계를 단위와 함께 변환한다.",
      "시간 파형과 스펙트럼이 같은 신호의 서로 다른 표현임을 설명한다.",
      "상승시간과 대역폭 근사를 응답 형상 조건과 함께 적용한다.",
      "아날로그 대역폭·샘플률·레코드 길이가 관측 결과에 미치는 영향을 구분한다.",
    ],
    sources: [MIT_SIGNALS, TEK_SCOPES],
    safety: [
      "활성 회로의 시간·주파수 파형을 측정하기 전에 스코프 입력 정격과 프로브 공통모드 조건을 확인하고 보호접지형 접지 클립으로 부유 노드를 잡지 않는다.",
    ],
    question: narrative(
      "오실로스코프 파형과 스펙트럼 분석기의 봉우리는 어떻게 같은 정보를 담을까?",
      "한쪽은 신호가 시간에 따라 어떻게 변했는지 보여 주고, 다른 쪽은 그 변화에 어떤 주파수 성분이 얼마나 들어 있는지 보여 준다.",
    ),
    answer: narrative(
      "시간축 신호를 서로 다른 주파수의 사인파 성분으로 분해해 본 것이 주파수축 표현이다.",
      "두 표현은 경쟁 관계가 아니다. 이벤트 시점과 오버슈트는 시간축이, 반복 간섭과 대역 제한은 주파수축이 더 잘 드러내므로 같은 현상을 오가며 본다.",
    ),
    intuition: narrative(
      "화음의 시간 파형은 복잡하지만 음표별 크기로 나누면 어떤 소리가 섞였는지 보인다.",
      "짧은 에지는 짧은 시간에 큰 변화를 만들어 넓은 주파수 범위를 필요로 한다. 대역폭을 줄이면 높은 음을 깎은 것처럼 모서리가 둥글어진다.",
    ),
    principle: narrative(
      "주기 신호는 기본 주파수와 정수배 고조파의 합으로 나타낼 수 있고, 비주기 신호도 연속 스펙트럼으로 확장할 수 있다.",
      "측정 시스템은 유한 대역폭과 샘플률을 가진 필터이자 표본화기다. 아날로그 대역폭이 성분을 먼저 줄이고, 샘플률·레코드 길이가 표현 가능한 최고 주파수와 분해능을 정한다.",
    ),
    formula: formulaBlock({
      body: "f=1/T, ω=2πf이며 단일극 또는 Gaussian형에 가까운 응답에서는 10–90% 상승시간을 t_r≈0.35/BW로 근사한다.",
      expression: "f = 1/T,   ω = 2πf,   t_r ≈ 0.35/BW",
      label: "주기·각주파수와 조건부 상승시간 근사",
      conditions: [
        "T는 s, f와 BW는 Hz, ω는 rad/s이며 위상 계산에서 degree와 radian을 혼용하지 않는다.",
        "0.35/BW는 단일극 또는 Gaussian형에 가까운 10–90% 응답 근사다.",
        "고차 Butterworth 등 다른 응답 형상에서는 계수가 약 0.4–0.45 등으로 달라질 수 있어 제조사 응답과 정의를 확인한다.",
      ],
      notes: [
        "100 MHz와 0.35 계수를 쓰면 약 3.5 ns다. 이는 입력과 측정계의 결합 효과를 무시한 단일 시스템 근사다.",
        "소스와 스코프의 상승시간이 독립 Gaussian 응답에 가깝다면 제곱합으로 분리하는 근사를 쓰지만, 링잉·비최소위상 응답에는 정확하지 않다.",
      ],
    }),
    pcb: pcbBlock(
      "클록이 10 MHz여도 1 ns 에지는 수백 MHz 성분을 요구한다. 따라서 EMI와 SI 판단에서 반복률보다 에지 속도가 중요할 수 있다.",
      [
        "드라이버의 실제 10–90% 에지로 필요한 채널·프로브 대역폭을 정한다.",
        "반복 주파수의 고조파가 커넥터·케이블·구조 공진과 겹치는지 스펙트럼에서 확인한다.",
        "불필요하게 빠른 GPIO slew rate는 가능한 경우 구동 강도나 직렬 저항으로 낮춘다.",
        "테스트 포인트와 프로브 패드는 고주파에서 스텁·추가 C가 되므로 민감한 선로에 무심코 넣지 않는다.",
      ],
    ),
    measure: measurementBlock(
      "파형의 주기와 상승시간을 각각 재고, FFT에서 기본파·고조파가 어디까지 유의미한지 관찰한다.",
      {
        connection: "연결: 신호 핀과 바로 인접한 귀환점에 대역폭이 충분한 10× 프로브를 짧게 연결하고 반복 파형을 안정적으로 트리거한다.",
        settings: "설정: 예상 에지보다 최소 수 배 빠른 표본 간격, 관심 대역보다 넓은 아날로그 대역폭과 여러 주기를 포함하는 레코드 길이를 선택한다.",
        observation: "관찰: 시간축에서 T와 10–90% t_r를 재고 FFT에서 기본파·고조파의 간격과 감소를 확인해 두 표현이 일관되는지 비교한다.",
        uncertainty: "오차: 프로브와 스코프의 결합 대역폭, 보간 방식, 시간축 지터, FFT 창과 레코드 길이가 t_r와 스펙트럼 진폭에 주는 영향을 따로 적는다.",
      },
    ),
    failure: failureBlock(
      "샘플링 속도와 아날로그 대역폭을 동일시하거나 클록 기본 주파수만으로 프로브와 배선 대역폭을 정하면 고조파가 왜곡된다.",
      [
        "샘플률은 높지만 프런트엔드 대역폭이 낮은데도 빠른 에지를 정확히 측정했다고 믿는다.",
        "짧은 레코드의 넓은 FFT bin을 실제 주파수 변동으로 해석한다.",
        "0.35 계수를 모든 필터 형상과 모든 상승시간 정의에 기계적으로 적용한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "100 MHz 대역폭 시스템이 보여 줄 수 있는 가장 빠른 상승시간을 근사하고 한계를 설명한다.",
      {
        concept: "시간축 에지와 주파수축 대역폭이 연결되는 이유를 고조파 관점에서 설명하라.",
        calculation: "100 MHz 단일극 근사 시스템의 10–90% 상승시간과 1 GHz의 주기를 구하라.",
        judgment: "같은 100 MHz 대역폭이라도 링잉이 큰 스코프와 Gaussian형 스코프 중 에지 충실도를 무엇으로 비교할지 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "fourier-spectrum",
    title: "에지는 고조파의 합이다",
    summary: "푸리에 관점으로 디지털 에지, 필터, 방사 문제를 함께 해석한다.",
    duration: 24,
    tags: ["푸리에", "고조파"],
    lab: "harmonic-builder",
    learningObjectives: [
      "주기 신호를 기본파와 고조파의 합으로 해석한다.",
      "양극성 50% 듀티 사각파의 진폭 관례를 밝히고 푸리에 계수를 계산한다.",
      "유한 대역폭과 전파 경로가 각 고조파의 크기·위상을 바꾸는 과정을 설명한다.",
      "FFT의 창·레코드 길이·샘플률 때문에 생기는 누설과 alias를 실제 성분과 구분한다.",
      "필요한 에지 속도와 EMI·링잉 위험 사이의 설계 절충을 판단한다.",
    ],
    sources: [MIT_FOURIER, TEK_SCOPES],
    safety: [
      "FFT를 위해 활성 스위치 노드를 프로빙할 때 접지형 프로브의 공통모드와 과도 정격을 넘기지 않는다. 부유·고측 노드는 정격 차동 프로브로 측정한다.",
    ],
    question: narrative(
      "사각파에 사인파만 존재한다는 말이 디지털 보드 문제와 어떤 관계가 있을까?",
      "날카로운 모서리를 재현하려면 기본파보다 훨씬 높은 홀수 고조파가 필요하고, 실제 배선과 프로브는 그 성분마다 다른 손실과 위상 변화를 준다.",
    ),
    answer: narrative(
      "날카로운 모서리를 만들려면 높은 차수의 고조파가 필요하며 그 성분들이 배선·프로브·공간과 다르게 상호작용한다.",
      "디지털 수신기는 0과 1을 판정하지만 그 전압이 이동하는 과정은 연속 파형이다. 고조파가 줄면 에지는 느려지고, 특정 고조파가 반사되면 오버슈트와 링잉이 생긴다.",
    ),
    intuition: narrative(
      "낮은 음 몇 개만 합치면 둥근 파형이고, 더 높은 홀수 고조파를 더할수록 모서리가 가파른 사각파에 가까워진다.",
      "고조파를 무한히 더해도 불연속점 근처에는 Gibbs 오버슈트가 남고 폭만 좁아진다. 실제 회로의 유한 대역폭과 에지 시간은 이 이상적인 불연속을 완화한다.",
    ),
    principle: narrative(
      "선형 시스템은 각 주파수 성분에 독립적으로 이득과 위상을 적용한다. 출력은 변형된 성분들을 다시 합한 파형이다.",
      "FFT 화면은 푸리에 표현의 한 측정 구현이다. 유한 레코드와 창 함수가 스펙트럼을 퍼뜨리고, Nyquist를 넘는 성분은 낮은 주파수로 접혀 들어오므로 작은 봉우리도 조건을 확인해야 한다.",
    ),
    formula: formulaBlock({
      body: "평균 0, 50% 듀티, 양극성 ±A 사각파는 x(t)=4A/π[sinω₀t+sin3ω₀t/3+sin5ω₀t/5+…]로 쓸 수 있다.",
      expression: "x(t) = (4A/π) Σₖ₌₀∞ sin[(2k+1)ω₀t]/(2k+1)",
      label: "양극성 50% 듀티 사각파의 푸리에 급수",
      conditions: [
        "A는 0을 중심으로 한 양극성 사각파의 양의 peak 값이며 신호 레벨은 +A와 -A, peak-to-peak는 2A다.",
        "시간 원점을 -A에서 +A로 전이하는 지점에 두고 x(-t)=-x(t)의 홀대칭을 이루며, 듀티가 정확히 50%이고 평균값이 0인 이상 주기파다.",
        "파형을 시간 이동하면 각 고조파에 주파수에 비례한 위상 항이 생기므로 이 sine-only 표현에는 그 위상 변화를 반영해야 한다.",
        "불연속 에지와 무한 대역폭을 가정한 급수이며 실제 유한 상승시간·지터·비대칭은 고조파 계수를 바꾼다.",
      ],
      notes: [
        "A의 단위가 V이면 각 계수도 V이고 ω₀는 rad/s다. 0–A 단극성 사각파에는 DC A/2가 있으며 AC 계수의 진폭 관례도 달라진다.",
        "유한 항으로 합성하면 에지가 둥글고 불연속 근처에 Gibbs 현상이 보인다. 따라서 항 수와 실제 측정 대역폭을 같은 것으로 단정하지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "스텁과 비아는 특정 고조파에서 공진하거나 손실을 키운다. 에지 속도를 필요 이상 빠르게 쓰면 EMI와 링잉만 늘 수 있다.",
      [
        "신호의 기본 주파수뿐 아니라 유의한 고조파 범위에서 선로 손실과 불연속을 검토한다.",
        "비아 스텁·커넥터·분기 길이가 특정 고조파의 1/4 파장 부근인지 확인한다.",
        "드라이버 slew 제어와 소스 직렬 저항으로 기능에 필요한 범위 안에서 고주파 성분을 줄인다.",
        "방사 문제를 볼 때 케이블 공통모드 전류와 구조 길이가 어느 고조파에 민감한지 함께 찾는다.",
      ],
    ),
    measure: measurementBlock(
      "Lab에서 고조파 개수를 늘려 시간 파형과 스펙트럼이 함께 변하는 모습을 보고, 실제 스코프의 bandwidth limit를 켜 비교한다.",
      {
        connection: "연결: harmonic-builder Lab에서 ±A와 항 수를 정하고, 실제 보드에서는 신호와 가까운 귀환점에 짧은 프로브를 연결해 동일한 반복 에지를 취득한다.",
        settings: "설정: 정수 개 주기를 포함하는 레코드와 충분한 샘플률을 선택하고 창 함수를 명시한 뒤 대역폭 제한을 끈 상태와 켠 상태를 각각 저장한다.",
        observation: "관찰: 홀수 고조파의 1/n 감소, 에지 기울기와 오버슈트를 함께 비교하고 대역폭을 줄일 때 높은 항과 시간축 모서리가 동시에 줄어드는지 확인한다.",
        uncertainty: "오차: 비동기 레코드의 누설, 창 보정, FFT bin 폭, alias, 스코프 노이즈 플로어와 프로브 주파수 응답이 봉우리 크기에 주는 편차를 기록한다.",
      },
    ),
    failure: failureBlock(
      "FFT의 모든 작은 봉우리를 실제 방사 문제로 단정하면 누설·윈도우·노이즈 플로어 같은 측정 현상을 오진한다.",
      [
        "0–A 사각파의 A를 peak 값으로 넣고 ±A 공식과 섞어 계수를 2배 틀린다.",
        "샘플률 절반 위 성분이 alias된 봉우리를 실제 저주파 간섭으로 해석한다.",
        "스펙트럼 크기만 보고 위상 변화가 만든 시간축 링잉과 지연을 놓친다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "에지를 느리게 만들면 시간 파형, 스펙트럼, EMI 위험이 각각 어떻게 바뀌는지 연결해 설명한다.",
      {
        concept: "유한 대역폭이 사각파 고조파와 시간축 에지에 동시에 작용하는 과정을 설명하라.",
        calculation: "±1 V, 10 MHz 사각파의 1차와 3차 고조파 peak 진폭과 주파수를 구하라.",
        judgment: "FFT의 95 MHz 봉우리가 진짜인지 확인하기 위해 샘플률·레코드 길이·창·프로브 연결 중 무엇을 어떻게 바꿀지 정하라.",
      },
    ),
  }),
];

export const part02 = part(
  2,
  "signals",
  "수학과 신호",
  "시간 파형과 주파수 성분을 왕복한다",
  lessons,
  "violet",
);
